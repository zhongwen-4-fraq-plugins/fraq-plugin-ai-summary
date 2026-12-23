# ⚠ 图片下载失败不等于图片超限

SUMMARY: 只有下载错误明确指出响应体超过 10 MiB 时才提示压缩图片。HTTP 403 等下载失败应提示重新发送图片。
READ WHEN: when 小图被误报为超限、QQ 临时链接失效，或升级 AI SDK 后需要核对下载错误的分类

---

- `src/images.ts` 使用 `createDownload` 的 `maxBytes` 限制单图大小。下载失败有多种原因，不能仅凭 `DownloadError` 判定超限。
- `downloadImage` 在错误消息匹配 `exceeded maximum size` 时抛出 `ImageTooLargeError`，其余下载异常转为 `ImageDownloadError`。不要在聊天中回显临时 URL、签名或原始错误。
- `temp_url` 下载失败时，若请求尚未取消且有 `resource_id`，`readImage` 会刷新链接并重试一次。图片超限或文件头校验失败时不重试。
- `test/plugin.test.ts` 覆盖三种情况：恰好 10 MiB 时通过；没有 `Content-Length` 且超出 1 字节时拒绝；HTTP 403 时提示下载失败，不提示超限，也不调用模型。
