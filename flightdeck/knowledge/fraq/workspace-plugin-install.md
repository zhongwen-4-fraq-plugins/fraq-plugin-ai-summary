# ⚠ workspacePlugins 安装：key 会被补全为 fraq-plugin-<name>

SUMMARY: 把本地插件装进 fraq 应用用 fraq.yml 的 workspacePlugins；key 写短名，CLI 会归一化为 fraq-plugin-<key> 并要求插件 package.json 的 name 与之一致。
READ WHEN: when 把本地 Fraq 插件安装到 fraq 应用、排查插件没被加载、或确认安装副本与源码一致

---

## 步骤

1. `fraq.yml` 的 `plugins:` 下加 `ai-summary: {}`（按需放配置项）。
2. `workspacePlugins:` 下加 `ai-summary: ../../fraq-plugin-ai-summary`（相对 fraq.yml 的路径）。
3. 重启应用（`fraq start` 或等价的 node CLI start）。CLI 会把路径转成 `file:` 依赖写入 app/package.json 并用配置的包管理器安装。

## 要点与坑

- key 归一化：`ai-summary` → 包名 `fraq-plugin-ai-summary`；插件 package.json 的 `name` 必须等于归一化后的包名，否则报 must use package name。
- Windows 下 npm 对 `file:` 依赖建 Junction，指向源码目录；源码重建 dist 后重启应用即生效。
- 验证插件已加载：应用日志出现 `Applying plugin fraq-plugin-ai-summary, injects: [AiService]`。
- 验证安装副本一致：对比 `app/node_modules/<pkg>/dist/index.mjs` 与源码 `dist/index.mjs` 的 SHA-256。
- 验证机器人连接：`POST http://127.0.0.1:30001/api/get_login_info`，body 必须是 `{}`（无参数也要传空对象），成功返回 `{status:ok,retcode:0,data:{uin,nickname}}`。
- Milky HTTP API 规则：`POST /api/<endpoint>`，UTF-8 JSON；无参数也要 `{}`；鉴权用 `Authorization: Bearer <token>`（本机协议端未设 token）。
