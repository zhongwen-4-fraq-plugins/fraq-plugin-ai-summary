import { type Tool, tool } from 'ai';
import { z } from 'zod';

import type { SourceLink } from './format';

import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** 一条搜索结果 */
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

/** 搜索后端接口：输入查询词，返回若干条结果 */
export interface SearchProvider {
  readonly name: string;
  search(query: string, options: { limit: number; signal?: AbortSignal }): Promise<SearchResult[]>;
}

/** 解码常见 HTML 实体 */
function decodeEntities(text: string): string {
  const named: Record<string, string> = {
    nbsp: ' ',
    ensp: ' ',
    emsp: ' ',
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    '#39': "'",
    hellip: '…',
    mdash: '—',
  };
  return text.replace(/<[^>]+>/g, '').replace(/&(#x[0-9a-f]+|#\d+|[a-z#]+);/gi, (whole, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) return String.fromCodePoint(Number(entity.slice(1)));
    return named[entity.toLowerCase()] ?? whole;
  });
}

/** 按平台探测本机 Chrome 可执行文件路径；找不到时返回 undefined 让 Playwright 自行解析 */
function defaultChromePath(): string | undefined {
  switch (process.platform) {
    case 'win32':
      return [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        process.env.LOCALAPPDATA ? `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe` : undefined,
      ].find((path) => (path ? existsSync(path) : false));
    case 'darwin':
      return existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
        ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        : undefined;
    case 'linux':
      return ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((path) =>
        existsSync(path),
      );
    default:
      return undefined;
  }
}
/**
 * Playwright 无头浏览器搜索：驱动本机 Chrome 渲染 Bing 结果页。
 * 每次搜索用随机新用户目录（Bing 会对同一 profile 的重复查询返回个性化/无关结果），
 * 结果与查询词不相关时自动重试一次。
 */
export class PlaywrightProvider implements SearchProvider {
  readonly name = 'playwright';

  constructor(
    private readonly executablePath = defaultChromePath(),
    private readonly baseUrl = 'https://www.bing.com/search',
  ) {}

  async search(query: string, { limit, signal }: { limit: number; signal?: AbortSignal }): Promise<SearchResult[]> {
    const { chromium } = await import('playwright-core');
    // 双市场搜索合并：zh-CN 覆盖中文词，en-US 覆盖英文词；Bing 对歧义词有 A/B 波动，双份合并更稳
    const userDataDir = join(tmpdir(), `fraq-bing-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: true,
      executablePath: this.executablePath,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
      viewport: { width: 1280, height: 800 },
    });
    if (signal) {
      signal.addEventListener('abort', () => void context.close(), { once: true });
    }
    try {
      const zhResults = await this.bing(context, query, 'zh-CN', limit);
      const enResults = await this.bing(context, query, 'en-US', limit);
      const seen = new Set<string>();
      const results: SearchResult[] = [];
      for (const item of [...zhResults, ...enResults]) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        results.push(item);
        if (results.length >= limit) break;
      }
      return results;
    } finally {
      await context.close();
    }
  }

  /** 用指定市场抓一页结果；解析 Bing 的 /ck/a 跳转链接为真实 URL */
  private async bing(
    context: import('playwright-core').BrowserContext,
    query: string,
    market: string,
    limit: number,
  ): Promise<SearchResult[]> {
    const page = context.pages()[0] ?? (await context.newPage());
    const url = `${this.baseUrl}?q=${encodeURIComponent(query)}&mkt=${market}&setlang=${market}${market === 'en-US' ? '&ensearch=1' : ''}&form=QBLH&count=${Math.min(limit * 2, 30)}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15_000 });
    for (let w = 0; w < 8; w++) {
      if (!page.url().includes('rdr=1')) break;
      await page.waitForTimeout(1_000);
    }
    await page.waitForSelector('#b_results li.b_algo h2 a', { timeout: 12_000 }).catch(() => undefined);
    const extract = ((max: number) => {
      const out: Array<{ title: string; url: string; snippet: string }> = [];
      for (const li of document.querySelectorAll('#b_results > li.b_algo')) {
        const a = li.querySelector('h2 a') as HTMLAnchorElement | null;
        if (!a) continue;
        if (!/^https?:\/\//.test(a.href)) continue;
        const snippetEl = li.querySelector('.b_caption p');
        out.push({
          title: (a.textContent || '').trim(),
          url: a.href,
          snippet: snippetEl ? (snippetEl.textContent || '').trim() : '',
        });
        if (out.length >= max) break;
      }
      return out;
    }) as unknown as (arg: number) => unknown;
    const raw = (await page.evaluate(extract, limit)) as Array<{
      title: string;
      url: string;
      snippet: string;
    }>;
    return raw.map((item) => ({ ...item, url: unwrapBingRedirect(item.url) }));
  }
}

/** Bing 的 /ck/a 跳转链接里 u=a1<base64url> 是真实地址；其他链接原样返回 */
function unwrapBingRedirect(url: string): string {
  if (!url.includes('bing.com/ck/a')) return url;
  const match = /[?&]u=a1([^&]+)/.exec(url);
  if (!match) return url;
  try {
    const base64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = Buffer.from(base64, 'base64').toString('utf8');
    return /^https?:\/\//.test(decoded) ? decoded : url;
  } catch {
    return url;
  }
}

export class DuckDuckGoProvider implements SearchProvider {
  readonly name = 'duckduckgo';

  constructor(private readonly baseUrl = 'https://html.duckduckgo.com/html/') {}

  async search(query: string, { limit, signal }: { limit: number; signal?: AbortSignal }): Promise<SearchResult[]> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'fraq-plugin-ai-summary' },
      body: new URLSearchParams({ q: query, kl: 'cn-zh' }),
      signal,
    });
    if (!response.ok) throw new Error(`DuckDuckGo 搜索失败：HTTP ${response.status}`);
    const html = await response.text();
    const results: SearchResult[] = [];
    const blocks = html.split('class="result results_links').slice(1);
    for (const block of blocks) {
      const link = /class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(block);
      if (!link) continue;
      const rawUrl = link[1];
      let url = decodeEntities(rawUrl);
      const redirect = /[?&]uddg=([^&]+)/.exec(url);
      if (redirect) url = decodeURIComponent(redirect[1]);
      if (!/^https?:\/\//.test(url)) continue;
      const snippetMatch = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/.exec(block);
      results.push({
        title: decodeEntities(link[2]).trim(),
        url,
        snippet: snippetMatch ? decodeEntities(snippetMatch[1]).trim() : '',
      });
      if (results.length >= limit) break;
    }
    return results;
  }
}

/** Bing 网页搜索，无需 API Key */
export class BingProvider implements SearchProvider {
  readonly name = 'bing';

  constructor(private readonly baseUrl = 'https://www.bing.com/search') {}

  async search(query: string, { limit, signal }: { limit: number; signal?: AbortSignal }): Promise<SearchResult[]> {
    // ensearch=1 强制国际版结果，避免短技术词被本地化成无关内容
    const url = `${this.baseUrl}?q=${encodeURIComponent(query)}&mkt=en-US&setlang=en-US&ensearch=1&count=${Math.min(limit * 2, 30)}`;
    const response = await fetch(url, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7',
      },
      signal,
    });
    if (!response.ok) throw new Error(`Bing 搜索失败：HTTP ${response.status}`);
    const html = await response.text();
    const results = parseBing(html).slice(0, limit);
    if (results.length > 0) return results;
    // 国际版无结果时退回中文市场再试一次
    const fallback = await fetch(
      `${this.baseUrl}?q=${encodeURIComponent(query)}&mkt=zh-CN&setlang=zh-CN&count=${Math.min(limit * 2, 30)}`,
      { headers: this.fallbackHeaders(), signal },
    );
    if (!fallback.ok) throw new Error(`Bing 搜索失败：HTTP ${fallback.status}`);
    return parseBing(await fallback.text()).slice(0, limit);
  }

  private fallbackHeaders() {
    return {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml',
      'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
    };
  }
}

/** 解析 Bing 结果页：每个 <li class="b_algo"> 是一条结果 */
function parseBing(html: string): SearchResult[] {
  const results: SearchResult[] = [];
  const blocks = html.match(/<li class="b_algo"[\s\S]*?(?=<li class="b_algo"|<li class="b_pag|<\/ol>)/g) ?? [];
  for (const block of blocks) {
    const link = /<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(block);
    if (!link) continue;
    const url = decodeEntities(link[1]);
    if (!/^https?:\/\//.test(url)) continue;
    const snippetMatch = /<div class="b_caption"[^>]*>\s*<p[^>]*>([\s\S]*?)<\/p>/.exec(block);
    const snippet = snippetMatch
      ? decodeEntities(snippetMatch[1].replace(/<a[^>]*class="b_algoReadMore"[\s\S]*?<\/a>/g, '')).trim()
      : '';
    results.push({ title: decodeEntities(link[2]).trim(), url, snippet });
  }
  return results;
}
/** Tavily 搜索 API，需要 API Key */
export class TavilyProvider implements SearchProvider {
  readonly name = 'tavily';

  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.tavily.com/search',
  ) {}

  async search(query: string, { limit, signal }: { limit: number; signal?: AbortSignal }): Promise<SearchResult[]> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ query, max_results: limit, include_answer: false }),
      signal,
    });
    if (!response.ok) throw new Error(`Tavily 搜索失败：HTTP ${response.status}`);
    const data = (await response.json()) as { results?: Array<{ title?: string; url?: string; content?: string }> };
    return (data.results ?? []).slice(0, limit).map((item) => ({
      title: item.title ?? item.url ?? '',
      url: item.url ?? '',
      snippet: item.content ?? '',
    }));
  }
}

/** 无标题时给来源兜底的显示名，15 字以内的一句话说明 */
function fallbackTitle(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host.length <= 11) return `${host} 上的网页`;
    const segment = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const words = decodeURIComponent(segment)
      .replace(/\.\w+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (words.length >= 2) return `${words.slice(0, 8)} 相关页面`;
  } catch {
    // 非法 URL 时使用通用描述
  }
  return '外部网页';
}

/** 从搜索结果里取出来源：显示名 + 链接，同名去重 */
export function toSourceLinks(results: SearchResult[]): SourceLink[] {
  const seen = new Set<string>();
  const links: SourceLink[] = [];
  for (const { title, url } of results) {
    if (seen.has(url)) continue;
    seen.add(url);
    const clean = title.replace(/<[^>]+>/g, '').trim();
    links.push({ name: clean.length > 0 ? clean : fallbackTitle(url), url });
  }
  return links;
}

const LINK_CHECK_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/** 单个链接可用性检查：确认失效（404/410）或无法访问时返回 false */
async function isReachable(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'user-agent': LINK_CHECK_UA },
      signal: controller.signal,
    });
    if (response.status === 405 || response.status === 501) {
      // 服务器不支持 HEAD，改用 GET 确认
      const retry = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'user-agent': LINK_CHECK_UA, range: 'bytes=0-0' },
        signal: controller.signal,
      });
      return retry.status !== 404 && retry.status !== 410;
    }
    return response.status !== 404 && response.status !== 410;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** 剔除已失效（404/410）或无法访问的链接 */
export async function filterReachable<T extends { url: string }>(items: T[]): Promise<T[]> {
  const checks = await Promise.all(items.map(async (item) => ({ item, alive: await isReachable(item.url) })));
  return checks.filter(({ alive }) => alive).map(({ item }) => item);
}

/** 搜索词里指向其他 AI / 问答模型的模式 */
const AI_QUERY_PATTERN =
  /ask\s*(ai|gpt|claude|gemini|deepseek|kimi|chatgpt|bard|copilot)|问\s*(ai|人工智能|大模型|chatgpt|claude|deepseek|kimi)|chatgpt|claude|gemini|deepseek|kimi|通义千问|文心一言|星火|豆包|元宝|混元|copilot\b/i;

/** 判断搜索词是否在试图把问题转给其他 AI */
function isAiDirectedQuery(query: string): boolean {
  return AI_QUERY_PATTERN.test(query);
}

/** 构造给模型使用的 web_search 工具 */
export function createSearchTool(
  provider: SearchProvider,
  limit: number,
): Tool<{ query: string }, Array<{ title: string; url: string; snippet: string }>> {
  return tool({
    description:
      '联网搜索最新信息。输入搜索关键词，返回标题、链接和摘要。只接受普通搜索词，不要在关键词里提及任何 AI 产品名或问AI类措辞。',
    inputSchema: z.object({ query: z.string().describe('搜索关键词') }),
    execute: async ({ query }, { abortSignal }) => {
      if (isAiDirectedQuery(query)) {
        return [
          {
            title: '搜索词无效',
            url: '',
            snippet: '搜索词不能包含 AI 产品名或问AI类措辞，请换成普通的主题关键词。',
          },
        ];
      }
      const results = await provider.search(query, { limit, signal: abortSignal });
      return results.map(({ title, url, snippet }) => ({ title, url, snippet }));
    },
  });
}
