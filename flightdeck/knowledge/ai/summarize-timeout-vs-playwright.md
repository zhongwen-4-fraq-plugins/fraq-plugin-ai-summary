# ⚠ summarize 的 totalMs 超时会中断 Playwright 搜索

SUMMARY: streamText 的 timeout totalMs 是整个生成周期（含工具执行）的 AbortSignal；Playwright 双市场搜索需 20-100 秒，totalMs 90 秒会在搜索阶段就中断，导致正文为空。默认已提到 300 秒。
READ WHEN: when AI 总结正文为空但工具调用正常、或调整搜索后端/超时配置

---

## 现象

- 合并转发正文空白，但工具链显示搜索调用正常（如 beat-web-search x3/x5）。
- 诊断发现 APICallError: Failed to process successful response，cause 是 terminated（AbortSignal 中断）。

## 根因链

1. `timeout: { totalMs: 90_000 }` 覆盖 streamText 整个生命周期。
2. 该 AbortSignal 传给 web_search 工具的 abortSignal。
3. PlaywrightProvider 收到 abort → context.close()，双市场搜索（启动浏览器 × 2 + 渲染）经常超 90 秒。
4. 工具中断 → 模型流断开 → text 为空。

## 已知叠加因素

- xqapi 网关的 text-delta 分片字段是 text 不是 delta，result.text 聚合丢失内容（另一条 knowledge 记录）。

## 修复

- summarizer 默认 timeout 提到 300_000ms；部署方可用 timeoutMs 配置覆盖。
