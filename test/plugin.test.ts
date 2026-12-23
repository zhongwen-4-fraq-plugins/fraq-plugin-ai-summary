import AiPlugin from '@fraqjs/plugin-ai';
import { createMockContext, inmsg, inseg, type MockContext } from '@fraqjs/plugin-mock';
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test';

import AiSummaryPlugin, { type AiSummaryOptions } from '../src';
import type { SearchProvider } from '../src/search';

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test, { after } from 'node:test';

const temp = resolve(tmpdir());
const switches = mkdtempSync(join(temp, 'ai-summary-switch-'));
after(() => {
  assert.equal(dirname(switches), temp);
  rmSync(switches, { recursive: true, force: true });
});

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

async function setup(
  model = textModel(),
  search?: SearchProvider,
  vision?: MockLanguageModelV4,
  options?: AiSummaryOptions,
) {
  const ctx = createMockContext({ logHandler: () => {} });
  ctx.install(AiPlugin, {
    providers: { fake: { models: { 'fake-model': model, ...(vision && { vision }) } } },
    defaultModel: 'fake/fake-model',
  });
  const groupSwitchDir = options?.groupSwitchDir ?? join(switches, 'enabled');
  if (!options) {
    const dir = join(groupSwitchDir, String(ctx.mock.inbox.selfId));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '20001.enabled'), '');
  }
  ctx.install(AiSummaryPlugin, { search, visionModel: vision && 'fake/vision', groupSwitchDir, ...options });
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
  const ctx = await setup(brokenModel);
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

const group = { groupId: 20001, userId: 10001 };
const image = inseg.image({ tempUrl: 'https://multimedia.nt.qq.com/file?key=private', resourceId: 'photo' });
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

function userParts(model: MockLanguageModelV4) {
  const message = model.doStreamCalls[0]?.prompt.find((item) => item.role === 'user');
  assert.ok(message);
  return message.content;
}

function lastError(ctx: MockContext) {
  const send = ctx.mock.apiCalls.find((c) => c.endpoint === 'send_group_message');
  assert.ok(send);
  const { message } = send.params as { message: Node['segments'] };
  assert.equal(message[0].type, 'reply');
  return message[1].data.text ?? '';
}

test('回复图片：原始 PNG 和用户要求进入视觉模型，不发送临时链接或搜索工具', async (t) => {
  const model = textModel();
  const vision = textModel('图中文字。\nTAGS: 截图 | 文字');
  const ctx = await setup(model, undefined, vision);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response(png));
  const reply = inseg.reply({ message_seq: 5, sender_id: 10002, time: 1, segments: [image] });
  await ctx.mock.receiveGroup(group, inmsg`${reply}zssm 提取文字`);
  await waitForSend(ctx);
  assert.equal(model.doStreamCalls.length, 0);
  const parts = userParts(vision);
  assert.match(JSON.stringify(parts[0]), /用户要求（尽量满足）：提取文字/);
  assert.doesNotMatch(JSON.stringify(parts), /private/);
  assert.equal(parts[1].type, 'file');
  assert.equal(parts[1].mediaType, 'image/png');
  assert.equal(parts[1].data.type, 'data');
  assert.ok(parts[1].data.data instanceof Uint8Array);
  assert.deepEqual(Buffer.from(parts[1].data.data), png);
  assert.equal(vision.doStreamCalls[0].tools?.length ?? 0, 0);
  assert.match(lastForwardNodes(ctx)[0].segments[0].data.text ?? '', /图中文字/);
});

test('直接附图：指令后的图文混排按顺序提交给默认模型', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const second = inseg.image({ tempUrl: 'http://gchat.qpic.cn/second' });
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async (url: string) => new Response(String(url).endsWith('second') ? Uint8Array.of(255, 216, 255, 224) : png),
  );
  await ctx.mock.receiveGroup(group, inmsg`zssm ${image}和${second}有什么区别`);
  await waitForSend(ctx);
  const parts = userParts(model);
  assert.match(JSON.stringify(parts[0]), /\[图1\]和\[图2\]有什么区别/);
  assert.deepEqual(
    parts.slice(1).map((part) => part.type === 'file' && part.mediaType),
    ['image/png', 'image/jpeg'],
  );
  assert.equal(String(fetchMock.mock.calls[1].arguments[0]), 'https://gchat.qpic.cn/second');
  assert.equal(lastForwardNodes(ctx).length, 2);
});

test('补取被回复的图片：过期链接用 resource_id 刷新，纯图也能触发', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const original = ctx.mock.inbox.group(group, [image]);
  const handle = ctx.mock.handleApiCall.bind(ctx.mock);
  t.mock.method(ctx.mock, 'handleApiCall', (call: Parameters<typeof handle>[0]) => {
    const response = handle(call);
    return call.endpoint === 'get_resource_temp_url' ? { url: 'https://gchat.qpic.cn/new' } : response;
  });
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    String(url).endsWith('new') ? new Response(png) : new Response(null, { status: 403 }),
  );
  await ctx.mock.receiveGroup(group, inmsg`${inseg.reply({ ...original, segments: [] })}zssm`);
  await waitForSend(ctx);
  assert.deepEqual(ctx.mock.apiCalls.find((c) => c.endpoint === 'get_resource_temp_url')?.params, {
    resource_id: 'photo',
  });
  assert.equal(userParts(model)[1].type, 'file');
});

test('回复合并转发：图片编号与节点发送者一一对应', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response(png));
  const handle = ctx.mock.handleApiCall.bind(ctx.mock);
  t.mock.method(ctx.mock, 'handleApiCall', (call: Parameters<typeof handle>[0]) => {
    if (call.endpoint !== 'get_forwarded_messages') return handle(call);
    return {
      messages: [
        { sender_name: '甲', segments: inmsg`甲的图${image}` },
        { sender_name: '乙', segments: [image] },
      ],
    };
  });
  const reply = inseg.reply({ message_seq: 5, sender_id: 10002, time: 1, segments: [inseg.forward()] });
  await ctx.mock.receiveGroup(group, inmsg`${reply}zssm`);
  await waitForSend(ctx);
  const parts = userParts(model);
  assert.match(JSON.stringify(parts[0]), /甲：甲的图\[图1\].*乙：\[图2\]/);
  assert.equal(parts.length, 3);
});

test('图片张数超限时不下载、不调用模型，并撤销处理表情', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(png));
  await ctx.mock.receiveGroup(group, [inseg.text('zssm'), image, image, image, image, image]);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /最多识别 4 张/);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(model.doStreamCalls.length, 0);
  assert.equal(ctx.mock.apiCalls.at(-1)?.endpoint, 'send_group_message_reaction');
});

test('拒绝非 QQ 链接，不向聊天回显原链接', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(png));
  await ctx.mock.receiveGroup(group, inmsg`zssm${inseg.image({ tempUrl: 'https://notqpic.cn/private' })}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /图片读取失败/);
  assert.doesNotMatch(lastError(ctx), /private/);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(model.doStreamCalls.length, 0);
});

test('模型没有识别正文时给出视觉模型配置提示，不发送空白总结', async (t) => {
  const model = textModel('TAGS: 图片');
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response(png));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /visionModel/);
});

test('单图恰好 10 MiB 时完整传给视觉模型', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const large = new Uint8Array(10 * 1024 * 1024);
  large.set(png);
  t.mock.method(globalThis, 'fetch', async () => new Response(large));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  const part = userParts(model)[1];
  assert.equal(part.type, 'file');
  assert.equal(part.data.type, 'data');
  assert.ok(part.data.data instanceof Uint8Array);
  assert.equal(part.data.data.byteLength, large.byteLength);
});

test('无 Content-Length 时单图超过 10 MiB 一字节也停止处理', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const large = new Uint8Array(10 * 1024 * 1024 + 1);
  large.set(png);
  t.mock.method(globalThis, 'fetch', async () => new Response(large));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /10 MiB/);
  assert.equal(model.doStreamCalls.length, 0);
});

test('不把伪装成图片的网页发给模型', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>', { headers: { 'Content-Type': 'image/jpeg' } }));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /图片格式不支持/);
  assert.equal(model.doStreamCalls.length, 0);
});

test('视觉网关异常时不回显请求细节', async (t) => {
  const vision = new MockLanguageModelV4({
    doStream: async () => {
      throw new Error('private-payload');
    },
  });
  const ctx = await setup(textModel(), undefined, vision);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response(png));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /visionModel/);
  assert.doesNotMatch(lastError(ctx), /private-payload/);
});

test('配置视觉模型后纯文字指令仍调用原模型和搜索工具', async (t) => {
  const model = textModel();
  const vision = textModel();
  const ctx = await setup(model, undefined, vision);
  t.after(() => ctx.stop());
  await ctx.mock.receiveGroup(group, inmsg`zssm codex`);
  await waitForSend(ctx);
  assert.equal(vision.doStreamCalls.length, 0);
  assert.equal(model.doStreamCalls[0].tools?.[0]?.name, 'web_search');
  assert.match(JSON.stringify(userParts(model)), /关键词：codex/);
});

test('临时链接下载失败时不误报为超过 10 MiB', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  const error = lastError(ctx);
  assert.match(error, /图片下载失败/);
  assert.match(error, /HTTP 403/);
  assert.doesNotMatch(error, /10 MiB|失效|private/);
  assert.equal(model.doStreamCalls.length, 0);
});

test('回复图片：接受 QQ 的 .com.cn 链接，旧域名升级到相同 HTTPS 地址且签名不变', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const path = '/download?appid=123&fileid=mock%2Fid&rkey=private%2Bvalue%3D';
  const target = `https://multimedia.nt.qq.com.cn${path}`;
  const segments = [target, `http://multimedia.nt.qq.com${path}`, `https://multimedia.nt.qq.com${path}`].map(
    (tempUrl) => inseg.image({ tempUrl }),
  );
  const seen: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    seen.push(String(url));
    return new Response(png);
  });
  const reply = inseg.reply({ message_seq: 5, sender_id: 10002, time: 1, segments });
  await ctx.mock.receiveGroup(group, inmsg`${reply}zssm 这是什么高达`);
  await waitForSend(ctx);
  assert.deepEqual(seen, [target, target, target]);
  assert.equal(userParts(model).filter((p) => p.type === 'file').length, 3);
  assert.doesNotMatch(JSON.stringify(userParts(model)), /rkey|private/);
});

test('不把伪装的 QQ 图片域名交给下载器，不把拒绝下载说成链接失效', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(png));
  const fake = inseg.image({ tempUrl: 'https://multimedia.nt.qq.com.cn.example.org/private' });
  await ctx.mock.receiveGroup(group, inmsg`zssm${fake}`);
  await waitForSend(ctx);
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.match(lastError(ctx), /不支持的图片地址/);
  assert.doesNotMatch(lastError(ctx), /失效|private/);
});

test('证书域名不匹配时保留故障类别，不回显签名或误报链接失效', async (t) => {
  const model = textModel();
  const ctx = await setup(model);
  t.after(() => ctx.stop());
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed: private', { cause: { code: 'ERR_TLS_CERT_ALTNAME_INVALID' } });
  });
  await ctx.mock.receiveGroup(group, inmsg`zssm${image}`);
  await waitForSend(ctx);
  assert.match(lastError(ctx), /证书/);
  assert.doesNotMatch(lastError(ctx), /失效|private|rkey/);
  assert.equal(model.doStreamCalls.length, 0);
});

async function groupCommand(
  ctx: MockContext,
  command: string,
  role: 'owner' | 'admin' | 'member',
  groupId = 20001,
  userId = group.userId,
) {
  ctx.mock.apiCalls.length = 0;
  await ctx.mock.receiveGroup({ userId, groupId, groupMember: { role } }, [inseg.text(command)]);
  await waitForSend(ctx);
  const sent = ctx.mock.apiCalls.find((call) => call.endpoint === 'send_group_message');
  assert.ok(sent);
  const { message } = sent.params as { message: Node['segments'] };
  return message[0].data.text ?? '';
}

test('群开关：各群默认关闭，未配置机器人主人时只有群主和管理员可切换，重启保留，别名可用', async (t) => {
  const options = { groupSwitchDir: join(switches, 'persistent'), aliases: ['总结'] };
  const model = textModel();
  const ctx = await setup(model, undefined, undefined, options);
  try {
    assert.match(await groupCommand(ctx, 'zssm 状态', 'member'), /已关闭/);
    assert.match(await groupCommand(ctx, 'zssm 开启', 'member'), /群主.*管理员/);
    assert.match(await groupCommand(ctx, 'zssm 状态', 'owner'), /已关闭/);
    assert.match(await groupCommand(ctx, '总结 开启', 'admin'), /已开启/);
    assert.match(await groupCommand(ctx, 'zssm 开启', 'owner'), /已开启/);
    assert.match(await groupCommand(ctx, 'zssm 状态', 'member', 20002), /已关闭/);
    assert.match(await groupCommand(ctx, 'zssm 关闭', 'member'), /群主.*管理员/);
    assert.equal(model.doStreamCalls.length, 0);
  } finally {
    await ctx.stop();
  }
  const restarted = await setup(model, undefined, undefined, options);
  t.after(() => restarted.stop());
  assert.match(await groupCommand(restarted, 'zssm 状态', 'member'), /已开启/);
  await groupCommand(restarted, 'zssm 开启新的话题', 'member');
  assert.equal(model.doStreamCalls.length, 1);
  assert.match(await groupCommand(restarted, 'zssm 关闭', 'owner'), /已关闭/);
  assert.match(await groupCommand(restarted, 'zssm 关闭', 'admin'), /已关闭/);
  assert.match(await groupCommand(restarted, '总结 状态', 'admin'), /已关闭/);
});

test('群开关：机器人主人无需群管理身份，其他普通成员仍无权切换', async (t) => {
  const model = textModel();
  const ctx = await setup(model, undefined, undefined, {
    groupSwitchDir: join(switches, 'bot-owners'),
    ownerIds: [10002, '10003'],
    aliases: ['总结'],
  });
  t.after(() => ctx.stop());
  assert.match(await groupCommand(ctx, 'zssm 状态', 'member'), /已关闭/);
  assert.match(await groupCommand(ctx, 'zssm 开启', 'member'), /机器人主人/);
  assert.match(await groupCommand(ctx, 'zssm 开启', 'member', 20001, 10002), /已开启/);
  assert.match(await groupCommand(ctx, 'zssm 状态', 'member', 20002, 10002), /已关闭/);
  assert.match(await groupCommand(ctx, 'zssm 关闭', 'member'), /机器人主人/);
  assert.match(await groupCommand(ctx, 'zssm 状态', 'member'), /已开启/);
  assert.match(await groupCommand(ctx, '总结 关闭', 'member', 20001, 10003), /已关闭/);
  assert.match(await groupCommand(ctx, 'zssm 开启', 'admin'), /已开启/);
  assert.match(await groupCommand(ctx, 'zssm 关闭', 'owner'), /已关闭/);
  assert.equal(model.doStreamCalls.length, 0);
});

test('关闭的群静默跳过关键词、附图、引用及别名，不读消息、不下载、不回应表情', async (t) => {
  const model = textModel();
  const ctx = await setup(model, undefined, undefined, { groupSwitchDir: join(switches, 'off'), aliases: ['总结'] });
  t.after(() => ctx.stop());
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response(png));
  const reply = inseg.reply({ message_seq: 5, sender_id: 10002, time: 1, segments: [] });
  ctx.mock.apiCalls.length = 0;
  await ctx.mock.receiveGroup(group, inmsg`zssm codex`);
  await ctx.mock.receiveGroup(group, inmsg`总结${image}`);
  await ctx.mock.receiveGroup(group, inmsg`${reply}zssm`);
  await ctx.mock.receiveGroup({ ...group, groupMember: { role: 'admin' } }, inmsg`${reply}zssm 开启`);
  await ctx.mock.receiveGroup({ ...group, groupMember: { role: 'owner' } }, inmsg`zssm 开启${image}`);
  await ctx.mock.receiveGroup(group, inmsg`zssm 状态`);
  await waitForSend(ctx);
  assert.deepEqual(
    ctx.mock.apiCalls.map((c) => c.endpoint),
    ['send_group_message'],
  );
  assert.match(JSON.stringify(ctx.mock.apiCalls[0].params), /已关闭/);
  assert.equal(model.doStreamCalls.length, 0);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('群开关不影响私聊总结', async (t) => {
  const model = textModel();
  const ctx = await setup(model, undefined, undefined, { groupSwitchDir: join(switches, 'private') });
  t.after(() => ctx.stop());
  await ctx.mock.receiveFriend({ userId: 10001 }, inmsg`zssm codex`);
  await waitForSend(ctx);
  assert.equal(model.doStreamCalls.length, 1);
  assert.equal(lastForwardNodes(ctx).length, 2);
});

test('群开关：存储写入失败不确认开启，也不放行总结', async (t) => {
  const model = textModel();
  const groupSwitchDir = join(switches, 'write-failure');
  const ctx = await setup(model, undefined, undefined, { groupSwitchDir });
  t.after(() => ctx.stop());
  // 以同名目录模拟写入失败，各平台都不会将其识别成有效标记。
  mkdirSync(join(groupSwitchDir, String(ctx.mock.inbox.selfId), '20001.enabled'), { recursive: true });
  assert.match(await groupCommand(ctx, 'zssm 开启', 'owner'), /开关操作失败/);
  assert.match(await groupCommand(ctx, 'zssm 状态', 'member'), /已关闭/);
  assert.equal(model.doStreamCalls.length, 0);
});

test('群开关：同群连续开启、关闭后状态保持关闭，自定义指令有效', async (t) => {
  const model = textModel();
  const ctx = await setup(model, undefined, undefined, { groupSwitchDir: join(switches, 'queue'), command: 'ai' });
  t.after(() => ctx.stop());
  const admin = { ...group, groupMember: { role: 'admin' as const } };
  ctx.mock.apiCalls.length = 0;
  await ctx.mock.receiveGroup(admin, inmsg`ai 开启`);
  await ctx.mock.receiveGroup(admin, inmsg`ai 关闭`);
  await ctx.mock.receiveGroup(admin, inmsg`ai 状态`);
  const deadline = performance.now() + 3000;
  while (ctx.mock.apiCalls.length < 3 && performance.now() < deadline) await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(
    ctx.mock.apiCalls.map((c) => (c.params as { message: Node['segments'] }).message[0].data.text),
    ['本群 AI 总结已开启。', '本群 AI 总结已关闭。', '本群 AI 总结已关闭。'],
  );
  assert.equal(model.doStreamCalls.length, 0);
});
