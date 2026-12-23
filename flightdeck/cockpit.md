# Cockpit — fraq-plugin-ai-summary

Focus: 用 zssm 识图、提取文字或进行联网搜索与 AI 总结，以合并转发回复

## In flight

- ai-summary-plugin：v0.11.0 支持配置 `ownerIds`，机器人主人无需群管理身份即可切换本群开关。已本地构建并通过 48 项测试。

## Next

- 配置 `ownerIds` 并重启机器人后，由普通成员身份的机器人主人验证群开关，再复测原图引用、直接附图和合并转发

## Open questions

- 部署是否需要独立的 visionModel
- 模型输出 TAGS 行的稳定性
