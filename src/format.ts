/** 一条数据来源：网站名 + 链接 */
export interface SourceLink {
  name: string;
  url: string;
}

/** 第二条消息（工具调用链）所需的运行数据 */
export interface RunStats {
  model: string;
  tools: string[];
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  cachedTokens?: number;
  ttftMs?: number;
  totalMs: number;
  outputTokensPerSecond?: number;
  traceId: string;
}

function n(value: number | undefined): string {
  return value === undefined || Number.isNaN(value) ? '-' : String(value);
}

function ms(value: number | undefined): string {
  if (value === undefined || value < 0 || Number.isNaN(value)) return '-';
  if (value < 1000) return `${Math.round(value)}ms`;
  return `${(value / 1000).toFixed(2)}s`;
}

/** 第一条消息：标签行 + 分隔线 + 正文 */
export function formatSummary(tags: string[], body: string): string {
  const line = tags.length > 0 ? `🏷️ ${tags.join(' | ')}` : '🏷️ AI 总结';
  return `${line}\n\n----\n\n${body.trim()}`;
}

/** 第二条消息：模型、工具、Tokens、耗时、追踪 id */
export function formatChain(stats: RunStats): string {
  const toolLine = stats.tools.length > 0 ? `🛠️ ${stats.tools.join(' | ')}` : '🛠️ 无';
  const tokens = [
    `输入：${n(stats.inputTokens)} token`,
    `输出：${n(stats.outputTokens)} token`,
    `总量：${n(stats.totalTokens)} token`,
    `缓存命中：${n(stats.cachedTokens)} token`,
  ];
  const timing = [
    `TTFT：${ms(stats.ttftMs)}`,
    `总耗时：${ms(stats.totalMs)}`,
    `输出速度：${stats.outputTokensPerSecond !== undefined && !Number.isNaN(stats.outputTokensPerSecond) ? stats.outputTokensPerSecond.toFixed(2) : '-'} token/s`,
  ];
  return [
    `🤖 ${stats.model}`,
    '',
    toolLine,
    '',
    `⚙️ Tokens: ${tokens.join(' | ')}`,
    '',
    `⏳ ${timing.join(' | ')}`,
    '',
    `‼️ 追踪id：${stats.traceId}`,
  ].join('\n');
}

/** 第三条消息：数据来源列表；没有来源时返回 undefined */
export function formatSources(sources: SourceLink[]): string | undefined {
  if (sources.length === 0) return undefined;
  const entries = sources.map(({ name, url }) => `- ${name}\n${url}`);
  return [`🔗 数据来源 · ${sources.length}条`, '', entries.join('\n\n')].join('\n');
}

/** 把工具调用次数合并成「工具名 x N」 */
export function countTools(names: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => `${name} x${count}`);
}
