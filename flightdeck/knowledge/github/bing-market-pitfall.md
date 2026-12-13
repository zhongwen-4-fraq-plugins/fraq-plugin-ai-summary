# ⚠ Bing 网页搜索中文市场会污染短技术词

SUMMARY: Bing 对 mkt=zh-CN 的短技术词（如 pr、ci）会返回本地化无关结果，甚至混入百度知道；用 mkt=en-US + ensearch=1 强制国际版，无结果再回退中文。
READ WHEN: when Bing 搜索结果与查询词明显不相关、或抓取类搜索后端结果异常

---

## 现象

- `pr` 在 zh-CN 市场返回日本 PR TIMES、Wikipedia；`pull request` 返回英雄联盟讨论；`什么是 pr` 返回 0 结果。
- 同查询 `mkt=en-US&ensearch=1` 直接命中 GitHub Docs / IBM 的 pull request 页面。

## 修复（src/search.ts BingProvider）

- 默认 URL 带 `mkt=en-US&setlang=en-US&ensearch=1`。
- 解析出 0 条时，用 zh-CN 市场再查一次作为兜底。
- 提示词里加了「搜索词用完整名称，不要用缩写」的约束（system prompt 第 1 条附注）。
