# ai-summary-plugin

## State

v0.8.3 已发 npm + GitHub Release，搜索改用首页搜索框提交。应用运行中（pid 25588）。

## Next

- 用户在 QQ 实测 zssm 搜索质量

## Progress

- 根因：直接 GET Bing 搜索 URL 会被 mkt 参数干扰；首页搜索框提交则 100% 正确
- PlaywrightProvider 改为：cn.bing.com 首页 → #sb_form_q 输入 → Enter → 等渲染 → 提取
- 双市场合并逻辑、looksIrrelevant 已移除（不再需要）
- 实测：pr是什么药 → 普瑞巴林 ✅；pull request → Pull Request 教程 ✅；codex → OpenAI Codex ✅
- v0.8.3 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 25588），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/search.ts`（PlaywrightProvider.search 的首页提交逻辑）

## Read if

- 搜索结果问题时：`knowledge/github/bing-homepage-search.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
