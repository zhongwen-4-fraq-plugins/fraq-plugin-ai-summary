import type { milky, Session } from '@fraqjs/fraq';

import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

/** 只有独立的纯文本命令能操作开关，引用内容和附图说明都不算。 */
function switchAction(args: milky.IncomingSegment[]) {
  if (args.length !== 1 || args[0].type !== 'text') return;
  const text = args[0].data.text.trim();
  if (text === '开启' || text === '关闭' || text === '状态') return text;
}

/** 每个机器人、每个群只记录一个开启标记，未配置时不创建数据目录。 */
export function createGroupSwitch(directory = 'data/ai-summary/groups', ownerIds: (number | string)[] = []) {
  // 兼容 YAML 中带引号的 QQ 号，只与当前发信人的完整账号匹配。
  const owners = new Set(ownerIds.map(String));
  const root = resolve(directory);
  const pending = new Map<string, Promise<boolean>>();

  async function isEnabled(file: string) {
    try {
      return (await stat(file)).isFile();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw error;
    }
  }

  async function setEnabled(file: string, enabled: boolean) {
    if (enabled) {
      await mkdir(dirname(file), { recursive: true });
      try {
        await writeFile(file, '', { flag: 'wx' });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || !(await isEnabled(file))) throw error;
      }
    } else {
      await rm(file, { force: true });
    }
    return enabled;
  }

  return async (session: Session, args: milky.IncomingSegment[], quoted: boolean): Promise<boolean> => {
    if (session.raw.message_scene !== 'group') return true;
    const file = join(root, String(session.selfId), `${session.raw.peer_id}.enabled`);
    const action = quoted ? undefined : switchAction(args);
    const role = session.raw.group_member.role;
    const canManage = role === 'owner' || role === 'admin' || owners.has(String(session.raw.sender_id));
    if (action && action !== '状态' && !canManage) {
      await session.reply('只有机器人主人、群主或群管理员可以修改本群的 AI 总结开关。');
      return false;
    }

    // 同群读写按接收顺序执行，避免开启前收到的消息在开启后才被处理。
    const previous = pending.get(file) ?? Promise.resolve(false);
    const operation = previous
      .catch(() => false)
      .then(() => (action === '开启' || action === '关闭' ? setEnabled(file, action === '开启') : isEnabled(file)));
    pending.set(file, operation);
    let enabled: boolean;
    try {
      enabled = await operation;
    } finally {
      if (pending.get(file) === operation) pending.delete(file);
    }
    if (!action) return enabled;
    await session.reply(`本群 AI 总结已${enabled ? '开启' : '关闭'}。`);
    return false;
  };
}
