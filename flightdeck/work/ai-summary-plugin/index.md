# ai-summary-plugin

## State

v0.8.8 已发 npm + GitHub Release，应用运行中（pid 36048）。AI 思考日志按句号分句输出。

## Next

- 用户复现联网查询工具报错，从应用日志按句号粒度查看 AI 思考过程

## Progress

- reasoning-delta 日志改为缓冲：每积累到一个英文句号（.）输出一次，[AI 思考] 结束时输出缓冲区剩余
- v0.8.8 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 36048），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/summarizer.ts`（reasoningBuffer 缓冲逻辑）

## Read if

- 日志粒度需要调整时：`src/summarizer.ts` fullStream 的 reasoning-delta 分支

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
