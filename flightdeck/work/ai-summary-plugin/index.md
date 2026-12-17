# ai-summary-plugin

## State

v0.7.4 已发 npm + GitHub Release，超时问题修复。应用运行中（pid 32004）。

## Next

- 用户在 QQ 实测 zssm 总结正文

## Progress

- 根因：totalMs 90s 覆盖工具执行阶段，Playwright 双市场搜索 20-100s 被中断
- 修复：默认 timeout 提到 300s（timeoutMs 可配置覆盖）
- 端到端验证：93 秒完成，body 435 字、3 个标签、10 条来源、web_search x4
- v0.7.4 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 32004），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/summarizer.ts`（timeout 默认值 127 行）

## Read if

- 正文为空时：`knowledge/ai/summarize-timeout-vs-playwright.md` 与 `knowledge/ai/openai-compat-text-delta-field.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
