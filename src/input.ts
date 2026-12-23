import type { milky } from '@fraqjs/fraq';
import type { FilePart } from 'ai';

/** 用户输入解析结果：要总结的文本 + 可选的附加上下文 */
export interface SummaryInput {
  /** 要总结的主体内容 */
  content: string;
  /** 用户额外给出的关键词或指令，例如 `zssm codex` 里的 codex */
  topic?: string;
  thought?: string;
  images?: FilePart[];
}

/** 传入图片收集器时，以消息中的出现顺序编号，跨转发节点保持一致。 */
export function segmentsToText(segments: milky.IncomingSegment[], images?: milky.IncomingImageSegment[]): string {
  const parts: string[] = [];
  for (const segment of segments) {
    switch (segment.type) {
      case 'text':
        parts.push(segment.data.text);
        break;
      case 'mention':
        parts.push(`@${segment.data.name ?? segment.data.user_id}`);
        break;
      case 'mention_all':
        parts.push('@全体成员');
        break;
      case 'reply':
        break;
      case 'image':
        parts.push(images ? `[图${images.push(segment)}]` : `[图片：${segment.data.summary || '图片'}]`);
        break;
      case 'face':
      case 'market_face':
        parts.push('[表情]');
        break;
      case 'record':
        parts.push('[语音]');
        break;
      case 'video':
        parts.push('[视频]');
        break;
      case 'file':
        parts.push(`[文件：${segment.data.file_name}]`);
        break;
      case 'forward':
        parts.push(`[合并转发：${segment.data.title}]`);
        break;
      default:
        parts.push(`[${segment.type}]`);
    }
  }
  return parts.join('').trim();
}

/** 从消息段里找出被引用消息的 reply 段 */
export function findReplySegment(segments: milky.IncomingSegment[]): milky.IncomingReplySegment | undefined {
  return segments.find((segment) => segment.type === 'reply') as milky.IncomingReplySegment | undefined;
}

/** 从原始消息中提取用户在指令名之后输入的文本 */
export function textAfterCommand(segments: milky.IncomingSegment[], command: string): string {
  let seen = false;
  const parts: string[] = [];
  for (const segment of segments) {
    if (segment.type !== 'text') {
      if (seen) parts.push(segmentsToText([segment]));
      continue;
    }
    const text = segment.data.text;
    if (!seen) {
      const idx = text.indexOf(command);
      if (idx < 0) continue;
      parts.push(text.slice(idx + command.length));
      seen = true;
    } else {
      parts.push(text);
    }
  }
  return parts.join('').trim();
}

/** 规整查询词：合并空白，去掉首尾标点 */
export function normalizeTopic(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const t = raw.replace(/\s+/g, ' ').trim();
  return t.length > 0 ? t : undefined;
}
