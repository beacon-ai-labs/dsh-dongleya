import { deviceFields } from './cloud-fixtures.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import path from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

const authBundle = await build({
  entryPoints: [path.resolve('src/auth.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { buildCallbackUrl, DongleyaAuthorization, LoginRequired } = await import(
  `data:text/javascript;base64,${Buffer.from(authBundle.outputFiles[0].text).toString('base64')}`
);

function createMemoryCredentials() {
  const records = new Map();
  return {
    async readRecord(key) {
      return records.get(key);
    },
    async modifyRecord(key, mutate) {
      const next = await mutate(records.get(key));
      if (next !== undefined) records.set(key, next);
      return records.get(key);
    },
  };
}

test('buildCallbackUrl accepts loopback HTTP with port >= 1024 and rejects 0.0.0.0 or privileged ports', () => {
  assert.equal(
    buildCallbackUrl('http://127.0.0.1:4321')?.href,
    'http://127.0.0.1:4321/dongleya/oauth/callback',
  );
  assert.equal(
    buildCallbackUrl('https://dsh.example.com')?.href,
    'https://dsh.example.com/dongleya/oauth/callback',
  );
  assert.equal(buildCallbackUrl('http://0.0.0.0:4321'), undefined);
  assert.equal(buildCallbackUrl('http://127.0.0.1:80'), undefined);
  assert.equal(buildCallbackUrl('http://evil.example.com:8080'), undefined);
});

test('PKCE OAuth browser login flow completes callback, verifies S256 verifier, and prevents replay', async () => {
  const store = createMemoryCredentials();
  const auth = new DongleyaAuthorization(store, 'https://staging.example.com');
  await assert.rejects(() => auth.token(), LoginRequired);

  const redirectUri = 'http://127.0.0.1:19888/dongleya/oauth/callback';
  const started = await auth.startBrowserLogin(redirectUri, 'DSH-Test');
  const authorizeUrl = new URL(started.authorize_url);
  assert.equal(authorizeUrl.pathname, '/oauth/dsh/authorize');
  assert.equal(authorizeUrl.searchParams.get('client_id'), 'dsh_plugin_v2');
  assert.equal(authorizeUrl.searchParams.get('device_label'), 'DSH-Test');
  assert.equal(authorizeUrl.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(authorizeUrl.searchParams.get('channel_link'), 'dsh_plugin');

  const state = authorizeUrl.searchParams.get('state');
  const challenge = authorizeUrl.searchParams.get('code_challenge');

  const originalFetch = globalThis.fetch;
  let capturedBody;
  globalThis.fetch = async (_url, init) => {
    capturedBody = JSON.parse(String(init.body));
    const computedChallenge = createHash('sha256').update(capturedBody.code_verifier).digest('base64url');
    assert.equal(computedChallenge, challenge);
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          ...deviceFields({ tokenId: 'tok_1' }),
          scope: 'content_asset:read content_asset:write',
          access_token: 'dlya_at_test_token_123',
          expires_in: 3600,
          token_id: 'tok_1',
          token_name: 'DeepSeek Harness · DSH-Test',
          user: { displayId: '10086', nickname: '测试老师', avatarUrl: null },
        },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  };

  try {
    // 篡改 state 应被拒绝且不消费 pending。
    const badState = await auth.completeBrowserCallback(
      new URLSearchParams({ code: 'auth_code_1', state: 'wrong_state', iss: 'https://dongleya.qq.com' }),
    );
    assert.equal(badState, 'state_mismatch');

    // 正常回调（服务端固定签发 iss=https://dongleya.qq.com）应换码成功。
    const ok = await auth.completeBrowserCallback(
      new URLSearchParams({ code: 'auth_code_1', state, iss: 'https://dongleya.qq.com' }),
    );
    assert.equal(ok, 'success');
    assert.equal(capturedBody.client_id, 'dsh_plugin_v2');
    assert.equal(capturedBody.code, 'auth_code_1');
    assert.equal(capturedBody.redirect_uri, redirectUri);
    assert.equal(await auth.token(), 'dlya_at_test_token_123');

    // 同一 state 不可重放。
    const replay = await auth.completeBrowserCallback(
      new URLSearchParams({ code: 'auth_code_1', state, iss: 'https://dongleya.qq.com' }),
    );
    assert.equal(replay, 'state_mismatch');

    // 清除授权后应恢复 LoginRequired。
    const cleared = await auth.clearAuthorization();
    assert.equal(cleared.previousToken, 'dlya_at_test_token_123');
    await assert.rejects(() => auth.token(), LoginRequired);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
