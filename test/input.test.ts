import type { milky } from '@fraqjs/fraq';

import { findReplySegment, normalizeTopic, segmentsToText, textAfterCommand } from '../src/input';

import assert from 'node:assert/strict';
import test from 'node:test';

test('segmentsToText 保留文本并替换非文本段', () => {
  const segments = [
    { type: 'text', data: { text: '看这个 ' } },
    {
      type: 'image',
      data: { resource_id: 'r', temp_url: 'u', width: 1, height: 1, summary: '猫', sub_type: 'normal' },
    },
    { type: 'mention', data: { user_id: 1, name: '张三' } },
  ] as unknown as milky.IncomingSegment[];
  assert.equal(segmentsToText(segments), '看这个 [图片：猫]@张三');
});

test('segmentsToText 跳过 reply 段', () => {
  const segments = [
    { type: 'reply', data: { message_seq: 1, sender_id: 2, time: 3, segments: [] } },
    { type: 'text', data: { text: 'zssm' } },
  ] as unknown as milky.IncomingSegment[];
  assert.equal(segmentsToText(segments), 'zssm');
});

test('findReplySegment 找出 reply 段', () => {
  const reply = { type: 'reply', data: { message_seq: 9, sender_id: 1, time: 1, segments: [] } };
  const segments = [{ type: 'text', data: { text: 'x' } }, reply] as unknown as milky.IncomingSegment[];
  assert.equal(findReplySegment(segments), reply);
  assert.equal(findReplySegment([]), undefined);
});

test('textAfterCommand 取出指令后的文本', () => {
  const segments = [{ type: 'text', data: { text: 'zssm codex 最新进展' } }] as milky.IncomingSegment[];
  assert.equal(textAfterCommand(segments, 'zssm'), 'codex 最新进展');
});

test('normalizeTopic 合并空白并处理空值', () => {
  assert.equal(normalizeTopic('  codex   进展  '), 'codex 进展');
  assert.equal(normalizeTopic('   '), undefined);
  assert.equal(normalizeTopic(undefined), undefined);
});
