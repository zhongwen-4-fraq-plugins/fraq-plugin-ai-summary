# ai-summary-plugin

## State

v0.8.4 已发 npm + GitHub Release，应用运行中（pid 21392）。缩写词查询改写搜索提示词修复完成。

## Next

- 用户在 QQ 实测 zssm pr是什么药，确认来源是普瑞巴林相关

## Progress

- 提示词新增：查询词是缩写/多义词时，模型先判断用户最可能想知道的具体对象，把搜索词改写为该对象名称（如 pr是什么药 → 普瑞巴林）
- 端到端验证：web_search x2，9 条来源全部为普瑞巴林相关，正文包含普瑞巴林要点，标签含「普瑞巴林」
- v0.8.4 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 21392），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/summarizer.ts`（SYSTEM_PROMPT 第 1 条附注的改写规则）

## Read if

- 搜索质量问题时：`knowledge/github/bing-homepage-search.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
