import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseScopes, requestedScopes, type Scope } from './scopes';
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
  connectionId?: string;
  optionalScopes?: Scope[];
  user?: DongleyaUserSummary;
}

export interface BrowserLoginChallenge {
  attemptId: string;
  ownerRef?: string;
  requested: Scope[];
  extend?: boolean;
  required?: Scope;
  previous?: string;
  exchanging?: boolean;
  activityVersion: number;
  state: string;
  verifier: string;
  redirectUri: string;
  authorizeUrl: string;
  expiresAt: number;
}

export class UnresolvedSubmission extends Error {}

// An unanswered write outlives its in-memory replay window. Only an explicit
// acknowledgement may release the reservation, never passage of time alone.
export const recoveryMs = 15 * 60 * 1000;

export function finishedTask(status: string) {
  return ['completed', 'stopped', 'failed', 'insufficient_credits'].includes(status);
}

export function unresolved(entry: Activity) {
  return entry.status === 'submitting' || entry.status === 'outcome_unknown';
}

export interface Activity {
  ref: string;
  session: string;
  status: string;
  updated: number;
  task?: string;
  round?: string;
  key?: string;
  digest?: string;
}

interface Retired {
  auth: StoredAuthorization;
  attempts: number;
  next: number;
}

type SiteGrant = {
  candidate?: StoredAuthorization;
  lastAttempt?: string;
  lastConnectionId?: string;
  retired?: Retired[];
  manualRevoke?: boolean;
  activity?: Activity[];
  activityVersion?: number;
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
  identity_missing: '无法确认是同一账号。已保留原连接。如需换号或重试，请先在设置中退出登录，再重新连接。',
  identity_changed: '网页端已切换账号。已保留原连接。如需换号或重试，请先在设置中退出登录，再重新连接。',
  scope_missing: '没有获得所需权限，原连接已保留。',
  active_tasks: '更换连接后不能再操作原任务。请先完成、停止任务或到网页处理。',
  connection_changed: '连接已发生变化，请刷新后重试。',
  login_expired: '懂了鸭授权链接已过期，请重新发起授权。',
  login_denied: '你已取消懂了鸭登录授权，如需继续可重新授权。',
  login_incomplete: '懂了鸭浏览器授权未完成，请重试。',
} as const;

export class ProfileUnavailable extends Error {}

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
    payload: JSON.parse(JSON.stringify(payload)),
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

  private async read() {
    return grantOf(await this.store.readRecord(this.key));
  }

  private async change(mutate: (grant: SiteGrant) => SiteGrant | undefined) {
    return grantOf(
      await this.store.modifyRecord(this.key, async (record) => {
        const next = mutate(grantOf(record));
        return next && grantRecord(next);
      }),
    );
  }

  async connection() {
    let auth = await this.readStored();
    if (!auth) throw new LoginRequired();
    if (!auth.connectionId) {
      const token = auth.accessToken;
      const grant = await this.change((g) => {
        if (g.authorization?.accessToken !== token || g.authorization.connectionId) return;
        return { ...g, authorization: { ...g.authorization, connectionId: randomUUID() } };
      });
      auth = grant.authorization;
    }
    if (!auth?.connectionId || auth.expiresAt <= Date.now()) throw new LoginRequired();
    return { ...auth, connectionId: auth.connectionId };
  }

  async sync(token: string, user: DongleyaUserSummary, scope?: string) {
    await this.change((g) => {
      if (g.authorization?.accessToken !== token) return;
      return { ...g, authorization: { ...g.authorization, user, optionalScopes: parseScopes(scope) } };
    });
  }

  async activities(id: string) {
    const g = await this.read();
    return g.authorization?.connectionId === id ? (g.activity ?? []) : [];
  }

  async acknowledge(id: string, ref: string, digest: string) {
    await this.change((g) => {
      const records = g.activity ?? [];
      const entry = records.find(a => a.ref === ref);
      if (g.authorization?.connectionId !== id || !entry || entry.digest !== digest ||
          !unresolved(entry) || Date.now() - entry.updated < recoveryMs)
        throw new UnresolvedSubmission();
      return {
        ...g,
        activity: records.filter(a => a !== entry),
        activityVersion: (g.activityVersion ?? 0) + 1,
      };
    });
  }

  async record(id: string, entry: Activity) {
    await this.change((g) => {
      if (g.authorization?.connectionId !== id) throw new LoginAttemptError('connection_changed');
      // Reserve the request inside the credential store's atomic update, including across windows.
      if (entry.status === 'submitting' && entry.digest && g.activity?.some(a =>
        a.ref !== entry.ref && a.digest === entry.digest && unresolved(a)))
        throw new UnresolvedSubmission();
      const existing = g.activity?.find((a) => a.ref === entry.ref);
      if (
        existing &&
        existing.status === entry.status &&
        existing.task === entry.task &&
        existing.round === entry.round &&
        existing.key === entry.key &&
        existing.digest === entry.digest
      )
        return;
      const others = (g.activity ?? [])
        .filter((a) => a.ref !== entry.ref)
        .map((a) => {
          if (!entry.task || a.task !== entry.task || !active(a) || unresolved(a)) return a;
          const finished = finishedTask(entry.status);
          if (!finished && entry.status !== 'running' && entry.status !== 'needs_input') return a;
          // Keep the current reference in each chat. A second read does not start a round.
          if (entry.round && entry.round === a.round && (finished || entry.session !== a.session))
            return { ...a, status: entry.status, updated: entry.updated };
          return { ...a, status: 'superseded' };
        });
      const records = [entry, ...others];
      let finished = 0;
      const activity = records.filter(
        (a) => active(a) || (Date.now() - a.updated < 7 * 86400000 && ++finished <= 50),
      );
      return { ...g, activity, activityVersion: (g.activityVersion ?? 0) + 1 };
    });
  }

  async startBrowserLogin(
    redirectUri: string,
    deviceLabel?: string,
    signal?: AbortSignal,
    options: { ownerRef?: string; scopes?: Scope[]; extend?: boolean; required?: Scope; expected?: string; allowDetach?: boolean } = {},
  ) {
    const current = (await this.readStored()) ? await this.connection() : undefined;
    if (
      (options.ownerRef && current?.connectionId !== options.expected) ||
      ((options.required || options.extend) && (!current || current.connectionId !== options.expected))
    ) {
      throw new LoginAttemptError('connection_changed');
    }
    const requested = requestedScopes([
      ...(options.scopes ?? []),
      ...(current?.optionalScopes ?? []),
      ...(options.required ? [options.required] : []),
    ]);
    const grant = await this.change((g) => {
      signal?.throwIfAborted();
      if (
        g.authorization &&
        g.authorization.expiresAt > Date.now() &&
        g.authorization.connectionId !== current?.connectionId
      ) {
        throw new LoginAttemptError('connection_changed');
      }
      // A crashed client may leave a reservation behind. Keep the normal
      // detach warning, but allow a deliberate grant change after the replay window.
      if (current && g.activity?.some((a) =>
        (a.status === 'submitting' && Date.now() - a.updated < recoveryMs) ||
        (active(a) && !options.allowDetach))) {
        throw new LoginAttemptError('active_tasks');
      }
      const pending = g.browser;
      if (pending?.exchanging && pending.expiresAt > Date.now()) throw new LoginAttemptError('login_incomplete');
      if (
        pending?.attemptId &&
        pending.ownerRef === options.ownerRef &&
        pending.expiresAt > Date.now() + 15000 &&
        pending.redirectUri === redirectUri &&
        pending.previous === current?.connectionId &&
        pending.required === options.required &&
        pending.extend === options.extend &&
        pending.requested.join(' ') === requested.join(' ') &&
        pending.activityVersion === (g.activityVersion ?? 0)
      )
        return;
      const state = randomBytes(24).toString('base64url');
      const verifier = randomBytes(32).toString('base64url');
      const url = new URL('/oauth/dsh/authorize', this.baseUrl);
      url.search = new URLSearchParams({
        client_id: DSH_OAUTH_CLIENT_ID,
        redirect_uri: redirectUri,
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
        source: 'dsh_plugin',
        channel_link: 'dsh_plugin',
      }).toString();
      if (deviceLabel?.trim()) url.searchParams.set('device_label', deviceLabel.trim().slice(0, 40));
      if (requested.length) url.searchParams.set('scope', requested.join(' '));
      const browser: BrowserLoginChallenge = {
        attemptId: randomUUID(),
        ownerRef: options.ownerRef,
        state,
        verifier,
        redirectUri,
        requested,
        required: options.required,
        extend: options.extend,
        previous: current?.connectionId,
        activityVersion: g.activityVersion ?? 0,
        authorizeUrl: url.href,
        expiresAt: Date.now() + LOGIN_TTL_MS,
      };
      return { ...retire(g, g.candidate), candidate: undefined, browser, loginError: undefined };
    });
    const b = grant.browser!;
    return {
      authorize_url: b.authorizeUrl,
      attempt_id: b.attemptId,
      expires_in: Math.ceil((b.expiresAt - Date.now()) / 1000),
      expires_at: b.expiresAt,
    };
  }

  async cancel(attempt?: string) {
    await this.change((g) => {
      if (!g.browser || (attempt && g.browser.attemptId !== attempt)) return;
      return {
        ...retire(g, g.candidate),
        candidate: undefined,
        lastAttempt: g.browser.attemptId,
        browser: undefined,
        loginError: 'login_denied',
      };
    });
    this.schedule();
  }

  async profile(auth: StoredAuthorization) {
    const res = await fetch(this.baseUrl + '/api/oauth/dsh/whoami', {
      headers: { 'X-Agent-Token': auth.accessToken },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    }).catch(() => { throw new ProfileUnavailable(); });
    if (res.status >= 500 || res.status === 429) throw new ProfileUnavailable();
    const body = await res.json();
    if (
      !res.ok ||
      body?.success !== true ||
      !body.data?.user ||
      (auth.tokenId && body.data.token?.id !== auth.tokenId)
    ) {
      throw new LoginAttemptError('login_incomplete');
    }
    return body.data as { user: DongleyaUserSummary; scope?: string };
  }

  async completeBrowserCallback(
    query: URLSearchParams,
    isCurrent = () => true,
    redirectUri?: string,
  ): Promise<BrowserCallbackResult> {
    let result: BrowserCallbackResult = 'state_mismatch';
    let pending: BrowserLoginChallenge | undefined;
    const unique = (name: string) => (query.getAll(name).length === 1 ? query.get(name) : null);
    const state = unique('state');
    const code = unique('code');
    const before = await this.change((g) => {
      const b = g.browser;
      if (!b || b.exchanging || !state || !constantTimeEquals(state, b.state)) return;
      if (redirectUri && b.redirectUri !== redirectUri) return;
      if (b.expiresAt <= Date.now()) result = 'expired';
      else if (query.has('error')) result = unique('error') === 'access_denied' ? 'denied' : 'authorization_error';
      else if (!allowedOauthIssuers(this.baseUrl).has(unique('iss')?.replace(/\/+$/u, '') ?? ''))
        result = 'issuer_mismatch';
      else if (!code) result = 'missing_code';
      else {
        pending = b;
        return { ...g, browser: { ...b, exchanging: true } };
      }
      return {
        ...g,
        browser: undefined,
        lastAttempt: b.attemptId,
        loginError:
          result === 'denied' ? 'login_denied' : result === 'expired' ? 'login_expired' : 'login_incomplete',
      };
    });
    if (!pending || !code) return result;
    const b = pending;
    const old = before.authorization;
    const check = (g: SiteGrant) => {
      if (
        !isCurrent() ||
        !g.browser?.exchanging ||
        g.browser.attemptId !== b.attemptId ||
        g.authorization?.accessToken !== old?.accessToken ||
        b.expiresAt <= Date.now() ||
        b.previous !== (old && old.expiresAt > Date.now() ? old.connectionId : undefined)
      ) {
        throw new LoginAttemptError('connection_changed');
      }
      if ((g.activityVersion ?? 0) !== b.activityVersion) throw new LoginAttemptError('active_tasks');
    };
    let candidate: StoredAuthorization | undefined;
    try {
      check(before);
      candidate = await this.exchangeCode(code, b);
      const fresh = candidate;
      if (fresh.accessToken === old?.accessToken) throw new LoginAttemptError('login_incomplete');
      await this.change((g) => {
        check(g);
        return { ...g, candidate: fresh };
      });
      const saved = await this.read();
      check(saved);
      if (saved.candidate?.accessToken !== fresh.accessToken) throw new LoginAttemptError('login_incomplete');
      if (b.previous && old) {
        if (!fresh.tokenId || fresh.expiresAt <= Date.now()) throw new LoginAttemptError('login_incomplete');
        const oldId = old.user?.displayId || (await this.profile(old)).user.displayId;
        const info = await this.profile(fresh);
        if (!oldId?.trim() || !fresh.user?.displayId?.trim() || !info.user.displayId?.trim()) {
          throw new LoginAttemptError('identity_missing');
        }
        if (oldId !== fresh.user.displayId || oldId !== info.user.displayId)
          throw new LoginAttemptError('identity_changed');
        const verified = parseScopes(info.scope);
        fresh.optionalScopes = fresh.optionalScopes?.filter((scope) => verified.includes(scope));
        if (b.extend) {
          const retained = old.optionalScopes ?? [];
          const granted = fresh.optionalScopes ?? [];
          if (retained.some(scope => !granted.includes(scope)) ||
              !granted.some(scope => b.requested.includes(scope) && !retained.includes(scope))) {
            throw new LoginAttemptError('scope_missing');
          }
        }
        if (b.required && !fresh.optionalScopes?.includes(b.required)) throw new LoginAttemptError('scope_missing');
      }
      // 原子替换时一并持久化旧凭据的清理工作。撤销只使用旧快照。
      const committed = await this.change((g) => {
        check(g);
        if (g.candidate?.accessToken !== fresh.accessToken) throw new LoginAttemptError('login_incomplete');
        return retire(
          {
            ...g,
            authorization: fresh,
            candidate: undefined,
            browser: undefined,
            activity: [],
            loginError: undefined,
            lastAttempt: b.attemptId,
            lastConnectionId: fresh.connectionId,
          },
          old,
        );
      });
      if (committed.authorization?.accessToken !== fresh.accessToken) throw new LoginAttemptError('login_incomplete');
      this.schedule();
      return 'success';
    } catch (error) {
      // 写后抛错时必须复读，不能误撤已经生效的新令牌。
      const g = await this.read().catch(() => null);
      if (!g) return 'callback_error';
      if (
        candidate &&
        g.authorization?.accessToken === candidate.accessToken &&
        candidate.accessToken !== old?.accessToken
      ) {
        this.schedule();
        return 'success';
      }
      const unused = candidate?.accessToken !== old?.accessToken ? candidate : undefined;
      try {
        await this.change((current) => {
          if (current.browser?.attemptId !== b.attemptId) return retire(current, unused);
          return retire(
            {
              ...current,
              browser: undefined,
              candidate: undefined,
              lastAttempt: b.attemptId,
              loginError: error instanceof LoginAttemptError ? error.code : 'login_incomplete',
            },
            unused,
          );
        });
        if (unused) await this.drain();
      } catch {
        if (unused && unused.accessToken !== g.authorization?.accessToken) await this.revoke(unused.accessToken);
      }
      return 'callback_error';
    }
  }

  private async exchangeCode(code: string, pending: BrowserLoginChallenge): Promise<StoredAuthorization> {
    const response = await fetch(this.baseUrl + '/api/oauth/dsh/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: DSH_OAUTH_CLIENT_ID,
        code,
        code_verifier: pending.verifier,
        redirect_uri: pending.redirectUri,
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
    const body = await response.json();
    const data = body?.data;
    if (
      !response.ok ||
      !body.success ||
      typeof data?.access_token !== 'string' ||
      !data.access_token ||
      !Number.isFinite(data.expires_in) ||
      data.expires_in <= 0
    )
      throw new LoginAttemptError('login_incomplete');
    return {
      accessToken: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000,
      tokenId: data.token_id,
      tokenName: data.token_name,
      user: data.user,
      connectionId: randomUUID(),
      optionalScopes: parseScopes(data.scope),
    };
  }

  // Read the attempt and its grant together. A different login cannot complete this card.
  async cardGrant(attempt: string) {
    const g = await this.read();
    if (g.browser?.attemptId === attempt && g.browser.expiresAt > Date.now()) return;
    if (g.browser || g.lastAttempt !== attempt) throw new LoginAttemptError('login_expired');
    if (g.loginError) throw new LoginAttemptError(g.loginError);
    const auth = g.authorization;
    if (!auth?.connectionId || auth.connectionId !== g.lastConnectionId || auth.expiresAt <= Date.now())
      throw new LoginAttemptError('connection_changed');
    return auth;
  }

  async waitForBrowserAuthorization(timeoutMs: number, signal?: AbortSignal, attempt?: string): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    do {
      signal?.throwIfAborted();
      const grant = await this.read();
      const b = grant.browser;
      if (attempt && attempt !== (b?.attemptId ?? grant.lastAttempt)) throw new LoginAttemptError('login_expired');
      if (!b) {
        if (grant.loginError && (attempt || !grant.authorization)) throw new LoginAttemptError(grant.loginError);
        if (grant.authorization && grant.authorization.expiresAt > Date.now()) return true;
        throw new LoginRequired();
      }
      attempt ??= b.attemptId;
      if (b.expiresAt <= Date.now()) throw new LoginAttemptError('login_expired');
      await sleep(Math.min(800, Math.max(1, deadline - Date.now())), undefined, { signal });
    } while (Date.now() < deadline);
    return false;
  }

  async clearAuthorization(signal?: AbortSignal) {
    let previousToken: string | undefined;
    let hadPending = false;
    await this.change((g) => {
      signal?.throwIfAborted();
      previousToken = g.authorization?.accessToken;
      hadPending = Boolean(g.browser);
      return retire(
        {
          ...g,
          authorization: undefined,
          candidate: undefined,
          activity: [],
          browser: undefined,
          loginError: undefined,
          lastAttempt: undefined,
        },
        g.candidate,
      );
    });
    this.schedule();
    return { previousToken, hadPending };
  }

  private timer?: NodeJS.Timeout;
  private stopped = false;
  private running?: Promise<void>;

  async revoke(token: string) {
    try {
      const res = await fetch(this.baseUrl + '/api/oauth/dsh/revoke', {
        method: 'POST',
        headers: { 'X-Agent-Token': token },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      return res.ok && (await res.json())?.success === true;
    } catch {
      return false;
    }
  }

  async warning() {
    const g = await this.read();
    return Boolean(g.manualRevoke || g.retired?.length);
  }

  dispose() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private schedule(delay = 0) {
    if (this.stopped) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.drain().catch(() => this.schedule(30000));
    }, delay);
    this.timer.unref();
  }

  drain() {
    return (this.running ??= this.cleanup().finally(() => {
      this.running = undefined;
    }));
  }

  private async cleanup() {
    let g = await this.read();
    if (g.candidate && (!g.browser || g.browser.expiresAt <= Date.now())) {
      g = await this.change((current) => {
        if (current.browser && current.browser.expiresAt > Date.now()) return;
        return retire({ ...current, browser: undefined, candidate: undefined }, current.candidate);
      });
    }
    for (const item of g.retired ?? []) {
      const token = item.auth.accessToken;
      if (item.next > Date.now() || token === g.authorization?.accessToken) continue;
      const done = item.auth.expiresAt <= Date.now() || (await this.revoke(token));
      g = await this.change((current) => {
        const retired = current.retired?.filter((r) => r.auth.accessToken !== token) ?? [];
        const delay = [30000, 300000, 1800000][item.attempts];
        if (!done && delay) retired.push({ ...item, attempts: item.attempts + 1, next: Date.now() + delay });
        return { ...current, retired, manualRevoke: current.manualRevoke || (!done && !delay) };
      });
    }
    const times = (g.retired ?? []).map((r) => r.next);
    if (g.candidate && g.browser) times.push(g.browser.expiresAt);
    if (times.length) this.schedule(Math.max(1000, Math.min(...times) - Date.now()));
  }
}

function retire(grant: SiteGrant, auth?: StoredAuthorization): SiteGrant {
  if (
    !auth ||
    auth.accessToken === grant.authorization?.accessToken ||
    grant.retired?.some((r) => r.auth.accessToken === auth.accessToken)
  )
    return grant;
  return { ...grant, retired: [...(grant.retired ?? []), { auth, attempts: 0, next: Date.now() }] };
}

export function active(entry: Activity) {
  return ['submitting', 'running', 'submitted', 'needs_input', 'outcome_unknown', 'stop_unconfirmed'].includes(
    entry.status,
  );
}
