# ⚠ 图片下载失败不等于图片超限

SUMMARY: 只有下载错误明确指出响应体超过 10 MiB 时才提示压缩图片。先区分 QQ 域名、证书、DNS 和 HTTP 错误，不要推断链接已失效。
READ WHEN: when 小图被误报为超限、QQ 链接可以打开但插件下载失败，或升级 AI SDK 后需要核对下载错误的分类

---

- `src/images.ts` 使用 `createDownload` 的 `maxBytes` 限制单图大小。下载失败有多种原因，不能仅凭 `DownloadError` 判定超限。
- `downloadImage` 在错误消息匹配 `exceeded maximum size` 时抛出 `ImageTooLargeError`，其余下载异常转为 `ImageDownloadError`。不要在聊天中回显临时 URL、签名或原始错误。
- `temp_url` 下载失败时，若请求尚未取消且有 `resource_id`，`readImage` 会刷新链接并重试一次。图片超限或文件头校验失败时不重试。
- `test/plugin.test.ts` 覆盖大小和下载错误分类：恰好 10 MiB 时通过；没有 `Content-Length` 且超出 1 字节时拒绝；HTTP 403 时提示下载失败，不提示超限，也不调用模型。
- 本机 Node 请求 `multimedia.nt.qq.com` 时出现 `ERR_TLS_CERT_ALTNAME_INVALID`；`multimedia.nt.qq.com.cn` 的 HTTPS 握手成功。仅对旧主机名做精确映射，保留原路径和签名参数，不关闭证书验证。根路径返回 HTTP 400 只说明握手完成，不能验证某张图的签名。
- 若 `get_resource_temp_url` 刷新失败，保留首次下载的脱敏原因。排查时只需要 HTTP 状态或错误类别，不记录完整 URL。测试用模拟图片验证不同域名与查询串，真实下载须用 QQ 消息另行复测。
