# Briefing — fraq-plugin-the-sims

## Conventions

提交约定：每次代码改动都必须提交一次。提交标题格式为 `[前缀] 简短的代码改动总结`，标题末尾不加句号。前缀取自下表，按改动性质选择一个。

| 前缀 | 含义 | 使用场景 |
| --- | --- | --- |
| feat | 新功能 | 新增一个特性、接口、页面 |
| fix | 修复 Bug | 修复线上或开发中的问题 |
| docs | 文档 | 只改动文档、注释、README |
| style | 格式 | 空格、分号、缩进等，不影响代码逻辑 |
| refactor | 重构 | 既非新增功能也非修复的代码改动 |
| perf | 性能优化 | 提升性能的代码改动 |
| test | 测试 | 新增或修改测试用例 |
| build | 构建 | 构建系统、依赖变更（如 webpack、npm、pom） |
| ci | 持续集成 | CI 配置、脚本变更（如 Jenkins、GitHub Actions） |
| chore | 杂务 | 不构成 src 或 test 的其他改动，如脚手架配置 |
| revert | 回退 | 回滚之前的提交 |

一次提交同时包含多个类型时，标题写成 `[前缀1/前缀2] 两个修改的简短总结`，并在提交说明里逐类单独说明，例如标题 `[feat/fix] …`，说明里写 `[feat] 新增了xx`，换行，再写 `[fix] 修复了xx`。

只改动 flightdeck 文件的提交单独使用 `[flightdeck] 简短总结`。这个类型不出现在其他类型的组合里：如果同一次提交既修了 bug 又改了或新增了 flightdeck 文件，标题直接写 `[fix] 修复部分的简短总结`，不把 flightdeck 加进前缀。

记录范围约定：flightdeck 只记录当前项目的变化，不记录其他改动，例如安装插件到某个目录。

版本号约定：插件版本号用当前日期加迭代版本，格式为 YYYYMMDDNN。前 8 位是发版当天的日期，后 2 位是迭代序号。例如 2026120901 表示 2026 年 12 月 9 日的第一个版本。迭代序号不随日期变动而重置，日期变了也要接着上一个版本的序号往下编，例如 2026120901 之后的下一个版本是 2026121002。

## Subscriptions

<!-- one ~/.flightdeck-relative path per line; empty = subscribe to nothing global -->
