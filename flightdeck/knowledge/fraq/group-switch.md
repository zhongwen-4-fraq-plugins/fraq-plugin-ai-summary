# AI 总结的群开关

SUMMARY: 每个机器人、每个群默认关闭。群主和管理员可用独立纯文本指令切换，查询对全群开放，私聊不受影响。
READ WHEN: before 修改群权限、指令入口、开关持久化，或排查群聊 zssm 无回应

---

- 所有入口先经过 `src/index.ts` 的 `deliver`。在表情、补取引用、图片下载和模型调用前检查 `src/group-switch.ts`。关闭时普通请求静默返回；先用 `zssm 状态` 排查。
- 只识别不带引用、没有附图的完整参数 `开启`、`关闭` 和 `状态`。从当前消息的 `group_member.role` 判断 `owner` 或 `admin`，不使用被引用消息的身份。
- `groupSwitchDir/<机器人账号>/<群号>.enabled` 文件存在才视为开启。默认目录是机器人工作目录下的 `data/ai-summary/groups`。同群操作排队，写入成功后才确认；读写异常不放行总结。
- `test/plugin.test.ts` 以临时目录隔离开关数据。普通总结测试预设群 20001 开启，开关测试从空目录开始，测试结束清理。
