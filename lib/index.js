// src/index.ts
import { readFileSync } from "node:fs";
import { mkdir as mkdir2, writeFile as writeFile2 } from "node:fs/promises";
import { hostname } from "node:os";
import { basename, dirname as dirname2, join as join3, relative as relative2 } from "node:path";
import { fileURLToPath } from "node:url";
import { defineTool } from "@deepseek-ai/dsh-tools";
import z from "@deepseek-ai/schemastery";

// src/auth.ts
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

// src/sites.ts
var DONGLEYA_SITES = {
  production: "https://dongleya.qq.com"
};
var DONGLEYA_SITE_OPTIONS = ["configured", "production"];
function trimBaseUrl(raw) {
  return raw.trim().replace(/\/+$/u, "");
}
function normalizeSiteUrl(raw) {
  const cleaned = trimBaseUrl(raw);
  if (!cleaned || !URL.canParse(cleaned)) {
    throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u683C\u5F0F\u65E0\u6548\u3002");
  }
  const url = new URL(cleaned);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u4E0D\u80FD\u5305\u542B\u8D26\u53F7\u4FE1\u606F\u6216\u67E5\u8BE2\u53C2\u6570\u3002");
  }
  const isLoopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname.toLowerCase());
  if (url.protocol === "https:" || url.protocol === "http:" && isLoopback) {
    return url.origin;
  }
  throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u5FC5\u987B\u4F7F\u7528 HTTPS\uFF0C\u6216\u4EC5\u5728\u672C\u673A\u8C03\u8BD5\u65F6\u4F7F\u7528\u56DE\u73AF HTTP\u3002");
}
function allowedOauthIssuers(baseUrl) {
  return /* @__PURE__ */ new Set([trimBaseUrl(baseUrl), DONGLEYA_SITES.production]);
}

// src/auth.ts
var DSH_OAUTH_CLIENT_ID = "dsh_plugin";
var DONGLEYA_CALLBACK_PATH = "dongleya/oauth/callback";
var LOGIN_TTL_MS = 5 * 60 * 1e3;
var LoginRequired = class extends Error {
  constructor() {
    super("\u5C1A\u672A\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\uFF0C\u8BF7\u5148\u70B9\u51FB\u6388\u6743\u5361\u7247\u4E2D\u7684\u300C\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743\u300D\u3002");
  }
};
var FixedTokenRejected = class extends Error {
  code = "fixed_token_rejected";
  constructor() {
    super("\u5F53\u524D\u914D\u7F6E\u7684\u56FA\u5B9A\u4E2A\u4EBA\u4EE4\u724C\u5DF2\u5931\u6548\u6216\u88AB\u64A4\u9500\uFF0C\u8BF7\u66F4\u65B0\u63D2\u4EF6\u914D\u7F6E\u4E2D\u7684 token \u6216\u6539\u7528\u4E00\u952E\u6D4F\u89C8\u5668\u6388\u6743\u3002");
  }
};
var loginErrorMessages = {
  login_expired: "\u61C2\u4E86\u9E2D\u6388\u6743\u94FE\u63A5\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u6388\u6743\u3002",
  login_denied: "\u4F60\u5DF2\u53D6\u6D88\u61C2\u4E86\u9E2D\u767B\u5F55\u6388\u6743\uFF0C\u5982\u9700\u7EE7\u7EED\u53EF\u91CD\u65B0\u6388\u6743\u3002",
  login_incomplete: "\u61C2\u4E86\u9E2D\u6D4F\u89C8\u5668\u6388\u6743\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5\u3002"
};
var LoginAttemptError = class extends Error {
  code;
  constructor(reason) {
    const code = Object.hasOwn(loginErrorMessages, reason) ? reason : "login_incomplete";
    super(loginErrorMessages[code]);
    this.code = code;
  }
};
function grantOf(record) {
  return record?.kind === "grant" && record.payload && typeof record.payload === "object" ? record.payload : {};
}
function grantRecord(payload) {
  return {
    kind: "grant",
    payload: Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== void 0))
  };
}
function constantTimeEquals(left, right) {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
function buildCallbackUrl(root) {
  if (!root || !URL.canParse(root)) return void 0;
  const url = new URL(root);
  if (!url.hostname || url.username || url.password) return void 0;
  const hostname2 = url.hostname.toLowerCase();
  if (["0.0.0.0", "[::]", "::"].includes(hostname2)) return void 0;
  const isLoopback = ["127.0.0.1", "localhost", "[::1]"].includes(hostname2);
  if (url.protocol === "http:") {
    const port = Number(url.port);
    if (!isLoopback || !Number.isInteger(port) || port < 1024 || port > 65535) return void 0;
    return new URL(`/${DONGLEYA_CALLBACK_PATH}`, url.origin);
  }
  if (url.protocol === "https:") {
    return new URL(`/${DONGLEYA_CALLBACK_PATH}`, url.origin);
  }
  return void 0;
}
var DongleyaAuthorization = class {
  constructor(store, baseUrl) {
    this.store = store;
    this.baseUrl = baseUrl;
    this.key = `dongleya/site-${createHash("sha256").update(baseUrl).digest("hex")}`;
  }
  key;
  /** 读取当前本地保存的凭证（不会自动发网请求）。 */
  async readStored() {
    const grant = grantOf(await this.store.readRecord(this.key));
    const auth = grant.authorization;
    if (!auth?.accessToken) return void 0;
    if (auth.expiresAt <= Date.now()) return void 0;
    return auth;
  }
  /** 获取当前有效令牌；缺失或过期时抛出 LoginRequired。 */
  async token() {
    const auth = await this.readStored();
    if (!auth) throw new LoginRequired();
    return auth.accessToken;
  }
  /** 收到 401 时清理本地已失效授权。 */
  async invalidate(rejectedToken) {
    await this.store.modifyRecord(this.key, async (current) => {
      const grant = grantOf(current);
      if (grant.authorization?.accessToken !== rejectedToken) return void 0;
      return grantRecord({ ...grant, authorization: void 0 });
    });
  }
  /** 创建或复用当前有效的 PKCE 浏览器授权挑战。 */
  async startBrowserLogin(redirectUri, deviceLabel, signal) {
    let challengeView;
    await this.store.modifyRecord(this.key, async (current) => {
      signal?.throwIfAborted();
      const grant = grantOf(current);
      const now = Date.now();
      if (grant.browser && grant.browser.expiresAt > now + 15e3 && grant.browser.redirectUri === redirectUri) {
        challengeView = {
          authorize_url: grant.browser.authorizeUrl,
          expires_in: Math.ceil((grant.browser.expiresAt - now) / 1e3),
          expires_at: grant.browser.expiresAt
        };
        return void 0;
      }
      const state = randomBytes(24).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const codeChallenge = createHash("sha256").update(verifier).digest("base64url");
      const authorize = new URL("/oauth/dsh/authorize", this.baseUrl);
      authorize.searchParams.set("client_id", DSH_OAUTH_CLIENT_ID);
      authorize.searchParams.set("redirect_uri", redirectUri);
      authorize.searchParams.set("state", state);
      authorize.searchParams.set("code_challenge", codeChallenge);
      authorize.searchParams.set("code_challenge_method", "S256");
      authorize.searchParams.set("source", "dsh_plugin");
      authorize.searchParams.set("channel_link", "dsh_plugin");
      if (deviceLabel?.trim()) {
        authorize.searchParams.set("device_label", deviceLabel.trim().slice(0, 40));
      }
      const expiresAt = now + LOGIN_TTL_MS;
      const browser = {
        state,
        verifier,
        redirectUri,
        authorizeUrl: authorize.href,
        expiresAt
      };
      challengeView = {
        authorize_url: browser.authorizeUrl,
        expires_in: Math.floor(LOGIN_TTL_MS / 1e3),
        expires_at: expiresAt
      };
      return grantRecord({ ...grant, browser, loginError: void 0 });
    });
    if (!challengeView) throw new Error("\u672A\u80FD\u521B\u5EFA\u61C2\u4E86\u9E2D\u6388\u6743\u94FE\u63A5\u3002");
    return challengeView;
  }
  /** 处理浏览器回调：校验 state/iss/过期时间，并用一次性 code + PKCE 换取 dlya_at_ 个人令牌。 */
  async completeBrowserCallback(query) {
    let result = "state_mismatch";
    const validIssuers = allowedOauthIssuers(this.baseUrl);
    await this.store.modifyRecord(this.key, async (current) => {
      const grant = grantOf(current);
      const pending = grant.browser;
      const state = query.get("state");
      if (!pending || !state || query.getAll("state").length !== 1 || !constantTimeEquals(state, pending.state)) {
        result = "state_mismatch";
        return void 0;
      }
      if (pending.expiresAt <= Date.now()) {
        result = "expired";
        return grantRecord({ ...grant, browser: void 0, loginError: "login_expired" });
      }
      if (query.has("error")) {
        const errCode = query.get("error");
        result = errCode === "access_denied" ? "denied" : "authorization_error";
        return grantRecord({
          ...grant,
          browser: void 0,
          loginError: result === "denied" ? "login_denied" : "login_incomplete"
        });
      }
      const issuers = query.getAll("iss");
      const issuer = issuers.length === 1 ? issuers[0].replace(/\/+$/u, "") : void 0;
      if (!issuer || !validIssuers.has(issuer)) {
        result = "issuer_mismatch";
        return grantRecord({ ...grant, browser: void 0, loginError: "login_incomplete" });
      }
      const code = query.get("code");
      if (!code || query.getAll("code").length !== 1) {
        result = "missing_code";
        return grantRecord({ ...grant, browser: void 0, loginError: "login_incomplete" });
      }
      try {
        const authorization = await this.exchangeCode(code, pending.verifier, pending.redirectUri);
        result = "success";
        return grantRecord({ ...grant, browser: void 0, loginError: void 0, authorization });
      } catch {
        result = "callback_error";
        return grantRecord({ ...grant, browser: void 0, loginError: "login_incomplete" });
      }
    });
    return result;
  }
  async exchangeCode(code, codeVerifier, redirectUri) {
    const response = await fetch(`${this.baseUrl}/api/oauth/dsh/token`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        client_id: DSH_OAUTH_CLIENT_ID,
        code,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(2e4)
    });
    const envelope = await response.json().catch(() => null);
    const data = envelope?.data;
    if (!response.ok || !envelope?.success || !data?.access_token || !Number.isFinite(data.expires_in)) {
      throw new Error("\u6362\u53D6\u61C2\u4E86\u9E2D\u8BBF\u95EE\u4EE4\u724C\u5931\u8D25\u3002");
    }
    return {
      accessToken: data.access_token,
      expiresAt: Date.now() + Number(data.expires_in) * 1e3,
      tokenId: data.token_id,
      tokenName: data.token_name,
      user: data.user
    };
  }
  /** 在限定时间内轮询等待浏览器回调写入令牌。 */
  async waitForBrowserAuthorization(timeoutMs, signal) {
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
        throw new LoginAttemptError("login_expired");
      }
      await sleep(Math.min(800, Math.max(50, deadline - Date.now())), void 0, { signal });
    }
    return false;
  }
  /** 清除本地授权记录并返回被清除的旧令牌供服务端撤销。 */
  async clearAuthorization(signal) {
    let previousToken;
    let hadPending = false;
    await this.store.modifyRecord(this.key, async (current) => {
      signal?.throwIfAborted();
      const grant = grantOf(current);
      if (!grant.authorization && !grant.browser && !grant.loginError) return void 0;
      previousToken = grant.authorization?.accessToken;
      hadPending = Boolean(grant.browser);
      return grantRecord({ ...grant, authorization: void 0, browser: void 0, loginError: void 0 });
    });
    return { previousToken, hadPending };
  }
};

// src/api.ts
var DONGLEYA_PLUGIN_SKILL_NAME = "dsh-dongleya";
var DONGLEYA_PLUGIN_SKILL_VERSION = "2.8.6";
var DongleyaApiError = class extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
};
var DongleyaApi = class {
  constructor(baseUrl, auth, fixedToken) {
    this.baseUrl = baseUrl;
    this.auth = auth;
    this.fixedToken = fixedToken;
  }
  get usesFixedToken() {
    return Boolean(this.fixedToken()?.trim());
  }
  async resolveToken() {
    const fixed = this.fixedToken()?.trim();
    if (fixed) return { token: fixed, fixed: true };
    return { token: await this.auth.token(), fixed: false };
  }
  async handleUnauthorized(token, fixed) {
    if (fixed) throw new FixedTokenRejected();
    await this.auth.invalidate(token);
    throw new LoginRequired();
  }
  async requestJson(path, options = {}) {
    const { token, fixed } = await this.resolveToken();
    const timeout = AbortSignal.timeout(options.timeoutMs ?? 3e4);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers: {
        "X-Agent-Token": token,
        ...options.body !== void 0 ? { "content-type": "application/json" } : {}
      },
      body: options.body !== void 0 ? JSON.stringify(options.body) : void 0,
      cache: "no-store",
      signal
    });
    const payload = await response.json().catch(() => null);
    if (response.status === 401) {
      return this.handleUnauthorized(token, fixed);
    }
    if (!response.ok || payload?.success === false) {
      const msg = payload?.message || (typeof payload?.error === "string" ? payload.error : payload?.error?.message) || `\u61C2\u4E86\u9E2D\u63A5\u53E3\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`;
      const code = payload?.code ?? (typeof payload?.error === "object" ? payload?.error?.code : void 0);
      throw new DongleyaApiError(msg, response.status, code);
    }
    if (!payload || !("data" in payload)) {
      throw new DongleyaApiError("\u61C2\u4E86\u9E2D\u63A5\u53E3\u8FD4\u56DE\u683C\u5F0F\u5F02\u5E38\u3002", response.status);
    }
    return payload.data;
  }
  async callMcpTool(name2, args, signal) {
    const { token, fixed } = await this.resolveToken();
    const timeout = AbortSignal.timeout(3e4);
    const mergedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const response = await fetch(`${this.baseUrl}/api/mcp/agent/content-assets`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Agent-Token": token
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: name2, arguments: args }
      }),
      cache: "no-store",
      signal: mergedSignal
    });
    if (response.status === 401) {
      return this.handleUnauthorized(token, fixed);
    }
    const rpc = await response.json().catch(() => null);
    if (!response.ok || rpc?.error) {
      const code = rpc?.error?.data?.code;
      if (response.status === 403 || code === 40100 || code === 40101) {
        if (fixed) throw new FixedTokenRejected();
      }
      throw new DongleyaApiError(rpc?.error?.message || `MCP \u8C03\u7528\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`, response.status, code);
    }
    const text = rpc?.result?.content?.find((item) => item.type === "text")?.text;
    if (!text) {
      throw new DongleyaApiError("MCP \u672A\u8FD4\u56DE\u6709\u6548\u5DE5\u5177\u7ED3\u679C\u3002", response.status);
    }
    return JSON.parse(text);
  }
  /** 查询当前已连接账号资料。 */
  async whoami(signal) {
    return this.requestJson("/api/oauth/dsh/whoami", { signal, timeoutMs: 1e4 });
  }
  /** 获取当前账号的单文件 HTML 上传体积上限（字节）。 */
  async getHtmlUploadLimit(signal) {
    return this.callMcpTool("get_my_html_upload_limit", {}, signal);
  }
  /** 两段式上传本地 HTML 并导入为懂了鸭云端未发布草稿。 */
  async uploadHtmlWork(input) {
    const prepared = await this.requestJson("/api/agent/content-assets/uploads", {
      method: "POST",
      body: {
        fileName: input.fileName,
        contentType: "text/html"
      },
      signal: input.signal
    });
    const bytes = Buffer.byteLength(input.html, "utf8");
    if (bytes > prepared.maxBytes) {
      throw new DongleyaApiError(
        `\u4F5C\u54C1\u4F53\u79EF\uFF08${bytes} \u5B57\u8282\uFF09\u8D85\u8FC7\u5F53\u524D\u8D26\u53F7\u4E0A\u9650\uFF08${prepared.maxBytes} \u5B57\u8282\uFF09\u3002`,
        400
      );
    }
    const form = new FormData();
    form.append("file", new Blob([input.html], { type: "text/html" }), input.fileName);
    const timeout = AbortSignal.timeout(6e4);
    const uploadSignal = input.signal ? AbortSignal.any([input.signal, timeout]) : timeout;
    const uploadResponse = await fetch(prepared.uploadUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${prepared.uploadToken}` },
      body: form,
      cache: "no-store",
      signal: uploadSignal
    });
    const uploadJson = await uploadResponse.json().catch(() => null);
    if (!uploadResponse.ok || uploadJson?.success === false) {
      throw new DongleyaApiError(
        uploadJson?.message || `\u4E0A\u4F20\u6587\u4EF6\u5931\u8D25\uFF08HTTP ${uploadResponse.status}\uFF09`,
        uploadResponse.status
      );
    }
    return this.requestJson("/api/agent/content-assets/imports", {
      method: "POST",
      body: {
        sourceType: "file",
        uploadId: prepared.uploadId,
        ...input.title ? { title: input.title } : {},
        ...input.targetCreationId ? { targetCreationId: input.targetCreationId } : {},
        skillName: DONGLEYA_PLUGIN_SKILL_NAME,
        skillVersion: DONGLEYA_PLUGIN_SKILL_VERSION
      },
      signal: input.signal,
      timeoutMs: 6e4
    });
  }
  /** 列出当前账号未发布的云端草稿。 */
  async listDrafts(query, limit = 20, signal) {
    const sp = new URLSearchParams();
    if (query?.trim()) sp.set("query", query.trim());
    sp.set("limit", String(Math.min(Math.max(1, Math.trunc(limit)), 20)));
    return this.requestJson(`/api/agent/content-assets/drafts?${sp.toString()}`, { signal });
  }
  /** 拉取指定草稿的源码供本地继续编辑。 */
  async getDraftSource(creationId, signal) {
    return this.callMcpTool("get_my_draft_source", { creationId }, signal);
  }
  /** 退出登录：清除本地凭证并通知服务端撤销对应个人令牌。 */
  async logout(signal) {
    const { previousToken, hadPending } = await this.auth.clearAuthorization(signal);
    if (!previousToken) {
      return { status: hadPending ? "signed_out" : "already_signed_out" };
    }
    try {
      const response = await fetch(`${this.baseUrl}/api/oauth/dsh/revoke`, {
        method: "POST",
        headers: { "X-Agent-Token": previousToken },
        cache: "no-store",
        signal: AbortSignal.timeout(4e3)
      });
      await response.body?.cancel().catch(() => {
      });
      return { status: "signed_out", revoked: response.ok };
    } catch {
      return { status: "signed_out", revoked: false };
    }
  }
};

// src/htmlAudit.ts
import { readFile, stat } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
var MAX_FALLBACK_HTML_BYTES = 100 * 1024 * 1024;
var LARGE_INLINE_WARN_BYTES = 10 * 1024 * 1024;
function extractHtmlTitle(html) {
  const head = html.slice(0, 256 * 1024);
  const match = head.match(/<title[^>]*>([\s\S]*?)<\/title>/iu) ?? head.match(/<h1[^>]*>([\s\S]*?)<\/h1>/iu);
  return match?.[1]?.replace(/<[^>]+>/gu, "").replace(/\s+/gu, " ").trim() ?? "";
}
function resolveHtmlFilePath(workspaceRoot, inputPath) {
  const root = resolve(workspaceRoot);
  const raw = inputPath?.trim() || "index.html";
  const candidate = isAbsolute(raw) ? resolve(raw) : resolve(root, raw);
  const prefix = root.endsWith(sep) ? root : root + sep;
  if (candidate !== root && !candidate.startsWith(prefix)) {
    throw new Error(`\u8DEF\u5F84 ${JSON.stringify(raw)} \u8D85\u51FA\u5F53\u524D\u5DE5\u4F5C\u533A\u8303\u56F4\u3002`);
  }
  return candidate;
}
function auditHtmlContent(html, filePath, maxBytes = MAX_FALLBACK_HTML_BYTES) {
  const errors = [];
  const warnings = [];
  const bytes = Buffer.byteLength(html, "utf8");
  const title = extractHtmlTitle(html);
  if (!html.trim()) {
    errors.push({ level: "error", code: "empty_html", message: "HTML \u5185\u5BB9\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u5199\u5165\u5B8C\u6574\u7F51\u9875\u4EE3\u7801\u3002" });
  }
  if (bytes > maxBytes) {
    errors.push({
      level: "error",
      code: "file_too_large",
      message: `\u6587\u4EF6\u4F53\u79EF ${bytes} \u5B57\u8282\u8D85\u51FA\u5F53\u524D\u4E0A\u9650 ${maxBytes} \u5B57\u8282\uFF0C\u8BF7\u7CBE\u7B80\u8D44\u6E90\u6216\u5916\u94FE\u5927\u578B\u5A92\u4F53\u3002`
    });
  } else if (bytes > LARGE_INLINE_WARN_BYTES) {
    warnings.push({
      level: "warn",
      code: "large_html",
      message: `\u5355\u6587\u4EF6\u4F53\u79EF\u8F83\u5927\uFF08${(bytes / (1024 * 1024)).toFixed(2)} MB\uFF09\uFF0C\u5EFA\u8BAE\u538B\u7F29\u5185\u8054\u56FE\u7247\u4EE5\u63D0\u5347\u79FB\u52A8\u7AEF\u52A0\u8F7D\u901F\u5EA6\u3002`
    });
  }
  if (!/<meta\s+[^>]*name=["']viewport["']/iu.test(html)) {
    errors.push({
      level: "error",
      code: "missing_viewport",
      message: '\u7F3A\u5C11 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\uFF0C\u624B\u673A\u7AEF\u5C06\u65E0\u6CD5\u6B63\u5E38\u9002\u914D\u3002'
    });
  }
  if (!/<meta\s+[^>]*name=["']eureka:viewport["']/iu.test(html)) {
    warnings.push({
      level: "warn",
      code: "missing_eureka_viewport",
      message: `\u5EFA\u8BAE\u8865\u5145 <meta name="eureka:viewport" content='{"mode":"responsive"}'> \u58F0\u660E\u54CD\u5E94\u5F0F\u6A21\u5F0F\u3002`
    });
  }
  if (!title) {
    warnings.push({
      level: "warn",
      code: "missing_title",
      message: "\u672A\u68C0\u6D4B\u5230 <title> \u6216 <h1> \u6807\u9898\uFF0C\u4E0A\u4F20\u8349\u7A3F\u65F6\u5EFA\u8BAE\u8865\u5145\u6E05\u6670\u6807\u9898\u3002"
    });
  }
  const localRefs = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/giu)].map((m) => m[1].trim()).filter(
    (ref) => ref && !ref.startsWith("#") && !ref.startsWith("data:") && !ref.startsWith("blob:") && !/^https?:\/\//iu.test(ref) && !ref.startsWith("//")
  );
  if (localRefs.length > 0) {
    const sample = localRefs.slice(0, 3).join("\u3001");
    errors.push({
      level: "error",
      code: "unbundled_local_assets",
      message: `\u68C0\u6D4B\u5230\u672A\u5185\u8054\u7684\u672C\u5730\u8D44\u6E90\u5F15\u7528\uFF08\u5982 ${sample}\uFF09\u3002\u61C2\u4E86\u9E2D\u5355\u6587\u4EF6\u4E0A\u4F20\u4E0D\u4F1A\u643A\u5E26\u540C\u76EE\u5F55\u5916\u90E8\u6587\u4EF6\uFF0C\u8BF7\u5C06 CSS/JS/\u5C0F\u56FE\u7247\u5185\u8054\u6216\u6539\u7528 HTTPS \u5730\u5740\u3002`
    });
  }
  if (/\.\.\//u.test(html) && /\b(?:src|href|fetch)\s*[:=(]/iu.test(html)) {
    warnings.push({
      level: "warn",
      code: "relative_parent_ref",
      message: "\u68C0\u6D4B\u5230\u5305\u542B ../ \u7684\u76F8\u5BF9\u8DEF\u5F84\u5199\u6CD5\uFF0C\u8BF7\u786E\u8BA4\u4F5C\u54C1\u5185\u4E0D\u5B58\u5728\u8DE8\u76EE\u5F55\u4F9D\u8D56\u3002"
    });
  }
  if (/(?:width\s*:\s*1440px[\s\S]{0,120}height\s*:\s*810px|transform\s*:\s*scale\()/iu.test(html) && !/eureka:viewport[^>]*fixed/iu.test(html)) {
    warnings.push({
      level: "warn",
      code: "possible_fixed_1440_canvas",
      message: "\u68C0\u6D4B\u5230\u7591\u4F3C\u56FA\u5B9A 1440\xD7810 \u6216\u6574\u9875\u7F29\u653E\u6837\u5F0F\uFF0C\u61C2\u4E86\u9E2D\u624B\u673A\u7AEF\uFF08352\xD7447 / 390\xD7753\uFF09\u5EFA\u8BAE\u91C7\u7528\u81EA\u9002\u5E94\u6D41\u5F0F\u5E03\u5C40\u3002"
    });
  }
  return {
    ok: errors.length === 0,
    filePath,
    title,
    bytes,
    errors,
    warnings
  };
}
async function auditHtmlFile(workspaceRoot, inputPath, maxBytes) {
  let target = resolveHtmlFilePath(workspaceRoot, inputPath);
  const info = await stat(target).catch(() => null);
  if (info?.isDirectory()) {
    target = join(target, "index.html");
  }
  const html = await readFile(target, "utf8").catch(() => {
    throw new Error(`\u627E\u4E0D\u5230 HTML \u6587\u4EF6\uFF1A${relative(workspaceRoot, target) || target}`);
  });
  const result = auditHtmlContent(html, target, maxBytes);
  return {
    ...result,
    html,
    displayPath: relative(workspaceRoot, target) || "index.html"
  };
}

// src/updater.ts
import { mkdir, readFile as readFile2, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join as join2 } from "node:path";
var DEFAULT_REGISTRIES = [
  "https://registry.npmjs.org/",
  "https://registry.npmmirror.com/"
];
var SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
var CHECK_INTERVAL_MS = 6 * 60 * 60 * 1e3;
var INITIAL_DELAY_MS = 8 * 1e3;
var RETRY_BASE_MS = 60 * 1e3;
function parseSemver(input) {
  const m = SEMVER_RE.exec(input.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ? m[4].split(".") : []
  };
}
function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (const key of ["major", "minor", "patch"]) {
    if (pa[key] !== pb[key]) return pa[key] > pb[key] ? 1 : -1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const maxLen = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < maxLen; i += 1) {
    const la = pa.pre[i];
    const lb = pb.pre[i];
    if (la === void 0) return -1;
    if (lb === void 0) return 1;
    if (la === lb) continue;
    const na = /^\d+$/u.test(la);
    const nb = /^\d+$/u.test(lb);
    if (na && nb) return Number(la) > Number(lb) ? 1 : -1;
    if (na) return -1;
    if (nb) return 1;
    return la > lb ? 1 : -1;
  }
  return 0;
}
async function fetchLatestNpmRelease(packageName, registries = DEFAULT_REGISTRIES, fetchImpl = fetch, signal) {
  let lastError;
  for (const registry of registries) {
    const base = registry.endsWith("/") ? registry : `${registry}/`;
    const url = new URL(`${encodeURIComponent(packageName)}/latest`, base);
    try {
      const timeout = AbortSignal.timeout(8e3);
      const mergedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
      const res = await fetchImpl(url.href, {
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: mergedSignal
      });
      if (!res.ok) {
        lastError = new Error(`Registry ${base} returned HTTP ${res.status}`);
        continue;
      }
      const data = await res.json();
      if (data?.name !== packageName || typeof data.version !== "string" || !parseSemver(data.version)) {
        lastError = new Error(`Invalid package manifest from ${base}`);
        continue;
      }
      return {
        name: data.name,
        version: data.version,
        registry: base,
        integrity: typeof data.dist?.integrity === "string" ? data.dist.integrity : void 0,
        tarball: typeof data.dist?.tarball === "string" ? data.dist.tarball : void 0
      };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Failed to check npm updates");
}
function defaultStateFilePath(packageName) {
  const home = process.env.DSH_HOME || join2(homedir(), ".dsh");
  return join2(home, packageName, "auto-update.json");
}
function isNonRegistrySource(source) {
  if (!source) return false;
  const trimmed = source.trim().toLowerCase();
  if (!trimmed) return false;
  return trimmed.startsWith("file:") || trimmed.startsWith("link:") || trimmed.startsWith("workspace:") || trimmed.startsWith("git:") || trimmed.startsWith("git+") || trimmed.startsWith("github:") || trimmed.startsWith("gitlab:") || trimmed.startsWith("bitbucket:") || trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/") || trimmed.startsWith("./") || trimmed.startsWith("../") || trimmed.startsWith("~/") || /^[a-z]:[\\/]/iu.test(trimmed) || trimmed.endsWith(".tgz") || trimmed.endsWith(".tar.gz");
}
function evaluateBundleCapability(bundle, packageName) {
  if (!bundle || !bundle.installed || !bundle.enabled) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: "not_profile_install" };
  }
  if (bundle.name !== packageName || bundle.availability !== "profile") {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: "not_profile_install" };
  }
  if (bundle.official || bundle.removable === false || bundle.readOnlyReason) {
    return {
      canSelfUpdate: false,
      useRegistryUpdate: false,
      unsupportedReason: bundle.readOnlyReason || "readonly_install"
    };
  }
  if (bundle.update !== void 0 && bundle.update !== "registry" || isNonRegistrySource(bundle.source)) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: "non_registry_install" };
  }
  if (bundle.version && !parseSemver(bundle.version)) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: "invalid_version" };
  }
  return {
    canSelfUpdate: true,
    useRegistryUpdate: bundle.update === "registry"
  };
}
function extractApplicationResult(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const obj = raw;
  if (typeof obj.application === "string") return obj.application;
  if (obj.result && typeof obj.result.application === "string") return obj.result.application;
  return void 0;
}
var DongleyaUpdater = class {
  packageName;
  installedVersion;
  getPluginManager;
  stateFilePath;
  registries;
  fetchImpl;
  autoUpdate = true;
  autoLoaded = false;
  state = "idle";
  availableVersion;
  availableRegistry;
  lastCheckedAt;
  errorMessage;
  canSelfUpdate = false;
  unsupportedReason;
  timer;
  retryDelayMs = RETRY_BASE_MS;
  stopped = false;
  inFlight;
  constructor(options) {
    this.packageName = options.packageName;
    this.installedVersion = options.installedVersion;
    this.getPluginManager = options.getPluginManager;
    this.stateFilePath = options.stateFilePath ?? defaultStateFilePath(options.packageName);
    this.registries = options.registries ?? DEFAULT_REGISTRIES;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }
  async ensureAutoLoaded() {
    if (this.autoLoaded) return;
    this.autoLoaded = true;
    try {
      const raw = JSON.parse(await readFile2(this.stateFilePath, "utf8"));
      if (typeof raw?.autoUpdate === "boolean") {
        this.autoUpdate = raw.autoUpdate;
      }
    } catch {
    }
  }
  async refreshBundleCapability() {
    const pm = this.getPluginManager();
    if (!pm || typeof pm.listBundles !== "function") {
      this.canSelfUpdate = false;
      this.unsupportedReason = "plugin_manager_unavailable";
      return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: this.unsupportedReason };
    }
    try {
      const rows = await pm.listBundles({ names: [this.packageName] });
      const bundle = rows.find((item) => item.name === this.packageName && item.installed && item.enabled) ?? rows.find((item) => item.name === this.packageName);
      const capability = evaluateBundleCapability(bundle, this.packageName);
      this.canSelfUpdate = capability.canSelfUpdate;
      this.unsupportedReason = capability.unsupportedReason;
      return { bundle, ...capability };
    } catch {
      this.canSelfUpdate = false;
      this.unsupportedReason = "plugin_manager_unavailable";
      return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: this.unsupportedReason };
    }
  }
  async getStatus() {
    await this.ensureAutoLoaded();
    await this.refreshBundleCapability();
    return this.snapshot();
  }
  snapshot() {
    const hasUpdate = Boolean(
      this.availableVersion && compareSemver(this.availableVersion, this.installedVersion) > 0
    );
    return {
      packageName: this.packageName,
      installedVersion: this.installedVersion,
      ...this.availableVersion ? { availableVersion: this.availableVersion } : {},
      hasUpdate,
      canSelfUpdate: this.canSelfUpdate,
      ...this.unsupportedReason ? { unsupportedReason: this.unsupportedReason } : {},
      autoUpdate: this.autoUpdate,
      state: this.state,
      ...this.availableRegistry ? { registry: this.availableRegistry } : {},
      ...this.lastCheckedAt ? { lastCheckedAt: this.lastCheckedAt } : {},
      ...this.errorMessage ? { errorMessage: this.errorMessage } : {}
    };
  }
  async setAutoUpdate(enabled) {
    await this.ensureAutoLoaded();
    this.autoUpdate = Boolean(enabled);
    try {
      await mkdir(dirname(this.stateFilePath), { recursive: true, mode: 448 });
      await writeFile(
        this.stateFilePath,
        JSON.stringify({ autoUpdate: this.autoUpdate }, null, 2),
        { mode: 384 }
      );
    } catch {
    }
    if (!this.stopped) {
      if (this.autoUpdate) {
        this.schedule(INITIAL_DELAY_MS);
      } else if (this.timer) {
        clearTimeout(this.timer);
        this.timer = void 0;
      }
    }
    await this.refreshBundleCapability();
    return this.snapshot();
  }
  async check(options = {}) {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.runCheckAndMaybeUpdate(Boolean(options.autoInstall), options.signal).finally(() => {
      this.inFlight = void 0;
    });
    return this.inFlight;
  }
  async update(signal) {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.runCheckAndMaybeUpdate(true, signal).finally(() => {
      this.inFlight = void 0;
    });
    return this.inFlight;
  }
  async runCheckAndMaybeUpdate(shouldInstall, signal) {
    await this.ensureAutoLoaded();
    if (this.state === "applied" || this.state === "restart_required") {
      await this.refreshBundleCapability();
      return this.snapshot();
    }
    this.errorMessage = void 0;
    this.state = "checking";
    let latest;
    try {
      latest = await fetchLatestNpmRelease(this.packageName, this.registries, this.fetchImpl, signal);
    } catch (error) {
      this.state = "error";
      this.errorMessage = error instanceof Error ? error.message : "\u68C0\u67E5\u66F4\u65B0\u5931\u8D25";
      await this.refreshBundleCapability();
      return this.snapshot();
    }
    this.lastCheckedAt = Date.now();
    this.availableVersion = latest.version;
    this.availableRegistry = latest.registry;
    const capability = await this.refreshBundleCapability();
    const hasNewer = compareSemver(latest.version, this.installedVersion) > 0;
    if (!hasNewer) {
      this.state = "up_to_date";
      return this.snapshot();
    }
    const bundleVersion = capability.bundle?.version;
    if (bundleVersion && compareSemver(bundleVersion, latest.version) >= 0) {
      this.state = "restart_required";
      return this.snapshot();
    }
    if (!shouldInstall || !capability.canSelfUpdate) {
      this.state = "available";
      return this.snapshot();
    }
    const pm = this.getPluginManager();
    if (!pm) {
      this.state = "available";
      return this.snapshot();
    }
    this.state = "updating";
    try {
      let rawResult;
      if (capability.useRegistryUpdate && typeof pm.updateBundle === "function") {
        rawResult = await pm.updateBundle(this.packageName, latest.version, {
          registry: latest.registry,
          saveExact: true
        });
      } else if (typeof pm.installBundle === "function") {
        rawResult = await pm.installBundle(`${this.packageName}@${latest.version}`, {
          registry: latest.registry,
          saveExact: true,
          enabled: true,
          expected: { name: this.packageName, version: latest.version }
        });
      } else {
        throw new Error("\u5F53\u524D DSH \u7248\u672C\u4E0D\u652F\u6301\u63D2\u4EF6\u5185\u81EA\u52A8\u5B89\u88C5\u66F4\u65B0");
      }
      const app = extractApplicationResult(rawResult);
      if (app !== "applied" && app !== "restart-required") {
        throw new Error("DSH \u672A\u63A5\u53D7\u6B64\u6B21\u63D2\u4EF6\u66F4\u65B0");
      }
      this.state = app === "applied" ? "applied" : "restart_required";
      this.stopTimer();
      return this.snapshot();
    } catch (error) {
      this.state = "error";
      this.errorMessage = error instanceof Error ? error.message : "\u5B89\u88C5\u66F4\u65B0\u5931\u8D25";
      return this.snapshot();
    }
  }
  startAutoCheck() {
    if (this.stopped) return;
    void this.ensureAutoLoaded().then(() => {
      if (!this.stopped && this.autoUpdate) {
        this.schedule(INITIAL_DELAY_MS);
      }
    });
  }
  schedule(delayMs) {
    this.stopTimer();
    if (this.stopped || !this.autoUpdate) return;
    if (this.state === "applied" || this.state === "restart_required") return;
    this.timer = setTimeout(() => {
      void this.tick();
    }, delayMs);
    this.timer.unref?.();
  }
  async tick() {
    if (this.stopped || !this.autoUpdate) return;
    const status = await this.check({ autoInstall: true });
    if (status.state === "error") {
      const next = this.retryDelayMs;
      this.retryDelayMs = Math.min(CHECK_INTERVAL_MS, this.retryDelayMs * 5);
      this.schedule(next);
      return;
    }
    this.retryDelayMs = RETRY_BASE_MS;
    this.schedule(CHECK_INTERVAL_MS);
  }
  stopTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = void 0;
    }
  }
  stop() {
    this.stopped = true;
    this.stopTimer();
  }
};

// src/index.ts
var name = "dongleya";
var inject = ["tools", "workingDirectory", "credentials"];
var Config = z.object({
  /** 运行站点切换：production 使用正式官网，configured 使用下方自定义地址。 */
  site: z.union([...DONGLEYA_SITE_OPTIONS]).default("production").volatile(),
  /** 自定义懂了鸭服务地址（例如本地或测试环境，默认使用官网 https://dongleya.qq.com）。 */
  baseUrl: z.string().default(DONGLEYA_SITES.production),
  /** 可选固定个人令牌（dlya_at_...）。留空时优先使用浏览器一键授权。 */
  token: z.string().default(""),
  /** 是否在宿主注册内置的懂了鸭 HTML 互动创作规范 Skill（免登录可用）。 */
  registerSkill: z.boolean().default(true)
});
var CARD_MARKER = "[dongleya-card]";
var here = dirname2(fileURLToPath(import.meta.url));
var SKILL_PATH = join3(here, "..", "skills", "dly-html", "SKILL.md");
var PACKAGE_JSON_PATH = join3(here, "..", "package.json");
function readPackageMeta() {
  try {
    const raw = JSON.parse(readFileSync(PACKAGE_JSON_PATH, "utf8"));
    return {
      packageName: typeof raw.name === "string" && raw.name ? raw.name : "dsh-dongleya",
      version: typeof raw.version === "string" && raw.version ? raw.version : "0.1.1"
    };
  } catch {
    return { packageName: "dsh-dongleya", version: "0.1.1" };
  }
}
function includesStartupEntry(entries, id) {
  return entries.some(
    (entry) => entry.id === id || entry.group === true && Array.isArray(entry.config) && includesStartupEntry(entry.config, id)
  );
}
function parseSkill(md) {
  const m = /^---\n([\s\S]*?)\n---\n?/u.exec(md);
  const head = m?.[1] ?? "";
  const field = (key) => new RegExp(`^${key}:\\s*(.+)$`, "mu").exec(head)?.[1]?.trim().replace(/^['"]|['"]$/gu, "") ?? "";
  return {
    name: field("name") || "dly-html",
    description: field("description"),
    content: m ? md.slice(m[0].length) : md
  };
}
function definedOnly(value) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== void 0));
}
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
function renderCard(payload, headline) {
  const lines = [headline];
  if (payload.preview_url) lines.push(`\u5728\u7EBF\u9884\u89C8\u4E0E\u53D1\u5E03\uFF1A${String(payload.preview_url)}`);
  if (payload.authorize_url) lines.push(`\u6388\u6743\u5730\u5740\uFF1A${String(payload.authorize_url)}`);
  if (payload.message) lines.push(String(payload.message));
  lines.push(`${CARD_MARKER}${JSON.stringify(payload)}`);
  return [{ type: "text", text: lines.join("\n") }];
}
var cardOutputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { type: "string" },
    base_url: { type: "string" },
    authorize_url: { type: "string" },
    expires_at: { type: "number" },
    creation_id: { type: "string" },
    title: { type: "string" },
    version: { type: "number" },
    outcome: { type: "string" },
    reason: { type: "string" },
    preview_url: { type: "string" },
    local_path: { type: "string" },
    account: { type: "string" },
    message: { type: "string" }
  }
};
function resolveApiForSite(pluginConfig, site, credentials) {
  const configuredBase = normalizeSiteUrl(pluginConfig.baseUrl || DONGLEYA_SITES.production);
  const baseUrl = site === "production" ? DONGLEYA_SITES.production : configuredBase;
  const inheritFixedToken = baseUrl === configuredBase;
  return new DongleyaApi(
    baseUrl,
    new DongleyaAuthorization(credentials, baseUrl),
    () => inheritFixedToken ? pluginConfig.token?.trim() || process.env.DONGLEYA_AGENT_TOKEN?.trim() : void 0
  );
}
function apply(ctx, pluginConfig) {
  const pkgMeta = readPackageMeta();
  const updater = new DongleyaUpdater({
    packageName: pkgMeta.packageName,
    installedVersion: pkgMeta.version,
    getPluginManager: () => ctx.get("pluginManager")
  });
  ctx.effect(() => () => updater.stop(), "dongleya: updater");
  if (!process.env.NODE_TEST_CONTEXT && process.env.NODE_ENV !== "test") {
    updater.startAutoCheck();
  }
  const apis = {
    production: resolveApiForSite(pluginConfig, "production", ctx.credentials),
    configured: resolveApiForSite(pluginConfig, "configured", ctx.credentials)
  };
  const currentApi = () => apis[pluginConfig.site.get()];
  const allApis = [apis.production, apis.configured];
  const apiForSite = (siteUrl) => typeof siteUrl === "string" && siteUrl.trim() ? allApis.find((item) => item.baseUrl === siteUrl.trim()) : currentApi();
  const cwdOf = (agent) => agent?.session ? ctx.workingDirectory.get(agent.session) : ctx.workingDirectory.defaultDirectory;
  const loginCallbackUrl = () => {
    const webServer = ctx.get("webServer");
    if (!webServer) return void 0;
    try {
      return buildCallbackUrl(ctx.get("webApp")?.getAdvertisedUrl() ?? webServer.getOrigin());
    } catch {
      return void 0;
    }
  };
  const startLoginChallenge = async (api, signal) => {
    if (api.usesFixedToken) {
      const info = await api.whoami(signal);
      return {
        status: "signed_in",
        base_url: api.baseUrl,
        account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname
      };
    }
    const callback = loginCallbackUrl();
    if (!callback) {
      throw new Error(
        `\u5F53\u524D DSH \u8FD0\u884C\u73AF\u5883\u672A\u63D0\u4F9B\u672C\u673A\u56DE\u8C03\u7AEF\u53E3\uFF0C\u8BF7\u524D\u5F80 ${api.baseUrl}/tokens \u521B\u5EFA\u4E2A\u4EBA\u4EE4\u724C\u540E\u586B\u5165\u63D2\u4EF6\u914D\u7F6E\u7684 token \u5B57\u6BB5\u3002`
      );
    }
    const deviceLabel = `DSH-${hostname()}`.slice(0, 40);
    const challenge = await api.auth.startBrowserLogin(callback.href, deviceLabel, signal);
    return {
      status: "login_pending",
      base_url: api.baseUrl,
      ...challenge
    };
  };
  const checkLoginStatus = async (api, signal) => {
    try {
      if (!api.usesFixedToken && !await api.auth.waitForBrowserAuthorization(3500, signal)) {
        return { status: "waiting", base_url: api.baseUrl };
      }
      const info = await api.whoami(signal);
      return {
        status: "signed_in",
        base_url: api.baseUrl,
        account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname
      };
    } catch (error) {
      if (error instanceof LoginRequired) {
        return { status: "login_required", base_url: api.baseUrl };
      }
      throw error;
    }
  };
  if (pluginConfig.registerSkill) {
    try {
      const skill = parseSkill(readFileSync(SKILL_PATH, "utf8"));
      ctx.inject(["skills"], (skillCtx) => {
        skillCtx.skills.register({
          ...skill,
          source: "runtime",
          resourceBase: { kind: "directory", path: dirname2(SKILL_PATH) }
        });
      });
    } catch {
    }
  }
  ctx.inject(["systemPrompt"], (promptCtx) => {
    promptCtx.effect(() => promptCtx.systemPrompt.section({
      name: "dongleya:plugin-routing",
      order: promptCtx.systemPrompt.getSectionOrder("TOOLS_SDK"),
      text: 'For Dongleya interactive courseware, 3D demos, educational games, picture books, and self-contained HTML5 works: 1) When creating or revising local HTML works, follow the bundled dly-html skill (single self-contained index.html, responsive across 1440x810, 1024x768, 768x1024, 352x447, and 390x753 without fixed 1440px canvas scaling) and run dongleya_audit_html before delivery; this works without logging in. 2) When the user asks to preview online, share, save as a cloud draft, list drafts, or download a draft source, call dongleya_upload_work / dongleya_list_drafts / dongleya_get_draft_source directly without a login preflight. 3) If a tool returns status "login_required", instruct the user to click "\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743" on the rendered authorization card. After the user finishes authorizing in their browser, call dongleya_login_wait (or retry dongleya_upload_work) to continue. 4) Never read DSH credential files or expose raw tokens.'
    }), "dongleya: plugin routing");
  });
  ctx.inject(["webServer"], (webCtx) => {
    async function handleCallback(request, response) {
      const headers = { "cache-control": "no-store", "referrer-policy": "no-referrer" };
      if (request.method !== "GET") {
        response.writeHead(405, headers).end();
        return;
      }
      const query = new URL(request.url ?? "/", "http://127.0.0.1").searchParams;
      if (!["code", "error", "state"].some((key) => query.has(key))) {
        response.writeHead(404, headers).end();
        return;
      }
      const api = currentApi();
      const result = await api.auth.completeBrowserCallback(query).catch(() => "callback_error");
      const location = new URL("/oauth/dsh/result", api.baseUrl);
      location.searchParams.set("status", result === "success" ? "success" : "failed");
      if (result !== "success") location.searchParams.set("reason", result);
      response.writeHead(303, { ...headers, location: location.href }).end();
    }
    webCtx.on("webserver/request", async (request, response, next) => {
      const callback = loginCallbackUrl();
      if (!callback || request.headers.host?.toLowerCase() !== callback.host || request.url?.split("?", 1)[0] !== callback.pathname) {
        await next();
        return;
      }
      await handleCallback(request, response);
    });
    webCtx.effect(
      () => webCtx.webServer.register({
        kind: "exact",
        path: `/${DONGLEYA_CALLBACK_PATH}`,
        handler: handleCallback
      }),
      "dongleya: oauth callback"
    );
  });
  ctx.tools.register(
    defineTool({
      name: "dongleya_audit_html",
      description: "\u5BF9\u672C\u5730 HTML \u4F5C\u54C1\uFF08\u6216\u5305\u542B index.html \u7684\u76EE\u5F55\uFF09\u6267\u884C\u61C2\u4E86\u9E2D\u81EA\u5305\u542B\u3001\u89C6\u53E3\u58F0\u660E\u4E0E\u591A\u7AEF\u9002\u914D\u9759\u6001\u5BA1\u8BA1\uFF0C\u514D\u767B\u5F55\u53EF\u7528\u3002",
      parameters: {
        path: { type: "string", description: "\u76F8\u5BF9\u4E8E\u5F53\u524D\u5DE5\u4F5C\u533A\u7684 HTML \u6587\u4EF6\u8DEF\u5F84\u6216\u4F5C\u54C1\u76EE\u5F55\uFF0C\u9ED8\u8BA4 index.html\u3002" }
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            ok: { type: "boolean", required: true },
            file_path: { type: "string", required: true },
            title: { type: "string", required: true },
            bytes: { type: "integer", required: true },
            errors: { type: "array", items: { type: "string" }, required: true },
            warnings: { type: "array", items: { type: "string" }, required: true }
          }
        },
        render: (_args, value) => {
          const lines = [
            value.ok ? `\u9759\u6001\u5BA1\u8BA1\u901A\u8FC7\uFF1A${value.file_path}\uFF08${value.bytes} \u5B57\u8282${value.title ? `\uFF0C\u300A${value.title}\u300B` : ""}\uFF09` : `\u9759\u6001\u5BA1\u8BA1\u53D1\u73B0 ${value.errors.length} \u9879\u5FC5\u987B\u4FEE\u590D\u7684\u95EE\u9898\uFF1A${value.file_path}`,
            ...value.errors.map((e) => `[\u9519\u8BEF] ${e}`),
            ...value.warnings.map((w) => `[\u63D0\u793A] ${w}`)
          ];
          return [{ type: "text", text: lines.join("\n") }];
        }
      },
      async execute(args, exec) {
        const result = await auditHtmlFile(cwdOf(exec.agent), args.path);
        return {
          ok: result.ok,
          file_path: result.displayPath,
          title: result.title,
          bytes: result.bytes,
          errors: result.errors.map((item) => item.message),
          warnings: result.warnings.map((item) => item.message)
        };
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_upload_work",
      description: "\u5C06\u672C\u5730\u81EA\u5305\u542B HTML \u4F5C\u54C1\u4E0A\u4F20\u5230\u61C2\u4E86\u9E2D\u4FDD\u5B58\u4E3A\u4E91\u7AEF\u672A\u53D1\u5E03\u8349\u7A3F\uFF0C\u5E76\u8FD4\u56DE\u7EBF\u4E0A\u591A\u7AEF\u9884\u89C8\u4E0E\u53D1\u5E03\u94FE\u63A5\u3002\u82E5\u672A\u767B\u5F55\u61C2\u4E86\u9E2D\uFF0C\u4F1A\u8FD4\u56DE\u6388\u6743\u5361\u5F15\u5BFC\u4E00\u952E\u767B\u5F55\u3002",
      parameters: {
        path: { type: "string", description: "\u76F8\u5BF9\u4E8E\u5F53\u524D\u5DE5\u4F5C\u533A\u7684 HTML \u6587\u4EF6\u8DEF\u5F84\u6216\u4F5C\u54C1\u76EE\u5F55\uFF0C\u9ED8\u8BA4 index.html\u3002" },
        title: { type: "string", description: "\u53EF\u9009\u4F5C\u54C1\u6807\u9898\uFF0C\u4E0D\u4F20\u65F6\u7531\u670D\u52A1\u7AEF\u81EA\u52A8\u4ECE HTML \u6807\u9898\u63D0\u53D6\u3002" },
        target_creation_id: { type: "string", description: "\u53EF\u9009\uFF1A\u8981\u8986\u76D6\u66F4\u65B0\u7684\u672C\u4EBA\u672A\u53D1\u5E03\u8349\u7A3F creationId\u3002" }
      },
      output: {
        schema: cardOutputSchema,
        render: (_args, value) => renderCard(
          value,
          value.status === "login_required" || value.status === "login_pending" ? "\u8BF7\u5148\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\uFF0C\u518D\u7EE7\u7EED\u4E0A\u4F20\u4E0E\u9884\u89C8" : `\u5DF2\u4E0A\u4F20\u81F3\u61C2\u4E86\u9E2D\u8349\u7A3F\uFF1A\u300A${value.title || "\u672A\u547D\u540D\u4F5C\u54C1"}\u300B\uFF08\u7248\u672C ${value.version ?? 1}\uFF09`
        )
      },
      async execute(args, exec) {
        const api = currentApi();
        const audited = await auditHtmlFile(cwdOf(exec.agent), args.path);
        if (!audited.ok) {
          throw new Error(
            `\u4E0A\u4F20\u524D\u9759\u6001\u68C0\u67E5\u672A\u901A\u8FC7\uFF1A
${audited.errors.map((item) => `- ${item.message}`).join("\n")}`
          );
        }
        try {
          const uploaded = await api.uploadHtmlWork({
            html: audited.html,
            fileName: basename(audited.filePath) || "index.html",
            title: args.title?.trim() || audited.title || void 0,
            targetCreationId: args.target_creation_id?.trim() || void 0,
            signal: exec.signal
          });
          return definedOnly({
            status: "uploaded",
            base_url: api.baseUrl,
            creation_id: uploaded.id,
            title: uploaded.title,
            version: uploaded.version,
            outcome: uploaded.outcome,
            reason: uploaded.reason,
            preview_url: uploaded.previewUrl,
            local_path: audited.displayPath,
            message: uploaded.outcome === "updated" ? "\u5DF2\u66F4\u65B0\u4E91\u7AEF\u672A\u53D1\u5E03\u8349\u7A3F\uFF0C\u53EF\u6253\u5F00\u4E0A\u65B9\u94FE\u63A5\u8FDB\u884C\u591A\u7AEF\u9884\u89C8\u4E0E\u624B\u52A8\u53D1\u5E03\u3002" : "\u5DF2\u4FDD\u5B58\u4E3A\u61C2\u4E86\u9E2D\u4E91\u7AEF\u672A\u53D1\u5E03\u8349\u7A3F\uFF08\u4EC5\u672C\u4EBA\u53EF\u89C1\uFF09\uFF0C\u53EF\u6253\u5F00\u4E0A\u65B9\u94FE\u63A5\u9884\u89C8\u3001\u8865\u5145\u5C01\u9762\u6216\u53D1\u5E03\u5206\u4EAB\u3002"
          });
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            if (challenge && "authorize_url" in challenge) {
              return definedOnly({
                status: "login_required",
                base_url: api.baseUrl,
                authorize_url: challenge.authorize_url,
                expires_at: challenge.expires_at,
                local_path: audited.displayPath,
                message: "\u8BF7\u70B9\u51FB\u5361\u7247\u4E2D\u7684\u300C\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743\u300D\uFF0C\u5B8C\u6210\u540E\u5373\u53EF\u7EE7\u7EED\u4E0A\u4F20\u8BE5\u4F5C\u54C1\u3002"
              });
            }
            return definedOnly({
              status: "login_required",
              base_url: api.baseUrl,
              local_path: audited.displayPath,
              message: error.message
            });
          }
          throw error;
        }
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_list_drafts",
      description: "\u5217\u51FA\u5F53\u524D\u61C2\u4E86\u9E2D\u8D26\u53F7\u4E0B\u5C1A\u672A\u53D1\u5E03\u7684\u4E91\u7AEF\u8349\u7A3F\uFF08\u6700\u591A 20 \u6761\uFF09\u3002\u672A\u767B\u5F55\u65F6\u8FD4\u56DE\u6388\u6743\u5361\u5F15\u5BFC\u4E00\u952E\u767B\u5F55\u3002",
      parameters: {
        query: { type: "string", description: "\u53EF\u9009\uFF1A\u6309\u6807\u9898\u5173\u952E\u8BCD\u6A21\u7CCA\u7B5B\u9009\u3002" },
        limit: { type: "number", description: "\u8FD4\u56DE\u6761\u6570\u4E0A\u9650\uFF081-20\uFF09\uFF0C\u9ED8\u8BA4 20\u3002" }
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            status: { type: "string", required: true },
            base_url: { type: "string" },
            authorize_url: { type: "string" },
            expires_at: { type: "number" },
            message: { type: "string" },
            drafts: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  id: { type: "string", required: true },
                  title: { type: "string", required: true },
                  version: { type: "number", required: true },
                  updated_at: { type: "number", required: true }
                }
              }
            }
          }
        },
        render: (_args, value) => {
          if (value.status !== "ok") {
            return renderCard(value, "\u8BF7\u5148\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\u4EE5\u67E5\u770B\u4E91\u7AEF\u8349\u7A3F");
          }
          const items = value.drafts ?? [];
          if (!items.length) return [{ type: "text", text: "\u5F53\u524D\u8D26\u53F7\u6682\u65E0\u672A\u53D1\u5E03\u8349\u7A3F\u3002" }];
          return [{
            type: "text",
            text: [
              `\u5171\u627E\u5230 ${items.length} \u4EFD\u672A\u53D1\u5E03\u8349\u7A3F\uFF1A`,
              ...items.map((d) => `- [${d.id}] \u300A${d.title}\u300B v${d.version}`)
            ].join("\n")
          }];
        }
      },
      async execute(args, exec) {
        const api = currentApi();
        try {
          const drafts = await api.listDrafts(args.query, args.limit, exec.signal);
          return {
            status: "ok",
            base_url: api.baseUrl,
            drafts: drafts.map((d) => ({
              id: d.id,
              title: d.title,
              version: d.version,
              updated_at: d.updatedAt
            }))
          };
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            return {
              status: "login_required",
              base_url: api.baseUrl,
              ...definedOnly({
                authorize_url: challenge && "authorize_url" in challenge ? challenge.authorize_url : void 0,
                expires_at: challenge && "expires_at" in challenge ? challenge.expires_at : void 0
              }),
              message: error.message
            };
          }
          throw error;
        }
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_get_draft_source",
      description: "\u8BFB\u53D6\u672C\u4EBA\u61C2\u4E86\u9E2D\u4E91\u7AEF\u672A\u53D1\u5E03\u8349\u7A3F\u7684 HTML \u6E90\u7801\uFF1B\u4F20\u5165 save_to \u65F6\u81EA\u52A8\u4FDD\u5B58\u5230\u672C\u5730\u5DE5\u4F5C\u533A\u6587\u4EF6\u7EE7\u7EED\u7F16\u8F91\u3002",
      parameters: {
        creation_id: { type: "string", required: true, description: "\u8981\u8BFB\u53D6\u6E90\u7801\u7684\u672A\u53D1\u5E03\u8349\u7A3F creationId\u3002" },
        save_to: { type: "string", description: "\u53EF\u9009\uFF1A\u4FDD\u5B58\u6E90\u7801\u7684\u76F8\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 works/demo/index.html\uFF09\u3002" }
      },
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            status: { type: "string", required: true },
            creation_id: { type: "string" },
            title: { type: "string" },
            version: { type: "number" },
            saved_path: { type: "string" },
            html: { type: "string" },
            authorize_url: { type: "string" },
            expires_at: { type: "number" },
            base_url: { type: "string" },
            message: { type: "string" }
          }
        },
        render: (_args, value) => {
          if (value.status !== "ok") {
            return renderCard(value, "\u8BF7\u5148\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\u518D\u62C9\u53D6\u8349\u7A3F\u6E90\u7801");
          }
          return [{
            type: "text",
            text: value.saved_path ? `\u5DF2\u5C06\u8349\u7A3F\u300A${value.title}\u300B\uFF08v${value.version}\uFF09\u6E90\u7801\u4FDD\u5B58\u81F3 ${value.saved_path}` : `\u5DF2\u8BFB\u53D6\u8349\u7A3F\u300A${value.title}\u300B\uFF08v${value.version}\uFF09\uFF0C\u5171 ${value.html?.length ?? 0} \u5B57\u7B26\u3002`
          }];
        }
      },
      async execute(args, exec) {
        const api = currentApi();
        try {
          const draft = await api.getDraftSource(args.creation_id.trim(), exec.signal);
          const html = draft.source.html ?? draft.source.content ?? "";
          let savedPath;
          if (args.save_to?.trim()) {
            const workspace = cwdOf(exec.agent);
            const target = resolveHtmlFilePath(workspace, args.save_to);
            await mkdir2(dirname2(target), { recursive: true });
            await writeFile2(target, html, "utf8");
            savedPath = relative2(workspace, target);
          }
          return {
            status: "ok",
            base_url: api.baseUrl,
            creation_id: draft.creationId,
            title: draft.title,
            version: draft.version,
            ...savedPath ? { saved_path: savedPath } : { html }
          };
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            return {
              status: "login_required",
              base_url: api.baseUrl,
              ...definedOnly({
                authorize_url: challenge && "authorize_url" in challenge ? challenge.authorize_url : void 0,
                expires_at: challenge && "expires_at" in challenge ? challenge.expires_at : void 0
              }),
              message: error.message
            };
          }
          throw error;
        }
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_login",
      description: "\u53D1\u8D77\u61C2\u4E86\u9E2D\u4E00\u952E\u6D4F\u89C8\u5668 OAuth2 PKCE \u6388\u6743\uFF0C\u8FD4\u56DE\u5E26\u6388\u6743\u94FE\u63A5\u7684\u5361\u7247\u3002",
      parameters: {},
      output: {
        schema: cardOutputSchema,
        render: (_args, value) => renderCard(
          value,
          value.status === "signed_in" ? `\u5DF2\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\uFF1A${value.account ?? ""}` : "\u8BF7\u70B9\u51FB\u4E0B\u65B9\u6309\u94AE\u6253\u5F00\u61C2\u4E86\u9E2D\u786E\u8BA4\u6388\u6743"
        )
      },
      async execute(_args, exec) {
        return definedOnly(await startLoginChallenge(currentApi(), exec.signal));
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_login_wait",
      description: "\u5728\u7528\u6237\u5B8C\u6210\u6D4F\u89C8\u5668\u6388\u6743\u786E\u8BA4\u540E\uFF0C\u7B49\u5F85\u56DE\u8C03\u56DE\u4F20\u4E2A\u4EBA\u4EE4\u724C\u5E76\u6838\u9A8C\u5F53\u524D\u767B\u5F55\u8D26\u53F7\u3002",
      parameters: {
        timeout_sec: { type: "number", description: "\u6700\u957F\u7B49\u5F85\u79D2\u6570\uFF08\u9ED8\u8BA4 60 \u79D2\uFF0C\u6700\u5927 180 \u79D2\uFF09\u3002" }
      },
      output: {
        schema: cardOutputSchema,
        render: (_args, value) => renderCard(
          value,
          value.status === "signed_in" ? `\u61C2\u4E86\u9E2D\u6388\u6743\u6210\u529F\uFF0C\u5F53\u524D\u8D26\u53F7\uFF1A${value.account ?? ""}` : "\u6682\u672A\u6536\u5230\u6D4F\u89C8\u5668\u6388\u6743\u786E\u8BA4\uFF0C\u8BF7\u5B8C\u6210\u6388\u6743\u540E\u518D\u8BD5"
        )
      },
      async execute(args, exec) {
        const api = currentApi();
        const timeoutMs = Math.min(Math.max(Number(args.timeout_sec) || 60, 5), 180) * 1e3;
        if (!api.usesFixedToken) {
          const completed = await api.auth.waitForBrowserAuthorization(timeoutMs, exec.signal);
          if (!completed) {
            return {
              status: "login_pending",
              base_url: api.baseUrl,
              message: "\u7B49\u5F85\u6D4F\u89C8\u5668\u6388\u6743\u8D85\u65F6\uFF0C\u8BF7\u5728\u6D4F\u89C8\u5668\u5B8C\u6210\u786E\u8BA4\u540E\u518D\u6B21\u68C0\u67E5\u3002"
            };
          }
        }
        const info = await api.whoami(exec.signal);
        return {
          status: "signed_in",
          base_url: api.baseUrl,
          account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname,
          message: "\u61C2\u4E86\u9E2D\u8D26\u53F7\u5DF2\u8FDE\u63A5\u6210\u529F\uFF0C\u73B0\u5728\u53EF\u4EE5\u4E0A\u4F20\u4F5C\u54C1\u6216\u67E5\u770B\u4E91\u7AEF\u8349\u7A3F\u3002"
        };
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_whoami",
      description: "\u67E5\u8BE2\u5F53\u524D\u5DF2\u8FDE\u63A5\u7684\u61C2\u4E86\u9E2D\u8D26\u53F7\u4FE1\u606F\u53CA\u4EE4\u724C\u5230\u671F\u65F6\u95F4\u3002",
      parameters: {},
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            signed_in: { type: "boolean", required: true },
            base_url: { type: "string", required: true },
            account: { type: "string" },
            token_name: { type: "string" },
            expires_at: { type: "string" }
          }
        },
        render: (_args, value) => [{
          type: "text",
          text: value.signed_in ? `\u5DF2\u8FDE\u63A5\u61C2\u4E86\u9E2D\uFF08${value.base_url}\uFF09\uFF1A${value.account}${value.expires_at ? `\uFF0C\u4EE4\u724C\u5230\u671F\uFF1A${value.expires_at}` : ""}` : `\u5F53\u524D\u5728 ${value.base_url} \u5C1A\u672A\u767B\u5F55\u61C2\u4E86\u9E2D\u3002`
        }]
      },
      async execute(_args, exec) {
        const api = currentApi();
        try {
          const info = await api.whoami(exec.signal);
          const account = info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname;
          return definedOnly({
            signed_in: true,
            base_url: api.baseUrl,
            account,
            token_name: info.token?.name,
            expires_at: info.token?.expiresAt
          });
        } catch (error) {
          if (error instanceof LoginRequired) {
            return { signed_in: false, base_url: api.baseUrl };
          }
          throw error;
        }
      }
    })
  );
  ctx.tools.register(
    defineTool({
      name: "dongleya_logout",
      description: "\u9000\u51FA\u5F53\u524D\u61C2\u4E86\u9E2D\u8D26\u53F7\u8FDE\u63A5\uFF0C\u6E05\u9664\u672C\u5730\u6388\u6743\u5E76\u64A4\u9500\u5BF9\u5E94\u7684\u670D\u52A1\u7AEF\u4E2A\u4EBA\u4EE4\u724C\u3002",
      parameters: {},
      output: {
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            status: { type: "string", required: true },
            base_url: { type: "string", required: true },
            revoked: { type: "boolean" }
          }
        },
        render: (_args, value) => [{
          type: "text",
          text: value.status === "already_signed_out" ? `\u5F53\u524D\u5728 ${value.base_url} \u672A\u767B\u5F55\u61C2\u4E86\u9E2D\u3002` : `\u5DF2\u9000\u51FA\u61C2\u4E86\u9E2D\uFF08${value.base_url}\uFF09\u7684\u6388\u6743\u767B\u5F55\u3002`
        }]
      },
      async execute(_args, exec) {
        const api = currentApi();
        return definedOnly({ ...await api.logout(exec.signal), base_url: api.baseUrl });
      }
    })
  );
  ctx.inject(["connection"], (connectionCtx) => {
    connectionCtx.connection.fetch.register({
      path: "/api/dongleya/site-options",
      methods: ["GET"],
      requestBody: "buffered",
      async fetch() {
        const entry = ctx.fiber?.entry?.options;
        const overlays = ctx.get("profileContext")?.overlays ?? [];
        const lockedByStartupConfig = entry !== void 0 && overlays.some(
          (patch) => patch.insert ? includesStartupEntry(patch.insert, entry.id) : patch.id === entry.id && (!patch.name || patch.name === entry.name) && Object.hasOwn(patch, "config")
        );
        const configured = apis.configured.baseUrl;
        const configuredUrl = URL.canParse(configured) ? new URL(configured) : void 0;
        return jsonResponse(200, {
          configuredHost: configuredUrl?.host,
          configuredIsProduction: configured === DONGLEYA_SITES.production,
          lockedByStartupConfig
        });
      }
    });
    connectionCtx.connection.fetch.register({
      path: "/api/dongleya/login",
      methods: ["POST"],
      requestBody: "buffered",
      async fetch(request) {
        if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get("content-type") ?? "")) {
          return jsonResponse(415, { error: "\u8BF7\u4ECE DSH \u754C\u9762\u53D1\u8D77\u61C2\u4E86\u9E2D\u6388\u6743\u8BF7\u6C42\u3002" });
        }
        const data = await request.json().catch(() => null);
        if (data?.action !== "start" && data?.action !== "check" && data?.action !== "logout") {
          return jsonResponse(400, { error: "\u65E0\u6548\u7684\u767B\u5F55\u64CD\u4F5C\u3002" });
        }
        const api = apiForSite(data.site);
        if (!api) {
          return jsonResponse(400, { code: "unknown_dongleya_site", error: "\u76EE\u6807\u7AD9\u70B9\u4E0D\u5728\u5F53\u524D\u914D\u7F6E\u8303\u56F4\u5185\u3002" });
        }
        try {
          if (data.action === "logout") {
            return jsonResponse(200, await api.logout(request.signal));
          }
          if (data.action === "start") {
            return jsonResponse(200, await startLoginChallenge(api, request.signal));
          }
          return jsonResponse(200, await checkLoginStatus(api, request.signal));
        } catch (error) {
          if (error instanceof FixedTokenRejected) {
            return jsonResponse(401, { code: error.code, error: error.message });
          }
          return jsonResponse(502, {
            ...error instanceof LoginAttemptError ? { code: error.code } : {},
            error: error instanceof Error ? error.message : "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u6388\u6743\u670D\u52A1\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"
          });
        }
      }
    });
    connectionCtx.connection.fetch.register({
      path: "/api/dongleya/updates",
      methods: ["GET", "POST"],
      requestBody: "buffered",
      async fetch(request) {
        if (request.method === "GET") {
          return jsonResponse(200, await updater.getStatus());
        }
        if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get("content-type") ?? "")) {
          return jsonResponse(415, { error: "\u8BF7\u4ECE DSH \u754C\u9762\u53D1\u8D77\u63D2\u4EF6\u66F4\u65B0\u64CD\u4F5C\u3002" });
        }
        const data = await request.json().catch(() => null);
        if (data?.action === "check") {
          return jsonResponse(200, await updater.check({ autoInstall: false, signal: request.signal }));
        }
        if (data?.action === "update") {
          try {
            return jsonResponse(200, await updater.update(request.signal));
          } catch (error) {
            const status = await updater.getStatus();
            return jsonResponse(200, {
              ...status,
              state: "error",
              errorMessage: status.errorMessage || (error instanceof Error ? error.message : "\u5B89\u88C5\u66F4\u65B0\u5931\u8D25")
            });
          }
        }
        if (data?.action === "set_auto" && typeof data.enabled === "boolean") {
          return jsonResponse(200, await updater.setAutoUpdate(data.enabled));
        }
        return jsonResponse(400, { error: "\u65E0\u6548\u7684\u63D2\u4EF6\u66F4\u65B0\u64CD\u4F5C\u3002" });
      }
    });
  });
}
export {
  Config,
  DongleyaUpdater,
  apply,
  compareSemver,
  fetchLatestNpmRelease,
  inject,
  name
};
//# sourceMappingURL=index.js.map
