import { countTools, formatChain, formatSources, formatSummary } from '../src/format';

import assert from 'node:assert/strict';
import test from 'node:test';

test('formatSummary 输出标签行、分隔线和正文', () => {
  const text = formatSummary(['Ai', 'Agent', 'Codex'], '这是正文。');
  assert.equal(text, '🏷️ Ai | Agent | Codex\n\n----\n\n这是正文。');
});

test('formatSummary 没有标签时使用默认标签', () => {
  assert.equal(formatSummary([], '正文'), '🏷️ AI 总结\n\n----\n\n正文');
});

test('formatChain 按格式输出模型、工具、Tokens、耗时和追踪 id', () => {
  const text = formatChain({
    model: 'glm-5.4',
    tools: ['web_search x2'],
    inputTokens: 1200,
    outputTokens: 300,
    totalTokens: 1500,
    cachedTokens: 800,
    ttftMs: 450,
    totalMs: 3200,
    outputTokensPerSecond: 93.8,
    traceId: 'abc123',
  });
  const lines = text.split('\n');
  assert.equal(lines[0], '🤖 glm-5.4');
  assert.equal(lines[2], '🛠️ web_search x2');
  assert.equal(lines[4], '⚙️ Tokens: 输入：1200 token | 输出：300 token | 总量：1500 token | 缓存命中：800 token');
  assert.equal(lines[6], '⏳ TTFT：450ms | 总耗时：3.20s | 输出速度：93.8 token/s');
  assert.equal(lines[8], '‼️ 追踪id：abc123');
});

test('formatChain 缺失的数据显示为 -', () => {
  const text = formatChain({ model: 'm', tools: [], totalMs: 0, traceId: 't' });
  assert.match(text, /🛠️ 无/);
  assert.match(text, /输入：- token/);
  assert.match(text, /TTFT：- \| 总耗时：0ms \| 输出速度：- token\/s/);
});

test('formatSources 列出来源，没有来源时返回 undefined', () => {
  const text = formatSources([
    { name: 'example.com', url: 'https://example.com/a' },
    { name: 'example.org', url: 'https://example.org/b' },
  ]);
  assert.equal(
    text,
    '🔗 数据来源 · 2条\n\n- example.com (https://example.com/a)\n- example.org (https://example.org/b)',
  );
  assert.equal(formatSources([]), undefined);
});

test('countTools 把重复的工具名合并为 x N', () => {
  assert.deepEqual(countTools(['web_search', 'read', 'web_search', 'web_search']), ['web_search x3', 'read x1']);
});
