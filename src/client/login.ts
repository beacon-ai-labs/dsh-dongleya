import { normalizeSiteUrl } from '../sites';
import { scopes, type Scope } from '../scopes';
import type { MessageKey } from './i18n';

export interface LoginChallenge {
  scopes?: Scope[];
  connection?: string;
  fixed?: boolean;
  warning?: boolean;
  attempt_id?: string;
  status?: string;
  base_url?: string;
  authorize_url?: string;
  expires_in?: number;
  expires_at?: number;
  account?: string;
  revoked?: boolean;
}

export class LoginRequestError extends Error {
  constructor(
    readonly code?: string,
    message?: string,
    readonly baseUrl?: string,
  ) {
    super(message || code || 'login_failed');
  }
}

// Forget visible private results as soon as a local account or site changes.
export const accountChanged = 'dongleya:account-changed';
export const loginCancelled = 'dongleya:login-cancelled';
export function clearVisibleResults() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(accountChanged));
}

export async function requestLogin(
  action: 'start' | 'extend' | 'check' | 'logout' | 'cancel',
  site?: string,
  signal?: AbortSignal,
  extra: Record<string, unknown> = {},
): Promise<LoginChallenge> {
  const response = await fetch('/api/dongleya/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...extra, action, site }),
    signal,
  });
  const result = (await response.json().catch(() => null)) as
    (LoginChallenge & { code?: string; error?: string }) | null;
  if (result?.base_url) {
    // Settings links must stay on the selected, validated origin even for a failed check.
    try {
      const base = normalizeSiteUrl(result.base_url);
      result.base_url = (!site || base === site) && base === result.base_url ? base : undefined;
    } catch {
      result.base_url = undefined;
    }
  }
  if (!response.ok || !result) {
    throw new LoginRequestError(result?.code, result?.error, result?.base_url);
  }
  if (action === 'cancel' && result.status === 'cancelled' && typeof window !== 'undefined')
    window.dispatchEvent(new Event(loginCancelled));
  if (action === 'logout' || (result.status === 'signed_in' &&
      (action === 'start' || (action === 'check' && (extra.attempt_id || site)))))
    clearVisibleResults();
  return result;
}

// 设置页首次连接和补充授权都由网页展示全部可选项，实际权限以回调结果为准。
export async function startSettingsLogin(site?: string, profile?: LoginChallenge, allowDetach = false) {
  if (!profile) return requestLogin('start', site, undefined, { scopes });
  if (profile.fixed || !profile.connection || scopes.every((s) => profile.scopes?.includes(s))) {
    throw new LoginRequestError('connection_changed');
  }
  return requestLogin('extend', site, undefined, {
    connection: profile.connection,
    scopes,
    ...(allowDetach ? { allowDetach: true } : {}),
  });
}

/** 校验授权页 URL 与当前站点同源且协议安全，防止外部注入恶意跳转地址。 */
export function safeAuthorizeUrl(payload: Pick<LoginChallenge, 'base_url' | 'authorize_url'>): string | undefined {
  if (
    !payload.authorize_url ||
    !payload.base_url ||
    !URL.canParse(payload.authorize_url) ||
    !URL.canParse(payload.base_url)
  ) {
    return undefined;
  }
  const target = new URL(payload.authorize_url);
  const base = new URL(payload.base_url);
  if (
    ['https:', 'http:'].includes(target.protocol) &&
    !target.username &&
    !target.password &&
    (target.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) &&
    !target.hash &&
    target.pathname === '/oauth/dsh/authorize' &&
    !['access_token', 'token', 'code', 'code_verifier', 'refresh_token'].some((key) => target.searchParams.has(key)) &&
    target.origin === base.origin
  ) {
    return target.href;
  }
  return undefined;
}

export function loginErrorKey(code?: string): MessageKey {
  switch (code) {
    case 'reconnectDevice':
    case 'deviceUnavailable':
    case 'connection_changed':
    case 'identity_missing':
    case 'identity_changed':
    case 'scope_missing':
    case 'active_tasks':
      return code;
    case 'login_expired':
      return 'loginExpired';
    case 'login_denied':
      return 'loginDenied';
    case 'login_incomplete':
      return 'loginIncomplete';
    case 'fixed_token_rejected':
      return 'fixedTokenRejected';
    default:
      return 'loginFailed';
  }
}
