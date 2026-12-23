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

提交类型与说明：

- 仅修改 `flightdeck/` 文件时，使用 `[flightdeck] 简短总结`。
- 同时修改其他文件时，只按 `flightdeck/` 以外的改动确定提交类型。单类型只写 `[前缀] 简短总结`，不写正文。
- 多类型组合提交使用 `[前缀1/前缀2] 简短总结`，正文按类型分行写 `[前缀] 具体改动`。**组合前缀、标题和正文均不提及飞行甲板相关内容**，也不因更新 `flightdeck/` 文件而增加 `docs` 等类型。

记录范围约定：flightdeck 只记录当前项目的变化，不记录其他改动，例如安装插件到某个目录。

版本号约定：插件版本号一律用 x.x.x 的语义化形式，表示 主版本.次版本.修订版本。主版本：破坏性改动；次版本：功能开发；修订版本：bug 修复等其他杂物。从当前版本起步递增。

## Subscriptions

<!-- one ~/.flightdeck-relative path per line; empty = subscribe to nothing global -->
