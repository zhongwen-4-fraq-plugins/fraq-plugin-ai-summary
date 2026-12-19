# ai-summary-plugin

## State

v0.8.6 已发 npm + GitHub Release，应用运行中（pid 42508）。AI 思考过程日志已上线。

## Next

- 用户复现联网查询工具报错，从应用日志查看 AI 思考过程定位问题

## Progress

- summarize 新增 onLog 回调，fullStream 遍历中输出：reasoning-delta（AI 思考内容）、tool-call（调用与输入）、tool-result（结果前 500 字）、tool-error、流错误、步骤完成
- index.ts 接入 ctx.logger.info 输出到应用日志
- 端到端验证：日志完整输出 AI 思考过程（改写搜索词为普瑞巴林的推理）、工具调用与结果
- 顺手清理 search.ts 死代码（未使用的 bing() 方法与 baseUrl private 修饰）
- v0.8.6 发版链路通过；pre-push 钩子已生效（两次推送均检查通过）
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/summarizer.ts`（fullStream 日志分支）、`src/index.ts`（onLog 接入）

## Read if

- 搜索结果问题时：`knowledge/github/bing-homepage-search.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
