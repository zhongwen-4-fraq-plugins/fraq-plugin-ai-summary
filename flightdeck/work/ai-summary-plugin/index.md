# ai-summary-plugin

## State

已完成并通过验证，待提交。

## Next

- 在真实 QQ 环境里用 `zssm` 回复触发与参数触发各验证一次
- 视需要把版本号从 2026121003 调整为正式发版号

## Progress

- 插件骨架：`src/index.ts` 两条路由（`rawPattern` 回复触发 + `command` 参数触发）
- 输入提取：`src/input.ts`，支持 reply 段、合并转发展开、文本占位
- 搜索后端：`src/search.ts`，Bing（默认）、DuckDuckGo、Tavily，可注入自定义 `SearchProvider`
- 总结编排：`src/summarizer.ts`，流式生成、最多 2 次搜索、统计 tokens/TTFT/耗时/速度
- 消息格式：`src/format.ts`，三条消息（总结、工具链、来源）
- 验证：`pnpm test` 17 项通过；`biome check` 与 `tsc --noEmit` 干净；`pnpm build` 成功
- 真实模型端到端：glm-5.4 + Bing，20 秒完成，2 次搜索，5 条来源

## Read now

- `src/summarizer.ts`（搜索次数上限与统计逻辑都在这里）
- `src/index.ts`（路由与被引用消息读取）

## Read if

- 调整搜索后端时：`src/search.ts`
- 调整输出格式时：`src/format.ts` 与 `test/format.test.ts`

## Open questions

- 模型偶尔不按 `TAGS:` 格式输出，当前会得到空标签并回退为默认标签，是否需要在提示词里加强约束
