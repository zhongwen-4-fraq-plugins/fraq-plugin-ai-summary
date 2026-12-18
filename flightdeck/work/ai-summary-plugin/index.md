# ai-summary-plugin

## State

v0.8.5 运行中。pre-push 钩子已添加并实测（通过/拦截两场景）。工作区 clean。

## Next

- 无；等下一个需求

## Progress

- pre-push 钩子：core.hooksPath=.githooks，推送前自动 tsc --noEmit，src 有报错取消推送
- 已实测：干净代码通过、故意注入类型错误被拦截
- README 开发节补 hooks 启用说明（git config core.hooksPath .githooks）
- 提交 9af61f8 推送时钩子已实际生效

## Read now

- `.githooks/pre-push`

## Read if

- hook 不生效时：检查 `git config core.hooksPath` 是否为 .githooks

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
