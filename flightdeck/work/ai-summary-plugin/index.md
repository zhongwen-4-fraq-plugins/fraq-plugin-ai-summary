# ai-summary-plugin

## State

v0.1.0 已发布到 my-fraq-app 并运行（pid 50404，2026-12-11）。回复触发支持用户想法。

## Next

- 真实 QQ 验证：回复消息 + `/zssm 想法`（想法侧重总结）、纯 `/zssm`、参数触发 `/zssm 关键词`

## Progress

- 回复触发拆成两条 rawPattern：`[reply] zssm`（原样）与 `[reply] zssm 想法`（greedy 收尾）
- 想法经 normalizeTopic 清洗后作为 thought 传入 summarize，拼入提示词「用户要求（尽量满足）：…」
- 材料统一经「材料：\n正文」段落提供给模型；参数触发的 topic 仍为主题行
- pnpm test 25 项通过（新增想法进入提示词断言）；filterReachable 网络断言改为 stub fetch，不再依赖外网
- biome / tsc 干净；build 成功；已重启 my-fraq-app（pid 50404），dist 哈希一致

## Read now

- `src/index.ts`（两条 rawPattern 路由 + deliver 的 thought 参数）
- `src/summarizer.ts`（question 的 thought 拼接，114-118 行）

## Read if

- greedy 不跨消息段导致想法被截断时：改用 param.catchAll() 并用 segmentsToText 还原
- 安装或加载问题时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
