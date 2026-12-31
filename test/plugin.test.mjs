import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { apply, Config, DongleyaUpdater } from '../lib/index.js';

const optionalPermissions = 'creation:write creation:read creation:stop works:read credits:read';

function createMockCtx(workspaceRoot) {
  const registeredTools = new Map();
  const registeredSkills = [];
  const registeredRoutes = [];
  const registeredFetchHandlers = [];
  const records = new Map();

  const credentials = {
    async readRecord(key) {
      return records.get(key);
    },
    async modifyRecord(key, mutate) {
      const next = await mutate(records.get(key));
      if (next !== undefined) records.set(key, next);
      return records.get(key);
    },
  };

  const ctx = {
    credentials,
    workingDirectory: {
      defaultDirectory: workspaceRoot,
      get: () => workspaceRoot,
    },
    tools: {
      register(def) {
        registeredTools.set(def.name, def);
      },
    },
    skills: {
      register(skill) {
        registeredSkills.push(skill);
      },
    },
    systemPrompt: {
      getSectionOrder: () => 500,
      section: () => () => {},
    },
    webServer: {
      getOrigin: () => 'http://127.0.0.1:19999',
      register: (route) => {
        registeredRoutes.push(route);
        return () => {};
      },
    },
    connection: {
      fetch: {
        register: (handler) => {
          registeredFetchHandlers.push(handler);
        },
      },
    },
    get(serviceName) {
      return ctx[serviceName];
    },
    on() {},
    effect() {},
    inject(deps, cb) {
      if (deps.every((d) => ctx[d] !== undefined)) {
        cb(ctx);
      }
    },
  };

  return { ctx, registeredTools, registeredSkills, registeredRoutes, registeredFetchHandlers };
}

test('lib/index.js registers all 14 tools, dly-html skill, and runs audit + login_required upload flow', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-plugin-'));
  try {
    await writeFile(
      path.join(dir, 'index.html'),
      '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>测试太阳系</title></head><body><main>Solar</main></body></html>',
    );

    const mock = createMockCtx(dir);
    const pluginConfig = {
      site: { get: () => 'production' },
      baseUrl: 'https://dongleya.qq.com',
      token: '',
      registerSkill: true,
    };

    assert.ok(Config);
    apply(mock.ctx, pluginConfig);

    assert.deepEqual([...mock.registeredTools.keys()].sort(), [
      'dongleya_audit_html',
      'dongleya_create_task',
      'dongleya_get_account',
      'dongleya_get_draft_source',
      'dongleya_list_drafts',
      'dongleya_list_tasks',
      'dongleya_list_works',
      'dongleya_login',
      'dongleya_login_wait',
      'dongleya_logout',
      'dongleya_stop_task',
      'dongleya_upload_work',
      'dongleya_wait_task',
      'dongleya_whoami',
    ]);
    assert.equal(mock.registeredSkills.length, 1);
    assert.equal(mock.registeredSkills[0].name, 'dly-html');
    assert.deepEqual(
      mock.registeredFetchHandlers.map((h) => h.path).sort(),
      ['account', 'creation/act', 'creation/view', 'login', 'plaza/channels', 'plaza/items', 'site-options', 'updates', 'works'].map(
        (path) => '/api/dongleya/' + path,
      ),
    );

    // 未登录时 dongleya_audit_html 正常通过。
    const auditRes = await mock.registeredTools.get('dongleya_audit_html').execute({}, { agent: undefined });
    assert.equal(auditRes.ok, true);
    assert.equal(auditRes.title, '测试太阳系');
    const audit = mock.registeredTools.get('dongleya_audit_html');
    assert.equal(audit.parameters.properties.offer_save.type, 'boolean');
    const render = (args, value = auditRes) => audit.output.render(args, value)[0].text;
    assert.match(render({}), /静态检查未运行页面.*390×844.*1440×810/);
    assert.doesNotMatch(render({}), /local_ready/);
    assert.match(render({ offer_save: true }), /当前未上传。[\s\S]*local_ready/);
    assert.doesNotMatch(render({ offer_save: true }, { ...auditRes, ok: false }), /local_ready/);

    // 未登录时 dongleya_upload_work 返回 login_required 授权卡数据。
    const uploadBlocked = await mock.registeredTools.get('dongleya_upload_work').execute({}, { agent: undefined });
    assert.equal(uploadBlocked.status, 'login_required');
    assert.ok(uploadBlocked.authorize_url.startsWith('https://dongleya.qq.com/oauth/dsh/authorize?'));
    assert.equal(new URL(uploadBlocked.authorize_url).searchParams.get('scope'), optionalPermissions);
    assert.equal(new URL(uploadBlocked.authorize_url).searchParams.has('device_label'), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('wait receipts use only the validated work URL even when the generated reply suggests another draft', async (t) => {
  const { randomUUID } = await import('node:crypto');
  const { site } = await import('./cloud-fixtures.mjs');
  const mock = createMockCtx(process.cwd());
  apply(mock.ctx, { site: { get: () => 'configured' }, baseUrl: site, token: randomUUID(), registerSkill: false });
  const tool = mock.registeredTools.get('dongleya_wait_task');
  const url = site + '/creations/work/view';
  const wrong = 'https://other.invalid/draft/unrelated';
  const work = { id: 'work', title: 'Example', type: 'html', published: false, url };
  const args = { task_id: 'task', timeout_sec: 0 };
  let works;
  t.mock.method(globalThis, 'fetch', async (target, init) => {
    assert.equal(target, site + '/api/mcp/agent/creation-tasks');
    const { id, method, params } = JSON.parse(init.body);
    if (method === 'tools/list')
      return Response.json({ id, jsonrpc: '2.0', result: { tools: [{ name: 'wait_task' }] } });
    assert.equal(params.name, 'wait_task');
    const reply = {
      status: 'completed', task_id: 'task', round_id: 'round', web_url: site + '/chat/task',
      text: '[Draft](' + wrong + ')', works,
    };
    return Response.json({ id, jsonrpc: '2.0', result: { content: [{ type: 'text', text: JSON.stringify(reply) }] } });
  });
  for (const batch of [[work], [{ ...work, url: wrong }], [{ ...work, url: site + '/creations/other/view' }], []]) {
    works = batch;
    const value = await tool.execute(args, { agent: { session: { id: 'session' } }, callId: randomUUID() });
    assert.equal(value.status, 'completed');
    const rendered = tool.output.render(args, value)[0].text;
    if (batch[0] === work) assert.match(rendered.split('\n')[0], /创作已完成.*作品名称/);
    if (!batch.length) assert.doesNotMatch(rendered, /保存为草稿/);
    assert.equal(rendered.includes(wrong), false);
    assert.equal(rendered.includes('/creations/other/'), false);
    assert.equal(rendered.includes(url), batch[0] === work);
    assert.equal(value.works[0]?.url, batch[0] === work ? url : undefined);
    assert.equal(value.text, undefined);
  }
});

test('updater reports the built version if the installed manifest is missing or lacks a version', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const dir = await mkdtemp(path.join(process.cwd(), '.test-dongleya-'));
  try {
    const entry = path.join(dir, 'lib', 'index.mjs');
    await mkdir(path.dirname(entry));
    await copyFile(new URL('../lib/index.js', import.meta.url), entry);
    const plugin = await import(pathToFileURL(entry).href);
    for (const manifest of [undefined, {}, { version: '1.2.3' }]) {
      if (manifest) await writeFile(path.join(dir, 'package.json'), JSON.stringify(manifest));
      const mock = createMockCtx(dir);
      plugin.apply(mock.ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
      const handler = mock.registeredFetchHandlers.find((h) => h.path === '/api/dongleya/updates');
      const status = await handler.fetch(new Request('http://127.0.0.1/api/dongleya/updates'));
      assert.equal((await status.json()).installedVersion, manifest?.version ?? pkg.version);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

function updateRequest() {
  return new Request('http://127.0.0.1/api/dongleya/updates', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'update' }),
  });
}

test('/api/dongleya/updates returns a safe diagnostic without raw installer output', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-updates-route-'));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes('/dsh-dongleya/latest')) {
      return new Response(JSON.stringify({ name: 'dsh-dongleya', version: '9.9.9' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response('unexpected fetch', { status: 500 });
  };

  try {
    const mock = createMockCtx(dir);
    mock.ctx.pluginManager = {
      async listBundles() {
        return [
          {
            name: 'dsh-dongleya',
            version: '0.1.1',
            installed: true,
            enabled: true,
            availability: 'profile',
            update: 'registry',
          },
        ];
      },
      async updateBundle() {
        throw new Error('pnpm minimumReleaseAge blocked 9.9.9 https://example.org/?key=private-project');
      },
    };

    apply(mock.ctx, {
      site: { get: () => 'production' },
      baseUrl: 'https://dongleya.qq.com',
      token: '',
      registerSkill: false,
    });

    const updatesHandler = mock.registeredFetchHandlers.find((h) => h.path === '/api/dongleya/updates');
    assert.ok(updatesHandler);

    const res = await updatesHandler.fetch(updateRequest());
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state, 'error');
    assert.equal(body.hasUpdate, true);
    assert.equal(body.availableVersion, '9.9.9');
    assert.equal(body.errorMessage, 'pnpm minimumReleaseAge blocked 9.9.9');
    assert.doesNotMatch(JSON.stringify(body), /private-project/);
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});

test('the update route also suppresses raw errors when the updater rejects unexpectedly', async (t) => {
  const mock = createMockCtx('.');
  t.mock.method(DongleyaUpdater.prototype, 'update', async () => { throw new Error('/private-project/repo'); });
  apply(mock.ctx, { site: { get: () => 'production' }, registerSkill: false });
  const handler = mock.registeredFetchHandlers.find(h => h.path === '/api/dongleya/updates');
  const result = await handler.fetch(updateRequest());
  const body = await result.json();
  assert.equal(body.state, 'error');
  assert.equal(body.errorMessage, '安装更新失败');
});

test('广场可独立查询本人的云端作品，拒绝跨站、错账号、缺权限和过期结果', async t => {
  const { credentials, stored, site } = await import('./cloud-fixtures.mjs');
  const { ctx, registeredFetchHandlers } = createMockCtx('.');
  const auth = { ...stored(), connectionId: 'active', optionalScopes: ['works:read'] };
  ctx.credentials = credentials({ authorization: auth });
  let selected = 'configured';
  apply(ctx, { site: { get: () => selected }, baseUrl: site, token: '', registerSkill: false });
  const handler = registeredFetchHandlers.find(h => h.path.endsWith('/works'));
  const read = (overrides = {}, origin = 'http://localhost') => handler.fetch(new Request('http://dsh.internal' + handler.path, {
    method: 'POST', headers: { 'content-type': 'application/json', host: 'localhost', origin },
    body: JSON.stringify({ surface: 'plaza', site, connection: auth.connectionId, limit: 18, ...overrides }),
  }));
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, site + '/api/mcp/agent/creation-tasks');
    const { id, params } = JSON.parse(init.body);
    assert.deepEqual(params, { name: 'list_works', arguments: { limit: 18 } });
    if (++calls === 2) selected = 'production';
    const work = { id: 'demo', title: 'Example', type: 'html', published: false,
      url: site + '/creations/demo/view', available_actions: ['preview'], extra: 'hidden' };
    return Response.json({ id, jsonrpc: '2.0', result: { content: [
      { type: 'text', text: JSON.stringify({ works: [work], next_cursor: '2' }) },
    ] } });
  });
  assert.equal((await read({}, 'https://other.invalid')).status, 400);
  assert.equal((await read({ connection: 'other' })).status, 409);
  assert.equal((await read({ site: 'https://other.invalid' })).status, 403);
  assert.notEqual((await read({ surface: undefined })).status, 200);
  auth.optionalScopes = [];
  assert.equal((await read()).status, 403);
  assert.equal(calls, 0);
  auth.optionalScopes = ['works:read'];
  const res = await read();
  assert.equal(res.status, 200);
  const result = await res.json();
  assert.equal(result.next_cursor, '2');
  assert.equal(result.works[0].url, site + '/creations/demo/view');
  assert.equal(result.works[0].extra, undefined);
  assert.equal(result.task_ref, undefined);
  assert.equal((await read()).status, 409);
  assert.equal(calls, 2);
});

for (const fallback of [false, true]) {
  test('固定令牌查询绑定账号快照，切换时拒绝旧页和重试 ' + (fallback ? 'tools/list' : 'whoami'), async t => {
    const { site } = await import('./cloud-fixtures.mjs');
    const { ctx, registeredFetchHandlers } = createMockCtx('.');
    const config = { site: { get: () => 'configured' }, baseUrl: site, token: randomUUID(), registerSkill: false };
    apply(ctx, config);
    const post = (path, body) => {
      const handler = registeredFetchHandlers.find(h => h.path.endsWith('/' + path));
      return handler.fetch(new Request('http://localhost' + handler.path, {
        method: 'POST', headers: { 'content-type': 'application/json', host: 'localhost', origin: 'http://localhost' },
        body: JSON.stringify(body),
      }));
    };
    let reads = 0, rotateOnRetry = false;
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      if (url.endsWith('/whoami')) return fallback ? Response.json({}, { status: 403 }) :
        Response.json({ success: true, data: { user: { nickname: 'Example' }, scope: 'works:read' } });
      const { id, method } = JSON.parse(init.body);
      if (method === 'tools/list') return Response.json({ id, jsonrpc: '2.0', result: { tools: [{ name: 'list_works' }] } });
      reads++;
      if (rotateOnRetry) {
        config.token = randomUUID();
        return Response.json({ id, jsonrpc: '2.0', error: { data: { code: 'RATE_LIMIT_EXCEEDED', retry_after_sec: 0 } } }, { status: 429 });
      }
      return Response.json({ id, jsonrpc: '2.0', result: { content: [
        { type: 'text', text: JSON.stringify({ works: [], next_cursor: '18' }) },
      ] } });
    });
    const overview = async () => (await post('account', { action: 'overview' })).json();
    const first = await overview();
    assert.equal(first.fixed, true);
    assert.ok(first.connection && first.connection !== config.token);
    assert.equal((await (await post('login', { action: 'check' })).json()).connection, undefined);
    const page = (connection, cursor) => post('works', { site, surface: 'plaza', fixed: true, connection, cursor });
    assert.equal((await page(undefined)).status, 409);
    assert.equal((await page(first.connection)).status, 200);
    config.token = randomUUID();
    assert.equal((await page(first.connection, '18')).status, 409);
    assert.equal(reads, 1);
    const second = await overview();
    assert.notEqual(second.connection, first.connection);
    rotateOnRetry = true;
    const retry = await page(second.connection);
    assert.equal(retry.status, 409);
    assert.equal((await retry.json()).code, 'connection_changed');
    assert.equal(reads, 2);
  });
}

test('owner routes handle DSH bridge origins, reject cross-site and never expose arbitrary remote calls', async () => {
  const mock = createMockCtx('.');
  mock.ctx.effect = (fn, name) => {
    if (name === 'dongleya: oauth callback') fn();
  };
  apply(mock.ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
  const route = mock.registeredFetchHandlers.find((h) => h.path.endsWith('/login'));
  const send = (origin, host, body, method = 'POST') =>
    route.fetch(
      new Request('http://dsh.internal/api/dongleya/login', {
        method,
        headers: { origin, host, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );
  const host = '127.0.0.1:19999';
  const origin = 'http://' + host;
  assert.equal((await send(origin, host, { action: 'check' })).status, 200);
  assert.equal((await send(origin, host, { action: 'tools/call' })).status, 400);
  assert.equal((await send('https://other.invalid', host, { action: 'start' })).status, 400);
  assert.equal((await send('null', host, { action: 'logout' })).status, 400);
  const login = await mock.registeredTools.get('dongleya_login').execute({}, {});
  assert.ok(login.authorize_url);
  assert.equal(new URL(login.authorize_url).searchParams.get('scope'), optionalPermissions);
  const refreshed = await (await send(origin, host, { action: 'start' })).json();
  assert.equal(new URL(refreshed.authorize_url).searchParams.get('scope'), optionalPermissions);
  const basic = await (await send(origin, host, { action: 'start', scopes: [] })).json();
  assert.equal(new URL(basic.authorize_url).searchParams.has('scope'), false);
  for (const challenge of [login, refreshed, basic]) {
    assert.equal(new URL(challenge.authorize_url).searchParams.has('device_label'), false);
  }
  assert.equal(login.attempt_id, undefined);
  assert.equal(login.expires_in, undefined);
  const blocked = await mock.registeredTools.get('dongleya_create_task').execute(
    { prompt: 'Private details' },
    {
      agent: { session: { id: 's' } },
      callId: 'call',
    },
  );
  assert.equal(blocked.status, 'login_required');
  assert.ok(blocked.retry_ref);
  assert.doesNotMatch(JSON.stringify(blocked), /Private details|nonce|authorize_url|access_token/);
  assert.equal(mock.registeredRoutes.length, 1);
});

test('browser upgrade uses the actual missing permission, preserves old grant until verified and never replays a write', async (t) => {
  const { randomUUID } = await import('node:crypto');
  const { credentials, stored, deviceFields } = await import('./cloud-fixtures.mjs');
  const old = stored(),
    fresh = stored();
  const { ctx, registeredTools, registeredRoutes, registeredFetchHandlers } = createMockCtx('.');
  ctx.credentials = credentials({ authorization: old });
  const cleanup = [];
  ctx.effect = (fn, name) => {
    if (name !== 'dongleya: updater') cleanup.push(fn());
  };
  t.after(() => cleanup.forEach((dispose) => dispose?.()));
  const baseUrl = 'https://dongleya.qq.com';
  const host = '127.0.0.1:19999';
  apply(ctx, { site: { get: () => 'production' }, baseUrl, token: '', registerSkill: false });
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const token = init.headers['X-Agent-Token'];
    if (url.endsWith('/token')) {
      assert.deepEqual(Object.keys(JSON.parse(init.body)).sort(), [
        'client_id',
        'code',
        'code_verifier',
        'grant_type',
        'redirect_uri',
      ]);
      return Response.json({
        success: true,
        data: {
          ...deviceFields(fresh), access_token: fresh.accessToken,
          token_id: fresh.tokenId,
          expires_in: 600,
          user: fresh.user,
          scope: 'creation:write creation:read',
        },
      });
    }
    if (url.endsWith('/whoami')) {
      assert.equal(token, fresh.accessToken);
      return Response.json({
        success: true,
        data: { user: fresh.user, token: { id: fresh.tokenId }, scope: 'creation:write creation:read' },
      });
    }
    if (url.endsWith('/revoke')) {
      assert.equal(token, old.accessToken);
      return Response.json({ success: true });
    }
    const { id, method, params } = JSON.parse(init.body);
    if (method === 'tools/list')
      return Response.json({
        jsonrpc: '2.0',
        id,
        result: { tools: [{ name: 'create_task' }, { name: 'wait_task' }] },
      });
    requests.push(params.name);
    return Response.json(
      {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          data: {
            code: 'AGENT_TOKEN_CREATION_NOT_ALLOWED',
            required_scope: 'creation:write',
          },
        },
      },
      { status: 403 },
    );
  });
  async function post(path, body) {
    const handler = registeredFetchHandlers.find((h) => h.path === '/api/dongleya/' + path);
    const resp = await handler.fetch(
      new Request('http://dsh.internal' + handler.path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', host, origin: 'http://' + host },
        body: JSON.stringify(body),
      }),
    );
    assert.equal(resp.status, 200);
    return resp.json();
  }
  const session = 'session';
  const execute = (args, callId) =>
    registeredTools.get('dongleya_create_task').execute(args, { agent: { session: { id: session } }, callId });
  const original = await execute({ prompt: 'Example' }, 'initial');
  assert.equal(original.status, 'pending_confirmation');
  const card = await post('creation/view', { session, call: 'initial' });
  assert.equal(card.status, 'pending_confirmation');
  assert.equal(requests.length, 0);
  await post('creation/act', {
    session,
    action: 'confirmCreate',
    ref: card.task_ref,
    revision: card.revision,
    nonce: card.buttons.confirmCreate,
  });
  const v = await post('creation/view', { session, call: 'initial' });
  assert.equal(v.status, 'scope_required');
  const challenge = await post('login', {
    action: 'start',
    session,
    ref: v.task_ref,
    revision: v.revision,
    nonce: v.buttons.authorize,
    scopes: ['creation:read'],
  });
  assert.equal(ctx.credentials.peek().authorization.accessToken, old.accessToken);
  const url = new URL(challenge.authorize_url);
  assert.equal(url.searchParams.get('scope'), 'creation:write creation:read');
  assert.equal(url.searchParams.has('device_label'), false);
  const callback = new URL(url.searchParams.get('redirect_uri'));
  callback.searchParams.set('code', randomUUID());
  callback.searchParams.set('state', url.searchParams.get('state'));
  callback.searchParams.set('iss', baseUrl);
  let location;
  await registeredRoutes[0].handler(
    { headers: { host }, url: callback.pathname + callback.search, method: 'GET' },
    {
      writeHead(status, headers) {
        assert.equal(status, 303);
        location = headers.location;
        return { end() {} };
      },
    },
  );
  assert.equal(new URL(location).searchParams.get('status'), 'success');
  const checked = await post('login', { action: 'check', attempt_id: challenge.attempt_id });
  assert.deepEqual(checked.scopes, ['creation:write', 'creation:read']);
  assert.equal(ctx.credentials.peek().authorization.accessToken, fresh.accessToken);
  const again = await post('creation/view', { session, call: 'initial' });
  assert.equal(again.task_ref, original.task_ref);
  assert.notEqual(again.buttons.confirmCreate, card.buttons.confirmCreate);
  assert.equal(again.prompt, 'Example');
  assert.equal(again.status, 'pending_confirmation');
  await post('creation/act', {
    session,
    action: 'dismiss',
    ref: again.task_ref,
    revision: again.revision,
    nonce: again.buttons.dismiss,
  });
  assert.equal((await post('creation/view', { session, call: 'initial' })).status, 'cancelled');
  assert.deepEqual(requests, ['create_task']);
});

test('account extension is bound to the owner connection and hides the device name', async (t) => {
  const { credentials, stored } = await import('./cloud-fixtures.mjs');
  const old = stored();
  old.optionalScopes = ['works:read'];
  const { ctx, registeredFetchHandlers } = createMockCtx('.');
  ctx.credentials = credentials({ authorization: old });
  const cleanup = [];
  ctx.effect = (fn, name) => {
    if (name !== 'dongleya: updater') cleanup.push(fn());
  };
  t.after(() => cleanup.forEach((dispose) => dispose?.()));
  apply(ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
  const host = '127.0.0.1:19999';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(new URL(url).pathname);
    return Response.json({
      success: true,
      data: { user: old.user, token: { id: old.tokenId }, scope: 'works:read' },
    });
  });
  function post(body, path = 'login', origin = 'http://' + host) {
    const handler = registeredFetchHandlers.find((h) => h.path === '/api/dongleya/' + path);
    return handler.fetch(new Request('http://dsh.internal' + handler.path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', host, origin },
      body: JSON.stringify(body),
    }));
  }
  const { connection, scopes } = await (await post({ action: 'check' })).json();
  assert.ok(connection && connection !== old.accessToken);
  assert.deepEqual(scopes, old.optionalScopes);
  const body = { action: 'extend', connection, scopes: ['creation:read'] };
  assert.equal((await post({ ...body, connection: 'stale' })).status, 409);
  assert.equal((await post({ ...body, scopes })).status, 400);
  const challenge = await (await post(body)).json();
  assert.equal(new URL(challenge.authorize_url).searchParams.get('scope'), 'creation:read works:read');
  assert.ok(ctx.credentials.peek().authorization.accessToken === old.accessToken);
  assert.equal((await post({ action: 'cancel', attempt_id: challenge.attempt_id })).status, 200);
  assert.equal(new URL(challenge.authorize_url).searchParams.has('device_label'), false);
  const all = ['creation:write', 'creation:read', 'creation:stop', 'works:read', 'credits:read'];
  const setTask = (status) => ctx.credentials.modifyRecord('', (record) => {
    record.payload.activity = [{ ref: 'test', session: 'owner', updated: Date.now(), status }];
    return record;
  });
  await setTask('running');
  for (const allowDetach of [undefined, false, 'true']) {
    const blocked = await post({ ...body, scopes: all, allowDetach });
    assert.equal(blocked.status, 409);
    assert.equal((await blocked.json()).code, 'active_tasks');
  }
  const confirmed = { ...body, scopes: all, allowDetach: true };
  const next = await (await post(confirmed)).json();
  assert.equal(new URL(next.authorize_url).searchParams.get('scope'), all.join(' '));
  assert.notEqual(next.attempt_id, challenge.attempt_id);
  await post({ action: 'cancel', attempt_id: next.attempt_id });
  await setTask('submitting');
  assert.equal((await (await post(confirmed)).json()).code, 'active_tasks');
  assert.equal(ctx.credentials.peek().authorization.connectionId, connection);
  assert.deepEqual(calls, ['/api/oauth/dsh/whoami']);
});

test('local HTML passes audit and uploads as a private draft without starting cloud generation', async (t) => {
  const { credentials, stored, site } = await import('./cloud-fixtures.mjs');
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-html-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Light</title></head><body><main>Shadow</main></body></html>';
  await writeFile(path.join(dir, 'index.html'), html);
  const { ctx, registeredTools } = createMockCtx(dir);
  const auth = stored();
  ctx.credentials = credentials({ authorization: auth });
  apply(ctx, { site: { get: () => 'configured' }, baseUrl: site, token: '', registerSkill: false });
  const base = site + '/api/agent/content-assets/';
  const previewUrl = site + '/creations/sample/preview';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push(url);
    assert.equal(init.method, 'POST');
    if (url === base + 'uploads/asset') {
      assert.equal(await init.body.get('file').text(), html);
      return Response.json({ success: true });
    }
    const body = JSON.parse(init.body);
    if (url === base + 'uploads') {
      assert.equal(body.contentType, 'text/html');
      const data = { uploadId: 'asset', uploadToken: stored().accessToken, uploadUrl: base + 'uploads/asset', maxBytes: 500 };
      return Response.json({ success: true, data });
    }
    assert.equal(url, base + 'imports');
    assert.equal(body.uploadId, 'asset');
    assert.equal(body.targetCreationId, undefined);
    assert.equal(body.publish, undefined);
    return Response.json({ success: true, data: { id: 'sample', title: 'Light', outcome: 'created', version: 1, previewUrl } });
  });
  const audit = await registeredTools.get('dongleya_audit_html').execute({}, {});
  assert.equal(audit.ok, true);
  assert.equal(calls.length, 0);
  const upload = await registeredTools.get('dongleya_upload_work').execute({}, {});
  assert.equal(upload.status, 'uploaded');
  assert.equal(upload.preview_url, previewUrl);
  assert.equal(upload.outcome, 'created');
  assert.deepEqual(calls, [base + 'uploads', base + 'uploads/asset', base + 'imports']);
});

test('route the creative brief to the cloud and point questions to the live card', () => {
  const { ctx, registeredTools } = createMockCtx('.');
  let routing;
  ctx.systemPrompt.section = ({ text }) => { routing = text; };
  ctx.effect = (fn, name) => { if (name === 'dongleya: plugin routing') fn(); };
  apply(ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
  assert.match(routing, /needs_input.*latest status/);
  assert.match(routing, /creative brief/);
  assert.match(routing, /names Dongleya.*prefer dongleya_create_task/);
  assert.match(routing, /Explicit local, offline or editable HTML requests take priority/);
  assert.match(routing, /390x844 then 1440x810 by default/);
  assert.match(routing, /offer_save=true.*Upload only on request/);
  assert.match(routing, /explicitly report completion.*published=false/);
  assert.doesNotMatch(routing, /Default to local creation/);
  assert.match(registeredTools.get('dongleya_create_task').parameters.properties.prompt.description, /用懂了鸭/);
  for (const name of ['dongleya_create_task', 'dongleya_wait_task']) {
    const tool = registeredTools.get(name);
    for (const status of ['needs_input', 'completed', 'failed', 'paused']) {
      const result = { status, next_action: 'end_turn' };
      const [hint, body] = tool.output.render({}, result)[0].text.split('\n[dongleya-card]');
      assert.deepEqual(JSON.parse(body), result);
      assert.equal(hint.includes('最新进度'), status === 'needs_input');
      if (status === 'needs_input') assert.doesNotMatch(hint, /暂停|尚未|上方|下方/);
    }
  }
});

test('draft download remains explicit and the rendered card excludes source content', async(t)=>{
  const {credentials,stored}=await import('./cloud-fixtures.mjs');
  const {ctx,registeredTools}=createMockCtx('.');
  ctx.credentials=credentials({authorization:stored()});
  apply(ctx,{site:{get:()=> 'production'},token:'',registerSkill:false});
  const requests=[];
  const source='<p>Sample private draft</p>';
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const {params,id}=JSON.parse(options.body);
    requests.push(params);
    const item={creationId:'draft',title:'Demo',version:2,source:{kind:'html',content:source}};
    return Response.json({id,jsonrpc:'2.0',result:{content:[{type:'text',text:JSON.stringify(item)}]}});
  });
  const tool=registeredTools.get('dongleya_get_draft_source');
  assert.equal(requests.length,0);
  const result=await tool.execute({creation_id:'draft'},{});
  assert.deepEqual(requests,[{name:'get_my_draft_source',arguments:{creationId:'draft'}}]);
  assert.equal(result.html,source);
  const rendered=tool.output.render({},result)[0].text;
  assert.ok(rendered.includes('Demo'));
  assert.ok(!rendered.includes(source));
});

test('settings offer all five optional scopes at first sign-in and when adding permissions', async (t) => {
  const { modules, site } = await import('./cloud-fixtures.mjs');
  const { startSettingsLogin } = await modules('client/login');
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/dongleya/login');
    requests.push(JSON.parse(options.body));
    return Response.json({status: 'login_pending'});
  });
  const scopes = ['creation:write', 'creation:read', 'creation:stop', 'works:read', 'credits:read'];
  await startSettingsLogin(site);
  assert.deepEqual(requests.shift(), { site, action: 'start', scopes });
  const profile = { connection: 'current', scopes: ['works:read'] };
  await startSettingsLogin(site, profile);
  assert.deepEqual(requests.shift(), { site, action: 'extend', connection: 'current', scopes });
  await startSettingsLogin(site, profile, true);
  assert.deepEqual(requests.shift(), { site, action: 'extend', connection: 'current', scopes, allowDetach: true });
  for (const invalid of [{}, { ...profile, fixed: true }, { ...profile, scopes }]) {
    await assert.rejects(startSettingsLogin(site, invalid));
  }
  assert.equal(requests.length, 0);
});

test('a connected host gets an immediate end_turn and a separate owner confirmation', async t => {
  const { credentials, stored } = await import('./cloud-fixtures.mjs');
  const { ctx, registeredTools, registeredFetchHandlers } = createMockCtx('.');
  ctx.credentials = credentials({ authorization: stored() });
  apply(ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
  const writes = [];
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    const { id, method, params } = JSON.parse(init.body);
    if (method === 'tools/list') return Response.json({ jsonrpc: '2.0', id,
      result: { tools: [{ name: 'create_task' }, { name: 'wait_task' }] } });
    writes.push(params.name);
    const status = params.name === 'create_task' ? 'submitted' : writes.length === 2 ? 'running' : 'completed';
    return Response.json({ jsonrpc: '2.0', id, result: { content: [{ type: 'text',
      text: JSON.stringify({ task_id: 't1', round_id: 'r1', status, works: [] }) }] } });
  });
  const tool = registeredTools.get('dongleya_create_task');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 500);
  const result = await tool.execute({ prompt: '用懂了鸭帮我做一份《月相变化》的交互模拟' },
    { agent: { session: { id: 's' } }, callId: 'first', signal: ctrl.signal });
  clearTimeout(timer);
  assert.equal(result.status, 'pending_confirmation');
  assert.equal(result.next_action, 'end_turn');
  assert.match(tool.output.render({}, result)[0].text.split('\n')[0], /若.*等待确认.*确认并生成.*进度和结果/);
  assert.doesNotMatch(JSON.stringify(result), /月相|nonce|buttons/);
  ctrl.abort();
  const post = async (path, data) => {
    const handler = registeredFetchHandlers.find(h => h.path.endsWith('/' + path));
    return handler.fetch(new Request('http://dsh.internal' + handler.path, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session: 's', ref: result.task_ref, ...data }),
    }));
  };
  const view = async () => (await post('view')).json();
  const discover = async session => (await post('view', { session, dock: true, ref: undefined })).json();
  assert.deepEqual(await discover('other'), { refs: [] });
  assert.deepEqual(await discover('s'), { refs: [result.task_ref] });
  const v = await view();
  assert.equal(v.prompt, '做一份《月相变化》的交互模拟');
  assert.deepEqual(writes, []);
  const click = () => post('act', { action: 'confirmCreate', nonce: v.buttons.confirmCreate, revision: v.revision });
  assert.deepEqual((await Promise.all([click(), click()])).map(r => r.status).sort(), [200, 410]);
  for (let n = 0; n < 20 && (await view()).busy; n++) await new Promise(resolve => setTimeout(resolve, 5));
  const done = await view();
  assert.equal(done.status, 'completed');
  assert.ok(done.notice);
  assert.deepEqual(await discover('s'), { refs: [result.task_ref] });
  assert.equal((await post('act', { action: 'dismissNotice', revision: done.revision,
    nonce: done.buttons.dismissNotice })).status, 200);
  assert.deepEqual(await discover('s'), { refs: [] });
  assert.deepEqual(writes, ['create_task', 'wait_task', 'wait_task']);
});

test('owner routes expose the current site on failed check and revoke, and observe account changes without remote reads', async t => {
  const { credentials, stored, deviceFields } = await import('./cloud-fixtures.mjs');
  const auth = stored();
  auth.connectionId = 'first-connection';
  auth.device = { uncertain: true, grantId: 'device', expiresAt: Date.now() + 7200000,
    refreshToken: deviceFields(auth).refresh_token };
  const { ctx, registeredFetchHandlers, registeredTools } = createMockCtx('.');
  ctx.credentials = credentials({ authorization: auth });
  const cleanup = [];
  ctx.effect = (fn, name) => {
    if (name !== 'dongleya: updater') cleanup.push(fn());
  };
  t.after(() => cleanup.forEach(dispose => dispose?.()));
  apply(ctx, { site: { get: () => 'production' }, token: '', registerSkill: false });
  const remote = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  async function post(path, body, status = 200) {
    const host = '127.0.0.1:19999';
    const handler = registeredFetchHandlers.find(h => h.path === '/api/dongleya/' + path);
    const response = await handler.fetch(new Request('http://dsh.internal' + handler.path, {
      method: 'POST', headers: { 'content-type': 'application/json', host, origin: 'http://' + host },
      body: JSON.stringify(body),
    }));
    assert.equal(response.status, status);
    return response.json();
  }
  const base = 'https://dongleya.qq.com';
  const error = await post('login', { action: 'check' }, 409);
  assert.equal(error.code, 'reconnectDevice');
  assert.equal(error.base_url, base);
  const dock = async () => (await post('creation/view', { session: 'chat', dock: true, watch: true })).accountRevision;
  const original = await dock();
  assert.match(original, /^[0-9a-f]{64}$/);
  ctx.credentials.peek().authorization.accessToken = stored().accessToken;
  assert.equal(await dock(), original);
  ctx.credentials.peek().authorization.optionalScopes = ['creation:read'];
  const changed = await dock();
  assert.notEqual(changed, original);
  ctx.credentials.peek().authorization.connectionId = 'second-connection';
  const other = await dock();
  assert.notEqual(other, changed);
  assert.equal(remote.mock.callCount(), 0);
  const logout = await post('login', { action: 'logout' });
  assert.equal(logout.revoked, false);
  assert.equal(logout.base_url, base);
  const signedOut = await dock();
  assert.notEqual(signedOut, other);
  ctx.credentials.peek().authorization = { ...auth, connectionId: 'third-connection' };
  assert.notEqual(await dock(), signedOut);
  await registeredTools.get('dongleya_logout').execute({}, { signal: new AbortController().signal });
  assert.equal(await dock(), signedOut);
});

test('the Git update route trusts the checked release only and passes no client-supplied spec to DSH', async t => {
  const { ctx, registeredFetchHandlers } = createMockCtx(tmpdir());
  const repo = 'git+https://github.com/beacon-ai-labs/dsh-dongleya.git';
  const version = '9.9.9';
  const gitHead = 'b'.repeat(40);
  const calls = [];
  ctx.pluginManager = {
    async listBundles() {
      return [{ name: 'dsh-dongleya', installed: true, enabled: true, availability: 'profile',
        version: '0.2.5', update: 'git', source: repo + '#' + 'a'.repeat(40) }];
    },
    async updateBundle(...args) {
      calls.push(args);
      return { result: { application: 'restart-required' } };
    },
  };
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    name: 'dsh-dongleya', version, gitHead, repository: { type: 'git', url: repo },
  }));
  apply(ctx, { site: { get: () => 'production' }, registerSkill: false });
  const route = registeredFetchHandlers.find(h => h.path === '/api/dongleya/updates');
  const post = data => route.fetch(new Request('http://127.0.0.1/api/dongleya/updates', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
  }));
  assert.equal((await post({ action: 'update', gitVersion: {} })).status, 400);
  assert.equal((await (await post({ action: 'update', gitVersion: version })).json()).state, 'error');
  const checked = await (await post({ action: 'check' })).json();
  assert.equal(checked.availableVersion, version);
  assert.equal(checked.canSelfUpdate, true);
  assert.deepEqual(calls, []);
  const status = await (await post({ action: 'update', gitVersion: version, spec: 'github:other/repo#main' })).json();
  assert.equal(status.restartVersion, version);
  assert.equal(status.state, 'restart_required');
  assert.deepEqual(calls, [['dsh-dongleya', version, { spec: repo + '#' + gitHead }]]);
  assert.ok(!JSON.stringify([status, checked]).includes(gitHead));
});
