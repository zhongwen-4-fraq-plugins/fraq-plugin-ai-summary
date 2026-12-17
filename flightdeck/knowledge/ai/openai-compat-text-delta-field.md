# ⚠ openai-compatible 网关的 text-delta 字段是 text 不是 delta

SUMMARY: xqapi 等 openai-compatible 网关返回的流分片 text-delta 内容在 text 字段，AI SDK 7.1.3 的 result.text 聚合会丢内容导致正文为空；从 fullStream 手动聚合兼容两种字段。
READ WHEN: when AI 总结正文为空、流式输出丢内容、或换 AI 网关后输出异常

---

## 现象

- glm-5.3-flash（xqapi 网关）带工具调用时 `result.text` 为空字符串，合并转发的总结正文空白。
- 裸 streamText 不带 tools 时同样 `result.text` 为空，但 fullStream 里 text-delta 分片大量出现。

## 根因

- 分片实际结构：`{type:'text-delta', id:'txt-0', text:'你好！', providerMetadata}`——内容在 **text** 字段。
- AI SDK 7.1.3 期望的 V4 分片内容在 **delta** 字段；适配器未做转换，`result.text` 聚合拿到全 undefined。

## 修复（src/summarizer.ts）

```ts
let text = '';
for await (const part of result.fullStream) {
  if (part.type === 'text-delta') {
    const chunk = part.delta ?? (part as { text?: string }).text ?? '';
    text += chunk;
  }
}
```

同时兼容 delta（标准 SDK 行为）和 text（网关自定义）两种字段。

## 其他发现

- xqapi 服务端自带搜索工具（beat-web-search），模型可能优先调它而不是客户端传入的 web_search；工具统计会显示 beat-web-search。
- 该场景下搜索结果来源为 0（服务端工具的结果我们收集不到），数据来源消息会省略。
