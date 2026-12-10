# ⚠ 回复触发要用 rawPattern + reply 段，指令触发用 command

SUMMARY: Fraq 插件同时支持「回复消息 + 指令名」与「指令名 + 参数」时，必须定义两条路由；被引用消息的内容从 reply 段的 data.segments 读取，缺失时用 get_message 补取。
READ WHEN: when 为 Fraq 插件实现回复触发、读取被引用消息、或同时提供指令触发与回复触发

---

## 结论

- 回复触发要单独定义一条不含 literal 之外前缀的 rawPattern。指令名放在 reply 段之后：

  ```ts
  ctx.router
    .rawPattern()
    .arg('reference', param.segment('reply'))
    .arg('action', param.literal('zssm'))
    .execute((session, { reference }) => {
      const quoted = reference.data.segments; // Milky 1.2+ 提供
    });
  ```

- 参数触发用普通 command。`param.greedy()` 读取当前文本段内的剩余文本，不跨消息段：

  ```ts
  ctx.router
    .command('zssm')
    .arg('query', param.greedy())
    .execute((session, { query }) => {
      // query 例如 'codex'
    });
  ```

## 为什么

- Router 把消息切成 token：文本按空白切分，非文本段各算一个 token。command 先匹配指令名再匹配参数；rawPattern 直接按参数模式从消息开头匹配。
- 含 literal 的 rawPattern，触发方式（activation）消费位置在第一个 literal 之前。若部署方配置了前缀 `/`，正确输入是 `[reply] /zssm`；`/[reply] zssm` 不会触发。
- 触发方式由部署方在 fraq.yml 的 `activation` 字段配置，插件不写死前缀或 @。Fraq 文档也建议插件不要用 `ctx.router.filter` 控制触发权限，权限交给部署方通过 fork 与 filter 配置。

## 相关

- 被引用消息的内容在 reply 段的 `data.segments`（Milky 1.2+）。若协议端未回传内容，用 `ctx.client.get_message({ message_scene, peer_id, message_seq })` 补取；仍失败则回复「没能取到被引用的消息」。
- 被引用消息是合并转发时，reply 段的 `data.segments` 里会有一个 `forward` 段，可用 `ctx.client.get_forwarded_messages({ forward_id })` 取出各节点内容后再总结。
- 合并转发用 `seg.forward(nodes, { title, preview, summary, prompt })` 构造，节点结构为 `{ user_id, sender_name, segments }`，通过 `session.reply(...)` 发送。
- `session.reply` 的 `withQuote` 默认为 false；发送合并转发时不要开启引用，让转发卡片单独成一条消息。

## 来源

- fraq.dev《定义指令》的模式匹配与 Session 对象两节
- fraq.dev《命令路由 (Router)》的触发方式与路由规则两节
- fraq.dev《部署：配置指令触发方式》
- milky.ntqqrev.org《接收消息段》的 reply 段、《消息 API》的 get_message 与 get_forwarded_messages、《发送转发消息》
- 对照了本机安装的 @fraqjs/fraq 1.1.1 类型声明中的 IncomingReplySegment、IncomingForwardSegment、OutgoingForwardedMessage
