# ai-summary-plugin

## State

v2026121106 已发布到 my-fraq-app 并运行（pid 50276，2026-12-11）。模型被禁止把用户导向其他 AI。

## Next

- 真实 QQ 验证：正常总结、来源格式、失败引用回复、表情出现/取消

## Progress

- 触发后加「/续标识」（face 424）回应，结束（含失败）后取消；仅群聊
- 总结失败时以 withQuote 引用触发消息回复
- 数据来源：标题行 + 链接行，无标题用 15 字内说明兜底，发送前剔除 404/410/不可达链接
- 反转介：系统提示词新增「独立完成任务」条款，禁止在输出中要求或暗示用户去问其他 AI/模型/客服；web_search 工具对含 AI 产品名或问AI措辞的搜索词直接返回无效，不触达搜索后端
- pnpm test 24 项通过（含搜索词拦截断言）；biome / tsc 干净；build 成功
- 已重启 my-fraq-app（pid 50276），安装副本 dist 哈希与源码一致

## Read now

- `src/summarizer.ts`（SYSTEM_PROMPT 第 2 条）
- `src/search.ts`（AI_QUERY_PATTERN、isAiDirectedQuery、createSearchTool 守卫）

## Read if

- 模型仍试图把用户导向其他 AI 时：考虑在 AI_QUERY_PATTERN 里补充新的产品名
- 安装或加载问题时：`knowledge/fraq/workspace-plugin-install.md`

## Open questions

- 链接可用性检查 6 秒超时对慢站点可能误杀，观察后决定是否放宽
