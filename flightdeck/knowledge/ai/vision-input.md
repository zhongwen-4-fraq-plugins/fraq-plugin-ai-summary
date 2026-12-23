# 图文指令与视觉模型输入

SUMMARY: 用 param.catchAll() 捕获跨段图文；保留图号并按顺序把图片字节作为 file 部分传给视觉模型，避免把临时 URL 当作提示词。
READ WHEN: before 修改 zssm 的图文路由、图片下载、视觉模型请求或相关测试

---

- `param.greedy()` 只读一个文本段。指令附图和回复后附图用 `param.catchAll()`；回复后没有附加参数时仍需单独的 `rawPattern`。
- 收集器按出现顺序给图片编号，合并转发的所有节点共享收集器。下载用 `Promise.all` 保序；任一张失败就提示重发，避免把图片错配给其他发送者。
- QQ 临时 URL 可能带签名或失效。只下载受信任的 QQ 图片，按文件头确定 MIME，必要时用 `resource_id` 刷新一次。不要向模型传链接，也不要记录原始网关错误或图片推理内容。
- 本项目 AI SDK 7.1.3 对 `type: 'image'` 发出弃用警告；使用 `type: 'file'`、`mediaType: 'image/…'`、`data: Uint8Array`。V4 mock 在 `part.data.type === 'data'` 后检查 `part.data.data` 的实际字节，不仅检查占位符或标签。
- 识图分支不启用 `web_search`，避免将截图文字送往搜索服务，并兼容不支持工具调用的视觉模型。纯文本仍用 `model` 和原搜索工具。
