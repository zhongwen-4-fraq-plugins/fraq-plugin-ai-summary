import type { milky } from '@fraqjs/fraq';
import { type Context, definePlugin, msg, param, type Session, seg } from '@fraqjs/fraq';
import { AiService } from '@fraqjs/plugin-ai';

import { formatChain, formatSources, formatSummary } from './format';
import { createGroupSwitch } from './group-switch';
import { ImageInputError, loadImages } from './images';
import { normalizeTopic, segmentsToText } from './input';
import { PlaywrightProvider, type SearchProvider } from './search';
import { summarize } from './summarizer';

export interface AiSummaryOptions {
  /** 指令名，默认 zssm */
  command?: string;
  /** 指令别名 */
  aliases?: string[];
  /** 按机器人和群保存开启标记，默认 data/ai-summary/groups */
  groupSwitchDir?: string;
  /** 机器人主人的 QQ 号，可在所在群开关 AI 总结，无需群管理身份 */
  ownerIds?: (number | string)[];
  /** 指定模型，可以是别名或 提供商/模型名；默认使用 AI 插件的默认模型 */
  model?: string;
  /** 仅用于含图消息；未设置时沿用 model */
  visionModel?: string;
  /** 自定义搜索后端实例，优先级高于 searchProvider */
  search?: SearchProvider;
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
    const allowSummary = createGroupSwitch(options.groupSwitchDir, options.ownerIds);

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

    /** 读取消息、识图、发送都在同一轮处理中，任何一步失败也要撤销表情。 */
    const deliver = async (session: Session, args: milky.IncomingSegment[], reference?: milky.IncomingReplySegment) => {
      try {
        if (!(await allowSummary(session, args, !!reference))) return;
      } catch (error) {
        logger.warn(`[${command}] 处理群开关失败`, error);
        await session.reply('本群 AI 总结开关操作失败，请联系机器人管理员检查存储目录。');
        return;
      }
      await reactProcessing(session, true).catch((error) => logger.warn(`[${command}] 添加处理中表情失败`, error));
      const images: milky.IncomingImageSegment[] = [];
      try {
        const quoted = reference ? await readQuotedMessage(ctx, session.raw, reference.data, images) : '';
        const query = segmentsToText(args, images);
        const vision = images.length > 0;
        const keyword = !reference && !vision;
        const content = keyword ? `关键词：${query}` : quoted || query;
        if (reference && !quoted && !vision) {
          await session.reply('没有找到可以总结的内容，请回复一条消息再发送指令，或在指令后加上关键词。');
          return;
        }
        const parts = vision ? await loadImages(ctx.client, images) : undefined;
        const result = await summarize(
          {
            model: ctx.ai.model(vision ? (options.visionModel ?? options.model) : options.model),
            provider,
            searchLimit: options.searchLimit,
            timeoutMs: options.timeoutMs,
            onLog: vision ? undefined : (msg) => logger.info(msg),
          },
          {
            content,
            topic: keyword ? normalizeTopic(query) : undefined,
            thought: quoted ? normalizeTopic(query) : undefined,
            images: parts,
          },
        );
        const messages = [formatSummary(result.tags, result.body), formatChain(result.stats)];
        const sources = formatSources(result.sources);
        if (sources) messages.push(sources);
        await session.reply(buildForward(session, messages));
      } catch (error) {
        // 网关错误可能含原图或签名链接，图片请求不回显原始错误。
        let detail: string;
        if (images.length && !(error instanceof ImageInputError)) {
          detail = '图片识别失败，请确认 visionModel 或默认模型支持图片输入后重试。';
        } else {
          detail = error instanceof Error ? error.message : String(error);
        }
        logger.warn(`[${command}] 总结失败`, images.length ? detail : error);
        await session.reply(`总结失败：${detail}`, { withQuote: true });
      } finally {
        try {
          await reactProcessing(session, false);
        } catch (error) {
          logger.warn(`[${command}] 取消处理中表情失败`, error);
        }
      }
    };

    ctx.router
      .rawPattern()
      .arg('reference', param.segment('reply'))
      .arg('action', param.literal(command))
      .execute((session, { reference }) => deliver(session, [], reference));

    // catchAll 保留指令后所有图文段；greedy 仅捕获当前文本段。
    ctx.router
      .rawPattern()
      .arg('reference', param.segment('reply'))
      .arg('action', param.literal(command))
      .arg('args', param.catchAll())
      .execute((session, { reference, args }) => deliver(session, args, reference));

    ctx.router
      .command(command)
      .alias(...aliases)
      .arg('args', param.catchAll())
      .execute((session, { args }) => deliver(session, args));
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
  return options.search ?? new PlaywrightProvider();
}

/** 读取被引用消息的内容；reply 段没有内容时用 get_message 补取 */
async function readQuotedMessage(
  ctx: Context,
  trigger: milky.IncomingMessage,
  reply: { message_seq: number; segments?: milky.IncomingSegment[] },
  images: milky.IncomingImageSegment[],
): Promise<string> {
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
  if (!segments) return '';

  const forward = segments.find((segment) => segment.type === 'forward');
  if (forward) {
    const { messages: nodes } = await ctx.client.get_forwarded_messages({ forward_id: forward.data.forward_id });
    const content = nodes.map((node) => `${node.sender_name}：${segmentsToText(node.segments, images)}`).join('\n');
    const extra = segmentsToText(
      segments.filter((segment) => segment !== forward),
      images,
    );
    return `[合并转发：${forward.data.title}]\n${content}${extra ? `\n${extra}` : ''}`;
  }

  return segmentsToText(segments, images);
}

export default AiSummaryPlugin;
