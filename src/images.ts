import type { Context, milky } from '@fraqjs/fraq';
import { ai } from '@fraqjs/plugin-ai';
import type { FilePart } from 'ai';

import { Buffer } from 'node:buffer';

const MAX_IMAGES = 4;
const MAX_MIB = 10;

export class ImageInputError extends Error {}
class ImageTooLargeError extends ImageInputError {}
class ImageDownloadError extends Error {}

/** QQ 图片有时使用 application/octet-stream，按文件头判断，而非信任 URL 或响应头。 */
function imageType(data: Uint8Array): string {
  const header = Buffer.from(data.subarray(0, 12));
  const hex = header.toString('hex');
  if (hex.startsWith('89504e470d0a1a0a')) return 'image/png';
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('474946383761') || hex.startsWith('474946383961')) return 'image/gif';
  if (hex.startsWith('52494646') && hex.endsWith('57454250') && header.length === 12) return 'image/webp';
  throw new ImageInputError('图片格式不支持，请发送 PNG、JPEG、GIF 或 WebP。');
}

async function downloadImage(raw: string, signal: AbortSignal): Promise<FilePart> {
  const url = new URL(raw);
  // 只取协议端的 QQ 图片，不跟随跳转，也不把带签名的临时链接交给模型。
  const cdn = url.hostname === 'multimedia.nt.qq.com' || url.hostname.endsWith('.qpic.cn');
  if (!cdn || url.port || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('非 QQ 图片链接');
  }
  url.protocol = 'https:';
  const download = ai.createDownload({
    maxBytes: MAX_MIB * 1024 * 1024,
    fetch: (input, init) => fetch(input, { ...init, redirect: 'error' }),
  });
  let data: Uint8Array;
  try {
    ({ data } = await download({ url, abortSignal: signal }));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    if (/exceeded maximum size/i.test(detail)) {
      throw new ImageTooLargeError(`图片超过 ${MAX_MIB} MiB，请压缩后重试。`);
    }
    // Do not echo temporary URLs, signatures, or raw gateway errors.
    throw new ImageDownloadError();
  }
  return { type: 'file', data, mediaType: imageType(data) };
}

/** 临时链接可能已过期，失败时最多刷新一次。 */
async function readImage(client: Context['client'], { data }: milky.IncomingImageSegment, signal: AbortSignal) {
  if (data.temp_url) {
    try {
      return await downloadImage(data.temp_url, signal);
    } catch (error) {
      if (signal.aborted || !data.resource_id || !(error instanceof ImageDownloadError)) throw error;
    }
  }
  const { url } = await client.get_resource_temp_url({ resource_id: data.resource_id });
  signal.throwIfAborted();
  return downloadImage(url, signal);
}

/** 并发下载并保持顺序；刷新链接的 Milky API 本身不接收 AbortSignal。 */
export async function loadImages(client: Context['client'], images: milky.IncomingImageSegment[]): Promise<FilePart[]> {
  if (images.length > MAX_IMAGES) throw new ImageInputError(`每次最多识别 ${MAX_IMAGES} 张图片，请分批发送。`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new ImageInputError('图片读取超时，请稍后重试。')), 15_000);
  try {
    const pending = images.map(async (image, index) => {
      try {
        return await readImage(client, image, controller.signal);
      } catch (error) {
        if (error instanceof ImageInputError) throw error;
        throw new ImageInputError(`图片读取失败：第 ${index + 1} 张图片下载失败，临时链接可能已失效，请重新发送图片。`);
      }
    });
    const aborted = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true });
    });
    return await Promise.race([Promise.all(pending), aborted]);
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}
