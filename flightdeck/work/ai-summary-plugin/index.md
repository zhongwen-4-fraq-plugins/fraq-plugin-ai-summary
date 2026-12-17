# ai-summary-plugin

## State

v0.7.3 已发 npm + GitHub Release，正文为空问题修复。应用运行中（pid 33196）。

## Next

- 用户在 QQ 实测 zssm 总结正文是否恢复

## Progress

- 根因：xqapi 网关的 text-delta 分片字段为 text（非 delta），SDK result.text 聚合丢内容
- 修复：summarizer 改为从 fullStream 手动聚合，兼容 delta/text 两种字段
- 端到端验证：glm-5.3-flash + Playwright 后端，body 344 字、4 个标签、beat-web-search 工具调用
- v0.7.3 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 33196），dist 哈希一致
- pnpm test 25 项通过；check 干净

## Read now

- `src/summarizer.ts`（fullStream 聚合，138-149 行）

## Read if

- 正文为空/流式丢内容时：`knowledge/ai/openai-compat-text-delta-field.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的搜索结果我们收集不到，数据来源消息可能省略
