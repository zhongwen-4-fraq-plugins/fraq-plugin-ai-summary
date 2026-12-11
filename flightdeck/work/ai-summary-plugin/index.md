# ai-summary-plugin

## State

Release 工作流范围改为「从上一次 Release 取 commit」，已推送 main（3c4798e，2026-12-11），待下次发版验证。

## Next

- 下次发版时观察 Release 说明范围是否从 release-vX.Y.Z 起算

## Progress

- npm 发布：Trusted Publisher + OIDC，3 次重试 + 版本已存在即幂等成功
- Release：workflow_run 等发布成功后触发；标题为版本号；说明由 .github/scripts/release-notes.cjs 生成；body 用 body_path 传递
- 说明范围改为通过 releases API 取最近非 draft 的 tag 名（原为 npm 成功 run 的 head_sha）；本地无该 tag 时回退首 commit
- 0.6.0 已发 npm + GitHub Release；pnpm check 干净；pnpm test 25 项通过

## Read now

- `.github/workflows/release.yml`（base 步骤的 releases API 查询）
- `.github/scripts/release-notes.cjs`

## Read if

- 多行输出/delimiter 报错时：`knowledge/github/release-notes-from-commits.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
