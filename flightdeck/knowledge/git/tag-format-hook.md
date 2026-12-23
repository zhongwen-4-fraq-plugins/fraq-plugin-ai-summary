# Git 标签创建与远端 Release 标签

SUMMARY: 新建标签只接受小写 v 和三段数字。拉取远端 release-v… 也会触发校验，只同步分支时使用 git pull --no-tags。
READ WHEN: before 修改标签创建规则、发布版本或排查拉取标签时的事务中止

---

- 通过 `git config core.hooksPath .githooks` 启用项目钩子。`reference-transaction` 在 `prepared` 阶段检查 `refs/tags/` 下的新标签，按 `^v[0-9]+\.[0-9]+\.[0-9]+$` 匹配。
- 新值全零表示删除。旧值全零也可能是无条件更新，拒绝前用 `git show-ref --verify --quiet` 确认标签尚不存在。批量操作中一个非法标签就会中止整个事务。
- GitHub Release 使用 `release-v…`，与本地发版标签不同。不要把它加入本地格式白名单。用独立仓库验证轻量标签、附注标签、删除和拉取，不在项目中创建测试标签。
