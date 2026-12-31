import { cover, object } from './cloud';
import { shortcutFor, shortcuts } from './plazaCategories';
import { normalizeSiteUrl } from './sites';

export interface PlazaChannel { id: string; zh: string; en: string }
export interface PlazaCardItem {
  id: string;
  source: 'plaza' | 'preset';
  title: string;
  description: string;
  coverUrl?: string;
  authorName: string;
  category?: string;
  contentType?: string;
  tags: string[];
  viewCount?: number;
  likeCount?: number;
  eggReceived?: number;
  publishedAt?: number;
  playUrl: string;
}

const fallback: PlazaChannel[] = [
  { id: 'science-lab', zh: '科学实验室', en: 'Science Lab' },
  { id: 'math-visual', zh: '数形结合', en: 'Visual Math' },
  { id: 'ai-explore', zh: 'AI 探索', en: 'AI Exploration' },
  { id: 'picture-books', zh: '绘本频道', en: 'Picture Books' },
  { id: 'games', zh: '边玩边学', en: 'Play and Learn' },
  { id: 'teachers', zh: '教师专区', en: 'Teachers' },
];
const slug = /^[a-z0-9-]{1,40}$/;
const maxCursor = 32768;
const categoryFields = [...new Set(shortcuts.map(item => item.field))];
const fields = new Set(['keyword', ...categoryFields, 'order', 'limit', 'cursor']);

function parseQuery(input: URLSearchParams) {
  for (const key of input.keys()) if (!fields.has(key) || input.getAll(key).length !== 1) return;
  const keyword = input.get('keyword')?.trim();
  const categories = categoryFields.filter(key => input.has(key));
  if (categories.length > 1) return;
  const [field] = categories;
  const order = input.get('order') ?? 'recommended';
  const cursor = input.get('cursor');
  const limit = input.get('limit') ?? '18';
  if ((keyword && keyword.length > 100) ||
      !['recommended', 'latest'].includes(order) || !/^(?:[1-9]|[12]\d|30)$/.test(limit) ||
      (cursor !== null && (!cursor || cursor.length > maxCursor || /\s/u.test(cursor)))) return;
  const query = new URLSearchParams({ device: 'desktop', limit, order: keyword || field ? 'latest' : order });
  if (keyword) query.set('keyword', keyword);
  if (field) {
    const value = input.get(field) ?? '';
    if (field === 'section' ? !slug.test(value) : !shortcutFor(field, value)) return;
    query.set(field, value);
  }
  if (cursor) query.set('cursor', cursor);
  return query;
}

function link(base: string, path: string) {
  const url = new URL(path, base);
  url.searchParams.set('utm_source', 'dsh_plugin');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('channel_link', 'dsh_plugin');
  return url.href;
}

function label(raw: unknown, limit = 160) {
  return typeof raw === 'string' ? raw.replace(/[\s\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim().slice(0, limit) : '';
}
function count(raw: unknown) {
  return typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0 ? raw : undefined;
}
function coverUrl(raw: unknown, base: string) {
  if (base.startsWith('http:') && typeof raw === 'string' && raw.startsWith(base + '/') && raw.length <= 2048) {
    const url = new URL(raw);
    if (url.origin === base && !url.search && !url.hash) return url.href;
  }
  return cover(raw);
}

function project(raw: unknown, base: string): PlazaCardItem | undefined {
  if (!object(raw) || typeof raw.id !== 'string' || raw.id.length > 180) return;
  const id = raw.id;
  const title = label(raw.title, 240);
  const preset = raw.source === 'preset' || id.startsWith('preset:');
  const target = preset ? (typeof raw.contentId === 'string' && raw.contentId || id).replace(/^preset:/, '') : id;
  if (!title || !id || !target || target.length > 180 || /^(?:\.|\.\.)$|[\s/\\?#]/u.test(target)) return;
  const path = (preset ? '/presets/' : '/community/items/') + encodeURIComponent(target);
  return {
    id, source: preset ? 'preset' : 'plaza', title, playUrl: link(base, path),
    description: label(raw.description, 500), coverUrl: coverUrl(raw.coverUrl, base),
    authorName: label(raw.authorName, 80), category: label(raw.category, 48) || undefined,
    contentType: label(raw.displayContentType || raw.contentType || raw.form, 64) || undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.slice(0, 5).map(t => label(t, 32)).filter(Boolean) : [],
    viewCount: count(raw.viewCount), likeCount: count(raw.likeCount),
    eggReceived: count(raw.eggReceived), publishedAt: count(raw.publishedAt),
  };
}

function channelList(data: unknown) {
  const channels = new Map<string, PlazaChannel>();
  if (Array.isArray(data)) for (const item of data) {
    if (!object(item) || typeof item.id !== 'string' || !slug.test(item.id)) continue;
    const zh = label(item.zh, 48);
    const en = label(item.en, 64);
    if (zh && en) channels.set(item.id, { id: item.id, zh, en });
  }
  return [...channels.values()];
}

function response(status: number, body: unknown) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
}
class RateLimited extends Error {}
interface ChannelDirectory {
  channels: PlazaChannel[];
  failure?: 'rate_limited' | 'unavailable';
}

export class Plaza {
  private readonly base: string;
  private channelRequest = 0;
  private cache?: ChannelDirectory & { until: number; lastSuccess: number };
  private lifetime = new AbortController();

  constructor(base: string, private version: string, private fetchImpl: typeof fetch = fetch) {
    this.base = normalizeSiteUrl(base);
  }

  reset() {
    this.cache = undefined;
    this.lifetime.abort();
    this.lifetime = new AbortController();
  }

  // 公开广场不经过 OAuth 客户端，也不继承宿主请求头或跟随重定向。
  private async read(path: 'featured-channels' | 'items', signal: AbortSignal, query?: URLSearchParams) {
    const url = new URL('/api/plaza/discovery/' + path, this.base);
    if (query) url.search = query.toString();
    const res = await this.fetchImpl(url.href, {
      method: 'GET', redirect: 'error', credentials: 'omit', signal,
      headers: { 'User-Agent': 'dsh-dongleya/' + this.version, Accept: 'application/json' },
    });
    if (res.status === 429) throw new RateLimited();
    if (!res.ok) throw new Error();
    const json: unknown = await res.json();
    if (!object(json) || json.success !== true) throw new Error();
    return json.data;
  }

  private async channels(signal: AbortSignal): Promise<ChannelDirectory> {
    if (this.cache && this.cache.until > Date.now()) return this.cache;
    const previous = this.cache;
    const requestId = ++this.channelRequest;
    try {
      // 频道刷新与列表共用总超时。已有目录时给列表请求留出时间。
      const refresh = previous ? AbortSignal.any([signal, AbortSignal.timeout(2500)]) : signal;
      const channels = channelList(await this.read('featured-channels', refresh));
      if (!channels.length) throw new Error('empty_directory');
      refresh.throwIfAborted();
      // 只让较新的成功请求替换目录。较新的请求若失败，仍接受在途的有效结果。
      if (this.cache && this.cache.lastSuccess > requestId) return this.cache;
      this.cache = { channels, until: Date.now() + 300_000, lastSuccess: requestId };
      return this.cache;
    } catch (error) {
      if (this.cache && this.cache !== previous) return this.cache;
      const failure = error instanceof RateLimited ? 'rate_limited' : 'unavailable';
      // 旧目录可短暂沿用。冷启动的内置列表不能证明其他频道已下线，也不缓存为本站目录。
      if (!previous) return { channels: fallback, failure };
      if (this.cache === previous && !signal.aborted)
        this.cache = { ...previous, failure, until: Date.now() + 30_000 };
      return { channels: previous.channels, failure };
    }
  }

  async handle(resource: 'items' | 'channels', request: Request) {
    const bad = () => response(400, { code: 'invalid_request' });
    const params = new URL(request.url).searchParams;
    if (request.method !== 'GET' || request.headers.get('sec-fetch-site') === 'cross-site') return bad();
    const baseUrl = this.base;
    const stop = AbortSignal.any([request.signal, this.lifetime.signal]);
    const signal = AbortSignal.any([stop, AbortSignal.timeout(10_000)]);
    try {
      if (resource === 'channels') {
        if (params.size) return bad();
        const { channels, failure } = await this.channels(signal);
        stop.throwIfAborted();
        return response(200, { baseUrl, siteHost: new URL(baseUrl).host, homeUrl: link(baseUrl, '/community'), channels, stale: !!failure });
      }
      const query = parseQuery(params);
      if (!query) return bad();
      const section = query.get('section');
      if (section && !shortcutFor('section', section)) {
        const { channels, failure } = await this.channels(signal);
        signal.throwIfAborted();
        if (!channels.some(c => c.id === section)) {
          if (failure) return response(failure === 'rate_limited' ? 429 : 502, { code: failure });
          return response(400, { code: 'unknown_section' });
        }
      }
      const data = await this.read('items', signal, query);
      signal.throwIfAborted();
      if (!object(data) || !Array.isArray(data.items) || typeof data.hasMore !== 'boolean') throw new Error();
      const items = data.items.map(item => project(item, baseUrl)).filter(Boolean);
      if (data.items.length && !items.length) throw new Error();
      const nextCursor = data.nextCursor;
      if (data.hasMore === true && (typeof nextCursor !== 'string' || !nextCursor || nextCursor.length > maxCursor
          || /\s/u.test(nextCursor) || nextCursor === query.get('cursor'))) throw new Error();
      const hasMore = data.hasMore === true;
      return response(200, { baseUrl, items, hasMore, nextCursor: hasMore ? nextCursor : null });
    } catch (error) {
      return error instanceof RateLimited ? response(429, { code: 'rate_limited' }) : response(502, { code: 'unavailable' });
    }
  }
}
