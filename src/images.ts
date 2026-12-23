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

/** 只提取可公开的错误类别，原始错误和 URL 可能带有签名。 */
function downloadReason(error: unknown): string {
  if (error instanceof ai.DownloadError && Number.isInteger(error.statusCode)) return `HTTP ${error.statusCode}`;
  // AI SDK 和 Node 的 fetch 会分别包装底层网络异常。
  let cause = error;
  for (let i = 0; i < 4 && cause && typeof cause === 'object'; i++) {
    if ('code' in cause) {
      if (cause.code === 'ERR_TLS_CERT_ALTNAME_INVALID') return '证书与图片域名不匹配';
      if (cause.code === 'ENOTFOUND' || cause.code === 'EAI_AGAIN') return '图片域名解析失败';
    }
    cause = 'cause' in cause ? cause.cause : undefined;
  }
  return '请检查机器人到 QQ 图片服务器的网络连接';
}

async function downloadImage(raw: string, signal: AbortSignal): Promise<FilePart> {
  const url = URL.parse(raw);
  if (!url || url.port || url.username || url.password || !['http:', 'https:'].includes(url.protocol)) {
    throw new ImageInputError('图片读取失败：不支持的图片地址。');
  }
  // 旧域名不在 QQ 图片服务器的 HTTPS 证书中。只替换精确主机名，不重编码签名参数。
  if (url.hostname === 'multimedia.nt.qq.com') url.hostname = 'multimedia.nt.qq.com.cn';
  if (url.hostname !== 'multimedia.nt.qq.com.cn' && !url.hostname.endsWith('.qpic.cn')) {
    throw new ImageInputError('图片读取失败：不支持的图片地址。');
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
    throw new ImageDownloadError(downloadReason(error));
  }
  return { type: 'file', data, mediaType: imageType(data) };
}

/** 临时链接可能已过期，失败时最多刷新一次。 */
async function readImage(client: Context['client'], { data }: milky.IncomingImageSegment, signal: AbortSignal) {
  let firstError: ImageDownloadError | undefined;
  if (data.temp_url) {
    try {
      return await downloadImage(data.temp_url, signal);
    } catch (error) {
      if (signal.aborted || !data.resource_id || !(error instanceof ImageDownloadError)) throw error;
      firstError = error;
    }
  }
  const refreshed = await client.get_resource_temp_url({ resource_id: data.resource_id }).catch(() => undefined);
  signal.throwIfAborted();
  if (!refreshed?.url) throw firstError ?? new ImageDownloadError('获取图片地址失败');
  return downloadImage(refreshed.url, signal);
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
        const reason = error instanceof ImageDownloadError ? error.message : '获取图片地址失败';
        throw new ImageInputError(`图片读取失败：第 ${index + 1} 张图片下载失败（${reason}）。`);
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
