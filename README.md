# fraq-plugin-ai-summary

用 `zssm` 指令对一条消息或一个关键词进行联网搜索与 AI 总结，并以合并转发形式回复。

## 触发方式

| 输入 | 作用 |
| --- | --- |
| 回复一条消息，再发送 `zssm`（可附加想法，如 `zssm 重点讲性能`） | 总结被回复的那条消息，并按你的想法侧重 |
| `zssm codex` | 以 `codex` 为主题联网搜索并总结 |
| `zssm codex 最新进展` | 主题 + 额外说明 |

> 触发前缀（例如 `/zssm`）或是否需要 @ 机器人，由部署方在 `fraq.yml` 的 `activation` 字段统一配置，插件不做限制。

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
| `model` | AI 插件的默认模型 | 指定模型，可填别名或 `提供商/模型名` |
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

启用推送前检查（推送远程前自动运行 `tsc --noEmit`，src 下有类型/引用等报错会取消推送）：

```bash
git config core.hooksPath .githooks
```

