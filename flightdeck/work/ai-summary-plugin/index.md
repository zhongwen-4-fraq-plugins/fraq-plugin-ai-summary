# ai-summary-plugin

## State

v0.7.0 已发 npm + GitHub Release，并部署到 my-fraq-app（pid 47824）。新增 Playwright 搜索后端。

## Next

- 用户实测 `zssm` 搜索质量（需先在 fraq.yml 配 searchProvider: playwright）

## Progress

- 新增 PlaywrightProvider：本机 Chrome 渲染 Bing，zh-CN 优先、不相关切 en-US，跳转链接解 base64 还原真实 URL
- searchProvider 可选 bing（默认）/ playwright / duckduckgo / tavily
- v0.7.0 发版链路验证通过（npm success + Release success）；说明含 New Feature + Bug Fixes 分区
- 已部署 my-fraq-app（pid 47824），dist 哈希一致
- pnpm test 25 项通过；check 干净

## Read now

- `src/search.ts`（PlaywrightProvider、unwrapBingRedirect、looksIrrelevant）

## Read if

- Playwright 相关问题时：`knowledge/github/playwright-search-backend.md`
- Bing 市场坑时：`knowledge/github/bing-market-pitfall.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
- Playwright 后端每次搜索启动浏览器，3-6 秒开销
