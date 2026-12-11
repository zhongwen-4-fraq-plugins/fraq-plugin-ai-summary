import { filterReachable, toSourceLinks } from '../src/search';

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
  const seen = new Set<string>();
  const results = await filterReachable([
    { url: 'https://httpbin.org/status/404', title: 'x' },
    { url: 'https://httpbin.org/status/200', title: 'y' },
  ]);
  for (const item of results) seen.add(item.url);
  assert.equal(seen.has('https://httpbin.org/status/404'), false);
  assert.equal(seen.has('https://httpbin.org/status/200'), true);
});
