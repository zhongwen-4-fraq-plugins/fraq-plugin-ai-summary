# ai-summary-plugin

## State

v0.8.0 已发 npm + GitHub Release，搜索后端精简为仅 Playwright。应用运行中（pid 40112）。

## Next

- 用户在 QQ 实测 zssm 搜索与总结

## Progress

- 移除 BingProvider（fetch 版）、DuckDuckGoProvider、TavilyProvider；仅保留 PlaywrightProvider
- 移除配置项 searchProvider、tavilyApiKey；search 选项保留（可注入自定义后端）
- createProvider 简化为 options.search ?? new PlaywrightProvider()
- search.ts 从 387 行精简到 270 行；README 配置项与搜索后端节同步更新
- v0.8.0 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 40112），dist 哈希一致，websocket 已连接
- pnpm check 干净；pnpm test 25 项通过；build 成功

## Read now

- `src/search.ts`（仅 PlaywrightProvider + unwrapBingRedirect + toSourceLinks + filterReachable + createSearchTool）

## Read if

- 搜索质量问题时：`knowledge/github/bing-market-pitfall.md` 与 `knowledge/github/playwright-search-backend.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
