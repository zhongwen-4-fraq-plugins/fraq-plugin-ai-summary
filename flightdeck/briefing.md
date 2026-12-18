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

单类型的非 flightdeck 文件改动（含同时改了 flightdeck 文件的情况）只写 `[前缀] 简短总结`，不写提交说明。多类型的非 flightdeck 文件改动写 `[前缀1/前缀2] 简短总结`，并写提交说明逐类展开：`[前缀1] 具体改了什么（如移除了什么/新增了什么）`，换行，`[前缀2] 具体改了什么`。`[flightdeck]` 不出现在组合前缀里。

记录范围约定：flightdeck 只记录当前项目的变化，不记录其他改动，例如安装插件到某个目录。

版本号约定：插件版本号一律用 x.x.x 的语义化形式，表示 主版本.次版本.修订版本。主版本：破坏性改动；次版本：功能开发；修订版本：bug 修复等其他杂物。从当前版本起步递增。

## Subscriptions

<!-- one ~/.flightdeck-relative path per line; empty = subscribe to nothing global -->
