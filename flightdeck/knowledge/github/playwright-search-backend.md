# Playwright 无头浏览器搜索后端

SUMMARY: searchProvider=playwright 时用 playwright-core 驱动本机 Chrome 渲染 Bing；先 zh-CN 后 en-US，不相关结果自动切换；适合 fetch 被拦或市场污染的场景。
READ WHEN: when 需要更可靠的搜索结果、fetch 搜索被反爬拦截、或配置搜索后端

---

## 实现要点

- 依赖 `playwright-core`（devDependency，不下载浏览器），通过 `executablePath` 指向本机 Chrome：`C:/Program Files/Google/Chrome/Application/chrome.exe`。
- `page.evaluate` 里访问 `document`/`HTMLAnchorElement` 需要 tsconfig `lib` 加 `DOM`（已加）；运行时在浏览器上下文执行，Node 侧不受影响。
- 每次搜索启动新浏览器实例，3-6 秒；`abortSignal` 触发时关闭浏览器。
- Bing 结果链接是 `/ck/a?...&u=a1<base64url>` 跳转，`unwrapBingRedirect` 解 base64 还原真实 URL。

## 市场策略

- 先 `mkt=zh-CN`（中文词命中率高，如「pr是什么药」能到 Premiere 相关结果）。
- `looksIrrelevant`：查询词切分出的词元（≥2 字符）都不在结果标题里时视为不相关，切 en-US 重查；en-US 有结果则用 en-US。
- 英文词（pull request）在 zh-CN 也可能命中（Bing 自身会判语种），一旦命中就不切换。

## 局限

- 单次 3-6 秒，比 fetch 慢一个数量级。
- `pr是什么药` 这类歧义词依然可能搜到 Premiere——词义歧义是搜索引擎的限制，不是后端问题。
