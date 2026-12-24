import { randomUUID } from 'node:crypto';
import { parseScopes, type Scope } from './scopes';
import { DongleyaAuthorization, type DongleyaUserSummary, FixedTokenRejected, LoginRequired } from './auth';

export const DONGLEYA_PLUGIN_SKILL_NAME = 'dsh-dongleya';
export const DONGLEYA_PLUGIN_SKILL_VERSION = '2.8.6';

export interface UnpublishedDraftItem {
  id: string;
  title: string;
  version: number;
  updatedAt: number;
  sourceType?: string;
  coverUrl?: string;
}

export interface UploadWorkResult {
  id: string;
  title: string;
  outcome: 'created' | 'updated';
  reason?: string;
  version: number;
  previewUrl: string;
}

export interface Connection {
  token: string;
  fixed: boolean;
  id: string;
  scopes: Scope[];
  scopesKnown?: boolean;
}

export interface WhoamiResult {
  scope?: string;
  user: DongleyaUserSummary;
  token: {
    id: string;
    name: string;
    expiresAt: string;
  } | null;
}

export interface DraftSourceResult {
  creationId: string;
  title: string;
  version: number;
  updatedAt: number;
  source: {
    kind: string;
    fileName?: string;
    content?: string;
    html?: string;
  };
}

export class DongleyaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string | number,
  ) {
    super(message);
  }
}

export class DongleyaApi {
  constructor(
    readonly baseUrl: string,
    readonly auth: DongleyaAuthorization,
    private readonly fixedToken: () => string | undefined,
  ) {}

  get usesFixedToken(): boolean {
    return Boolean(this.fixedToken()?.trim());
  }

  private fixed?: Connection;

  async snapshot(): Promise<Connection> {
    const token = this.fixedToken()?.trim();
    if (token) {
      if (this.fixed?.token !== token) this.fixed = { token, fixed: true, id: randomUUID(), scopes: [] };
      return this.fixed;
    }
    this.fixed = undefined;
    const auth = await this.auth.connection();
    return { token: auth.accessToken, fixed: false, id: auth.connectionId,
      scopes: auth.optionalScopes ?? [], scopesKnown: auth.optionalScopes !== undefined };
  }

  async handleUnauthorized(token: string, fixed: boolean): Promise<never> {
    if (fixed) throw new FixedTokenRejected();
    await this.auth.invalidate(token);
    throw new LoginRequired();
  }

  private async requestJson<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST';
      body?: unknown;
      signal?: AbortSignal;
      timeoutMs?: number;
      connection?: Connection;
    } = {},
  ): Promise<T> {
    const { token, fixed } = options.connection ?? (await this.snapshot());
    const timeout = AbortSignal.timeout(options.timeoutMs ?? 30_000);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'X-Agent-Token': token,
        ...(options.body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
      redirect: 'error',
      signal,
    });

    const payload = (await response.json().catch(() => null)) as {
      success?: boolean;
      data?: T;
      message?: string;
      error?: string | { message?: string; code?: string | number };
      code?: string | number;
    } | null;

    if (response.status === 401) {
      return this.handleUnauthorized(token, fixed);
    }

    if (!response.ok || payload?.success === false) {
      const msg = `懂了鸭接口请求失败（HTTP ${response.status}）`;
      const code = payload?.code ?? (typeof payload?.error === 'object' ? payload?.error?.code : undefined);
      throw new DongleyaApiError(msg, response.status, code);
    }

    if (!payload || !('data' in payload)) {
      throw new DongleyaApiError('懂了鸭接口返回格式异常。', response.status);
    }
    return payload.data as T;
  }

  private async callMcpTool<T>(name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
    const { token, fixed } = await this.snapshot();
    const timeout = AbortSignal.timeout(30_000);
    const mergedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;

    const response = await fetch(`${this.baseUrl}/api/mcp/agent/content-assets`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Agent-Token': token,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
      cache: 'no-store',
      redirect: 'error',
      signal: mergedSignal,
    });

    if (response.status === 401) {
      return this.handleUnauthorized(token, fixed);
    }

    const rpc = (await response.json().catch(() => null)) as {
      result?: { content?: { type?: string; text?: string }[] };
      error?: { message?: string; data?: { code?: string | number } };
    } | null;

    if (!response.ok || rpc?.error) {
      const code = rpc?.error?.data?.code;
      if (response.status === 403 || code === 40100 || code === 40101) {
        if (fixed) throw new FixedTokenRejected();
      }
      throw new DongleyaApiError(`MCP 调用失败（HTTP ${response.status}）`, response.status, code);
    }

    const text = rpc?.result?.content?.find((item) => item.type === 'text')?.text;
    if (!text) {
      throw new DongleyaApiError('MCP 未返回有效工具结果。', response.status);
    }
    return JSON.parse(text) as T;
  }

  /** 查询当前已连接账号资料。 */
  async whoami(signal?: AbortSignal): Promise<WhoamiResult> {
    const connection = await this.snapshot();
    const info = await this.requestJson<WhoamiResult>('/api/oauth/dsh/whoami', {
      signal,
      connection,
      timeoutMs: 10_000,
    });
    if (!info?.user) throw new DongleyaApiError('账号信息无效。', 502);
    if (!connection.fixed) await this.auth.sync(connection.token, info.user, info.scope);
    else this.fixed = { ...connection, scopes: parseScopes(info.scope), scopesKnown: typeof info.scope === 'string' };
    return info;
  }

  /** 获取当前账号的单文件 HTML 上传体积上限（字节）。 */
  async getHtmlUploadLimit(signal?: AbortSignal): Promise<{ maxBytes: number }> {
    return this.callMcpTool<{ maxBytes: number }>('get_my_html_upload_limit', {}, signal);
  }

  /** 两段式上传本地 HTML 并导入为懂了鸭云端未发布草稿。 */
  async uploadHtmlWork(input: {
    html: string;
    fileName: string;
    title?: string;
    targetCreationId?: string;
    signal?: AbortSignal;
  }): Promise<UploadWorkResult> {
    const connection = await this.snapshot();
    const prepared = await this.requestJson<{
      uploadId: string;
      uploadToken: string;
      uploadUrl: string;
      maxBytes: number;
    }>('/api/agent/content-assets/uploads', {
      method: 'POST',
      body: {
        fileName: input.fileName,
        contentType: 'text/html',
      },
      connection,
      signal: input.signal,
    });

    const bytes = Buffer.byteLength(input.html, 'utf8');
    if (bytes > prepared.maxBytes) {
      throw new DongleyaApiError(`作品体积（${bytes} 字节）超过当前账号上限（${prepared.maxBytes} 字节）。`, 400);
    }

    if (
      prepared.uploadUrl !==
      this.baseUrl + '/api/agent/content-assets/uploads/' + encodeURIComponent(prepared.uploadId)
    )
      throw new DongleyaApiError('上传地址异常。', 400);
    const form = new FormData();
    form.append('file', new Blob([input.html], { type: 'text/html' }), input.fileName);

    const timeout = AbortSignal.timeout(60_000);
    const uploadSignal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
    const uploadResponse = await fetch(prepared.uploadUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${prepared.uploadToken}` },
      body: form,
      cache: 'no-store',
      redirect: 'error',
      signal: uploadSignal,
    });
    const uploadJson = (await uploadResponse.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;
    if (!uploadResponse.ok || uploadJson?.success === false) {
      throw new DongleyaApiError(`上传文件失败（HTTP ${uploadResponse.status}）`, uploadResponse.status);
    }

    return this.requestJson<UploadWorkResult>('/api/agent/content-assets/imports', {
      method: 'POST',
      body: {
        sourceType: 'file',
        uploadId: prepared.uploadId,
        ...(input.title ? { title: input.title } : {}),
        ...(input.targetCreationId ? { targetCreationId: input.targetCreationId } : {}),
        skillName: DONGLEYA_PLUGIN_SKILL_NAME,
        skillVersion: DONGLEYA_PLUGIN_SKILL_VERSION,
      },
      connection,
      signal: input.signal,
      timeoutMs: 60_000,
    });
  }

  /** 列出当前账号未发布的云端草稿。 */
  async listDrafts(query?: string, limit = 20, signal?: AbortSignal): Promise<UnpublishedDraftItem[]> {
    const sp = new URLSearchParams();
    if (query?.trim()) sp.set('query', query.trim());
    sp.set('limit', String(Math.min(Math.max(1, Math.trunc(limit)), 20)));
    return this.requestJson<UnpublishedDraftItem[]>(`/api/agent/content-assets/drafts?${sp.toString()}`, { signal });
  }

  /** 拉取指定草稿的源码供本地继续编辑。 */
  async getDraftSource(creationId: string, signal?: AbortSignal): Promise<DraftSourceResult> {
    return this.callMcpTool<DraftSourceResult>('get_my_draft_source', { creationId }, signal);
  }

  /** 退出登录：清除本地凭证并通知服务端撤销对应个人令牌。 */
  async logout(signal?: AbortSignal): Promise<{ status: 'signed_out' | 'already_signed_out'; revoked?: boolean }> {
    const { previousToken, hadPending } = await this.auth.clearAuthorization(signal);
    if (!previousToken) {
      return { status: hadPending ? 'signed_out' : 'already_signed_out' };
    }
    try {
      const response = await fetch(`${this.baseUrl}/api/oauth/dsh/revoke`, {
        method: 'POST',
        headers: { 'X-Agent-Token': previousToken },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(4000),
      });
      await response.body?.cancel().catch(() => {});
      return { status: 'signed_out', revoked: response.ok };
    } catch {
      return { status: 'signed_out', revoked: false };
    }
  }
}
