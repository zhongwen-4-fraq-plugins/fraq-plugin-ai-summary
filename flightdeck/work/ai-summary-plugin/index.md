# ai-summary-plugin

## State

已发布到 my-fraq-app 并通过启动验证（2026-12-11），等待真实 QQ 消息验证。

## Next

- 在真实 QQ 环境里用 `zssm` 回复触发与参数触发各验证一次（激活前缀为 `/`，输入为 `/zssm`）

## Progress

- 插件功能完成：回复触发 + 参数触发 + 合并转发（总结 / 工具链 / 数据来源）
- `pnpm test` 17 项通过；`biome check` 与 `tsc --noEmit` 干净；`pnpm build` 成功
- 真实模型端到端：glm-5.4 + Bing，约 20 秒，2 次搜索，5 条来源
- 已安装到 D:\bot\fraq-plugins\my-fraq-app：workspacePlugins 挂载、fraq.yml 已配置、应用已重启并加载（日志确认 injects AiService）
- 安装副本为源码 Junction，dist 哈希与源码一致；机器人连接正常（get_login_info retcode 0）

## Read now

- `src/summarizer.ts`（搜索次数上限与统计逻辑）
- `src/index.ts`（路由与被引用消息读取）

## Read if

- 调整搜索后端时：`src/search.ts`
- 调整输出格式时：`src/format.ts` 与 `test/format.test.ts`
- 涉及安装或加载失败时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前回退为默认标签
