import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { hostname } from 'node:os';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type {} from '@deepseek-ai/dsh-skill';
import type {} from '@deepseek-ai/dsh-system-prompt';
import { defineTool, type ToolDispatchExecution } from '@deepseek-ai/dsh-tools';
import type {} from '@deepseek-ai/dsh-working-directory';
import z from '@deepseek-ai/schemastery';
import { DongleyaApi, DongleyaApiError } from './api';
import {
  buildCallbackUrl,
  DONGLEYA_CALLBACK_PATH,
  DongleyaAuthorization,
  FixedTokenRejected,
  LoginAttemptError,
  LoginRequired,
  type CredentialStore,
} from './auth';
import { auditHtmlFile, resolveHtmlFilePath } from './htmlAudit';
import {
  DONGLEYA_SITE_OPTIONS,
  DONGLEYA_SITES,
  normalizeSiteUrl,
  type DongleyaSite,
  type SiteOptions,
} from './sites';
import { DongleyaUpdater, type DshPluginManager } from './updater';
export { compareSemver, DongleyaUpdater, fetchLatestNpmRelease } from './updater';

export const name = 'dongleya';
export const inject = ['tools', 'workingDirectory', 'credentials'];

export const Config = z.object({
  /** 运行站点切换：production 使用正式官网，configured 使用下方自定义地址。 */
  site: z.union([...DONGLEYA_SITE_OPTIONS]).default('production').volatile(),
  /** 自定义懂了鸭服务地址（例如本地或测试环境，默认使用官网 https://dongleya.qq.com）。 */
  baseUrl: z.string().default(DONGLEYA_SITES.production),
  /** 可选固定个人令牌（dlya_at_...）。留空时优先使用浏览器一键授权。 */
  token: z.string().default(''),
  /** 是否在宿主注册内置的懂了鸭 HTML 互动创作规范 Skill（免登录可用）。 */
  registerSkill: z.boolean().default(true),
});

type PluginConfig = {
  site: { get(): DongleyaSite };
  baseUrl: string;
  token: string;
  registerSkill: boolean;
};

const CARD_MARKER = '[dongleya-card]';
const here = dirname(fileURLToPath(import.meta.url));
const SKILL_PATH = join(here, '..', 'skills', 'dly-html', 'SKILL.md');
const PACKAGE_JSON_PATH = join(here, '..', 'package.json');

function readPackageMeta(): { packageName: string; version: string } {
  try {
    const raw = JSON.parse(readFileSync(PACKAGE_JSON_PATH, 'utf8')) as { name?: unknown; version?: unknown };
    return {
      packageName: typeof raw.name === 'string' && raw.name ? raw.name : 'dsh-dongleya',
      version: typeof raw.version === 'string' && raw.version ? raw.version : '0.1.1',
    };
  } catch {
    return { packageName: 'dsh-dongleya', version: '0.1.1' };
  }
}

interface StartupEntry {
  id?: string;
  group?: boolean;
  config?: unknown;
}

interface StartupPatch {
  id?: string;
  name?: string;
  config?: unknown;
  insert?: readonly StartupEntry[];
}

function includesStartupEntry(entries: readonly StartupEntry[], id: string): boolean {
  return entries.some((entry) =>
    entry.id === id || (entry.group === true && Array.isArray(entry.config) && includesStartupEntry(entry.config, id)),
  );
}

function parseSkill(md: string): { name: string; description: string; content: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/u.exec(md);
  const head = m?.[1] ?? '';
  const field = (key: string) =>
    new RegExp(`^${key}:\\s*(.+)$`, 'mu').exec(head)?.[1]?.trim().replace(/^['"]|['"]$/gu, '') ?? '';
  return {
    name: field('name') || 'dly-html',
    description: field('description'),
    content: m ? md.slice(m[0].length) : md,
  };
}

function definedOnly<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function renderCard(payload: Record<string, unknown>, headline: string): { type: 'text'; text: string }[] {
  const lines: string[] = [headline];
  if (payload.preview_url) lines.push(`在线预览与发布：${String(payload.preview_url)}`);
  if (payload.authorize_url) lines.push(`授权地址：${String(payload.authorize_url)}`);
  if (payload.message) lines.push(String(payload.message));
  lines.push(`${CARD_MARKER}${JSON.stringify(payload)}`);
  return [{ type: 'text', text: lines.join('\n') }];
}

const cardOutputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    status: { type: 'string' },
    base_url: { type: 'string' },
    authorize_url: { type: 'string' },
    expires_at: { type: 'number' },
    creation_id: { type: 'string' },
    title: { type: 'string' },
    version: { type: 'number' },
    outcome: { type: 'string' },
    reason: { type: 'string' },
    preview_url: { type: 'string' },
    local_path: { type: 'string' },
    account: { type: 'string' },
    message: { type: 'string' },
  },
} as const;

function resolveApiForSite(
  pluginConfig: PluginConfig,
  site: DongleyaSite,
  credentials: CredentialStore,
): DongleyaApi {
  const configuredBase = normalizeSiteUrl(pluginConfig.baseUrl || DONGLEYA_SITES.production);
  const baseUrl = site === 'production' ? DONGLEYA_SITES.production : configuredBase;
  const inheritFixedToken = baseUrl === configuredBase;
  return new DongleyaApi(
    baseUrl,
    new DongleyaAuthorization(credentials, baseUrl),
    () => (inheritFixedToken ? pluginConfig.token?.trim() || process.env.DONGLEYA_AGENT_TOKEN?.trim() : undefined),
  );
}

export function apply(ctx: any, pluginConfig: PluginConfig): void {
  const pkgMeta = readPackageMeta();
  const updater = new DongleyaUpdater({
    packageName: pkgMeta.packageName,
    installedVersion: pkgMeta.version,
    getPluginManager: () => ctx.get('pluginManager') as DshPluginManager | undefined,
  });
  ctx.effect(() => () => updater.stop(), 'dongleya: updater');
  if (!process.env.NODE_TEST_CONTEXT && process.env.NODE_ENV !== 'test') {
    updater.startAutoCheck();
  }

  const apis = {
    production: resolveApiForSite(pluginConfig, 'production', ctx.credentials),
    configured: resolveApiForSite(pluginConfig, 'configured', ctx.credentials),
  };
  const currentApi = () => apis[pluginConfig.site.get()];
  const allApis = [apis.production, apis.configured];
  const apiForSite = (siteUrl: unknown) =>
    typeof siteUrl === 'string' && siteUrl.trim()
      ? allApis.find((item) => item.baseUrl === siteUrl.trim())
      : currentApi();

  const cwdOf = (agent: Agent | undefined): string =>
    agent?.session ? ctx.workingDirectory.get(agent.session) : ctx.workingDirectory.defaultDirectory;

  const loginCallbackUrl = (): URL | undefined => {
    const webServer = ctx.get('webServer');
    if (!webServer) return undefined;
    try {
      return buildCallbackUrl(ctx.get('webApp')?.getAdvertisedUrl() ?? webServer.getOrigin());
    } catch {
      return undefined;
    }
  };

  const startLoginChallenge = async (api: DongleyaApi, signal?: AbortSignal) => {
    if (api.usesFixedToken) {
      const info = await api.whoami(signal);
      return {
        status: 'signed_in',
        base_url: api.baseUrl,
        account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname,
      };
    }
    const callback = loginCallbackUrl();
    if (!callback) {
      throw new Error(
        `当前 DSH 运行环境未提供本机回调端口，请前往 ${api.baseUrl}/tokens 创建个人令牌后填入插件配置的 token 字段。`,
      );
    }
    const deviceLabel = `DSH-${hostname()}`.slice(0, 40);
    const challenge = await api.auth.startBrowserLogin(callback.href, deviceLabel, signal);
    return {
      status: 'login_pending',
      base_url: api.baseUrl,
      ...challenge,
    };
  };

  const checkLoginStatus = async (api: DongleyaApi, signal?: AbortSignal) => {
    try {
      if (!api.usesFixedToken && !(await api.auth.waitForBrowserAuthorization(3500, signal))) {
        return { status: 'waiting', base_url: api.baseUrl };
      }
      const info = await api.whoami(signal);
      return {
        status: 'signed_in',
        base_url: api.baseUrl,
        account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname,
      };
    } catch (error) {
      if (error instanceof LoginRequired) {
        return { status: 'login_required', base_url: api.baseUrl };
      }
      throw error;
    }
  };

  if (pluginConfig.registerSkill) {
    try {
      const skill = parseSkill(readFileSync(SKILL_PATH, 'utf8'));
      ctx.inject(['skills'], (skillCtx: any) => {
        skillCtx.skills.register({
          ...skill,
          source: 'runtime',
          resourceBase: { kind: 'directory', path: dirname(SKILL_PATH) },
        });
      });
    } catch {
      // 缺省容错：若构建或精简环境缺少 skills 目录，仍保留插件工具正常可用。
    }
  }

  ctx.inject(['systemPrompt'], (promptCtx: any) => {
    promptCtx.effect(() => promptCtx.systemPrompt.section({
      name: 'dongleya:plugin-routing',
      order: promptCtx.systemPrompt.getSectionOrder('TOOLS_SDK'),
      text:
        'For Dongleya interactive courseware, 3D demos, educational games, picture books, and self-contained HTML5 works: '
        + '1) When creating or revising local HTML works, follow the bundled dly-html skill (single self-contained index.html, responsive across 1440x810, 1024x768, 768x1024, 352x447, and 390x753 without fixed 1440px canvas scaling) and run dongleya_audit_html before delivery; this works without logging in. '
        + '2) When the user asks to preview online, share, save as a cloud draft, list drafts, or download a draft source, call dongleya_upload_work / dongleya_list_drafts / dongleya_get_draft_source directly without a login preflight. '
        + '3) If a tool returns status "login_required", instruct the user to click "去懂了鸭登录并授权" on the rendered authorization card. After the user finishes authorizing in their browser, call dongleya_login_wait (or retry dongleya_upload_work) to continue. '
        + '4) Never read DSH credential files or expose raw tokens.',
    }), 'dongleya: plugin routing');
  });

  // ---- OAuth 浏览器回调路由 ----
  ctx.inject(['webServer'], (webCtx: any) => {
    async function handleCallback(request: IncomingMessage, response: ServerResponse) {
      const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' };
      if (request.method !== 'GET') {
        response.writeHead(405, headers).end();
        return;
      }
      const query = new URL(request.url ?? '/', 'http://127.0.0.1').searchParams;
      if (!['code', 'error', 'state'].some((key) => query.has(key))) {
        response.writeHead(404, headers).end();
        return;
      }

      const api = currentApi();
      const result = await api.auth.completeBrowserCallback(query).catch(() => 'callback_error' as const);
      const location = new URL('/oauth/dsh/result', api.baseUrl);
      location.searchParams.set('status', result === 'success' ? 'success' : 'failed');
      if (result !== 'success') location.searchParams.set('reason', result);
      response.writeHead(303, { ...headers, location: location.href }).end();
    }

    webCtx.on('webserver/request', async (request: IncomingMessage, response: ServerResponse, next: () => Promise<void>) => {
      const callback = loginCallbackUrl();
      if (
        !callback
        || request.headers.host?.toLowerCase() !== callback.host
        || request.url?.split('?', 1)[0] !== callback.pathname
      ) {
        await next();
        return;
      }
      await handleCallback(request, response);
    });

    webCtx.effect(
      () =>
        webCtx.webServer.register({
          kind: 'exact',
          path: `/${DONGLEYA_CALLBACK_PATH}`,
          handler: handleCallback,
        }),
      'dongleya: oauth callback',
    );
  });

  // ---- 8 个原生工具 ----

  ctx.tools.register(
    defineTool({
      name: 'dongleya_audit_html',
      description: '对本地 HTML 作品（或包含 index.html 的目录）执行懂了鸭自包含、视口声明与多端适配静态审计，免登录可用。',
      parameters: {
        path: { type: 'string', description: '相对于当前工作区的 HTML 文件路径或作品目录，默认 index.html。' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            ok: { type: 'boolean', required: true },
            file_path: { type: 'string', required: true },
            title: { type: 'string', required: true },
            bytes: { type: 'integer', required: true },
            errors: { type: 'array', items: { type: 'string' }, required: true },
            warnings: { type: 'array', items: { type: 'string' }, required: true },
          },
        },
        render: (_args, value) => {
          const lines = [
            value.ok
              ? `静态审计通过：${value.file_path}（${value.bytes} 字节${value.title ? `，《${value.title}》` : ''}）`
              : `静态审计发现 ${value.errors.length} 项必须修复的问题：${value.file_path}`,
            ...value.errors.map((e: string) => `[错误] ${e}`),
            ...value.warnings.map((w: string) => `[提示] ${w}`),
          ];
          return [{ type: 'text', text: lines.join('\n') }];
        },
      },
      async execute(args, exec) {
        const result = await auditHtmlFile(cwdOf(exec.agent), args.path);
        return {
          ok: result.ok,
          file_path: result.displayPath,
          title: result.title,
          bytes: result.bytes,
          errors: result.errors.map((item) => item.message),
          warnings: result.warnings.map((item) => item.message),
        };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_upload_work',
      description:
        '将本地自包含 HTML 作品上传到懂了鸭保存为云端未发布草稿，并返回线上多端预览与发布链接。若未登录懂了鸭，会返回授权卡引导一键登录。',
      parameters: {
        path: { type: 'string', description: '相对于当前工作区的 HTML 文件路径或作品目录，默认 index.html。' },
        title: { type: 'string', description: '可选作品标题，不传时由服务端自动从 HTML 标题提取。' },
        target_creation_id: { type: 'string', description: '可选：要覆盖更新的本人未发布草稿 creationId。' },
      },
      output: {
        schema: cardOutputSchema,
        render: (_args, value) =>
          renderCard(
            value,
            value.status === 'login_required' || value.status === 'login_pending'
              ? '请先连接懂了鸭账号，再继续上传与预览'
              : `已上传至懂了鸭草稿：《${value.title || '未命名作品'}》（版本 ${value.version ?? 1}）`,
          ),
      },
      async execute(args, exec: ToolDispatchExecution) {
        const api = currentApi();
        const audited = await auditHtmlFile(cwdOf(exec.agent), args.path);
        if (!audited.ok) {
          throw new Error(
            `上传前静态检查未通过：\n${audited.errors.map((item) => `- ${item.message}`).join('\n')}`,
          );
        }
        try {
          const uploaded = await api.uploadHtmlWork({
            html: audited.html,
            fileName: basename(audited.filePath) || 'index.html',
            title: args.title?.trim() || audited.title || undefined,
            targetCreationId: args.target_creation_id?.trim() || undefined,
            signal: exec.signal,
          });
          return definedOnly({
            status: 'uploaded',
            base_url: api.baseUrl,
            creation_id: uploaded.id,
            title: uploaded.title,
            version: uploaded.version,
            outcome: uploaded.outcome,
            reason: uploaded.reason,
            preview_url: uploaded.previewUrl,
            local_path: audited.displayPath,
            message: uploaded.outcome === 'updated'
              ? '已更新云端未发布草稿，可打开上方链接进行多端预览与手动发布。'
              : '已保存为懂了鸭云端未发布草稿（仅本人可见），可打开上方链接预览、补充封面或发布分享。',
          });
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            if (challenge && 'authorize_url' in challenge) {
              return definedOnly({
                status: 'login_required',
                base_url: api.baseUrl,
                authorize_url: challenge.authorize_url,
                expires_at: challenge.expires_at,
                local_path: audited.displayPath,
                message: '请点击卡片中的「去懂了鸭登录并授权」，完成后即可继续上传该作品。',
              });
            }
            return definedOnly({
              status: 'login_required',
              base_url: api.baseUrl,
              local_path: audited.displayPath,
              message: error.message,
            });
          }
          throw error;
        }
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_list_drafts',
      description: '列出当前懂了鸭账号下尚未发布的云端草稿（最多 20 条）。未登录时返回授权卡引导一键登录。',
      parameters: {
        query: { type: 'string', description: '可选：按标题关键词模糊筛选。' },
        limit: { type: 'number', description: '返回条数上限（1-20），默认 20。' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            status: { type: 'string', required: true },
            base_url: { type: 'string' },
            authorize_url: { type: 'string' },
            expires_at: { type: 'number' },
            message: { type: 'string' },
            drafts: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                properties: {
                  id: { type: 'string', required: true },
                  title: { type: 'string', required: true },
                  version: { type: 'number', required: true },
                  updated_at: { type: 'number', required: true },
                },
              },
            },
          },
        },
        render: (_args, value) => {
          if (value.status !== 'ok') {
            return renderCard(value, '请先连接懂了鸭账号以查看云端草稿');
          }
          const items = value.drafts ?? [];
          if (!items.length) return [{ type: 'text', text: '当前账号暂无未发布草稿。' }];
          return [{
            type: 'text',
            text: [
              `共找到 ${items.length} 份未发布草稿：`,
              ...items.map((d: any) => `- [${d.id}] 《${d.title}》 v${d.version}`),
            ].join('\n'),
          }];
        },
      },
      async execute(args, exec) {
        const api = currentApi();
        try {
          const drafts = await api.listDrafts(args.query, args.limit, exec.signal);
          return {
            status: 'ok',
            base_url: api.baseUrl,
            drafts: drafts.map((d) => ({
              id: d.id,
              title: d.title,
              version: d.version,
              updated_at: d.updatedAt,
            })),
          };
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            return {
              status: 'login_required',
              base_url: api.baseUrl,
              ...definedOnly({
                authorize_url: challenge && 'authorize_url' in challenge ? challenge.authorize_url : undefined,
                expires_at: challenge && 'expires_at' in challenge ? challenge.expires_at : undefined,
              }),
              message: error.message,
            };
          }
          throw error;
        }
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_get_draft_source',
      description: '读取本人懂了鸭云端未发布草稿的 HTML 源码；传入 save_to 时自动保存到本地工作区文件继续编辑。',
      parameters: {
        creation_id: { type: 'string', required: true, description: '要读取源码的未发布草稿 creationId。' },
        save_to: { type: 'string', description: '可选：保存源码的相对路径（例如 works/demo/index.html）。' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            status: { type: 'string', required: true },
            creation_id: { type: 'string' },
            title: { type: 'string' },
            version: { type: 'number' },
            saved_path: { type: 'string' },
            html: { type: 'string' },
            authorize_url: { type: 'string' },
            expires_at: { type: 'number' },
            base_url: { type: 'string' },
            message: { type: 'string' },
          },
        },
        render: (_args, value) => {
          if (value.status !== 'ok') {
            return renderCard(value, '请先连接懂了鸭账号再拉取草稿源码');
          }
          return [{
            type: 'text',
            text: value.saved_path
              ? `已将草稿《${value.title}》（v${value.version}）源码保存至 ${value.saved_path}`
              : `已读取草稿《${value.title}》（v${value.version}），共 ${value.html?.length ?? 0} 字符。`,
          }];
        },
      },
      async execute(args, exec) {
        const api = currentApi();
        try {
          const draft = await api.getDraftSource(args.creation_id.trim(), exec.signal);
          const html = draft.source.html ?? draft.source.content ?? '';
          let savedPath: string | undefined;
          if (args.save_to?.trim()) {
            const workspace = cwdOf(exec.agent);
            const target = resolveHtmlFilePath(workspace, args.save_to);
            await mkdir(dirname(target), { recursive: true });
            await writeFile(target, html, 'utf8');
            savedPath = relative(workspace, target);
          }
          return {
            status: 'ok',
            base_url: api.baseUrl,
            creation_id: draft.creationId,
            title: draft.title,
            version: draft.version,
            ...(savedPath ? { saved_path: savedPath } : { html }),
          };
        } catch (error) {
          if (error instanceof LoginRequired) {
            const challenge = await startLoginChallenge(api, exec.signal).catch(() => null);
            return {
              status: 'login_required',
              base_url: api.baseUrl,
              ...definedOnly({
                authorize_url: challenge && 'authorize_url' in challenge ? challenge.authorize_url : undefined,
                expires_at: challenge && 'expires_at' in challenge ? challenge.expires_at : undefined,
              }),
              message: error.message,
            };
          }
          throw error;
        }
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_login',
      description: '发起懂了鸭一键浏览器 OAuth2 PKCE 授权，返回带授权链接的卡片。',
      parameters: {},
      output: {
        schema: cardOutputSchema,
        render: (_args, value) =>
          renderCard(
            value,
            value.status === 'signed_in'
              ? `已连接懂了鸭账号：${value.account ?? ''}`
              : '请点击下方按钮打开懂了鸭确认授权',
          ),
      },
      async execute(_args, exec) {
        return definedOnly(await startLoginChallenge(currentApi(), exec.signal));
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_login_wait',
      description: '在用户完成浏览器授权确认后，等待回调回传个人令牌并核验当前登录账号。',
      parameters: {
        timeout_sec: { type: 'number', description: '最长等待秒数（默认 60 秒，最大 180 秒）。' },
      },
      output: {
        schema: cardOutputSchema,
        render: (_args, value) =>
          renderCard(
            value,
            value.status === 'signed_in'
              ? `懂了鸭授权成功，当前账号：${value.account ?? ''}`
              : '暂未收到浏览器授权确认，请完成授权后再试',
          ),
      },
      async execute(args, exec) {
        const api = currentApi();
        const timeoutMs = Math.min(Math.max(Number(args.timeout_sec) || 60, 5), 180) * 1000;
        if (!api.usesFixedToken) {
          const completed = await api.auth.waitForBrowserAuthorization(timeoutMs, exec.signal);
          if (!completed) {
            return {
              status: 'login_pending',
              base_url: api.baseUrl,
              message: '等待浏览器授权超时，请在浏览器完成确认后再次检查。',
            };
          }
        }
        const info = await api.whoami(exec.signal);
        return {
          status: 'signed_in',
          base_url: api.baseUrl,
          account: info.user.displayId ? `${info.user.nickname} (${info.user.displayId})` : info.user.nickname,
          message: '懂了鸭账号已连接成功，现在可以上传作品或查看云端草稿。',
        };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_whoami',
      description: '查询当前已连接的懂了鸭账号信息及令牌到期时间。',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            signed_in: { type: 'boolean', required: true },
            base_url: { type: 'string', required: true },
            account: { type: 'string' },
            token_name: { type: 'string' },
            expires_at: { type: 'string' },
          },
        },
        render: (_args, value) => [{
          type: 'text',
          text: value.signed_in
            ? `已连接懂了鸭（${value.base_url}）：${value.account}${value.expires_at ? `，令牌到期：${value.expires_at}` : ''}`
            : `当前在 ${value.base_url} 尚未登录懂了鸭。`,
        }],
      },
      async execute(_args, exec) {
        const api = currentApi();
        try {
          const info = await api.whoami(exec.signal);
          const account = info.user.displayId
            ? `${info.user.nickname} (${info.user.displayId})`
            : info.user.nickname;
          return definedOnly({
            signed_in: true,
            base_url: api.baseUrl,
            account,
            token_name: info.token?.name,
            expires_at: info.token?.expiresAt,
          }) as { signed_in: boolean; base_url: string };
        } catch (error) {
          if (error instanceof LoginRequired) {
            return { signed_in: false, base_url: api.baseUrl };
          }
          throw error;
        }
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dongleya_logout',
      description: '退出当前懂了鸭账号连接，清除本地授权并撤销对应的服务端个人令牌。',
      parameters: {},
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            status: { type: 'string', required: true },
            base_url: { type: 'string', required: true },
            revoked: { type: 'boolean' },
          },
        },
        render: (_args, value) => [{
          type: 'text',
          text: value.status === 'already_signed_out'
            ? `当前在 ${value.base_url} 未登录懂了鸭。`
            : `已退出懂了鸭（${value.base_url}）的授权登录。`,
        }],
      },
      async execute(_args, exec) {
        const api = currentApi();
        return definedOnly({ ...await api.logout(exec.signal), base_url: api.baseUrl }) as {
          status: string;
          base_url: string;
          revoked?: boolean;
        };
      },
    }),
  );

  // ---- DSH 客户端 UI 内部接口（受 DSH connection 所有者校验保护） ----
  ctx.inject(['connection'], (connectionCtx: any) => {
    connectionCtx.connection.fetch.register({
      path: '/api/dongleya/site-options',
      methods: ['GET'],
      requestBody: 'buffered',
      async fetch() {
        const entry: { id: string; name: string } | undefined = ctx.fiber?.entry?.options;
        const overlays: readonly StartupPatch[] = ctx.get('profileContext')?.overlays ?? [];
        const lockedByStartupConfig = entry !== undefined && overlays.some((patch) =>
          patch.insert
            ? includesStartupEntry(patch.insert, entry.id)
            : patch.id === entry.id && (!patch.name || patch.name === entry.name) && Object.hasOwn(patch, 'config'),
        );
        const configured = apis.configured.baseUrl;
        const configuredUrl = URL.canParse(configured) ? new URL(configured) : undefined;
        return jsonResponse(200, {
          configuredHost: configuredUrl?.host,
          configuredIsProduction: configured === DONGLEYA_SITES.production,
          lockedByStartupConfig,
        } satisfies SiteOptions);
      },
    });

    connectionCtx.connection.fetch.register({
      path: '/api/dongleya/login',
      methods: ['POST'],
      requestBody: 'buffered',
      async fetch(request: Request) {
        if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) {
          return jsonResponse(415, { error: '请从 DSH 界面发起懂了鸭授权请求。' });
        }
        const data = await request.json().catch(() => null) as { action?: string; site?: string } | null;
        if (data?.action !== 'start' && data?.action !== 'check' && data?.action !== 'logout') {
          return jsonResponse(400, { error: '无效的登录操作。' });
        }
        const api = apiForSite(data.site);
        if (!api) {
          return jsonResponse(400, { code: 'unknown_dongleya_site', error: '目标站点不在当前配置范围内。' });
        }
        try {
          if (data.action === 'logout') {
            return jsonResponse(200, await api.logout(request.signal));
          }
          if (data.action === 'start') {
            return jsonResponse(200, await startLoginChallenge(api, request.signal));
          }
          return jsonResponse(200, await checkLoginStatus(api, request.signal));
        } catch (error) {
          if (error instanceof FixedTokenRejected) {
            return jsonResponse(401, { code: error.code, error: error.message });
          }
          return jsonResponse(502, {
            ...(error instanceof LoginAttemptError ? { code: error.code } : {}),
            error: error instanceof Error ? error.message : '连接懂了鸭授权服务失败，请稍后重试。',
          });
        }
      },
    });

    connectionCtx.connection.fetch.register({
      path: '/api/dongleya/updates',
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      async fetch(request: Request) {
        if (request.method === 'GET') {
          return jsonResponse(200, await updater.getStatus());
        }
        if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) {
          return jsonResponse(415, { error: '请从 DSH 界面发起插件更新操作。' });
        }
        const data = await request.json().catch(() => null) as { action?: string; enabled?: unknown } | null;
        if (data?.action === 'check') {
          return jsonResponse(200, await updater.check({ autoInstall: false, signal: request.signal }));
        }
        if (data?.action === 'update') {
          try {
            return jsonResponse(200, await updater.update(request.signal));
          } catch (error) {
            const status = await updater.getStatus();
            return jsonResponse(200, {
              ...status,
              state: 'error',
              errorMessage: status.errorMessage || (error instanceof Error ? error.message : '安装更新失败'),
            });
          }
        }
        if (data?.action === 'set_auto' && typeof data.enabled === 'boolean') {
          return jsonResponse(200, await updater.setAutoUpdate(data.enabled));
        }
        return jsonResponse(400, { error: '无效的插件更新操作。' });
      },
    });
  });
}
