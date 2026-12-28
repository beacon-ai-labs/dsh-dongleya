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
    [{ update: 'git' }], [{ source: 'file:.' }], [{ source: 'local.tgz' }], [{}],
    [{ update: 'registry', removable: false }], [{ update: 'registry' }, []],
    [{ availability: 'installation', installed: false }],
    [{}, [], { getPluginManager() { throw new Error('manager unavailable'); } }],
  ]) {
    let requests = 0;
    const { updater, calls } = updateFixture(t, bundle, methods, {
      ...options, fetchImpl: async () => {
        requests++;
        return Response.json({ name: 'dsh-dongleya', version: '0.2.4' });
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
