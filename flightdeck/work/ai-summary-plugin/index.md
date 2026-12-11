# ai-summary-plugin

## State

已发布到 my-fraq-app 并运行（pid 25828，2026-12-11）。最新：失败回复带引用。

## Next

- 真实 QQ 验证：/zssm 正常流程、失败流程（引用回复）、/续标识 出现与取消

## Progress

- 触发后加「/续标识」（face 424）回应，结束（含失败）后取消；仅群聊
- 总结失败时以 withQuote 引用触发消息回复「总结失败：<原因>」
- pnpm test 19 项通过（含失败引用回复断言）；biome / tsc 干净；build 成功
- 已重启 my-fraq-app（pid 25828），插件加载与 websocket 连接正常
- 安装副本 dist 哈希与源码一致

## Read now

- `src/index.ts`（deliver 的 catch/finally、reactProcessing）

## Read if

- 安装或加载问题时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
