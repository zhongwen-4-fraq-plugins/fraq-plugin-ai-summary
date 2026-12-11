# ai-summary-plugin

## State

v2026121105 已发布到 my-fraq-app 并运行（pid 51640，2026-12-11）。来源格式改版完成。

## Next

- 真实 QQ 验证来源消息：标题行 + 链接行布局、无标题兜底、404 链接被剔除

## Progress

- 触发后加「/续标识」（face 424）回应，结束（含失败）后取消；仅群聊
- 总结失败时以 withQuote 引用触发消息回复
- 数据来源改版：每条来源为「标题行 + 链接行」两行；无标题时用 15 字内 URL 描述兜底；发送前 HEAD/GET 检查剔除 404/410/不可达链接（超时 6 秒）
- pnpm test 23 项通过（含 httpbin 真实 404 剔除断言）；biome / tsc 干净；build 成功
- 已重启 my-fraq-app（pid 51640），安装副本 dist 哈希与源码一致

## Read now

- `src/search.ts`（fallbackTitle、toSourceLinks、filterReachable、isReachable）
- `src/format.ts`（formatSources 新布局）

## Read if

- 链接检查误杀慢站点时：`isReachable` 的 6 秒超时与 405 降级 GET 逻辑
- 安装或加载问题时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 链接可用性检查对响应慢的站点（>6 秒）会被误判为不可达，观察真实效果再决定是否放宽
