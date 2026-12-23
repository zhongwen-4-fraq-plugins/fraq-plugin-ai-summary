# fraq-plugin-ai-summary

用 `zssm` 识别图片、提取图中文字，或对文字消息和关键词进行联网搜索与 AI 总结。结果以合并转发形式回复。

## 群开关

**群聊默认关闭，已有开关状态在升级后保留。** 私聊不受群开关影响。请单独发送以下纯文本指令，不要引用消息或附图。

| 指令 | 权限 | 作用 |
| --- | --- | --- |
| `zssm 开启` | 机器人主人、群主、群管理员 | 允许本群成员使用文字总结、搜索和识图 |
| `zssm 关闭` | 机器人主人、群主、群管理员 | 停止接收本群新的总结请求 |
| `zssm 状态` | 所有群成员 | 查询本群是否已开启 |

在 `fraq.yml` 的 `plugins.ai-summary` 下配置机器人主人的 QQ 号，可填写多个。主人即使在群里只是普通成员，也可以切换当前群的开关。未配置时，只有群主和群管理员能切换。

```yaml
plugins:
  ai-summary:
    ownerIds: [123456789]  # 替换为主人的 QQ 号，不是机器人账号
```

如果配置了 `/` 前缀，发送 `/zssm 开启`。自定义指令名和别名也支持这三个子命令。关闭时，普通请求不回复、不添加处理表情，也不读取引用、下载图片或调用模型。

开关按机器人账号和群号独立保存，重启后仍生效。请保留机器人工作目录下的 `data/ai-summary/groups/`，或通过 `groupSwitchDir` 指定可写的持久化目录。

## 触发方式

| 输入 | 作用 |
| --- | --- |
| 回复一条消息，再发送 `zssm`（可附加想法，如 `zssm 重点讲性能`） | 总结被回复的那条消息，并按你的想法侧重 |
| 回复图片或含图的合并转发，发送 `zssm` | 识别画面并结合消息文字总结 |
| 回复截图，发送 `zssm 逐行提取文字` | 按要求转录截图里的文字 |
| 在同一条消息里发送 `zssm 这两张图有什么区别` 和两张图片 | 对比图片，也可以只发 `zssm` 和图片 |
| `zssm codex` | 以 `codex` 为主题联网搜索并总结 |
| `zssm codex 最新进展` | 主题 + 额外说明 |

> 触发前缀（例如 `/zssm`）或是否需要 @ 机器人，由部署方在 `fraq.yml` 的 `activation` 字段统一配置，插件不做限制。

## 图片识别

需要一个支持图片输入的模型。如果默认模型已经支持视觉，直接使用即可。否则在 `@fraqjs/plugin-ai` 中注册视觉模型，再将下方的 `提供商/视觉模型名` 换成实际模型标识：

```yaml
plugins:
  ai-summary:
    visionModel: 提供商/视觉模型名
```

- 每次最多 4 张，每张不超过 10 MiB，支持 PNG、JPEG、GIF 和 WebP，具体格式还取决于模型。图片读取限时 15 秒，下载失败且有资源标识时尝试刷新一次。
- 插件通过 HTTPS 从 `multimedia.nt.qq.com.cn` 和 `*.qpic.cn` 读取图片（旧域名 `multimedia.nt.qq.com` 自动换为前者），将图片数据和相关文字发给配置的模型，不转发临时链接。识图时不调用插件的联网搜索工具，纯文字查询仍使用原有搜索流程。
- 任一图片读取失败时提示原因（如地址不支持、证书域名不匹配或 HTTP 状态码），不会仅依据图片占位符生成总结。

## 回复内容

回复是一条合并转发，包含 2 到 3 条消息。

**第一条：总结**

```
🏷️ Ai | Agent | Codex

----

正文……
```

**第二条：AI 工具调用链**

```
🤖 glm-5.4

🛠️ web_search x1

⚙️ Tokens: 输入：1200 token | 输出：300 token | 总量：1500 token | 缓存命中：800 token

⏳ TTFT：450ms | 总耗时：3.20s | 输出速度：93.8 token/s

‼️ 追踪id：a1b2c3d4e5f60718
```

**第三条：数据来源**（没有搜索到来源时省略）

```
🔗 数据来源 · 2条

- Codex 上手指南
https://example.com/a

- OpenAI 官方文档页
https://example.org/b
```

每条来源第一行是网页标题，取不到标题时用 15 字以内的说明代替；链接已做可用性检查，404 或无法访问的链接不会出现。

## 安装

需要先安装并配置 `@fraqjs/plugin-ai`，本插件通过它获取语言模型：

```yaml
plugins:
  fraqjs/ai:
    providers:
      xqapi:
        sdk: '@ai-sdk/openai-compatible'
        options:
          apiKey: sk-xxx
          baseURL: https://xqapi.com/v1
        models: [glm-5.4]
  ai-summary:
    # 可选配置见下文
```

工作区插件方式（本地开发）：

```yaml
workspacePlugins:
  ai-summary: ../../fraq-plugin-ai-summary
```

## 配置项

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `command` | `zssm` | 指令名 |
| `aliases` | `[]` | 指令别名 |
| `ownerIds` | `[]` | 机器人主人 QQ 号列表，支持数字或数字字符串，仅用于群开关授权 |
| `groupSwitchDir` | `data/ai-summary/groups` | 群开关目录，相对路径以机器人工作目录为准 |
| `model` | AI 插件的默认模型 | 指定模型，可填别名或 `提供商/模型名` |
| `visionModel` | 沿用 `model` | 仅处理含图消息，可填视觉模型别名或 `提供商/模型名` |
| `searchProvider` | `bing` | 搜索后端，可选 `bing`、`playwright`、`duckduckgo`、`tavily` |
| `tavilyApiKey` | 无 | 使用 `tavily` 时必填 |
| `searchLimit` | `5` | 每次搜索返回的条数 |
| `timeoutMs` | `90000` | 单次生成的最长耗时（毫秒） |

## 搜索后端

| 后端 | 需要配置 | 特点 |
| --- | --- | --- |
| `bing`（默认） | 无 | 直接抓取 Bing 结果页，速度快（约 1 秒）；短技术词可能受市场本地化影响 |
| `playwright` | 本机已装 Chrome | 无头浏览器渲染 Bing，中文优先、结果不相关时自动切英文市场，返回真实链接；单次 3-6 秒 |
| `duckduckgo` | 无 | DuckDuckGo HTML 版；可用性因网络环境而异 |
| `tavily` | `tavilyApiKey` | Tavily 搜索 API，结果质量稳定 |

Playwright 后端会按平台自动探测本机 Chrome：Windows 查 Program Files 与 LOCALAPPDATA，macOS 查 `/Applications/Google Chrome.app`，Linux 查 `/usr/bin/google-chrome`、`/usr/bin/chromium`、`/usr/bin/chromium-browser`。找不到 Chrome 时 Playwright 会用自带的 Chromium（需要先 `npx playwright install chromium`）。部署机器需允许启动浏览器进程，适合桌面或带 GUI 的环境。

## 发布

使用 npm Trusted Publisher 发布，不需要在 CI 里配置 NPM_TOKEN：

1. 在 npmjs.com 上打开包页面 → Settings → Publishing access，添加 Trusted Publisher：
   - Repository owner: `zhongwen-4-fraq-plugins`
   - Repository name: `fraq-plugin-ai-summary`
   - Workflow filename: `publish.yml`
   - Environment: `release`
2. 在 GitHub 仓库 Settings → Environments 创建 `release` 环境（无需任何 secret）。
3. 发版：把 `package.json` 的 version 改好并提交，然后打 tag 推送：

   ```bash
   git tag v0.0.6
   git push origin v0.0.6
   ```

   `v*` tag 会触发 `.github/workflows/publish.yml`：安装 pnpm（读 `packageManager` 字段）→ 安装依赖 → `pnpm check` → `pnpm test` → `pnpm publish`（OIDC 联名，自动附带 provenance）。也可以在 GitHub Actions 页面手动 `workflow_dispatch` 触发。

   npm 工作流成功结束后，`.github/workflows/release.yml` 会自动创建对应的 GitHub Release：以 `release-v<版本>` 为 tag，不发任何文件，只写说明。说明按 emoji 表格把自上次 Release 以来的 commit 分类汇总（标题为版本号，不含 flightdeck commit），表格里没有的表情一律归入 🔧。也可在 Actions 页面手动触发并填入版本号。
## 开发

```bash
pnpm install
pnpm test      # 单元测试 + mock 集成测试
pnpm check     # biome + tsc
pnpm build     # 生成 dist/
```

### Git hooks

每个新克隆的仓库执行一次，启用标签校验和推送前检查：

```bash
git config core.hooksPath .githooks
```

- 本地创建标签：只接受小写 `v` 加三段数字，例如 `v1.2.3`、`v10.20.300`。`1.2.3`、`v1.2`、`v1.2.3-beta` 等会在写入前被拒绝。删除标签和更新已有标签不受影响。
- 远端同步：`git fetch` 和 `git pull` 拉取的标签不受命名限制，包括 GitHub Release 生成的 `release-v…`。在本地手动创建同名标签仍会被拒绝。
- 推送前：运行 `tsc --noEmit`，类型检查失败时取消推送。
