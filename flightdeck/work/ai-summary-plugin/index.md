# ai-summary-plugin

## State

v0.7.1 已发 npm + GitHub Release，Playwright 双市场搜索修复完成。应用运行中（pid 16164）。

## Next

- 用户在 QQ 实测 zssm 搜索质量（需确认 fraq.yml 的 searchProvider 配置）

## Progress

- Playwright 搜索最终方案：随机 profile + 双市场合并（zh-CN + en-US 去重）+ rdr 重定向等待 + 跳转链接解析
- v0.7.1 发版链路验证通过（npm success + Release success，说明从上一次 Release 起算正确）
- pnpm test 25 项通过；check 干净；build 23kB
- 应用运行中（pid 16164），dist 哈希一致

## Read now

- `src/search.ts`（PlaywrightProvider 双市场合并 + unwrapBingRedirect + looksIrrelevant）

## Read if

- Bing 市场坑时：`knowledge/github/bing-market-pitfall.md`
- Playwright 相关问题时：`knowledge/github/playwright-search-backend.md`

## Open questions

- `pr是什么药` 这类歧义词即使双市场合并也可能全返回 Premiere（Bing A/B 的 zh-CN 侧）——AI 模型可以自行判断含义
