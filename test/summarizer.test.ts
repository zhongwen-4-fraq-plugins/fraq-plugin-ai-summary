import { splitBodyAndTags } from '../src/summarizer';

import assert from 'node:assert/strict';
import test from 'node:test';

test('splitBodyAndTags 拆出最后一行的标签', () => {
  const { body, tags } = splitBodyAndTags('结论一句话。\n\n- 要点一\n- 要点二\n\nTAGS: Ai | Agent | Codex');
  assert.equal(body, '结论一句话。\n\n- 要点一\n- 要点二');
  assert.deepEqual(tags, ['Ai', 'Agent', 'Codex']);
});

test('splitBodyAndTags 没有 TAGS 行时标签为空', () => {
  const { body, tags } = splitBodyAndTags('只有正文');
  assert.equal(body, '只有正文');
  assert.deepEqual(tags, []);
});

test('splitBodyAndTags 兼容中文分隔符', () => {
  const { tags } = splitBodyAndTags('正文\nTAGS：工具｜AI');
  assert.deepEqual(tags, ['工具', 'AI']);
});
