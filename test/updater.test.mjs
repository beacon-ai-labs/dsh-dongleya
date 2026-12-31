import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { compareSemver, DongleyaUpdater, fetchLatestNpmRelease } from '../lib/index.js';

test('compareSemver compares major, minor, patch, and prerelease segments accurately', () => {
  assert.equal(compareSemver('0.1.2', '0.1.1'), 1);
  assert.equal(compareSemver('0.1.1', '0.1.2'), -1);
  assert.equal(compareSemver('0.1.1', '0.1.1'), 0);
  assert.equal(compareSemver('0.2.0', '0.2.0-rc.1'), 1);
  assert.equal(compareSemver('0.2.0-rc.2', '0.2.0-rc.1'), 1);
  assert.equal(compareSemver('1.0.0', '0.9.9'), 1);
});

test('fetchLatestNpmRelease falls back to mirror registry when primary fails', async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(String(url));
    if (String(url).startsWith('https://registry.npmjs.org/')) {
      return new Response('timeout', { status: 503 });
    }
    return new Response(
      JSON.stringify({
        name: 'dsh-dongleya',
        version: '0.1.2',
        dist: { integrity: 'sha512-abc', tarball: 'https://registry.npmmirror.com/dsh-dongleya/-/dsh-dongleya-0.1.2.tgz' },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    );
  };

  const release = await fetchLatestNpmRelease(
    'dsh-dongleya',
    ['https://registry.npmjs.org/', 'https://registry.npmmirror.com/'],
    fakeFetch,
  );
  assert.equal(calls.length, 2);
  assert.equal(release.version, '0.1.2');
  assert.equal(release.registry, 'https://registry.npmmirror.com/');
});

test('DongleyaUpdater checks npm, updates profile registry install, and persists autoUpdate preference', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-updater-'));
  try {
    const stateFile = path.join(dir, 'auto-update.json');
    const updatedCalls = [];
    const fakePm = {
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
      async updateBundle(name, version, options) {
        updatedCalls.push({ name, version, options });
        return { result: { application: 'applied' } };
      },
    };
    const fakeFetch = async () =>
      new Response(JSON.stringify({ name: 'dsh-dongleya', version: '0.1.2' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

    const updater = new DongleyaUpdater({
      packageName: 'dsh-dongleya',
      installedVersion: '0.1.1',
      getPluginManager: () => fakePm,
      stateFilePath: stateFile,
      registries: ['https://registry.npmjs.org/'],
      fetchImpl: fakeFetch,
    });

    const checked = await updater.check({ autoInstall: false });
    assert.equal(checked.state, 'available');
    assert.equal(checked.hasUpdate, true);
    assert.equal(checked.canSelfUpdate, true);
    assert.equal(checked.availableVersion, '0.1.2');
    assert.equal(updatedCalls.length, 0);

    const updated = await updater.update();
    assert.equal(updated.state, 'applied');
    assert.equal(updatedCalls.length, 1);
    assert.equal(updatedCalls[0].version, '0.1.2');

    await updater.setAutoUpdate(false);
    const updaterReloaded = new DongleyaUpdater({
      packageName: 'dsh-dongleya',
      installedVersion: '0.1.1',
      getPluginManager: () => fakePm,
      stateFilePath: stateFile,
      registries: ['https://registry.npmjs.org/'],
      fetchImpl: fakeFetch,
    });
    const statusReloaded = await updaterReloaded.getStatus();
    assert.equal(statusReloaded.autoUpdate, false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('DongleyaUpdater blocks self-update on official or readonly installations', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-ro-'));
  try {
    let installCalled = false;
    const updater = new DongleyaUpdater({
      packageName: 'dsh-dongleya',
      installedVersion: '0.1.1',
      getPluginManager: () => ({
        async listBundles() {
          return [{
            name: 'dsh-dongleya',
            version: '0.1.1',
            installed: true,
            enabled: true,
            availability: 'builtin',
            official: true,
          }];
        },
        async installBundle() {
          installCalled = true;
          return { application: 'applied' };
        },
      }),
      stateFilePath: path.join(dir, 'auto-update.json'),
      registries: ['https://registry.npmjs.org/'],
      fetchImpl: async () =>
        new Response(JSON.stringify({ name: 'dsh-dongleya', version: '0.1.5' }), { status: 200 }),
    });

    const status = await updater.check({ autoInstall: true });
    assert.equal(status.hasUpdate, true);
    assert.equal(status.canSelfUpdate, false);
    assert.equal(status.state, 'available');
    assert.equal(status.unsupportedReason, 'readonly_install');
    assert.equal(status.installSource, 'unknown');
    assert.equal(installCalled, false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('DongleyaUpdater blocks self-update on local-linked or git/GitHub installations', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-nonreg-'));
  try {
    const cases = [
      { update: 'git', source: 'github:beacon-ai-labs/dsh-dongleya' },
      { source: 'file:./dsh-dongleya' },
      { update: 'local' },
    ];

    for (const [idx, extra] of cases.entries()) {
      let updateCalled = false;
      let installCalled = false;
      const updater = new DongleyaUpdater({
        packageName: 'dsh-dongleya',
        installedVersion: '0.1.1',
        getPluginManager: () => ({
          async listBundles() {
            return [{
              name: 'dsh-dongleya',
              version: '0.1.1',
              installed: true,
              enabled: true,
              availability: 'profile',
              ...extra,
            }];
          },
          async updateBundle() {
            updateCalled = true;
            return { application: 'applied' };
          },
          async installBundle() {
            installCalled = true;
            return { application: 'applied' };
          },
        }),
        stateFilePath: path.join(dir, `auto-update-${idx}.json`),
        registries: ['https://registry.npmjs.org/'],
        fetchImpl: async () =>
          new Response(JSON.stringify({ name: 'dsh-dongleya', version: '0.2.0' }), { status: 200 }),
      });

      const status = await updater.check({ autoInstall: true });
      assert.equal(status.hasUpdate, true);
      assert.equal(status.canSelfUpdate, false);
      assert.equal(status.unsupportedReason, 'non_registry_install');
      assert.equal(status.state, 'available');
      assert.equal(updateCalled, false);
      assert.equal(installCalled, false);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('DongleyaUpdater.update returns error status with message instead of throwing on failure', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-err-'));
  try {
    const updater = new DongleyaUpdater({
      packageName: 'dsh-dongleya',
      installedVersion: '0.1.1',
      getPluginManager: () => ({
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
          throw new Error('pnpm minimumReleaseAge blocked 0.1.2 at /private-project/repo');
        },
      }),
      stateFilePath: path.join(dir, 'auto-update.json'),
      registries: ['https://registry.npmjs.org/'],
      fetchImpl: async () =>
        new Response(JSON.stringify({ name: 'dsh-dongleya', version: '0.1.2' }), { status: 200 }),
    });

    const failed = await updater.update();
    assert.equal(failed.state, 'error');
    assert.equal(failed.hasUpdate, true);
    assert.equal(failed.availableVersion, '0.1.2');
    assert.equal(failed.errorMessage, 'pnpm minimumReleaseAge blocked 0.1.2');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

function updateFixture(t, bundle, methods = ['updateBundle', 'installBundle'], options = {}) {
  const calls = [];
  const manager = {
    async listBundles() {
      return [{ name: 'dsh-dongleya', installed: true, enabled: true, availability: 'profile', version: '0.2.3', ...bundle }];
    },
  };
  for (const method of methods) manager[method] = async (...args) => {
    calls.push([method, ...args]);
    return { application: 'applied' };
  };
  const updater = new DongleyaUpdater({
    packageName: 'dsh-dongleya',
    installedVersion: '0.2.3',
    getPluginManager: () => manager,
    stateFilePath: path.join(tmpdir(), 'dsh-unused-' + process.pid, 'auto-update.json'),
    fetchImpl: async () => Response.json({ name: 'dsh-dongleya', version: '0.2.4' }),
    ...options,
  });
  t.after(() => updater.stop());
  return { updater, calls, manager };
}

test('non-npm checks only compare versions and never expose install specs or replace the source', async (t) => {
  const cases = [
    [{ update: 'git' }, 'git'],
    [{ source: 'github:owner/private-project#' + 'a'.repeat(40) }, 'git'],
    [{ source: 'git@github.com:owner/private-project.git' }, 'git'],
    [{ source: 'git+https://example.org/owner/private-project.git#dev' }, 'git'],
    [{ source: 'https://github.com/owner/private-project#main' }, 'git'],
    [{ source: 'https://github.com/owner/private-project/' }, 'git'],
    [{ source: 'https://github.com/owner/private-project/tree/main' }, 'git'],
    [{ source: 'https://gitlab.com/team/subgroup/private-project' }, 'git'],
    [{ source: 'https://bitbucket.org/team/private-project/src/main' }, 'git'],
    [{ source: 'https://github.com.fake.test/owner/private-project/tree/main' }, 'unknown'],
    [{ source: 'https://github.com/owner/private-project/archive/a.tar.gz?token=private-project' }, 'archive'],
    [{ source: 'dsh-dongleya@file:/private-project/main.tgz' }, 'archive'],
    [{ source: 'file:/private-project/main.tgz', update: null }, 'archive'],
    [{ source: 'https://example.org/releases/a.tar.gz?param=private-project' }, 'archive'],
    [{ source: 'link:../private-project' }, 'local'],
    [{ source: 'C:\\private-project' }, 'local'],
    [{ source: 'file:/private-project' }, 'local'],
    [{ update: 'local' }, 'local'],
    [{ update: 'registry', source: 'file:../private-project' }, 'local'],
    [{ source: 'dsh-dongleya@npm:private-project@1' }, 'unknown'],
    [{ source: 'https://example.org/private-project' }, 'unknown'],
    [{ source: 'custom:private-project' }, 'unknown'],
    [{}, 'unknown'],
    [{ update: 'registry', readOnlyReason: 'private-project' }, 'npm'],
    [{ update: 'registry', removable: false }, 'npm'],
    [{ update: 'registry', version: 'invalid' }, 'npm'],
  ];
  for (const [bundle, source] of cases) {
    const { updater, calls } = updateFixture(t, bundle);
    for (const status of [await updater.getStatus(), await updater.check({ autoInstall: true }), await updater.update()]) {
      assert.equal(status.installSource, source);
      assert.equal(status.canSelfUpdate, false, source);
      assert.doesNotMatch(JSON.stringify(status), /private-project/);
    }
    assert.deepEqual(calls, []);
  }
});

test('a stale npm result cannot authorize an update after switching sources or losing the manager', async (t) => {
  const bundle = { update: 'registry', source: 'dsh-dongleya@^0.2.3' };
  const { updater, calls, manager } = updateFixture(t, bundle);
  const status = await updater.check();
  assert.equal(status.installSource, 'npm');
  assert.equal(status.canSelfUpdate, true);
  bundle.update = 'git';
  bundle.source = 'github:owner/repo#' + 'a'.repeat(40);
  assert.equal((await updater.update()).installSource, 'git');
  manager.listBundles = async () => { throw new Error('unavailable'); };
  const missing = await updater.update();
  assert.equal(missing.installSource, 'unknown');
  assert.equal(missing.canSelfUpdate, false);
  assert.deepEqual(calls, []);
});

test('npm requires an available update method, including legacy hosts with installBundle only', async (t) => {
  const bundle = { source: 'dsh-dongleya@0.2.3' };
  const legacy = updateFixture(t, bundle, ['installBundle']);
  assert.equal((await legacy.updater.update()).state, 'applied');
  assert.equal(legacy.calls[0][1], 'dsh-dongleya@0.2.4');
  const unavailable = updateFixture(t, { ...bundle, update: 'registry' }, []);
  assert.equal((await unavailable.updater.getStatus()).canSelfUpdate, false);
  const restricted = updateFixture(t, bundle);
  assert.equal((await restricted.updater.update()).canSelfUpdate, false);
  assert.deepEqual(restricted.calls, []);
});

test('legacy installers never replace dot directories but still accept npm ranges and tags', async (t) => {
  for (const spec of ['.', '..', '~', '^0.2.3', 'latest']) {
    const { updater, calls } = updateFixture(t, { source: 'dsh-dongleya@' + spec }, ['installBundle']);
    const status = await updater.update();
    const local = ['.', '..', '~'].includes(spec);
    assert.equal(status.installSource, local ? 'local' : 'npm', spec);
    assert.equal(calls.length, local ? 0 : 1, spec);
  }
});

test('host installations can be enabled without a profile entry, missing bundles are not managed', async (t) => {
  for (const [availability, reason] of [['installation', 'readonly_install'], ['missing', 'not_profile_install']]) {
    const { updater, calls } = updateFixture(t, { availability, installed: false, removable: false });
    const status = await updater.update();
    assert.equal(status.unsupportedReason, reason);
    assert.equal(status.canSelfUpdate, false);
    assert.deepEqual(calls, []);
  }
});

test('read-only version checks stay refreshable even if the bundle is ahead of npm', async (t) => {
  for (const bundle of [{ update: 'git' }, { source: 'file:.' }, { update: 'registry', removable: false }]) {
    let count = 0;
    const { updater, calls } = updateFixture(t, { ...bundle, version: '0.2.5' }, undefined, {
      fetchImpl: async () => Response.json({ name: 'dsh-dongleya', version: '0.2.' + (++count + 3) }),
    });
    for (const version of ['0.2.4', '0.2.5']) {
      const status = await updater.check();
      assert.equal(status.state, 'available');
      assert.equal(status.availableVersion, version);
      assert.equal(status.restartVersion, undefined);
    }
    assert.deepEqual(calls, []);
  }
});

test('npm restart reports the actual pending version without rewriting or downgrading it', async (t) => {
  for (const version of ['0.2.4', '0.2.5']) {
    const { updater, calls } = updateFixture(t, { update: 'registry', version });
    const status = await updater.update();
    assert.equal(status.state, 'restart_required');
    assert.equal(status.availableVersion, '0.2.4');
    assert.equal(status.restartVersion, version);
    assert.deepEqual(calls, []);
  }
  const { updater, manager } = updateFixture(t, { update: 'registry' });
  manager.updateBundle = async () => ({ result: { application: 'restart-required' } });
  assert.equal((await updater.update()).restartVersion, '0.2.4');
});

test('registry and installer failures do not expose paths or query strings in status', async (t) => {
  const fail = async () => { throw new Error('/private-project/dir https://example.org/?key=private-project'); };
  const registry = updateFixture(t, {}, [], { fetchImpl: fail });
  const installer = updateFixture(t, { update: 'registry' });
  installer.manager.updateBundle = fail;
  for (const { updater } of [registry, installer]) {
    const status = await updater.update();
    assert.equal(status.state, 'error');
    assert.ok(status.errorMessage);
    assert.doesNotMatch(JSON.stringify(status), /private-project/);
    assert.doesNotMatch(JSON.stringify(await updater.getStatus()), /private-project/);
  }
});

function autoClock(t) {
  const timers = new Map();
  t.mock.method(globalThis, 'setTimeout', (fn, delay) => {
    timers.set(fn, delay);
    return fn;
  });
  t.mock.method(globalThis, 'clearTimeout', fn => timers.delete(fn));
  const flush = () => new Promise(resolve => setImmediate(resolve));
  return {
    async start(updater) {
      await updater.getStatus();
      updater.startAutoCheck();
      await flush();
    },
    async tick(delay) {
      assert.deepEqual([...timers.values()], [delay]);
      const [fn] = timers.keys();
      timers.delete(fn);
      fn();
      await flush();
    },
    timers,
  };
}

test('automatic polling skips ineligible sources without network requests, errors or rapid retries', async (t) => {
  const clock = autoClock(t);
  for (const [bundle, methods, options] of [
    [pinned], [{ update: 'git' }], [{ source: 'file:.' }], [{ source: 'local.tgz' }], [{}],
    [{ update: 'registry', removable: false }], [{ update: 'registry' }, []],
    [{ availability: 'installation', installed: false }],
    [{}, [], { getPluginManager() { throw new Error('manager unavailable'); } }],
  ]) {
    let requests = 0;
    const { updater, calls } = updateFixture(t, bundle, methods, {
      ...options, fetchImpl: async () => {
        requests++;
        return Response.json(release);
      },
    });
    await clock.start(updater);
    await clock.tick(8000);
    await clock.tick(6 * 60 * 60 * 1000);
    assert.equal(requests, 0);
    assert.equal((await updater.getStatus()).state, 'idle');
    assert.equal((await updater.check()).state, 'available');
    assert.equal(requests, 1);
    assert.deepEqual(calls, []);
    updater.stop();
  }
});

test('eligible polls back off on failure and resume after a local source becomes writable', async (t) => {
  const clock = autoClock(t);
  const bundle = { update: 'git' };
  let requests = 0;
  const { updater, calls } = updateFixture(t, bundle, undefined, {
    registries: ['https://example.org/'],
    fetchImpl: async () => {
      if (++requests === 1) throw new Error('offline');
      return Response.json({ name: 'dsh-dongleya', version: '0.2.4' });
    },
  });
  await clock.start(updater);
  await clock.tick(8000);
  assert.equal(requests, 0);
  bundle.update = 'registry';
  await clock.tick(6 * 60 * 60 * 1000);
  assert.equal((await updater.getStatus()).state, 'error');
  await clock.tick(60000);
  assert.equal(requests, 2);
  assert.equal(calls.length, 1);
  assert.equal(clock.timers.size, 0);
});

test('auto checks revalidate after fetch and stop before network or installation on shutdown', async (t) => {
  const clock = autoClock(t);
  for (const phase of ['preflight', 'fetch', 'switch']) {
    const bundle = { update: 'registry' };
    let requests = 0;
    const { updater, manager, calls } = updateFixture(t, bundle, undefined, {
      fetchImpl: async () => {
        requests++;
        if (phase === 'switch') bundle.update = 'git';
        if (phase === 'fetch') updater.stop();
        return Response.json({ name: 'dsh-dongleya', version: '0.2.4' });
      },
    });
    await clock.start(updater);
    if (phase === 'preflight') {
      const list = manager.listBundles;
      manager.listBundles = async () => { updater.stop(); return list(); };
    }
    await clock.tick(8000);
    assert.equal(requests, phase === 'preflight' ? 0 : 1);
    assert.deepEqual(calls, []);
    updater.stop();
  }
});

test('disabling automatic updates during a check prevents installation but still permits manual updates', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-disable-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const { updater, calls } = updateFixture(t, { update: 'registry' }, undefined, {
    stateFilePath: path.join(dir, 'auto-update.json'),
    fetchImpl: async () => {
      await updater.setAutoUpdate(false);
      return Response.json({ name: 'dsh-dongleya', version: '0.2.4' });
    },
  });
  assert.equal((await updater.check({ autoInstall: true })).state, 'available');
  assert.deepEqual(calls, []);
  assert.equal((await updater.update()).state, 'applied');
  assert.equal(calls.length, 1);
});

const repo = 'beacon-ai-labs/dsh-dongleya';
const gitUrl = 'git+https://github.com/' + repo + '.git';
const pinned = { update: 'git', source: 'github:' + repo + '#' + 'a'.repeat(40) };
const release = {
  name: 'dsh-dongleya', version: '0.2.4', gitHead: 'b'.repeat(40),
  repository: { type: 'git', url: gitUrl },
};

test('official pinned Git installs update manually to the release commit through DSH only', async t => {
  for (const source of [pinned.source, gitUrl + '#' + 'a'.repeat(40), 'dsh-dongleya@' + pinned.source]) {
    const urls = [];
    const { updater, calls } = updateFixture(t, { ...pinned, source }, ['updateBundle'], {
      fetchImpl: async (url, options) => {
        urls.push(url);
        assert.equal(options.redirect, 'error');
        return Response.json(release);
      },
    });
    const status = await updater.getStatus();
    assert.equal(status.canSelfUpdate, true);
    assert.equal(status.autoUpdate, false);
    const checked = await updater.check();
    assert.equal(checked.state, 'available');
    assert.equal(checked.availableVersion, release.version);
    assert.ok(!JSON.stringify(checked).includes(release.gitHead));
    assert.deepEqual(calls, []);
    const results = await Promise.all([updater.update(undefined, release.version), updater.update(undefined, release.version)]);
    assert.ok(results.every(r => r.state === 'applied'));
    assert.deepEqual(urls, Array(2).fill('https://registry.npmjs.org/dsh-dongleya/latest'));
    assert.deepEqual(calls, [['updateBundle', release.name, release.version, { spec: gitUrl + '#' + release.gitHead }]]);
  }
});

test('Git requires the official root, a full pin, a writable host and an explicit Git capability', async t => {
  for (const extra of [
    { source: 'github:' + repo + '#main' }, { source: pinned.source.slice(0, -1) },
    { source: pinned.source + '&path:sub' }, { source: pinned.source.replace('beacon-ai-labs', 'fork') },
    { source: pinned.source.replace('github:', 'https://github.com.example.org/') },
    { source: pinned.source.replace('github:', 'git+https://private-project@github.com/') },
    { update: undefined }, { update: 'registry' }, { readOnlyReason: 'managed' }, { version: 'bad' },
  ]) {
    const { updater, calls } = updateFixture(t, { ...pinned, ...extra }, undefined, { fetchImpl: async () => Response.json(release) });
    assert.equal((await updater.check()).canSelfUpdate, false);
    await updater.update(undefined, release.version);
    assert.deepEqual(calls, []);
  }
  const legacy = updateFixture(t, pinned, ['installBundle']);
  assert.equal((await legacy.updater.getStatus()).canSelfUpdate, false);
});

test('Git checks reject invalid release provenance and do not use mirror metadata or leak diagnostics', async t => {
  for (const change of [
    { gitHead: 'main' }, { gitHead: release.gitHead + '&path:other' }, { gitHead: undefined },
    { repository: { type: 'git', url: gitUrl + '.example.org' } }, { repository: undefined },
    { gitHead: 'a'.repeat(40) }, { version: '0.2.4-rc.1' }, { version: ' 0.2.4 ' },
    { name: 'another' }, null,
  ]) {
    const urls = [];
    const { updater, calls } = updateFixture(t, pinned, undefined, { fetchImpl: async url => {
      urls.push(url);
      if (!change) throw new Error('/private-project/private');
      return Response.json({ ...release, ...change });
    } });
    const result = await updater.check();
    assert.equal(result.state, 'error');
    assert.equal(result.hasUpdate, false);
    assert.doesNotMatch(JSON.stringify(result), /private-project/);
    assert.deepEqual(urls, ['https://registry.npmjs.org/dsh-dongleya/latest']);
    assert.deepEqual(calls, []);
  }
});

test('Git refuses an unchecked target, stale confirmation, source switch or changed release', async t => {
  for (const mode of ['unchecked', 'wrong-version', 'commit', 'version', 'source', 'switch', 'during-fetch', 'readonly', 'stop']) {
    const bundle = { ...pinned };
    const data = { ...release };
    let checks = 0;
    const { updater, calls } = updateFixture(t, bundle, undefined, { fetchImpl: async () => {
      if (++checks === 2 && mode === 'during-fetch') bundle.source = pinned.source.replace(/a{40}$/, 'f'.repeat(40));
      return Response.json(data);
    } });
    if (mode !== 'unchecked') assert.equal((await updater.check()).state, 'available');
    if (mode === 'commit') data.gitHead = 'c'.repeat(40);
    if (mode === 'version') data.version = '0.2.5';
    if (mode === 'switch') Object.assign(bundle, { source: 'dsh-dongleya@0.2.3', update: 'registry' });
    if (mode === 'source') bundle.source = gitUrl + '#' + 'd'.repeat(40);
    if (mode === 'readonly') bundle.removable = false;
    if (mode === 'stop') updater.stop();
    const result = await updater.update(undefined, mode === 'wrong-version' ? '0.2.5' : release.version);
    assert.equal(result.state, 'error', mode);
    assert.equal(result.hasUpdate, false, mode);
    assert.deepEqual(calls, [], mode);
  }
});

test('Git respects no-op versions, restart requirements and host refusal without an install fallback', async t => {
  for (const mode of ['equal', 'older', 'pending', 'restart-required', 'failed']) {
    const { updater, manager, calls } = updateFixture(t, { ...pinned, version: mode === 'pending' ? '0.2.5' : '0.2.3' }, undefined, {
      fetchImpl: async () => Response.json({ ...release, version: mode === 'equal' ? '0.2.3' : mode === 'older' ? '0.2.2' : release.version }),
    });
    manager.updateBundle = async () => {
      calls.push('update');
      return { result: { application: mode, error: { diagnostic: '/private-project' } } };
    };
    const checked = await updater.check();
    if (mode === 'equal' || mode === 'older') assert.equal(checked.state, 'up_to_date');
    else if (mode === 'pending') assert.equal(checked.restartVersion, '0.2.5');
    else {
      const result = await updater.update(undefined, release.version);
      assert.equal(result.state, mode === 'failed' ? 'error' : 'restart_required');
      assert.doesNotMatch(JSON.stringify(result), /private-project/);
      if (mode !== 'failed') assert.equal(result.restartVersion, release.version);
    }
    assert.deepEqual(calls, ['failed', 'restart-required'].includes(mode) ? ['update'] : []);
  }
});

test('automatic checks never consume a manually checked Git release, and a changed pin clears the offer', async t => {
  let requests = 0;
  const bundle = { ...pinned };
  const { updater, calls } = updateFixture(t, bundle, undefined, { fetchImpl: async () => {
    requests++;
    return Response.json(release);
  } });
  assert.equal((await updater.check()).state, 'available');
  assert.equal((await updater.check({ autoInstall: true })).state, 'available');
  assert.equal(requests, 1);
  bundle.source = 'github:' + repo + '#' + 'c'.repeat(40);
  const changed = await updater.getStatus();
  assert.equal(changed.state, 'idle');
  assert.equal(changed.hasUpdate, false);
  assert.equal(changed.availableVersion, undefined);
  assert.deepEqual(calls, []);
});

test('SSH origins stay read-only even when the host supports Git', async t => {
  for (const prefix of ['git@github.com:', 'ssh://git@github.com/', 'git+ssh://git@github.com/']) {
    const { updater, calls } = updateFixture(t, { ...pinned, source: prefix + repo + '.git#' + 'a'.repeat(40) },
      undefined, { fetchImpl: async () => Response.json(release) });
    const status = await updater.check();
    assert.equal(status.installSource, 'git');
    assert.equal(status.canSelfUpdate, false);
    await updater.update(undefined, release.version);
    assert.deepEqual(calls, []);
  }
});

test('Git preserves official repository path case for the host origin comparison', async t => {
  const mixed = 'Beacon-AI-Labs/DSH-Dongleya';
  const bundle = { ...pinned, source: 'github:' + mixed + '#' + 'A'.repeat(40) };
  const { updater, calls } = updateFixture(t, bundle, undefined, { fetchImpl: async () => Response.json(release) });
  assert.equal((await updater.check()).canSelfUpdate, true);
  await updater.update(undefined, release.version);
  assert.deepEqual(calls, [['updateBundle', release.name, release.version, { spec: gitUrl.replace(repo, mixed) + '#' + release.gitHead }]]);
});

test('Git rejects metadata for a subdirectory at check and confirmation', async t => {
  for (const directory of ['packages/sub', ' ', false, null, 0, {}]) {
    const metadata = { ...release, repository: { ...release.repository, directory: '' } };
    const { updater, calls } = updateFixture(t, pinned, undefined, { fetchImpl: async () => Response.json(metadata) });
    assert.equal((await updater.check()).state, 'available');
    metadata.repository.directory = directory;
    assert.equal((await updater.update(undefined, release.version)).state, 'error');
    assert.equal((await updater.check()).hasUpdate, false);
    assert.deepEqual(calls, []);
  }
});

test('Git installation failures clear the release, refresh permissions and require a fresh check', async t => {
  for (const readOnly of [false, true]) {
    const bundle = { ...pinned };
    const { updater, manager, calls } = updateFixture(t, bundle, undefined, { fetchImpl: async () => Response.json(release) });
    const install = manager.updateBundle;
    manager.updateBundle = async () => {
      if (readOnly) {
        bundle.removable = false;
        throw new Error('private diagnostic');
      }
      return { application: 'failed' };
    };
    await updater.check();
    const status = await updater.update(undefined, release.version);
    assert.equal(status.registry, undefined);
    assert.equal(status.availableVersion, undefined);
    assert.equal(status.canSelfUpdate, !readOnly);
    assert.equal(status.errorCode, 'install');
    assert.doesNotMatch(JSON.stringify(status), /private diagnostic/);
    bundle.removable = true;
    manager.updateBundle = install;
    assert.equal((await updater.update(undefined, release.version)).errorCode, 'recheck');
    assert.equal(calls.length, 0);
    assert.equal((await updater.check()).errorCode, undefined);
    assert.equal((await updater.update(undefined, release.version)).state, 'applied');
    assert.equal(calls.length, 1);
  }
});

test('timeouts, changed releases and a stale npm tab produce distinct safe errors', async t => {
  const bundle = { ...pinned };
  let mode = 'timeout';
  const { updater, calls } = updateFixture(t, bundle, undefined, { fetchImpl: async () => {
    if (mode === 'timeout') throw new DOMException('private diagnostic', 'TimeoutError');
    return Response.json({ ...release, version: mode });
  } });
  const failed = await updater.check();
  assert.equal(failed.errorCode, 'timeout');
  assert.doesNotMatch(JSON.stringify(failed), /private diagnostic/);
  mode = release.version;
  await updater.check();
  mode = '0.2.5';
  assert.equal((await updater.update(undefined, release.version)).errorCode, 'recheck');
  Object.assign(bundle, { source: release.name, update: 'registry' });
  await updater.check();
  Object.assign(bundle, pinned);
  assert.equal((await updater.update()).errorCode, 'recheck');
  assert.deepEqual(calls, []);
});

test('a disabled bundle after failed Git installation cannot report active auto-update', async t => {
  const bundle = { ...pinned };
  const { updater, manager } = updateFixture(t, bundle, undefined, { fetchImpl: async () => Response.json(release) });
  manager.updateBundle = async () => {
    bundle.enabled = false;
    return { result: { application: 'failed' } };
  };
  await updater.check();
  const failed = await updater.update(undefined, release.version);
  assert.equal(failed.errorCode, 'install');
  assert.equal(failed.canSelfUpdate, false);
  assert.equal(failed.autoUpdate, false);
  assert.equal(failed.registry, undefined);
  bundle.enabled = true;
  assert.equal((await updater.check()).state, 'available');
});

test('a stale auto-update toggle on a Git install cannot overwrite the npm preference', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-pref-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const bundle = { update: 'registry', source: release.name };
  const { updater, calls } = updateFixture(t, bundle, undefined, { stateFilePath: path.join(dir, 'pref.json') });
  await updater.setAutoUpdate(false);
  Object.assign(bundle, pinned);
  assert.equal((await updater.setAutoUpdate(true)).autoUpdate, false);
  Object.assign(bundle, { update: 'registry', source: release.name });
  assert.equal((await updater.getStatus()).autoUpdate, false);
  assert.deepEqual(calls, []);
});
