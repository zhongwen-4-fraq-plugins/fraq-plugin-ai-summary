import { ai } from '@fraqjs/plugin-ai';
import type { LanguageModel, ToolSet } from 'ai';

import { countTools, type RunStats, type SourceLink } from './format';
import { createSearchTool, filterReachable, type SearchProvider, type SearchResult, toSourceLinks } from './search';

import { randomUUID } from 'node:crypto';

/** 一次总结的完整产物 */
export interface SummaryResult {
  /** 第一条消息：总结正文（不含标签行） */
  body: string;
  /** 主题标签，例如 ['Ai', 'Agent', 'Codex'] */
  tags: string[];
  /** 本次用到的数据来源 */
  sources: SourceLink[];
  /** 第二条消息所需的运行数据 */
  stats: RunStats;
}

export interface SummarizerOptions {
  model: LanguageModel;
  provider: SearchProvider;
  /** 每次搜索返回的条数 */
  searchLimit?: number;
  /** 单次生成的最长耗时（毫秒） */
  timeoutMs?: number;
}

const SYSTEM_PROMPT = [
  '你是一个信息总结助手。请根据用户提供的材料进行联网搜索并总结。',
  '要求：',
  '1. 先判断材料的主题。最多调用 2 次 web_search 工具，拿到结果后立即作答，不要反复搜索。',
  '   搜索词用完整、具体的技术或事物名称，不要用缩写或单个词（如查 pull request 不要只搜 pr）。',
  '   如果查询词是缩写或多义词，先判断用户最可能想知道的具体对象，把搜索词改写成那个对象的名称（如「pr是什么药」应搜「普瑞巴林」）。',
  '2. 独立完成任务：所有信息只来自你自己的判断和 web_search 工具的返回结果。不得在输出中要求或暗示用户去询问其他 AI、其他模型、客服或任何人，也不得生成「去问 XX」「建议咨询 XX」「我无法验证，请另行询问」之类的引导。',
  '3. 正文用简体中文，先给出一句话结论，再分点展开，总共 200 到 400 字。',
  '4. 直接输出正文，不要重复标题，不要添加“总结：”之类的前缀。',
  '   输出纯文本：不要使用任何 Markdown 格式，包括 # 标题、** 加粗、- 列表、代码块、表格等。分点用 1. 2. 3. 或 一、二、三、等纯文本编号，行首不要加任何符号标记。',
  '5. 最后一行单独输出标签，格式为：TAGS: 标签1 | 标签2 | 标签3',
  '   标签为 2 到 4 个，每个 2 到 6 个字，首字母大写的英文或中文均可。',
].join('\n');

/** 各步骤 token 用量的合计 */
interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
}

/** 读取一个 token 计数，兼容数字与 { total } 两种格式 */
function tokenCount(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && value !== null && typeof (value as { total?: unknown }).total === 'number') {
    return (value as { total: number }).total;
  }
  return 0;
}

/** 把各步骤的 usage 相加，缓存命中取各步骤之和 */
function sumUsage(steps: ReadonlyArray<{ usage: unknown }>): UsageTotals {
  const totals: UsageTotals = { inputTokens: 0, outputTokens: 0, cachedTokens: 0 };
  for (const step of steps) {
    const usage = step.usage as
      | {
          inputTokens?: unknown;
          outputTokens?: unknown;
          inputTokenDetails?: { cacheReadTokens?: unknown };
        }
      | undefined;
    if (!usage) continue;
    totals.inputTokens += tokenCount(usage.inputTokens);
    totals.outputTokens += tokenCount(usage.outputTokens);
    // 缓存命中：优先读 inputTokens.cacheRead，其次读 inputTokenDetails.cacheReadTokens
    totals.cachedTokens +=
      tokenCount((usage.inputTokens as { cacheRead?: unknown } | undefined)?.cacheRead) ||
      tokenCount(usage.inputTokenDetails?.cacheReadTokens);
  }
  return totals;
}
/** 把模型输出拆成正文与标签 */
export function splitBodyAndTags(text: string): { body: string; tags: string[] } {
  const match = /^TAGS[:：]\s*(.+)$/m.exec(text);
  if (!match) return { body: text.trim(), tags: [] };
  const tags = match[1]
    .split(/[|｜,，]/)
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
  const body = (text.slice(0, match.index) + text.slice(match.index + match[0].length)).trim();
  return { body, tags };
}

/** 执行一次「搜索 + 总结」 */
export async function summarize(
  options: SummarizerOptions,
  input: { content: string; topic?: string; thought?: string },
): Promise<SummaryResult> {
  const searchLimit = options.searchLimit ?? 5;
  // 最多允许两次搜索，避免模型反复检索耗尽步数而没有输出
  let searchesLeft = 2;
  const searchTool = createSearchTool(options.provider, searchLimit);
  const tools: ToolSet = {
    web_search: {
      ...searchTool,
      execute: async (input, context) => {
        if (searchesLeft <= 0) return [];
        searchesLeft -= 1;
        return searchTool.execute?.(input, context);
      },
    },
  };
  const traceId = randomUUID().replace(/-/g, '').slice(0, 16);
  const startedAt = performance.now();
  const toolCalls: string[] = [];
  const seenUrls = new Map<string, SearchResult>();

  let question = input.topic ? `主题：${input.topic}` : '请总结以下内容';
  if (input.thought) {
    question += `\n\n用户要求（尽量满足）：${input.thought}`;
  }
  question += `\n\n材料：\n${input.content}`;

  const result = ai.streamText({
    model: options.model,
    system: SYSTEM_PROMPT,
    prompt: question,
    tools,
    stopWhen: ai.stepCountIs(3),
    timeout: options.timeoutMs ?? { totalMs: 300_000 },
    onStepFinish: (event) => {
      for (const call of event.content) {
        if (call.type === 'tool-call') toolCalls.push(call.toolName);
      }
      for (const toolResult of event.content) {
        if (toolResult.type === 'tool-result') collectResults(toolResult.output, seenUrls);
      }
    },
  });

  // xqapi 等 openai-compatible 网关的 text-delta 分片字段为 text 而非 delta，
  // SDK 的 result.text 聚合会丢内容；改为从 fullStream 手动聚合，两种字段都兼容
  let text = '';
  for await (const part of result.fullStream) {
    if (part.type === 'text-delta') {
      const chunk = (part as { delta?: string; text?: string }).delta ?? (part as { text?: string }).text ?? '';
      text += chunk;
    }
  }
  const response = await result.response;
  const steps = await result.steps;
  const totalMs = performance.now() - startedAt;

  const usage = sumUsage(steps);
  const ttftMs = steps[0]?.performance.timeToFirstOutputMs;
  const outputTps = steps.at(-1)?.performance.outputTokensPerSecond;

  const { body, tags } = splitBodyAndTags(text);
  const aliveResults = await filterReachable([...seenUrls.values()]);
  const sources = toSourceLinks(aliveResults);

  return {
    body,
    tags,
    sources,
    stats: {
      model: response.modelId,
      tools: countTools(toolCalls),
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.inputTokens + usage.outputTokens,
      cachedTokens: usage.cachedTokens,
      ttftMs,
      totalMs,
      outputTokensPerSecond: outputTps,
      traceId,
    },
  };
}

/** 从工具返回值里收集搜索结果 */
function collectResults(output: unknown, into: Map<string, SearchResult>): void {
  if (!Array.isArray(output)) return;
  for (const item of output) {
    if (typeof item !== 'object' || item === null) continue;
    const { title, url, snippet } = item as Record<string, unknown>;
    if (typeof url !== 'string') continue;
    into.set(url, { title: String(title ?? ''), url, snippet: String(snippet ?? '') });
  }
}
