import type { PlazaCardItem, PlazaChannel } from '../plaza';
import type { Category } from '../plazaCategories';
import type { Result } from '../cloud';
import type { LoginChallenge } from './login';

export interface Filters { keyword: string; category?: Category; order: 'recommended' | 'latest' }
export interface Directory { baseUrl: string; siteHost: string; homeUrl: string; channels: PlazaChannel[]; stale?: boolean }
export type Work = NonNullable<Result['works']>[number];
export interface Page<T> { items: T[]; next?: string }
export type PageError = 'plazaLimited' | 'plazaError';

export function appendPage<T extends { id: string }>(previous: T[], page: Page<T>): Page<T> {
  const seen = new Set(previous.map(row => row.id));
  return {
    items: previous.concat(page.items.filter(row => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    })),
    next: page.next,
  };
}

export async function request(path: string, signal: AbortSignal, body?: unknown) {
  const response = await fetch('/api/dongleya/' + path, {
    signal, cache: 'no-store',
    ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error('plazaLimited');
    if (response.status === 400 && path.startsWith('plaza/items?')) {
      const error = await response.json().catch(() => null);
      if (error?.code === 'unknown_section') throw new Error('unknown_section');
    }
    if (body && [401, 403, 409].includes(response.status)) throw new Error('plazaConnectHint');
    throw new Error('plazaError');
  }
  return response.json();
}

export async function discover(filters: Filters, signal: AbortSignal, cursor?: string): Promise<Page<PlazaCardItem>> {
  const { keyword, category, order } = filters;
  const query = new URLSearchParams({ order: keyword || category ? 'latest' : order });
  if (keyword) query.set('keyword', keyword);
  if (category) query.set(category.field, category.value);
  if (cursor) query.set('cursor', cursor);
  const data = await request('plaza/items?' + query, signal);
  return { items: data.items, next: data.hasMore ? data.nextCursor : undefined };
}

export async function library(account: LoginChallenge, signal: AbortSignal, cursor?: string): Promise<Page<Work>> {
  const data = await request('works', signal, {
    surface: 'plaza', site: account.base_url, fixed: account.fixed,
    connection: account.connection, limit: 18, cursor,
  });
  return { items: data.works, next: data.next_cursor };
}
