import { createSearchTool, filterReachable, toSourceLinks } from '../src/search';

import assert from 'node:assert/strict';
import test from 'node:test';

test('toSourceLinks 用搜索结果标题作为来源名，非法 URL 原样保留链接', () => {
  const links = toSourceLinks([
    { title: 'GitHub - openai/codex', url: 'https://github.com/openai/codex', snippet: '' },
    { title: '  带空格标题  ', url: 'https://example.org/page', snippet: '' },
    { title: '', url: 'https://example.net/x', snippet: '' },
  ]);
  assert.deepEqual(
    links.map(({ name, url }) => ({ name, url })),
    [
      { name: 'GitHub - openai/codex', url: 'https://github.com/openai/codex' },
      { name: '带空格标题', url: 'https://example.org/page' },
      { name: 'example.net 上的网页', url: 'https://example.net/x' },
    ],
  );
});

test('toSourceLinks 无标题时用 URL 路径生成 15 字内说明', () => {
  const links = toSourceLinks([{ title: '', url: 'https://www.baidu.com/s?wd=codex', snippet: '' }]);
  assert.equal(links[0].name.length <= 15, true, `应不超过 15 字：${links[0].name}`);
});

test('toSourceLinks 按 URL 去重', () => {
  const links = toSourceLinks([
    { title: 'A', url: 'https://a.com/1', snippet: '' },
    { title: 'B', url: 'https://a.com/1', snippet: '' },
    { title: 'C', url: 'https://a.com/2', snippet: '' },
  ]);
  assert.equal(links.length, 2);
});

test('filterReachable 剔除 404 链接', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) =>
    String(input).includes('/404')
      ? new Response('', { status: 404 })
      : new Response('', { status: 200 })) as typeof fetch;
  try {
    const results = await filterReachable([
      { title: 'x', url: 'https://a.com/404' },
      { title: 'y', url: 'https://a.com/200' },
    ]);
    assert.deepEqual(
      results.map((r) => r.url),
      ['https://a.com/200'],
    );
  } finally {
    globalThis.fetch = original;
  }
});

test('createSearchTool 拦截指向其他 AI 的搜索词', async () => {
  const calls: string[] = [];
  const tool = createSearchTool(
    {
      name: 'fake',
      search: async (query) => {
        calls.push(query);
        return [];
      },
    },
    5,
  );
  const blocked = (await tool.execute?.({ query: '帮我问 chatgpt 这个问题' }, {
    toolCallId: 't',
    abortSignal: undefined,
  } as never)) as Array<{ title: string; url: string; snippet: string }>;
  assert.equal(calls.length, 0, '被拦截的搜索词不应到达搜索后端');
  assert.equal(blocked[0].title, '搜索词无效');
  const blocked2 = (await tool.execute?.({ query: '问AI一下最新进展' }, {
    toolCallId: 't',
    abortSignal: undefined,
  } as never)) as Array<{ title: string; url: string; snippet: string }>;
  assert.equal(blocked2[0].title, '搜索词无效');
  const allowed = (await tool.execute?.({ query: 'codex openai' }, {
    toolCallId: 't',
    abortSignal: undefined,
  } as never)) as Array<{ title: string; url: string; snippet: string }>;
  assert.equal(calls.length, 1);
  assert.deepEqual(allowed, []);
});
