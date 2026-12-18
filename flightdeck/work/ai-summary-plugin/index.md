# ai-summary-plugin

## State

v0.8.1 已发 npm + GitHub Release。Release 说明组合前缀明细归类修复完成。应用运行中（pid 32004，0.7.4 版）。

## Next

- 部署 v0.8.1 到 my-fraq-app（重启即可，dist 已构建）
- 用户在 QQ 实测 zssm

## Progress

- release-notes.cjs 重写：git log 改用 %x00 前置分隔符（%b 无尾换行导致的 meta 粘连已解决）
- 组合前缀 [a/b] 从 commit body 的 [a]/[b] 明细行分别归类到对应 emoji 分区并去重
- v0.8.1 Release 说明实测：✨ New Feature / 🐛 Bug Fixes / 🔧 Chores 三分区，明细来自 commit body
- pnpm check 干净；build 成功

## Read now

- `.github/scripts/release-notes.cjs`（%x00 前置 + body 明细归类 + 去重）

## Read if

- 说明生成异常时：本地跑 `node .github/scripts/release-notes.cjs <tag>` 验证

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
