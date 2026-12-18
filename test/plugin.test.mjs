import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { apply, Config } from '../lib/index.js';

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

test('lib/index.js registers all 8 tools, dly-html skill, and runs audit + login_required upload flow', async () => {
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

    assert.deepEqual(
      [...mock.registeredTools.keys()].sort(),
      [
        'dongleya_audit_html',
        'dongleya_get_draft_source',
        'dongleya_list_drafts',
        'dongleya_login',
        'dongleya_login_wait',
        'dongleya_logout',
        'dongleya_upload_work',
        'dongleya_whoami',
      ],
    );
    assert.equal(mock.registeredSkills.length, 1);
    assert.equal(mock.registeredSkills[0].name, 'dly-html');
    assert.deepEqual(
      mock.registeredFetchHandlers.map((h) => h.path).sort(),
      ['/api/dongleya/login', '/api/dongleya/site-options', '/api/dongleya/updates'],
    );

    // 未登录时 dongleya_audit_html 正常通过。
    const auditRes = await mock.registeredTools.get('dongleya_audit_html').execute({}, { agent: undefined });
    assert.equal(auditRes.ok, true);
    assert.equal(auditRes.title, '测试太阳系');

    // 未登录时 dongleya_upload_work 返回 login_required 授权卡数据。
    const uploadBlocked = await mock.registeredTools.get('dongleya_upload_work').execute({}, { agent: undefined });
    assert.equal(uploadBlocked.status, 'login_required');
    assert.ok(uploadBlocked.authorize_url.startsWith('https://dongleya.qq.com/oauth/dsh/authorize?'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('/api/dongleya/updates forwards update failure message instead of returning HTTP 500', async () => {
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
        return [{
          name: 'dsh-dongleya',
          version: '0.1.1',
          installed: true,
          enabled: true,
          availability: 'profile',
          update: 'registry',
        }];
      },
      async updateBundle() {
        throw new Error('pnpm minimumReleaseAge blocked 9.9.9');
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

    const res = await updatesHandler.fetch(new Request('http://127.0.0.1/api/dongleya/updates', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'update' }),
    }));

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state, 'error');
    assert.equal(body.hasUpdate, true);
    assert.equal(body.availableVersion, '9.9.9');
    assert.equal(body.errorMessage, 'pnpm minimumReleaseAge blocked 9.9.9');
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});
