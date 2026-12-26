import assert from 'node:assert/strict';
import test from 'node:test';
import { deviceFields, site, redirect, modules, credentials, stored, callback } from './cloud-fixtures.mjs';

const { DongleyaAuthorization } = await modules('auth');

test('旧连接有效时仍须等待本次回调，取消后旧连接继续可用', async () => {
  const old = stored();
  const store = credentials({ authorization: old });
  const auth = new DongleyaAuthorization(store, site);
  const link = await auth.startBrowserLogin(redirect);
  assert.equal(await auth.waitForBrowserAuthorization(10, undefined, link.attempt_id), false);
  const query = callback(link);
  query.set('error', 'access_denied');
  assert.equal(await auth.completeBrowserCallback(query), 'denied');
  assert.equal(await auth.token(), old.accessToken);
  await assert.rejects(auth.waitForBrowserAuthorization(50, undefined, link.attempt_id), { code: 'login_denied' });
});

function remote(t, old, fresh, scope, revokeFails = false) {
  const revoked = [];
  const fields = deviceFields(fresh);
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const token = options.headers['X-Agent-Token'];
    if (url.endsWith('/revoke')) {
      if (options.body) {
        const body = JSON.parse(options.body);
        assert.equal(token, undefined);
        assert.deepEqual(Object.keys(body).sort(), ['client_id', 'refresh_token']);
        assert.ok(body.refresh_token === fields.refresh_token);
        revoked.push(fresh.accessToken);
      } else revoked.push(token);
      return Response.json({ success: !revokeFails }, { status: revokeFails ? 503 : 200 });
    }
    if (url.endsWith('/token'))
      return Response.json({
        success: true,
        data: {
          ...fields, access_token: fresh.accessToken,
          token_id: fresh.tokenId,
          user: fresh.user,
          expires_in: 600,
          scope: scope ?? 'content_asset:read content_asset:write',
        },
      });
    const account = token === old.accessToken ? old : fresh;
    return Response.json({ success: true, data: { user: account.user, token: { id: account.tokenId }, scope } });
  });
  return revoked;
}

for (const scenario of [
  'success',
  'identity_missing',
  'identity_changed',
  'scope_missing',
  'write_failed',
  'retire_failed',
  'site_changed',
]) {
  test('rotation ' + scenario, async (t) => {
    const old = stored(scenario === 'identity_missing' ? null : 'member');
    old.optionalScopes = ['works:read'];
    const fresh = stored(scenario === 'identity_changed' ? 'other' : 'member');
    const store = credentials({ authorization: old });
    const auth = new DongleyaAuthorization(store, site);
    t.after(() => auth.dispose());
    const expected = (await auth.connection()).connectionId;
    const start = await auth.startBrowserLogin(redirect, undefined, undefined, {
      required: 'creation:write',
      expected,
      scopes: ['creation:read', 'creation:write', 'creation:read'],
    });
    assert.deepEqual(new URL(start.authorize_url).searchParams.getAll('scope'), [
      'creation:write creation:read works:read',
    ]);
    const revoked = remote(
      t,
      old,
      fresh,
      scenario === 'scope_missing' ? undefined : 'creation:write works:read',
      scenario === 'retire_failed',
    );
    if (scenario === 'write_failed') {
      const save = store.modifyRecord;
      store.modifyRecord = (key, mutate) =>
        save(key, async (record) => {
          const next = await mutate(record);
          if (next?.payload.authorization?.accessToken === fresh.accessToken) throw new Error('storage');
          return next;
        });
    }
    const result = await auth.completeBrowserCallback(callback(start), () => scenario !== 'site_changed');
    const adopted = ['success', 'retire_failed'].includes(scenario);
    await auth.drain();
    assert.equal(result, adopted ? 'success' : 'callback_error');
    assert.equal(await auth.token(), adopted ? fresh.accessToken : old.accessToken);
    assert.deepEqual(revoked, scenario === 'site_changed' ? [] : [adopted ? old.accessToken : fresh.accessToken]);
    if (adopted) {
      assert.deepEqual((await auth.connection()).optionalScopes, ['creation:write', 'works:read']);
      assert.equal(await auth.warning(), scenario === 'retire_failed');
      await auth.invalidate(old.accessToken);
      assert.equal(await auth.token(), fresh.accessToken);
    } else if (scenario.startsWith('identity') || scenario === 'scope_missing') {
      await assert.rejects(auth.waitForBrowserAuthorization(1, undefined, start.attempt_id), { code: scenario });
    }
  });
}
const { scopes } = await modules('scopes');
for (const approved of [[], ['creation:read'], scopes]) {
  test('first sign-in stores only the optional permissions granted on the website (' + approved.length + ')', async (t) => {
    const auth = new DongleyaAuthorization(credentials(), site);
    t.after(() => auth.dispose());
    const login = await auth.startBrowserLogin(redirect, undefined, undefined, { scopes });
    assert.equal(new URL(login.authorize_url).searchParams.get('scope'), scopes.join(' '));
    assert.equal(await auth.readStored(), undefined);
    const scope = ['content_asset:read', 'content_asset:write', ...approved].join(' ');
    remote(t, stored(), stored(), scope);
    assert.equal(await auth.completeBrowserCallback(callback(login)), 'success');
    assert.deepEqual((await auth.connection()).optionalScopes, approved);
  });
}

test('scope changes invalidate the previous challenge, missing scope clears optional grants', async (t) => {
  const store = credentials();
  const auth = new DongleyaAuthorization(store, site);
  t.after(() => auth.dispose());
  const start = await auth.startBrowserLogin(redirect);
  assert.equal(new URL(start.authorize_url).searchParams.has('scope'), false);
  const next = await auth.startBrowserLogin(redirect, undefined, undefined, { scopes: ['credits:read'] });
  assert.equal(await auth.completeBrowserCallback(callback(start)), 'state_mismatch');
  const fresh = stored(null);
  remote(t, stored(), fresh, undefined);
  assert.equal(await auth.completeBrowserCallback(callback(next)), 'success');
  assert.deepEqual((await auth.connection()).optionalScopes, []);
  await assert.rejects(auth.startBrowserLogin(redirect, undefined, undefined, { scopes: ['other'] }));
});
test('active tasks prevent rotation and a task change invalidates earlier consent', async (t) => {
  const auth = new DongleyaAuthorization(credentials({ authorization: stored() }), site);
  t.after(() => auth.dispose());
  const expected = (await auth.connection()).connectionId;
  const a = { ref: 'r', session: 's', status: 'running', updated: Date.now() };
  await auth.record(expected, a);
  const opts = { required: 'creation:stop', expected };
  await assert.rejects(auth.startBrowserLogin(redirect, undefined, undefined, opts), { code: 'active_tasks' });
  const link = await auth.startBrowserLogin(redirect, undefined, undefined, { ...opts, allowDetach: true });
  await auth.record(expected, { ...a, status: 'submitting' });
  assert.equal(await auth.completeBrowserCallback(callback(link)), 'callback_error');
  await assert.rejects(auth.waitForBrowserAuthorization(1, undefined, link.attempt_id), { code: 'active_tasks' });
});

for (const scope of ['works:read', 'creation:read', 'works:read creation:read']) {
  test('settings permission extension retains previous permissions and requires a new grant: ' + scope, async (t) => {
    const old = stored();
    old.optionalScopes = ['works:read'];
    const fresh = stored();
    const auth = new DongleyaAuthorization(credentials({ authorization: old }), site);
    t.after(() => auth.dispose());
    const expected = (await auth.connection()).connectionId;
    const start = await auth.startBrowserLogin(redirect, undefined, undefined, {
      extend: true,
      expected,
      scopes: ['creation:read', 'creation:stop'],
    });
    assert.equal(new URL(start.authorize_url).searchParams.get('scope'), 'creation:read creation:stop works:read');
    const revoked = remote(t, old, fresh, scope);
    const result = await auth.completeBrowserCallback(callback(start));
    await auth.drain();
    const accepted = scope === 'works:read creation:read';
    assert.equal(result, accepted ? 'success' : 'callback_error');
    assert.ok((await auth.token()) === (accepted ? fresh : old).accessToken);
    assert.equal(!!(await auth.connection()).device, accepted);
    assert.ok(revoked.length === 1 && revoked[0] === (accepted ? old : fresh).accessToken);
  });
}

test('login errors expose only the validated management origin and an explicit account check clears visible data', async t => {
  const { requestLogin, accountChanged } = await modules('client/login');
  const previous = globalThis.window;
  const target = new EventTarget();
  globalThis.window = target;
  t.after(() => previous === undefined ? delete globalThis.window : globalThis.window = previous);
  let notifications = 0;
  target.addEventListener(accountChanged, () => notifications++);
  let response;
  t.mock.method(globalThis, 'fetch', async () => response);
  for (const base_url of [site, 'https://other.invalid', 'javascript:void(0)', site + '/other', 'http://remote.invalid']) {
    response = Response.json({ code: 'reconnectDevice', base_url }, { status: 409 });
    await assert.rejects(requestLogin('check', site), error => {
      assert.equal(error.baseUrl, base_url === site ? site : undefined);
      return error.code === 'reconnectDevice';
    });
  }
  response = Response.json({ status: 'signed_in', base_url: site });
  await requestLogin('check');
  assert.equal(notifications, 0);
  response = Response.json({ status: 'signed_in', base_url: site });
  await requestLogin('check', site);
  assert.equal(notifications, 1);
  response = Response.json({ status: 'signed_out', revoked: false, base_url: site });
  assert.equal((await requestLogin('logout', site)).base_url, site);
  assert.equal(notifications, 2);
});
