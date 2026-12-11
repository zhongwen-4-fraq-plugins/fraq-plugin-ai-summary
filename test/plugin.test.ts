import AiPlugin from '@fraqjs/plugin-ai';
import { createMockContext, inmsg, inseg, type MockContext } from '@fraqjs/plugin-mock';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';

import AiSummaryPlugin from '../src';
import type { SearchProvider } from '../src/search';

import assert from 'node:assert/strict';
import test from 'node:test';

type Node = { segments: Array<{ type: string; data: { text?: string } }> };
type ModelStream = Awaited<ReturnType<MockLanguageModelV4['doStream']>>;
type StreamPart = NonNullable<ModelStream>['stream'] extends ReadableStream<infer P> ? P : never;

/** 测试夹具用的流分片：字段比 SDK 类型宽松，交给 streamOf 统一收敛 */
function part(chunk: Record<string, unknown>): StreamPart {
  return chunk as StreamPart;
}

const USAGE_FINISH = {
  inputTokens: { total: 1200, noCache: 400, cacheRead: 800, cacheWrite: 0 },
  outputTokens: { total: 300, text: 300, reasoning: 0 },
};

/** 把一段流分片包装成假模型的 doStream 返回值 */
function streamOf(chunks: StreamPart[]): ModelStream {
  return {
    stream: simulateReadableStream<StreamPart>({ chunkDelayInMs: 0, initialDelayInMs: 0, chunks }),
  };
}

/** 只输出固定文本的假模型 */
function textModel(text = '结论。\nTAGS: Ai | Agent') {
  return new MockLanguageModelV4({
    provider: 'fake',
    modelId: 'fake-model',
    doStream: async () =>
      streamOf([
        part({ type: 'stream-start', warnings: [] }),
        part({ type: 'text-start', id: 't1' }),
        part({ type: 'text-delta', id: 't1', delta: text }),
        part({ type: 'text-end', id: 't1' }),
        part({ type: 'finish', finishReason: 'stop', usage: USAGE_FINISH }),
      ]),
  });
}

async function setup(model = textModel(), search?: SearchProvider) {
  const ctx = createMockContext({ logHandler: () => {} });
  ctx.install(AiPlugin, {
    providers: { fake: { models: { 'fake-model': model } } },
    defaultModel: 'fake/fake-model',
  });
  ctx.install(AiSummaryPlugin, { search });
  await ctx.start();
  return ctx;
}

/** 等待插件发出消息：框架分发事件时不等待异步处理器，所以轮询到有发送记录为止 */
async function waitForSend(ctx: MockContext, timeoutMs = 3000): Promise<void> {
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    if (ctx.mock.apiCalls.some((c) => c.endpoint === 'send_group_message' || c.endpoint === 'send_private_message'))
      return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail('插件没有在限定时间内发出消息');
}

/** 取出最后一次发送的合并转发节点 */
function lastForwardNodes(ctx: MockContext): Node[] {
  const call = [...ctx.mock.apiCalls]
    .reverse()
    .find((c) => c.endpoint === 'send_group_message' || c.endpoint === 'send_private_message');
  assert.ok(call, '应至少发送一条消息');
  const message = (call.params as { message: Array<Record<string, unknown>> }).message;
  assert.equal(message[0]?.type, 'forward', '应发送合并转发');
  return (message[0].data as { messages: Node[] }).messages;
}

test('参数触发：zssm codex 发送两条消息的合并转发', async () => {
  const ctx = await setup();
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, inmsg`zssm codex`);
  await waitForSend(ctx);
  const nodes = lastForwardNodes(ctx);
  assert.equal(nodes.length, 2);
  assert.equal(nodes[0].segments[0].data.text, '🏷️ Ai | Agent\n\n----\n\n结论。');
  const chain = nodes[1].segments[0].data.text ?? '';
  assert.match(chain, /^🤖 fake-model\n/);
  assert.match(chain, /⚙️ Tokens: 输入：1200 token \| 输出：300 token \| 总量：1500 token \| 缓存命中：800 token/);
  assert.match(chain, /‼️ 追踪id：[0-9a-f]{16}/);
  await ctx.stop();
});

test('回复触发：回复一条消息并发送 zssm', async () => {
  const ctx = await setup();
  const quoted = { message_seq: 5, sender_id: 10002, time: 1, segments: inmsg`这是被引用的内容` };
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, [inseg.reply(quoted), ...inmsg`zssm`]);
  await waitForSend(ctx);
  const nodes = lastForwardNodes(ctx);
  assert.equal(nodes.length, 2);
  assert.equal(nodes[0].segments[0].data.text, '🏷️ Ai | Agent\n\n----\n\n结论。');
  await ctx.stop();
});

test('模型没有调用搜索时只发送两条消息', async () => {
  const ctx = await setup();
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, inmsg`zssm codex`);
  await waitForSend(ctx);
  assert.equal(lastForwardNodes(ctx).length, 2);
  await ctx.stop();
});

test('触发时先加 /续标识 表情回应，结束后取消', async () => {
  const ctx = await setup();
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, inmsg`zssm codex`);
  await waitForSend(ctx);
  const endpoints = ctx.mock.apiCalls.map((c) => c.endpoint);
  const reactionCalls = ctx.mock.apiCalls.filter((c) => c.endpoint === 'send_group_message_reaction');
  assert.ok(reactionCalls.length >= 2, `应有一对表情回应调用，实际 ${reactionCalls.length}`);
  assert.deepEqual(
    reactionCalls.map((c) => (c.params as { is_add: boolean; reaction: string; reaction_type: string }).is_add),
    [true, false],
  );
  for (const call of reactionCalls) {
    const params = call.params as { group_id: number; message_seq: number; reaction: string; reaction_type: string };
    assert.equal(params.group_id, 20001);
    assert.equal(params.reaction, '424');
    assert.equal(params.reaction_type, 'face');
    assert.equal(params.message_seq, 1);
  }
  assert.ok(endpoints.indexOf('send_group_message_reaction') < endpoints.indexOf('send_group_message'));
  assert.ok(endpoints.lastIndexOf('send_group_message_reaction') > endpoints.indexOf('send_group_message'));
  await ctx.stop();
});

test('总结失败时以引用方式回复失败信息', async () => {
  const brokenModel = {
    specificationVersion: 'v4' as const,
    provider: 'fake',
    modelId: 'broken-model',
    async doStream() {
      throw new Error('provider exploded');
    },
  } as never;
  const ctx = createMockContext({ logHandler: () => {} });
  ctx.install(AiPlugin, {
    providers: { fake: { models: { 'broken-model': brokenModel } } },
    defaultModel: 'fake/broken-model',
  });
  ctx.install(AiSummaryPlugin);
  await ctx.start();
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, inmsg`zssm codex`);
  await waitForSend(ctx);
  const call = [...ctx.mock.apiCalls].reverse().find((c) => c.endpoint === 'send_group_message');
  assert.ok(call, '应发送失败提示');
  const message = (call.params as { message: Array<{ type: string; data: { text?: string } }> }).message;
  assert.equal(message[0].type, 'reply', '失败回复应带引用段');
  assert.equal((message[0].data as { message_seq: number }).message_seq, 1);
  assert.equal(message[1].type, 'text');
  assert.match(message[1].data.text ?? '', /^总结失败：/);
  await ctx.stop();
});

test('回复触发支持用户想法：想法进入模型提示词', async () => {
  const model = textModel();
  const ctx = await setup(model);
  const quoted = { message_seq: 5, sender_id: 10002, time: 1, segments: inmsg`这是被引用的内容` };
  await ctx.mock.receiveGroup({ groupId: 20001, userId: 10001 }, [inseg.reply(quoted), ...inmsg`zssm 重点讲性能`]);
  await waitForSend(ctx);
  const call = model.doStreamCalls[0];
  assert.ok(call, '模型应被调用');
  assert.ok(JSON.stringify(call).includes('用户要求（尽量满足）：重点讲性能'), '提示词应包含用户的想法');
  await ctx.stop();
});
