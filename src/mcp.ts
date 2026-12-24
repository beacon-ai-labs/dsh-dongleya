import { setTimeout as sleep } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import type { Connection, DongleyaApi } from './api';
import { check, object, result, safeCode, type Fields } from './cloud';
import { contentModes, rpcScopes, type RpcTool, type Scope } from './scopes';

export class CloudError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus?: number,
    readonly required?: Scope,
    readonly retryAfter?: number,
    readonly unknownOutcome = false,
  ) {
    super(code);
  }
}
function retry(seconds: unknown, response: Response) {
  const raw = seconds ?? response.headers.get('retry-after');
  if (raw == null) return;
  const n = Number(raw);
  const delay = Number.isFinite(n) ? n : (Date.parse(String(raw)) - Date.now()) / 1000;
  if (Number.isFinite(delay)) return Math.max(0, Math.ceil(delay));
}
export class CreationMcp {
  private cache?: { id: string; until: number; tools: RpcTool[]; modes: string[] };
  constructor(readonly api: DongleyaApi) {}

  clear() {
    this.cache = undefined;
  }

  modes(c: Connection) {
    return this.cache?.id === c.id ? this.cache.modes : [];
  }

  async list(c: Connection, signal?: AbortSignal, refresh = false) {
    // Discovery may be cached longer than an authorization. Older grants can lack scope metadata.
    const allowed = (tools: RpcTool[]) => c.scopesKnown
      ? tools.filter(tool => c.scopes.includes(rpcScopes[tool])) : tools;
    if (!refresh && this.cache?.id === c.id && this.cache.until > Date.now()) return allowed(this.cache.tools);
    const response = await this.rpc(c, undefined, {}, signal, 10000);
    if (!Array.isArray(response.tools)) throw new CloudError('PROTOCOL');
    const tools = (Object.keys(rpcScopes) as RpcTool[]).filter((name) =>
      (response.tools as unknown[]).some((t) => object(t) && t.name === name),
    );
    const create = response.tools.find((t) => object(t) && t.name === 'create_task');
    const advertised = create?.inputSchema?.properties?.content_mode?.enum;
    const modes = contentModes.filter((mode) => Array.isArray(advertised) && advertised.includes(mode));
    this.cache = { id: c.id, until: Date.now() + 60000, tools, modes };
    return allowed(tools);
  }

  async call(c: Connection, tool: RpcTool, args: Fields, signal?: AbortSignal) {
    const timeout = tool === 'wait_task' ? (args.timeout_sec ? 80000 : 25000) : 30000;
    let payload: Fields;
    for (let attempt = 0; ; attempt++) {
      try {
        payload = await this.rpc(c, tool, args, signal, timeout);
        break;
      } catch (err) {
        if (
          !(err instanceof CloudError) ||
          (tool !== 'list_tasks' && tool !== 'list_works' && tool !== 'get_account') ||
          attempt >= 2 ||
          !(err.httpStatus === 429 || err.code === 'RATE_LIMIT_EXCEEDED') ||
          (err.retryAfter ?? 0) > 10
        )
          throw err;
        await sleep((err.retryAfter ?? attempt + 1) * 1000, undefined, { signal });
        if ((await this.api.snapshot()).id !== c.id) throw new CloudError('CONNECTION_CHANGED');
      }
    }
    try {
      return result(tool, args, payload, this.api.baseUrl);
    } catch {
      throw new CloudError('PROTOCOL', undefined, undefined, undefined, true);
    }
  }

  private async rpc(
    c: Connection,
    tool: RpcTool | undefined,
    args: Fields,
    signal: AbortSignal | undefined,
    timeout: number,
  ): Promise<Fields> {
    if (tool && c.scopesKnown && !c.scopes.includes(rpcScopes[tool]))
      throw new CloudError('AGENT_TOKEN_CREATION_NOT_ALLOWED', 403, rpcScopes[tool]);
    const id = randomUUID();
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id,
      method: tool ? 'tools/call' : 'tools/list',
      params: tool ? { name: tool, arguments: args } : {},
    });
    if (Buffer.byteLength(body) > 256 * 1024) throw new CloudError('REQUEST_TOO_LARGE');
    const deadline = AbortSignal.timeout(timeout);
    const combined = signal ? AbortSignal.any([deadline, signal]) : deadline;
    let res: Response;
    let raw: string;
    try {
      res = await fetch(this.api.baseUrl + '/api/mcp/agent/creation-tasks', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'X-Agent-Token': c.token },
        redirect: 'error',
        cache: 'no-store',
        signal: combined,
        body,
      });
      raw = await res.text();
    } catch {
      throw new CloudError(combined.aborted ? 'TIMEOUT' : 'NETWORK', undefined, undefined, undefined, true);
    }
    if (res.status === 401) {
      this.clear();
      return this.api.handleUnauthorized(c.token, c.fixed);
    }
    const status = res.status;
    try {
      if (raw.includes(c.token) && c.token.length >= 16)
        throw new CloudError('PROTOCOL', status, undefined, undefined, true);
      const rpc = JSON.parse(raw);
      check(rpc?.jsonrpc === '2.0' && rpc.id === id);
      if (rpc.error || !res.ok) {
        const data = rpc.error?.data;
        const code = safeCode(data?.code) ?? 'HTTP_' + status;
        const required =
          tool &&
          status === 403 &&
          code === 'AGENT_TOKEN_CREATION_NOT_ALLOWED' &&
          data.required_scope === rpcScopes[tool]
            ? rpcScopes[tool]
            : undefined;
        if (required) this.clear();
        throw new CloudError(
          code,
          status,
          required,
          retry(data?.retry_after_sec, res),
          (status >= 500 && code !== 'SERVICE_UNAVAILABLE') || (res.ok && !safeCode(data?.code)),
        );
      }
      const r = rpc.result;
      check(object(r));
      if (!tool) return r;
      check(Array.isArray(r.content) && (r.isError === undefined || typeof r.isError === 'boolean'));
      const payload = JSON.parse(
        r.content.find((p) => p?.type === 'text' && typeof p.text === 'string')?.text,
      );
      check(object(payload));
      if (r.isError) {
        const code = safeCode(payload.error_code);
        throw new CloudError(
          code ?? 'TOOL_ERROR',
          status,
          undefined,
          retry(payload.retry_after_sec, res),
          !code,
        );
      }
      return payload;
    } catch (error) {
      if (error instanceof CloudError) throw error;
      throw new CloudError(
        status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'PROTOCOL',
        status,
        undefined,
        retry(null, res),
        status !== 429,
      );
    }
  }
}
