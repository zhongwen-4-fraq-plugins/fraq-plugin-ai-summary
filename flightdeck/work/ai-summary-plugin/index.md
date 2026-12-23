# ai-summary-plugin

## State

v0.9.2 已区分图片下载失败和超限，单图上限仍为 10 MiB，尚未发布或部署。上次发布版本为 v0.8.8。

## Next

- 用已配置的真实视觉模型在 QQ 验证回复截图提字、直接附图和合并转发；再决定是否发布。

## Progress

- `zssm` 收集图文、补取引用和过期图片，按顺序传递图片字节。每次最多 4 张，每张 10 MiB，读取限时 15 秒。
- `visionModel` 可独立配置，默认沿用 `model`。识图不启用插件搜索工具或推理日志；纯文字保留原有搜索与按英文句号分段的思考日志。
- `pnpm check`、`pnpm build`、`pnpm test` 通过，38 项测试，覆盖恰好 10 MiB 通过、超出 1 字节拒绝和 HTTP 403 不误报超限。真实模型识别质量尚未验证。

## Read now

- `src/index.ts`（触发、消息读取和模型选择）
- `src/images.ts`（图片读取与格式校验）
- `src/summarizer.ts`（图文提示与流式生成）

## Read if

- 图文输入或模型适配：`flightdeck/knowledge/ai/vision-input.md`、`src/input.ts`、`test/plugin.test.ts`
- 图片下载失败或超限误报：`flightdeck/knowledge/ai/image-download-errors.md`、`test/plugin.test.ts`
- 引用与转发触发异常：`flightdeck/knowledge/fraq/zssm-reply-trigger.md`
- 总结正文为空：`flightdeck/knowledge/ai/openai-compat-text-delta-field.md`
- 复现原有联网工具报错时：查看 `src/summarizer.ts` 的工具事件与 reasoning-delta 分句逻辑。

## Open questions

- 部署方默认模型是否支持图片输入，是否需要指定 `visionModel`？
- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略。
