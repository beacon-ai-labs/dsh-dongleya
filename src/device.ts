import { randomUUID } from 'node:crypto';
import type { StoredAuthorization } from './auth';
import { parseScopes } from './scopes';

export const DSH_OAUTH_CLIENT_ID = 'dsh_plugin_v2';

export interface Device {
  grantId: string;
  expiresAt: number;
  refreshToken: string;
  rotating?: { id: string; started: number };
  uncertain?: boolean;
  retryAt?: number;
}

export function validUntil(auth: StoredAuthorization) {
  return auth.device?.expiresAt ?? auth.expiresAt;
}

type Exchange = { grant_type: 'authorization_code'; code: string; code_verifier: string; redirect_uri: string }
  | { grant_type: 'refresh_token'; refresh_token: string };

type ExchangeResult = { status: 'ok'; auth: StoredAuthorization }
  | { status: 'invalid' | 'unknown' }
  | { status: 'blocked'; retryAt: number };

function field(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 4096 && value.trim().length > 0;
}

// Only failures before a connection was established rule out server-side
// consumption. A reset, timeout or a failed response body is ambiguous.
const notConnected = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ECONNREFUSED']);
function failedToConnect(error: unknown): boolean {
  if (error instanceof AggregateError)
    return error.errors.length > 0 && error.errors.every(failedToConnect);
  return !!error && typeof error === 'object' && 'code' in error &&
    typeof error.code === 'string' && notConnected.has(error.code);
}

function cooldown(header: string | null) {
  const now = Date.now();
  const delay = !header ? 0 : /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - now;
  return now + Math.min(15 * 60000, Math.max(30000, delay || 0));
}

// A malformed success may already have consumed a single-use credential.
// Distinguish that case from an explicit denial before considering a retry.
export async function exchangeDevice(
  base: string, request: Exchange, previous?: StoredAuthorization,
): Promise<ExchangeResult> {
  const start = Date.now();
  let received = false;
  try {
    const res = await fetch(base + '/api/oauth/dsh/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: DSH_OAUTH_CLIENT_ID, ...request }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
    received = true;
    const body = await res.json().catch(() => null);
    if (res.status >= 500) return { status: 'unknown' };
    if (res.status === 429 || res.status === 403 || body?.codeName === 'FORBIDDEN' ||
        body?.codeName === 'RATE_LIMIT_EXCEEDED' || body?.error === 'invalid_request') {
      return { status: 'blocked', retryAt: cooldown(res.headers.get('retry-after')) };
    }
    if ((res.ok || res.status === 400) && body?.success === false && body.error === 'invalid_grant')
      return { status: 'invalid' };
    const d = body?.data;
    if (!res.ok || body?.success !== true || d?.token_type !== 'Bearer' ||
        !field(d.access_token) || !field(d.refresh_token) || !/^[\w-]{43}$/.test(d.refresh_token) ||
        !field(d.grant_id) || !field(d.token_id) || !field(d.token_name) ||
        !Number.isInteger(d.expires_in) || d.expires_in < 1 || d.expires_in > 3600 ||
        !Number.isInteger(d.grant_expires_in) || d.grant_expires_in < d.expires_in || d.grant_expires_in > 30 * 86400 ||
        !field(d.scope) || !field(d.user?.nickname) || !(d.user.displayId === null || field(d.user.displayId)))
      return { status: 'unknown' };
    const optionalScopes = parseScopes(d.scope);
    const device = previous?.device;
    if (previous && (!device || device.grantId !== d.grant_id || previous.tokenId !== d.token_id ||
        previous.accessToken === d.access_token || device.refreshToken === d.refresh_token ||
        (previous.user?.displayId && d.user.displayId && previous.user.displayId !== d.user.displayId) ||
        optionalScopes.length !== previous.optionalScopes?.length ||
        optionalScopes.some(scope => !previous.optionalScopes?.includes(scope)))) return { status: 'unknown' };
    const expiresAt = Math.min(start + d.grant_expires_in * 1000, device?.expiresAt ?? Infinity);
    return {
      status: 'ok',
      auth: {
        accessToken: d.access_token,
        expiresAt: Math.min(start + d.expires_in * 1000, expiresAt),
        tokenId: d.token_id,
        tokenName: d.token_name,
        user: {
          displayId: d.user.displayId ?? previous?.user?.displayId ?? null,
          nickname: d.user.nickname,
          avatarUrl: typeof d.user.avatarUrl === 'string' ? d.user.avatarUrl : null,
        },
        optionalScopes,
        connectionId: previous?.connectionId ?? randomUUID(),
        device: { grantId: d.grant_id, expiresAt, refreshToken: d.refresh_token },
      },
    };
  } catch (error) {
    if (!received && error instanceof Error && failedToConnect(error.cause ?? error))
      return { status: 'blocked', retryAt: Date.now() + 10000 };
    return { status: 'unknown' };
  }
}
