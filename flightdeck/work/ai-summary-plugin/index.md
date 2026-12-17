# ai-summary-plugin

## State

v0.7.2 已发 npm + GitHub Release。Playwright 后端跨平台兼容完成。

## Next

- 无；等下一个需求

## Progress

- defaultChromePath 按平台探测：win32（Program Files + LOCALAPPDATA）、darwin（/Applications/Google Chrome.app）、linux（/usr/bin/google-chrome | chromium | chromium-browser）
- 找不到 Chrome 时返回 undefined，Playwright 用自带 Chromium（需 npx playwright install chromium）
- v0.7.2 发版链路验证通过（npm success + Release success）
- pnpm test 25 项通过；check 干净；build 成功
- 双市场合并搜索保持不变

## Read now

- `src/search.ts`（defaultChromePath 函数）

## Read if

- Playwright 相关问题时：`knowledge/github/playwright-search-backend.md`
- Bing 市场坑时：`knowledge/github/bing-market-pitfall.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
