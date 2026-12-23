# Git 标签创建与远端 Release 标签

SUMMARY: 本地新建标签只接受小写 v 和三段数字；fetch、pull 等远端同步不限制标签名。
READ WHEN: before 修改标签创建规则、发布版本或排查拉取标签时的事务中止

---

- 通过 `git config core.hooksPath .githooks` 启用项目钩子。`reference-transaction` 在 `prepared` 阶段检查 `refs/tags/` 下的新标签，按 `^v[0-9]+\.[0-9]+\.[0-9]+$` 匹配。
- 新值全零表示删除。旧值全零也可能是无条件更新，拒绝前用 `git show-ref --verify --quiet` 确认标签尚不存在。本地批量创建时，一个非法标签就会中止整个事务。
- 直接 `git fetch` 时 `GIT_REFLOG_ACTION` 和 `GIT_TRACE2_PARENT_NAME` 可能都为空，需进一步判断上级 Git 子命令。Git for Windows 的 `$PPID` 可能为 1，改用 PowerShell 查询启动钩子的 Git 进程。无法确认来源时继续校验。
- 不按 `release-v…` 名称放行，也不读取可能残留的 `FETCH_HEAD`。`test/tag-hook.test.ts` 用独立仓库验证拉取、删除后手建同名标签、`--no-write-fetch-head` 和 `pull`。
