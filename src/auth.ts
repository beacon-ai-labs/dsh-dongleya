import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { allowedOauthIssuers } from './sites';

export const DSH_OAUTH_CLIENT_ID = 'dsh_plugin';
export const DONGLEYA_CALLBACK_PATH = 'dongleya/oauth/callback';
const LOGIN_TTL_MS = 5 * 60 * 1000;

export type GrantRecord = { kind: 'grant'; payload: unknown };

export interface CredentialStore {
  readRecord(key: string): Promise<{ kind: string; payload?: unknown } | undefined>;
  modifyRecord(
    key: string,
    mutate: (current: { kind: string; payload?: unknown } | undefined) => Promise<GrantRecord | undefined>,
  ): Promise<{ kind: string; payload?: unknown } | undefined>;
}

export interface DongleyaUserSummary {
  displayId: string | null;
  nickname: string;
  avatarUrl: string | null;
}

export interface StoredAuthorization {
  accessToken: string;
  expiresAt: number;
  tokenId?: string;
  tokenName?: string;
  user?: DongleyaUserSummary;
}

export interface BrowserLoginChallenge {
  state: string;
  verifier: string;
  redirectUri: string;
  authorizeUrl: string;
  expiresAt: number;
}

type SiteGrant = {
  authorization?: StoredAuthorization;
  browser?: BrowserLoginChallenge;
  loginError?: string;
};

export type BrowserCallbackResult =
  | 'success'
  | 'state_mismatch'
  | 'issuer_mismatch'
  | 'denied'
  | 'authorization_error'
  | 'missing_code'
  | 'expired'
  | 'callback_error';

export class LoginRequired extends Error {
  constructor() {
    super('尚未连接懂了鸭账号，请先点击授权卡片中的「去懂了鸭登录并授权」。');
  }
}

export class FixedTokenRejected extends Error {
  readonly code = 'fixed_token_rejected';
  constructor() {
    super('当前配置的固定个人令牌已失效或被撤销，请更新插件配置中的 token 或改用一键浏览器授权。');
  }
}

const loginErrorMessages = {
  login_expired: '懂了鸭授权链接已过期，请重新发起授权。',
  login_denied: '你已取消懂了鸭登录授权，如需继续可重新授权。',
  login_incomplete: '懂了鸭浏览器授权未完成，请重试。',
} as const;

export class LoginAttemptError extends Error {
  readonly code: keyof typeof loginErrorMessages;

  constructor(reason: string) {
    const code = Object.hasOwn(loginErrorMessages, reason)
      ? (reason as keyof typeof loginErrorMessages)
      : 'login_incomplete';
    super(loginErrorMessages[code]);
    this.code = code;
  }
}

function grantOf(record: { kind: string; payload?: unknown } | undefined): SiteGrant {
  return record?.kind === 'grant' && record.payload && typeof record.payload === 'object'
    ? (record.payload as SiteGrant)
    : {};
}

function grantRecord(payload: SiteGrant): GrantRecord {
  return {
    kind: 'grant',
    payload: Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined)),
  };
}

function constantTimeEquals(left: string, right: string): boolean {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 校验并生成接收 OAuth 回调的本机/HTTPS 回调地址。 */
export function buildCallbackUrl(root: string | undefined): URL | undefined {
  if (!root || !URL.canParse(root)) return undefined;
  const url = new URL(root);
  if (!url.hostname || url.username || url.password) return undefined;
  const hostname = url.hostname.toLowerCase();
  if (['0.0.0.0', '[::]', '::'].includes(hostname)) return undefined;
  const isLoopback = ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
  if (url.protocol === 'http:') {
    const port = Number(url.port);
    if (!isLoopback || !Number.isInteger(port) || port < 1024 || port > 65535) return undefined;
    return new URL(`/${DONGLEYA_CALLBACK_PATH}`, url.origin);
  }
  if (url.protocol === 'https:') {
    return new URL(`/${DONGLEYA_CALLBACK_PATH}`, url.origin);
  }
  return undefined;
}

export class DongleyaAuthorization {
  private readonly key: string;

  constructor(
    private readonly store: CredentialStore,
    private readonly baseUrl: string,
  ) {
    this.key = `dongleya/site-${createHash('sha256').update(baseUrl).digest('hex')}`;
  }

  /** 读取当前本地保存的凭证（不会自动发网请求）。 */
  async readStored(): Promise<StoredAuthorization | undefined> {
    const grant = grantOf(await this.store.readRecord(this.key));
    const auth = grant.authorization;
    if (!auth?.accessToken) return undefined;
    if (auth.expiresAt <= Date.now()) return undefined;
    return auth;
  }

  /** 获取当前有效令牌；缺失或过期时抛出 LoginRequired。 */
  async token(): Promise<string> {
    const auth = await this.readStored();
    if (!auth) throw new LoginRequired();
    return auth.accessToken;
  }

  /** 收到 401 时清理本地已失效授权。 */
  async invalidate(rejectedToken: string): Promise<void> {
    await this.store.modifyRecord(this.key, async (current) => {
      const grant = grantOf(current);
      if (grant.authorization?.accessToken !== rejectedToken) return undefined;
      return grantRecord({ ...grant, authorization: undefined });
    });
  }

  /** 创建或复用当前有效的 PKCE 浏览器授权挑战。 */
  async startBrowserLogin(
    redirectUri: string,
    deviceLabel?: string,
    signal?: AbortSignal,
  ): Promise<{ authorize_url: string; expires_in: number; expires_at: number }> {
    let challengeView: { authorize_url: string; expires_in: number; expires_at: number } | undefined;

    await this.store.modifyRecord(this.key, async (current) => {
      signal?.throwIfAborted();
      const grant = grantOf(current);
      const now = Date.now();
      if (grant.browser && grant.browser.expiresAt > now + 15_000 && grant.browser.redirectUri === redirectUri) {
        challengeView = {
          authorize_url: grant.browser.authorizeUrl,
          expires_in: Math.ceil((grant.browser.expiresAt - now) / 1000),
          expires_at: grant.browser.expiresAt,
        };
        return undefined;
      }

      const state = randomBytes(24).toString('base64url');
      const verifier = randomBytes(32).toString('base64url');
      const codeChallenge = createHash('sha256').update(verifier).digest('base64url');

      const authorize = new URL('/oauth/dsh/authorize', this.baseUrl);
      authorize.searchParams.set('client_id', DSH_OAUTH_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', redirectUri);
      authorize.searchParams.set('state', state);
      authorize.searchParams.set('code_challenge', codeChallenge);
      authorize.searchParams.set('code_challenge_method', 'S256');
      authorize.searchParams.set('source', 'dsh_plugin');
      authorize.searchParams.set('channel_link', 'dsh_plugin');
      if (deviceLabel?.trim()) {
        authorize.searchParams.set('device_label', deviceLabel.trim().slice(0, 40));
      }

      const expiresAt = now + LOGIN_TTL_MS;
      const browser: BrowserLoginChallenge = {
        state,
        verifier,
        redirectUri,
        authorizeUrl: authorize.href,
        expiresAt,
      };
      challengeView = {
        authorize_url: browser.authorizeUrl,
        expires_in: Math.floor(LOGIN_TTL_MS / 1000),
        expires_at: expiresAt,
      };
      return grantRecord({ ...grant, browser, loginError: undefined });
    });

    if (!challengeView) throw new Error('未能创建懂了鸭授权链接。');
    return challengeView;
  }

  /** 处理浏览器回调：校验 state/iss/过期时间，并用一次性 code + PKCE 换取 dlya_at_ 个人令牌。 */
  async completeBrowserCallback(query: URLSearchParams): Promise<BrowserCallbackResult> {
    let result: BrowserCallbackResult = 'state_mismatch';
    const validIssuers = allowedOauthIssuers(this.baseUrl);

    await this.store.modifyRecord(this.key, async (current) => {
      const grant = grantOf(current);
      const pending = grant.browser;
      const state = query.get('state');
      if (!pending || !state || query.getAll('state').length !== 1 || !constantTimeEquals(state, pending.state)) {
        result = 'state_mismatch';
        return undefined;
      }

      if (pending.expiresAt <= Date.now()) {
        result = 'expired';
        return grantRecord({ ...grant, browser: undefined, loginError: 'login_expired' });
      }

      if (query.has('error')) {
        const errCode = query.get('error');
        result = errCode === 'access_denied' ? 'denied' : 'authorization_error';
        return grantRecord({
          ...grant,
          browser: undefined,
          loginError: result === 'denied' ? 'login_denied' : 'login_incomplete',
        });
      }

      const issuers = query.getAll('iss');
      const issuer = issuers.length === 1 ? issuers[0].replace(/\/+$/u, '') : undefined;
      if (!issuer || !validIssuers.has(issuer)) {
        result = 'issuer_mismatch';
        return grantRecord({ ...grant, browser: undefined, loginError: 'login_incomplete' });
      }

      const code = query.get('code');
      if (!code || query.getAll('code').length !== 1) {
        result = 'missing_code';
        return grantRecord({ ...grant, browser: undefined, loginError: 'login_incomplete' });
      }

      try {
        const authorization = await this.exchangeCode(code, pending.verifier, pending.redirectUri);
        result = 'success';
        return grantRecord({ ...grant, browser: undefined, loginError: undefined, authorization });
      } catch {
        result = 'callback_error';
        return grantRecord({ ...grant, browser: undefined, loginError: 'login_incomplete' });
      }
    });

    return result;
  }

  private async exchangeCode(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ): Promise<StoredAuthorization> {
    const response = await fetch(`${this.baseUrl}/api/oauth/dsh/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: DSH_OAUTH_CLIENT_ID,
        code,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });

    const envelope = await response.json().catch(() => null) as {
      success?: boolean;
      data?: {
        access_token?: string;
        expires_in?: number;
        token_id?: string;
        token_name?: string;
        user?: DongleyaUserSummary;
      };
    } | null;

    const data = envelope?.data;
    if (!response.ok || !envelope?.success || !data?.access_token || !Number.isFinite(data.expires_in)) {
      throw new Error('换取懂了鸭访问令牌失败。');
    }

    return {
      accessToken: data.access_token,
      expiresAt: Date.now() + Number(data.expires_in) * 1000,
      tokenId: data.token_id,
      tokenName: data.token_name,
      user: data.user,
    };
  }

  /** 在限定时间内轮询等待浏览器回调写入令牌。 */
  async waitForBrowserAuthorization(timeoutMs: number, signal?: AbortSignal): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      signal?.throwIfAborted();
      const grant = grantOf(await this.store.readRecord(this.key));
      if (grant.loginError) throw new LoginAttemptError(grant.loginError);
      if (grant.authorization?.accessToken && grant.authorization.expiresAt > Date.now()) {
        return true;
      }
      if (!grant.browser) {
        throw new LoginRequired();
      }
      if (grant.browser.expiresAt <= Date.now()) {
        throw new LoginAttemptError('login_expired');
      }
      await sleep(Math.min(800, Math.max(50, deadline - Date.now())), undefined, { signal });
    }
    return false;
  }

  /** 清除本地授权记录并返回被清除的旧令牌供服务端撤销。 */
  async clearAuthorization(signal?: AbortSignal): Promise<{ previousToken?: string; hadPending: boolean }> {
    let previousToken: string | undefined;
    let hadPending = false;
    await this.store.modifyRecord(this.key, async (current) => {
      signal?.throwIfAborted();
      const grant = grantOf(current);
      if (!grant.authorization && !grant.browser && !grant.loginError) return undefined;
      previousToken = grant.authorization?.accessToken;
      hadPending = Boolean(grant.browser);
      return grantRecord({ ...grant, authorization: undefined, browser: undefined, loginError: undefined });
    });
    return { previousToken, hadPending };
  }
}
