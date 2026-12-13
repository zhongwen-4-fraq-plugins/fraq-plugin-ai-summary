# ai-summary-plugin

## State

v0.6.1 已发 npm + GitHub Release（2026-12-13）。搜索质量修复完成。

## Next

- 无；等下一个需求

## Progress

- Bing 搜索默认 mkt=en-US + ensearch=1，无结果回退 zh-CN 重查；提示词要求模型用完整词搜索
- 0.6.1 发版链路验证通过：npm success + Release success，说明范围从 release-v0.6.0 起算正确
- Release 说明实测：Bug Fixes（本次修复）+ Chores/Dependencies（上次遗留），分区排版正常
- pnpm test 25 项通过；check 干净；应用运行中（pid 13716），dist 哈希一致

## Read now

- `src/search.ts`（BingProvider 的 ensearch 与回退逻辑）

## Read if

- 搜索结果异常时：`knowledge/github/bing-market-pitfall.md`
- 多行输出/delimiter 报错时：`knowledge/github/release-notes-from-commits.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
