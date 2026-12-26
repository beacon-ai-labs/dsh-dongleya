import { build } from 'esbuild';
import { randomUUID, randomBytes } from 'node:crypto';

export const site = 'https://example.invalid';
export const redirect = 'http://127.0.0.1:19888/dongleya/oauth/callback';

export async function modules(...names) {
  const bundle = await build({
    stdin: {
      contents: names.map((name) => 'export * from "./src/' + name + '";').join('\n'),
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
}

export function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

export function credentials(payload = {}) {
  let record = { kind: 'grant', payload };
  let lock = Promise.resolve();
  return {
    readRecord: async () => structuredClone(record),
    modifyRecord(key, update) {
      const result = lock.then(async () => {
        const next = await update(structuredClone(record));
        if (next) record = structuredClone(next);
        return structuredClone(record);
      });
      lock = result.catch(() => {});
      return result;
    },
    peek: () => record.payload,
  };
}

export function stored(displayId = 'member') {
  return {
    accessToken: randomUUID(),
    expiresAt: Date.now() + 3600000,
    tokenId: randomUUID(),
    user: { displayId, nickname: 'Example', avatarUrl: null },
  };
}

export function deviceFields(account) {
  return {
    grant_id: 'pat:' + account.tokenId,
    token_name: 'DeepSeek Harness',
    token_type: 'Bearer',
    grant_expires_in: 2592000,
    refresh_token: randomBytes(32).toString('base64url'),
  };
}

export function callback(start) {
  return new URLSearchParams({
    state: new URL(start.authorize_url).searchParams.get('state'),
    iss: site,
    code: randomUUID(),
  });
}
