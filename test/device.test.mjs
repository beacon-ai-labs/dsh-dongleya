import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { modules, deferred, site, stored, deviceFields, credentials, callback, redirect } from './cloud-fixtures.mjs';

const { DongleyaAuthorization, DongleyaApi, LoginRequired, CreationMcp, Creation } =
  await modules('auth', 'api', 'mcp', 'creation');
const client = 'dsh_plugin_v2';
const scope = 'content_asset:read content_asset:write creation:write creation:read creation:stop works:read credits:read';
const optional = scope.split(' ').slice(2);
const ttl = 3600000;
const seed = () => {
  const auth = stored();
  const fields = deviceFields(auth);
  return {
    ...auth, connectionId: randomUUID(), optionalScopes: optional, expiresAt: Date.now() - 1,
    device: { grantId: fields.grant_id, expiresAt: Date.now() + 2 * ttl, refreshToken: fields.refresh_token },
  };
};
const ticket = auth => ({
  ...deviceFields(auth), grant_expires_in: 7200, access_token: randomUUID(), token_id: auth.tokenId,
  expires_in: 3600, user: auth.user, scope,
});
const ok = data => Response.json({ success: true, data });
const denied = (status, error = 'invalid_grant') => Response.json({ success: false, error }, { status });
const unauthorized = () => Response.json({ jsonrpc: '2.0', error: { code: -32001 } }, { status: 401 });
const rpc = (body, result) => Response.json({ jsonrpc: '2.0', id: body.id,
  result: { content: [{ type: 'text', text: JSON.stringify(result) }] } });
function setup(t, current = seed()) {
  const store = credentials({ authorization: current });
  const create = () => {
    const auth = new DongleyaAuthorization(store, site);
    t.after(() => auth.dispose());
    return new DongleyaApi(site, auth, () => undefined);
  };
  const api = create();
  const next = ticket(current);
  const requests = [];
  let refresh = () => ok(next);
  let endpoint = () => { throw new Error('Unexpected request'); };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.ok(url.startsWith(site + '/'));
    assert.equal(init.cache, 'no-store');
    assert.equal(init.redirect, 'error');
    const path = url.slice(site.length);
    requests.push(path);
    if (path.endsWith('/token')) {
      assert.equal(init.headers['X-Agent-Token'], undefined);
      const body = JSON.parse(init.body);
      assert.equal(body.client_id, client);
      if (body.grant_type === 'refresh_token') {
        assert.deepEqual(Object.keys(body).sort(), ['client_id', 'grant_type', 'refresh_token']);
        assert.ok(body.refresh_token === current.device.refreshToken);
      }
      return refresh(body);
    }
    return endpoint(path, init);
  });
  return { store, create, api, current, next, requests, tokenCalls: () => requests.filter(p => p.endsWith('/token')).length,
    refresh(fn) { refresh = fn; }, endpoint(fn) { endpoint = fn; } };
}

test('device login requires a complete pair and never falls back to the old client', async t => {
  const h = setup(t);
  const { auth } = h.api;
  await auth.clearAuthorization();
  for (const bad of [
    { refresh_token: undefined }, { token_type: 'Basic' }, { expires_in: 3601 }, { grant_expires_in: 2592001 },
    { token_id: undefined }, { user: null }, { grant_id: undefined }, { expires_in: 0 }, { grant_expires_in: 1 },
  ]) {
    h.refresh(() => ok({ ...h.next, ...bad }));
    const login = await auth.startBrowserLogin(redirect);
    assert.equal(new URL(login.authorize_url).searchParams.get('client_id'), client);
    assert.equal(await auth.completeBrowserCallback(callback(login)), 'callback_error');
    assert.equal(await auth.readStored(), undefined);
  }
  h.refresh(() => ok(h.next));
  const login = await auth.startBrowserLogin(redirect);
  assert.equal(await auth.completeBrowserCallback(callback(login)), 'success');
  const original = await auth.connection();
  assert.ok(original.device.refreshToken === h.next.refresh_token);
  assert.equal(original.device.grantId, h.next.grant_id);
  assert.ok(original.device.expiresAt > original.expiresAt);
  assert.deepEqual(original.optionalScopes, optional);
  assert.equal(h.requests.length, 10);
});

test('two separate windows share one durable rotation and the task index', async t => {
  const h = setup(t);
  const other = h.create();
  h.refresh(async () => { await delay(20); return ok(h.next); });
  await h.api.auth.record(h.current.connectionId, { session: 's', ref: 'a', task: 't', status: 'running', updated: Date.now() });
  const results = await Promise.all([h.api.auth.token(), other.auth.token(), h.api.auth.token()]);
  assert.ok(results.every(r => r === h.next.access_token));
  assert.equal(h.tokenCalls(), 1);
  const updated = await other.auth.connection();
  assert.equal(updated.connectionId, h.current.connectionId);
  assert.equal(updated.device.grantId, h.current.device.grantId);
  assert.ok(updated.device.refreshToken === h.next.refresh_token);
  assert.equal(updated.device.expiresAt, h.current.device.expiresAt);
  assert.equal((await other.auth.activities(updated.connectionId))[0].task, 't');
  assert.ok(!JSON.stringify(await h.api.snapshot()).includes(h.next.refresh_token));
});

for (const reason of ['offline', '500', 'partial', 'wrong account', 'wrong grant', 'wrong token id', 'changed scope', 'reuse', 'storage']) {
  test('ambiguous rotation cannot replay a consumed token, even after restart · ' + reason, async t => {
    const h = setup(t);
    if (reason === 'storage') {
      const save = h.store.modifyRecord;
      h.store.modifyRecord = (key, mutate) => save(key, async record => {
        const changed = await mutate(record);
        if (changed?.payload.authorization?.accessToken === h.next.access_token) throw new Error('disk');
        return changed;
      });
    }
    h.refresh(() => {
      if (reason === 'offline') throw new Error('lost response');
      if (reason === '500') return denied(500);
      if (reason === 'partial') return ok({ ...h.next, access_token: undefined });
      if (reason === 'wrong account') return ok({ ...h.next, user: stored('other').user });
      if (reason === 'wrong grant') return ok({ ...h.next, grant_id: 'different' });
      if (reason === 'wrong token id') return ok({ ...h.next, token_id: 'different' });
      if (reason === 'changed scope') return ok({ ...h.next, scope: 'content_asset:read content_asset:write' });
      if (reason === 'reuse') return ok({ ...h.next, refresh_token: h.current.device.refreshToken });
      return ok(h.next);
    });
    await assert.rejects(h.api.auth.token(), { code: 'reconnectDevice' });
    const state = h.store.peek().authorization;
    assert.ok(state.accessToken === h.current.accessToken);
    if (state.device.rotating) state.device.rotating.started -= 30000;
    await assert.rejects(h.create().auth.token(), { code: 'reconnectDevice' });
    assert.equal(h.tokenCalls(), 1);
  });
}

for (const status of [200, 400]) {
  test('explicit invalid_grant removes only the failed credential version · ' + status, async t => {
    const h = setup(t);
    h.refresh(() => denied(status));
    await assert.rejects(h.api.auth.token(), LoginRequired);
    assert.equal(h.store.peek().authorization, undefined);
    assert.equal(h.tokenCalls(), 1);
  });
}

for (const conflict of ['logout', 'new account', 'new rotation', 'invalid old rotation']) {
  test('an in-flight refresh cannot replace a later decision · ' + conflict, async t => {
    const h = setup(t);
    const second = h.create();
    const replacement = seed();
    replacement.expiresAt = Date.now() + ttl;
    if (conflict.includes('rotation')) {
      replacement.connectionId = h.current.connectionId;
      replacement.device.grantId = h.current.device.grantId;
      replacement.tokenId = h.current.tokenId;
    }
    let release;
    const pending = new Promise(r => { release = r; });
    let notify;
    const started = new Promise(r => { notify = r; });
    h.refresh(async () => { notify(); await pending; return conflict === 'invalid old rotation' ? denied(400) : ok(h.next); });
    h.endpoint((url, init) => {
      assert.equal(url, '/api/oauth/dsh/revoke');
      assert.equal(init.headers['X-Agent-Token'], undefined);
      const body = JSON.parse(init.body);
      assert.deepEqual(Object.keys(body).sort(), ['client_id', 'refresh_token']);
      assert.ok(body.client_id === client && body.refresh_token === h.current.device.refreshToken);
      return ok({});
    });
    const rotating = h.api.auth.token();
    await started;
    if (conflict === 'logout') assert.equal((await second.logout()).revoked, true);
    else await h.store.modifyRecord('', async () => ({ kind: 'grant', payload: { authorization: replacement } }));
    release();
    if (conflict.includes('rotation')) assert.ok(await rotating === replacement.accessToken);
    else await assert.rejects(rotating, LoginRequired);
    assert.ok(h.store.peek().authorization?.accessToken === (conflict === 'logout' ? undefined : replacement.accessToken));
    assert.equal(h.tokenCalls(), 1);
  });
}

test('failed remote revoke warns even for HTTP 200, clears local authorization and activities', async t => {
  const h = setup(t);
  h.endpoint(() => denied(200, 'invalid_request'));
  assert.deepEqual(await h.api.logout(), { status: 'signed_out', revoked: false });
  await assert.rejects(h.api.auth.token(), LoginRequired);
  assert.deepEqual(h.store.peek().activity, []);
  assert.equal(h.tokenCalls(), 0);
});

for (const status of [403, 429]) {
  test('paused and rate limited refreshes preserve the grant and back off · ' + status, async t => {
    const h = setup(t);
    h.refresh(() => Response.json({ success: false }, { status, headers: { 'retry-after': '120' } }));
    await assert.rejects(h.api.auth.token(), { code: 'deviceUnavailable' });
    await assert.rejects(h.create().auth.token(), { code: 'deviceUnavailable' });
    assert.ok(h.store.peek().authorization.device.retryAt >= Date.now() + 119000);
    assert.equal(h.tokenCalls(), 1);
  });
}

test('absolute grant expiry does not trigger refresh or extend lifetime', async t => {
  const h = setup(t);
  h.store.peek().authorization.device.expiresAt = Date.now() - 1;
  await assert.rejects(h.api.auth.token(), LoginRequired);
  assert.equal(h.tokenCalls(), 0);
});

test('legacy and manual tokens are never converted to a device grant', async t => {
  const h = setup(t, stored());
  const fixed = randomUUID();
  const manual = new DongleyaApi(site, h.api.auth, () => fixed);
  assert.ok((await manual.snapshot()).token === fixed);
  assert.ok(await h.api.auth.token() === h.current.accessToken);
  h.store.peek().authorization.expiresAt = Date.now() - 1;
  await assert.rejects(h.api.auth.token(), LoginRequired);
  assert.equal(h.tokenCalls(), 0);
});

for (const kind of ['whoami', 'drafts', 'assets', 'tools/list', 'get_account']) {
  test('safe read uses rotated access once · ' + kind, async t => {
    const h = setup(t);
    h.current.expiresAt = Date.now() + ttl;
    let n = 0;
    h.endpoint((url, init) => {
      assert.ok(init.headers['X-Agent-Token'] === (n ? h.next.access_token : h.current.accessToken));
      if (++n === 1) return unauthorized();
      if (kind === 'whoami') return ok({ user: h.current.user, scope, token: { id: h.current.tokenId } });
      if (kind === 'drafts') return ok([]);
      const body = JSON.parse(init.body);
      if (kind === 'assets') return rpc(body, { maxBytes: 512 });
      if (kind === 'tools/list') return Response.json({ id: body.id, jsonrpc: '2.0', result: { tools: [{ name: 'get_account' }] } });
      return rpc(body, { nickname: 'Example', credits: 12 });
    });
    const a = h.api;
    const mcp = new CreationMcp(a);
    if (kind === 'whoami') assert.ok((await a.whoami()).user);
    if (kind === 'drafts') assert.deepEqual(await a.listDrafts(), []);
    if (kind === 'assets') assert.equal((await a.getHtmlUploadLimit()).maxBytes, 512);
    if (kind === 'get_account') assert.equal((await mcp.call(await a.snapshot(), kind, {})).credits, 12);
    if (kind === 'tools/list') assert.deepEqual(await mcp.list(await a.snapshot()), ['get_account']);
    assert.equal(n, 2);
    assert.equal(h.tokenCalls(), 1);
  });
}

for (const name of ['wait_task', 'create_task', 'reply_task', 'stop_task']) {
  test('a 401 cannot replay a potentially side-effecting request · ' + name, async t => {
    const h = setup(t);
    h.current.expiresAt = Date.now() + ttl;
    h.endpoint(unauthorized);
    const mcp = new CreationMcp(h.api);
    await assert.rejects(mcp.call(await h.api.snapshot(), name, { task_id: 'original' }),
      { code: 'DEVICE_RECHECK', unknownOutcome: true });
    assert.equal(h.tokenCalls(), 1);
    assert.equal(h.requests.length, 2);
  });
}

test('long waits reserve the whole network interval and a later stale 401 reuses the current pair', async t => {
  const h = setup(t);
  h.current.expiresAt = Date.now() + 65000;
  const original = await h.api.snapshot();
  h.endpoint((path, init) => {
    assert.ok(init.headers['X-Agent-Token'] === h.next.access_token);
    return rpc(JSON.parse(init.body), { task_id: 't', round_id: 'r', status: 'running' });
  });
  const mcp = new CreationMcp(h.api);
  assert.equal((await mcp.call(original, 'wait_task', { task_id: 't', timeout_sec: 55 })).status, 'running');
  assert.ok((await h.api.auth.forRequest(original.id, 0, original.token)).accessToken === h.next.access_token);
  assert.equal(h.tokenCalls(), 1);
});

test('401 is retried once for reads, 403 and a disabled creation service never refresh', async t => {
  const h = setup(t);
  h.current.expiresAt = Date.now() + ttl;
  for (const status of [403, 503]) {
    h.endpoint(() => denied(status));
    await assert.rejects(h.api.whoami(), { status });
    assert.equal(h.tokenCalls(), 0);
  }
  h.endpoint(unauthorized);
  await assert.rejects(h.api.whoami(), { code: 'reconnectDevice' });
  assert.equal(h.tokenCalls(), 1);
  assert.equal(h.requests.length, 5);
});

for (const mode of ['rotate', 'replace', '401']) {
  test('upload uses its original connection and never replays an import · ' + mode, async t => {
    const h = setup(t);
    h.current.expiresAt = Date.now() + ttl;
    const root = '/api/agent/content-assets/';
    let imports = 0;
    h.endpoint(async (path, init) => {
      if (path === root + 'uploads') return ok({ uploadId: 'doc', uploadUrl: site + root + 'uploads/doc',
        uploadToken: randomUUID(), maxBytes: 2048 });
      if (path === root + 'uploads/doc') {
        assert.equal(init.headers['X-Agent-Token'], undefined);
        if (mode === 'rotate') h.store.peek().authorization.expiresAt = Date.now() - 1;
        if (mode === 'replace') h.store.peek().authorization = seed();
        return ok({});
      }
      assert.equal(path, root + 'imports');
      imports++;
      if (mode === '401') return unauthorized();
      assert.ok(init.headers['X-Agent-Token'] === h.next.access_token);
      return ok({ outcome: 'created' });
    });
    const upload = h.api.uploadHtmlWork({ html: '<html></html>', fileName: 'demo.html' });
    if (mode === 'rotate') assert.equal((await upload).outcome, 'created');
    else await assert.rejects(upload);
    assert.equal(imports, mode === 'replace' ? 0 : 1);
    assert.equal(h.tokenCalls(), mode === 'replace' ? 0 : 1);
  });
}

test('an interrupted wait stays on its task, requires a manual check and never repeats creation', async t => {
  const h = setup(t);
  h.current.expiresAt = Date.now() + ttl;
  const service = new Creation(h.api, () => true);
  t.after(() => service.dispose());
  const task = { task_id: 'job', round_id: 'one' };
  const actions = [];
  h.endpoint((url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === 'tools/list') return Response.json({ id: body.id, jsonrpc: '2.0',
      result: { tools: [{ name: 'wait_task' }, { name: 'create_task' }] } });
    const { name, arguments: args } = body.params;
    actions.push([name, args.timeout_sec]);
    if (name === 'create_task') return rpc(body, { ...task, status: 'running' });
    if (args.timeout_sec !== 0) return unauthorized();
    return rpc(body, { ...task, status: 'completed', works: [] });
  });
  const first = await service.execute('create_task', { prompt: 'proceed' }, 's', 'call', new AbortController().signal);
  const view = () => service.view({ session: 's', ref: first.task_ref });
  const act = async action => {
    const v = await view();
    return service.act({ session: 's', ref: v.task_ref, nonce: v.buttons[action], revision: v.revision, action });
  };
  await act('confirmCreate');
  for (let i = 0; i < 100 && (await view()).busy; i++) await delay(2);
  const interrupted = await view();
  assert.equal(interrupted.paused, true);
  assert.equal(interrupted.code, 'DEVICE_RECHECK');
  assert.equal(interrupted.round_id, 'one');
  assert.equal(actions.length, 2);
  await act('refresh');
  for (let i = 0; i < 100 && (await view()).busy; i++) await delay(2);
  assert.equal((await view()).status, 'completed');
  assert.deepEqual(actions, [['create_task', undefined], ['wait_task', 50], ['wait_task', 0]]);
});

test('rotation re-reads a pair that was saved before a storage error', async t => {
  const h = setup(t);
  const save = h.store.modifyRecord;
  h.store.modifyRecord = async (key, mutate) => {
    const record = await save(key, mutate);
    if (record.payload.authorization.accessToken === h.next.access_token) throw new Error('after save');
    return record;
  };
  assert.ok(await h.api.auth.token() === h.next.access_token);
  assert.ok(await h.create().auth.token() === h.next.access_token);
  assert.equal(h.tokenCalls(), 1);
});

test('a rejected write stays unconfirmed even when refresh returns invalid_grant', async t => {
  const h = setup(t);
  h.current.expiresAt = Date.now() + ttl;
  h.endpoint(unauthorized);
  h.refresh(() => denied(400));
  const mcp = new CreationMcp(h.api);
  await assert.rejects(mcp.call(await h.api.snapshot(), 'create_task', { prompt: 'original' }),
    { code: 'DEVICE_RECHECK', unknownOutcome: true });
  assert.equal(h.store.peek().authorization, undefined);
  assert.equal(h.tokenCalls(), 1);
  assert.equal(h.requests.length, 2);
});

test('a concurrent device refresh preserves an explicit permission upgrade on the same connection', async t => {
  const h = setup(t);
  h.current.optionalScopes = ['creation:read'];
  h.next.scope = 'content_asset:read content_asset:write creation:read';
  const auth = h.api.auth;
  const second = h.create();
  const fresh = ticket(stored());
  const login = await auth.startBrowserLogin(redirect, undefined, undefined, {
    extend: true, expected: h.current.connectionId, scopes: ['creation:write'],
  });
  h.refresh(async body => {
    if (body.grant_type === 'refresh_token') return ok(h.next);
    assert.ok(await second.auth.token() === h.next.access_token);
    return ok(fresh);
  });
  let revoked = 0;
  h.endpoint((path, init) => {
    if (path.endsWith('/whoami')) return ok({ user: fresh.user, token: { id: fresh.token_id }, scope });
    assert.equal(path, '/api/oauth/dsh/revoke');
    assert.ok(JSON.parse(init.body).refresh_token === h.next.refresh_token);
    revoked++;
    return ok({});
  });
  assert.equal(await auth.completeBrowserCallback(callback(login)), 'success');
  await auth.drain();
  const active = await auth.connection();
  assert.ok(active.accessToken === fresh.access_token);
  assert.deepEqual(active.optionalScopes, optional);
  assert.notEqual(active.connectionId, h.current.connectionId);
  assert.equal(revoked, 1);
  assert.equal(h.tokenCalls(), 2);
});

for (const code of ['reconnectDevice', 'deviceUnavailable']) {
  test('discovery preserves the device error on every tool · ' + code, async t => {
    const h = setup(t);
    Object.assign(h.current.device, code === 'reconnectDevice' ? { uncertain: true } : { retryAt: Date.now() + 60000 });
    const service = new Creation(h.api, () => true);
    t.after(() => service.dispose());
    const attempts = t.mock.method(h.api.auth, 'forRequest');
    const tools = { create_task: { prompt: 'hello' }, list_tasks: {}, get_account: {}, list_works: {},
      stop_task: { task_id: 'job', round_id: 'one' }, wait_task: { task_id: 'job', timeout_sec: 0 } };
    for (const [name, args] of Object.entries(tools)) {
      const result = await service.execute(name, args, 's', name, new AbortController().signal);
      assert.equal(result.code, code, name);
    }
    assert.equal(attempts.mock.callCount(), Object.keys(tools).length);
    assert.equal(h.requests.length, 0);
  });
}

const socketError = code => Object.assign(new Error('connection failed'), { code });
for (const code of ['ENOTFOUND', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH', 'ECONNREFUSED', 'multiple addresses']) {
  test('a refresh that never connected can recover after backoff · ' + code, async t => {
    const h = setup(t);
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    const cause = code === 'multiple addresses'
      ? new AggregateError([socketError('ECONNREFUSED'), socketError('ENETUNREACH')])
      : socketError(code);
    h.refresh(() => { throw new TypeError('fetch failed', { cause }); });
    await assert.rejects(h.api.auth.token(), { code: 'deviceUnavailable' });
    assert.equal(h.store.peek().authorization.device.retryAt, now + 10000);
    h.refresh(() => ok(h.next));
    const other = h.create();
    now += 9999;
    await assert.rejects(other.auth.token(), { code: 'deviceUnavailable' });
    assert.equal(h.tokenCalls(), 1);
    now++;
    assert.ok(await other.auth.token() === h.next.access_token);
    assert.equal(h.tokenCalls(), 2);
  });
}

for (const reason of ['ETIMEDOUT', 'ECONNRESET', 'mixed', 'body']) {
  test('ambiguous transport failure still prevents refresh replay · ' + reason, async t => {
    const h = setup(t);
    h.refresh(() => {
      if (reason === 'body') return { status: 200, json() { throw socketError('ENOTFOUND'); } };
      const cause = reason === 'mixed' ? new AggregateError([socketError('ENOTFOUND'), socketError('ECONNRESET')])
        : socketError(reason);
      throw new TypeError('fetch failed', { cause });
    });
    await assert.rejects(h.api.auth.token(), { code: 'reconnectDevice' });
    await assert.rejects(h.create().auth.token(), { code: 'reconnectDevice' });
    assert.equal(h.tokenCalls(), 1);
  });
}

for (const [header, seconds] of [['99999999', 900], ['Wed, 01 Jan 2098 00:00:00 GMT', 900], ['invalid', 30], ['2', 30]]) {
  test('device cooldown bounds Retry-After · ' + header, async t => {
    const h = setup(t);
    const now = Date.now();
    t.mock.method(Date, 'now', () => now);
    h.refresh(() => new Response(null, { status: 429, headers: { 'retry-after': header } }));
    await assert.rejects(h.api.auth.token(), { code: 'deviceUnavailable' });
    assert.equal(h.store.peek().authorization.device.retryAt, now + seconds * 1000);
  });
}

test('aborting a waiting request never abandons the shared rotation or sends its own request', async t => {
  const h = setup(t);
  const other = h.create();
  const begun = deferred();
  const finish = deferred();
  h.refresh(async () => { begun.resolve(); await finish.promise; return ok(h.next); });
  const owner = h.api.auth.token();
  await begun.promise;
  const controller = new AbortController();
  const waiter = other.fetchWithAccess(await other.snapshot(), '/info', undefined, 5000, true, controller.signal);
  await delay(5);
  controller.abort();
  try {
    const outcome = await Promise.race([waiter.catch(e => e.name), delay(250, 'blocked')]);
    assert.equal(outcome, 'AbortError');
  } finally {
    finish.resolve();
    await owner;
  }
  assert.ok(await other.auth.token() === h.next.access_token);
  assert.equal(h.requests.length, 1);
});

test('aborting the owner after a rotation starts saves the new pair but skips the business request', async t => {
  const h = setup(t);
  const controller = new AbortController();
  h.refresh(() => {
    controller.abort();
    return ok(h.next);
  });
  await assert.rejects(h.api.fetchWithAccess(await h.api.snapshot(), '/info', undefined, 5000, true, controller.signal),
    { name: 'AbortError' });
  assert.ok(await h.create().auth.token() === h.next.access_token);
  assert.equal(h.requests.length, 1);
});

for (const change of ['logout', 'local logout', 'switch']) {
  test('a grant change after dispatch keeps only a check-before-resubmitting warning · ' + change, async t => {
    const h = setup(t);
    h.current.expiresAt += ttl;
    const service = new Creation(h.api, () => true);
    t.after(() => service.dispose());
    let writes = 0;
    h.endpoint(async (_, init) => {
      const body = JSON.parse(init.body);
      if (body.method === 'tools/list') return Response.json({ id: body.id, jsonrpc: '2.0',
        result: { tools: [{ name: 'create_task' }, { name: 'wait_task' }] } });
      writes++;
      if (change === 'local logout') service.reset();
      await h.api.auth.clearAuthorization();
      if (change === 'switch') h.store.peek().authorization = { ...stored('other'), connectionId: randomUUID() };
      return rpc(body, { status: 'submitted', task_id: 'job', round_id: 'one' });
    });
    const first = await service.execute('create_task', { prompt: 'private idea' }, 's', 'call', new AbortController().signal);
    const data = { session: 's', ref: first.task_ref };
    const v = await service.view(data);
    await service.act({ ...data, action: 'confirmCreate', nonce: v.buttons.confirmCreate, revision: v.revision });
    const warning = await service.view(data);
    if (change === 'switch') assert.equal(warning.status, 'connectedCheck');
    else assert.equal(warning.unresolved, true);
    assert.equal(warning.buttons.retrySame, undefined);
    assert.equal(warning.buttons.confirmCreate, undefined);
    assert.doesNotMatch(JSON.stringify(warning), /private idea|job/);
    assert.equal(writes, 1);
    assert.equal(h.store.peek().authorization?.user.displayId, change === 'switch' ? 'other' : undefined);
  });
}
