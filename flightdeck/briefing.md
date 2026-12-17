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

单个前缀的提交（含只改 flightdeck 文件的 `[flightdeck]` 提交）只写标题，不写提交说明。一次提交同时包含多个类型时，标题写成 `[前缀1/前缀2] 简短总结`，并写提交说明逐类单独说明，例如标题 `[feat/fix] …`，说明里写 `[feat] 新增了xx`，换行，再写 `[fix] 修复了xx`。`[flightdeck]` 不出现在组合前缀里：同一次提交既修了 bug 又改了 flightdeck 文件时，标题直接写 `[fix] 简短总结`（此时按多类型规则写说明），不把 flightdeck 加进前缀。

记录范围约定：flightdeck 只记录当前项目的变化，不记录其他改动，例如安装插件到某个目录。

版本号约定：插件版本号一律用 x.x.x 的语义化形式，表示 主版本.次版本.修订版本。主版本：破坏性改动；次版本：功能开发；修订版本：bug 修复等其他杂物。从当前版本起步递增。

## Subscriptions

<!-- one ~/.flightdeck-relative path per line; empty = subscribe to nothing global -->
