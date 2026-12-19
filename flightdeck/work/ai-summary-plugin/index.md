# ai-summary-plugin

## State

v0.8.7 已发 npm + GitHub Release，应用运行中（pid 39160）。playwright-core external 修复完成。

## Next

- 用户在 QQ 实测 zssm，确认 [工具错误] __dirname 消失、搜索正常

## Progress

- 根因：tsdown 把 playwright-core 打进 bundle，内部 ESM __dirname 运行时报错 → web_search 工具 tool-error
- 修复：tsdown external: ['playwright-core']；playwright-core 移到 dependencies（运行时依赖）
- 应用端强制重装插件副本（npm install 缓存 file: 依赖），playwright-core 装进插件副本 node_modules
- v0.8.7 发版链路通过（npm + Release 均 success）
- 应用运行中（pid 39160），dist 哈希一致，websocket 已连接
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `tsdown.config.ts`（external 配置）、`src/search.ts`（动态 import playwright-core）

## Read if

- __dirname/ESM 报错时：`knowledge/ai/playwright-external-bundle.md`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
