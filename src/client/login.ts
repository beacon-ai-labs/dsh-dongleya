import type { MessageKey } from './i18n';

export interface LoginChallenge {
  status?: string;
  base_url?: string;
  authorize_url?: string;
  expires_in?: number;
  expires_at?: number;
  account?: string;
  revoked?: boolean;
}

export class LoginRequestError extends Error {
  constructor(readonly code?: string, message?: string) {
    super(message || code || 'login_failed');
  }
}

export async function requestLogin(
  action: 'start' | 'check' | 'logout',
  site?: string,
  signal?: AbortSignal,
): Promise<LoginChallenge> {
  const response = await fetch('/api/dongleya/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, site }),
    signal,
  });
  const result = await response.json().catch(() => null) as (LoginChallenge & { code?: string; error?: string }) | null;
  if (!response.ok || !result) {
    throw new LoginRequestError(result?.code, result?.error);
  }
  return result;
}

/** 校验授权页 URL 与当前站点同源且协议安全，防止外部注入恶意跳转地址。 */
export function safeAuthorizeUrl(payload: Pick<LoginChallenge, 'base_url' | 'authorize_url'>): string | undefined {
  if (
    !payload.authorize_url
    || !payload.base_url
    || !URL.canParse(payload.authorize_url)
    || !URL.canParse(payload.base_url)
  ) {
    return undefined;
  }
  const target = new URL(payload.authorize_url);
  const base = new URL(payload.base_url);
  if (
    ['https:', 'http:'].includes(target.protocol)
    && !target.username
    && !target.password
    && target.origin === base.origin
  ) {
    return target.href;
  }
  return undefined;
}

export function loginErrorKey(code?: string): MessageKey {
  switch (code) {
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
