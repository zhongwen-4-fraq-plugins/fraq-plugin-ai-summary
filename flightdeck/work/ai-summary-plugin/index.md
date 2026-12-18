# ai-summary-plugin

## State

v0.8.2 已发 npm + GitHub Release，应用运行中（pid 28500）。

## Next

- 用户在 QQ 实测 zssm

## Progress

- 输出速度保留小数点后两位（toFixed(2)，之前是原始浮点数如 4273.977806977775）
- v0.8.2 发版链路通过（npm + Release 均 success）
- 应用已部署（pid 28500），dist 哈希一致
- pnpm check 干净；pnpm test 25 项通过

## Read now

- `src/format.ts`（输出速度 toFixed(2)）

## Read if

- 格式问题时：`test/format.test.ts`

## Open questions

- xqapi 服务端工具（beat-web-search）的结果收集不到，来源消息可能省略
