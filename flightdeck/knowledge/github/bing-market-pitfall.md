# ⚠ Bing 网页搜索中文市场会污染短技术词

SUMMARY: Bing 对 mkt=zh-CN 的短技术词（如 pr、ci）会返回本地化无关结果；最稳方案是 Playwright 双市场合并（zh-CN + en-US 各一次去重），或 fetch mkt=en-US ensearch=1。
READ WHEN: when Bing 搜索结果与查询词明显不相关、或抓取类搜索后端结果异常

---

## 现象与根因

- `pr是什么药` 在 zh-CN 市场 50% 概率返回 Premiere 剪辑教程，50% 概率返回普瑞巴林（正确）——Bing 服务端 A/B。
- `pull request` 在 Playwright zh-CN 下偶发返回小红书/QQ邮箱/日本歌词——无 cookie 或 cookie 历史被个性化。
- `mkt=zh-CN&setlang=zh-CN` 参数本身会让 Bing 把 PR 判定为 Premiere；不带这些参数用 form=QBLH 则正常。
- persistent profile 里连续搜同词，Bing 会按历史个性化，第二次搜索结果被第一次污染。

## 最终方案（src/search.ts PlaywrightProvider）

1. 每次搜索随机新 userDataDir（避免 profile 个性化污染）。
2. URL 用 `form=QBLH`（真实浏览器行为）。
3. **双市场合并**：zh-CN 和 en-US 各搜一次，按 URL 去重后取 limit 条。
4. 等 rdr=1 重定向落地后再提取（Bing 首次访问会 302）。
5. `unwrapBingRedirect` 解析 `/ck/a?...&u=a1<base64url>` 为真实 URL。

## 为什么 Playwright 而不是 fetch

- Node fetch 走系统 DNS，间歇性 ConnectTimeout（198.18.x.x 假 IP）。
- Playwright 走 Chrome 网络栈，稳定可达。
- Bing 对 headless Chrome 的反爬：需持久化 context + `form=QBLH` + 等 rdr 重定向。
