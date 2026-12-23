# ai-summary-plugin

## State

v0.11.0 群开关默认关闭。机器人主人、群主和管理员可切换，群成员可查询状态。已本地构建，待重启机器人复测。

## Next

- 重启加载新版后，先发送 `/zssm 状态`，由 `ownerIds` 中的机器人主人发送 `/zssm 开启`，然后在 QQ 引用原图发送 `/zssm 这是什么高达`，再验证直接附图和合并转发。

## Progress

- `groupSwitchDir` 按机器人账号和群号保存开关。关闭时所有群总结入口静默跳过，私聊不变。

- 本地新建 Git 标签只接受 `vX.Y.Z`；远端同步不限制名称，见 `test/tag-hook.test.ts`。

- `zssm` 收集图文、补取引用和过期图片，按顺序传递图片字节。每次最多 4 张，每张 10 MiB，读取限时 15 秒。
- `visionModel` 可独立配置，默认沿用 `model`。识图不启用插件搜索工具或推理日志；纯文字保留原有搜索与按英文句号分段的思考日志。
- `pnpm check`、`pnpm build`、`pnpm test` 通过，48 项测试，覆盖机器人主人授权、群权限、开关持久化、私聊、新旧域名、签名参数保留、相似域名拒绝、证书错误、10 MiB 边界及 HTTP 403。真实模型识别质量尚未验证。

## Read now

- `src/group-switch.ts`、`flightdeck/knowledge/fraq/group-switch.md`（群开关与权限）

- `src/index.ts`（触发、消息读取和模型选择）
- `src/images.ts`（图片读取与格式校验）
- `src/summarizer.ts`（图文提示与流式生成）

## Read if

- 创建或拉取版本标签：`flightdeck/knowledge/git/tag-format-hook.md`、`.githooks/reference-transaction`

- 图文输入或模型适配：`flightdeck/knowledge/ai/vision-input.md`、`src/input.ts`、`test/plugin.test.ts`
- 图片下载失败或超限误报：`flightdeck/knowledge/ai/image-download-errors.md`、`test/plugin.test.ts`
- 引用与转发触发异常：`flightdeck/knowledge/fraq/zssm-reply-trigger.md`
- 总结正文为空：`flightdeck/knowledge/ai/openai-compat-text-delta-field.md`
- 复现原有联网工具报错时：查看 `src/summarizer.ts` 的工具事件与 reasoning-delta 分句逻辑。

## Open questions

- 部署方默认模型是否支持图片输入，是否需要指定 `visionModel`？
- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略。
