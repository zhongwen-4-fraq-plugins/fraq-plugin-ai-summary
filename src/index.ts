import type { milky } from '@fraqjs/fraq';
import { type Context, definePlugin, msg, param, type Session, seg } from '@fraqjs/fraq';
import { AiService } from '@fraqjs/plugin-ai';

import { formatChain, formatSources, formatSummary } from './format';
import { normalizeTopic, segmentsToText } from './input';
import { BingProvider, DuckDuckGoProvider, type SearchProvider, TavilyProvider } from './search';
import { summarize } from './summarizer';

export interface AiSummaryOptions {
  /** 指令名，默认 zssm */
  command?: string;
  /** 指令别名 */
  aliases?: string[];
  /** 指定模型，可以是别名或 提供商/模型名；默认使用 AI 插件的默认模型 */
  model?: string;
  /** 搜索后端：bing（默认，无需 key）、duckduckgo 或 tavily */
  searchProvider?: 'bing' | 'duckduckgo' | 'tavily';
  /** 自定义搜索后端实例，优先级高于 searchProvider */
  search?: SearchProvider;
  /** Tavily API Key，使用 tavily 时必填 */
  tavilyApiKey?: string;
  /** 每次搜索返回的条数，默认 5 */
  searchLimit?: number;
  /** 单次生成的最长耗时（毫秒），默认 90000 */
  timeoutMs?: number;
}

export const AiSummaryPlugin = definePlugin({
  name: 'fraq-plugin-ai-summary',
  inject: { ai: AiService },
  apply(ctx, options: AiSummaryOptions = {}) {
    const command = options.command ?? 'zssm';
    const aliases = options.aliases ?? [];
    const provider = createProvider(options);
    const logger = ctx.logger;

    /** 处理中标记：/续标识 表情回应，QQ 经典 face id，见 faces.json qSid 424 */
    const PROCESSING_FACE_ID = '424';

    /** 给触发消息添加或取消表情回应；仅群聊支持，私聊静默跳过 */
    const reactProcessing = (session: Session, isAdd: boolean) => {
      if (session.raw.message_scene !== 'group') return Promise.resolve();
      return ctx.client.send_group_message_reaction({
        group_id: session.raw.peer_id,
        message_seq: session.raw.message_seq,
        reaction: PROCESSING_FACE_ID,
        reaction_type: 'face',
        is_add: isAdd,
      });
    };

    /** 生成并发送总结消息；结束后取消处理中表情 */
    const deliver = async (session: Session, content: string, topic?: string, thought?: string) => {
      try {
        if (!content) {
          await session.reply('没有找到可以总结的内容，请回复一条消息再发送指令，或在指令后加上关键词。');
          return;
        }
        const model = ctx.ai.model(options.model);
        const result = await summarize(
          { model, provider, searchLimit: options.searchLimit, timeoutMs: options.timeoutMs },
          { content, topic, thought },
        );
        const messages = [formatSummary(result.tags, result.body), formatChain(result.stats)];
        const sources = formatSources(result.sources);
        if (sources) messages.push(sources);
        await session.reply(buildForward(session, messages));
      } catch (error) {
        logger.warn(`[${command}] 总结失败`, error);
        const detail = error instanceof Error ? error.message : String(error);
        await session.reply(`总结失败：${detail}`, { withQuote: true });
      } finally {
        try {
          await reactProcessing(session, false);
        } catch (error) {
          logger.warn(`[${command}] 取消处理中表情失败`, error);
        }
      }
    };
    // 触发方式一：回复一条消息，发送 zssm，可附加用户的想法
    ctx.router
      .rawPattern()
      .arg('reference', param.segment('reply'))
      .arg('action', param.literal(command))
      .execute(async (session, { reference }) => {
        await reactProcessing(session, true).catch((error) => logger.warn(`[${command}] 添加处理中表情失败`, error));
        const quoted = await readQuotedMessage(ctx, session.raw, reference.data);
        await deliver(session, quoted.content, quoted.topic);
      });

    // 触发方式一变体：回复 + zssm + 用户的想法（如「重点讲迁移部分」）
    ctx.router
      .rawPattern()
      .arg('reference', param.segment('reply'))
      .arg('action', param.literal(command))
      .arg('thought', param.greedy())
      .execute(async (session, { reference, thought }) => {
        await reactProcessing(session, true).catch((error) => logger.warn(`[${command}] 添加处理中表情失败`, error));
        const quoted = await readQuotedMessage(ctx, session.raw, reference.data);
        await deliver(session, quoted.content, quoted.topic, normalizeTopic(thought));
      });

    // 触发方式二：zssm <关键词>
    ctx.router
      .command(command)
      .alias(...aliases)
      .arg('query', param.greedy())
      .execute(async (session, { query }) => {
        await reactProcessing(session, true).catch((error) => logger.warn(`[${command}] 添加处理中表情失败`, error));
        await deliver(session, `关键词：${query}`, normalizeTopic(query));
      });
  },
});

/** 组装合并转发：每条消息一个节点 */
function buildForward(session: Session, messages: string[]) {
  return [
    seg.forward(
      messages.map((text) => ({
        user_id: session.selfId,
        sender_name: 'AI 总结',
        segments: msg`${text}`,
      })),
      {
        title: 'AI 总结',
        preview: messages.map((text) => text.split('\n')[0]).slice(0, 4),
        summary: `共 ${messages.length} 条消息`,
        prompt: 'AI 总结',
      },
    ),
  ];
}

function createProvider(options: AiSummaryOptions): SearchProvider {
  if (options.search) return options.search;
  if (options.searchProvider === 'duckduckgo') return new DuckDuckGoProvider();
  if (options.searchProvider === 'tavily') {
    if (!options.tavilyApiKey) throw new Error('使用 tavily 搜索时需要配置 tavilyApiKey');
    return new TavilyProvider(options.tavilyApiKey);
  }
  return new BingProvider();
}

/** 读取被引用消息的内容；reply 段没有内容时用 get_message 补取 */
async function readQuotedMessage(
  ctx: Context,
  trigger: milky.IncomingMessage,
  reply: { message_seq: number; segments?: milky.IncomingSegment[] },
): Promise<{ content: string; topic?: string }> {
  let segments: milky.IncomingSegment[] | undefined = reply.segments;
  if (!segments || segments.length === 0) {
    try {
      const { message } = await ctx.client.get_message({
        message_scene: trigger.message_scene,
        peer_id: trigger.peer_id,
        message_seq: reply.message_seq,
      });
      segments = message.segments;
    } catch (error) {
      ctx.logger.warn('[zssm] 获取被引用消息失败', error);
    }
  }
  if (!segments) return { content: '' };

  const forward = segments.find((segment) => segment.type === 'forward');
  if (forward) {
    const { messages: nodes } = await ctx.client.get_forwarded_messages({ forward_id: forward.data.forward_id });
    const content = nodes.map((node) => `${node.sender_name}：${segmentsToText(node.segments)}`).join('\n');
    return { content: `[合并转发：${forward.data.title}]\n${content}` };
  }

  return { content: segmentsToText(segments) };
}

export default AiSummaryPlugin;
