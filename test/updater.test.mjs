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
      { source: 'file:/Users/dev/dsh-dongleya' },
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
          throw new Error('pnpm minimumReleaseAge blocked 0.1.2');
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
