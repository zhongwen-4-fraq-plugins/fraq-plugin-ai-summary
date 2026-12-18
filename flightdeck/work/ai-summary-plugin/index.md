# ai-summary-plugin

## State

v0.8.5 已发 npm + GitHub Release，应用运行中（pid 34936）。纯文本输出修复完成。

## Next

- 用户在 QQ 实测 zssm，确认正文无 Markdown

## Progress

- 提示词新增纯文本要求：禁用 # 标题、** 加粗、- 列表、代码块、表格；分点用纯文本编号
- 端到端验证：正文无 Markdown（正则检测通过），普瑞巴林内容完整，标签 4 个
- v0.8.5 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 34936），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/summarizer.ts`（SYSTEM_PROMPT 第 4 条附注）

## Read if

- 无

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
