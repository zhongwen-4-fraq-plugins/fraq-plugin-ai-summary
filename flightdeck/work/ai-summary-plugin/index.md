# ai-summary-plugin

## State

v0.6.0 已发布 npm + GitHub Release 成功（run 098594a，2026-12-11）。Release 工作流全链路跑通。

## Next

- 无；后续发版走 tag 触发即可

## Progress

- npm 发布：Trusted Publisher + OIDC，3 次重试 + 版本已存在即幂等成功
- Release 工作流：workflow_run 等发布成功后触发；标题为版本号；说明由 `.github/scripts/release-notes.cjs` 生成，从上一次 npm 成功的 commit 起，剥掉中括号前缀，按 emoji 表格分区，不含 flightdeck/merge；body 用 body_path 传给 action
- 0.6.0 Release 已生成（范围仅含「Release 说明改用 body_path 传递」一条，因为 0.6.0 的 npm 成功发生在上一条 commit）
- `pnpm check` 16 文件干净；`pnpm test` 25 项通过；build 22.2 kB

## Read now

- `.github/workflows/release.yml`
- `.github/scripts/release-notes.cjs`

## Read if

- 多行输出/delimiter 报错时：`knowledge/github/release-notes-from-commits.md`
- 安装或加载问题时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
