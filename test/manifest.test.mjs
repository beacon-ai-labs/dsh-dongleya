import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('package.json declares valid dsh.bundle, static client.inject, and prerelease peerDependencies', () => {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'dsh-dongleya');
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh?.client?.platform, 'web');
  assert.ok(Array.isArray(pkg.dsh?.client?.inject));
  assert.ok(pkg.dsh.client.inject.length > 0);
  assert.equal(pkg.dsh?.catalog?.category, 'tools');
  assert.ok(typeof pkg.dsh?.catalog?.summary?.zh === 'string');
  assert.ok(typeof pkg.dsh?.catalog?.summary?.en === 'string');
  assert.ok(Array.isArray(pkg.dsh?.catalog?.capabilities) && pkg.dsh.catalog.capabilities.length > 0);
  assert.equal(pkg.exports?.['./locale/*.json'], './locale/*.json');
  assert.match(pkg.peerDependencies['@deepseek-ai/dsh-tools'], /0\.2\.1-rc\.1/);
  assert.match(pkg.peerDependencies['@deepseek-ai/dsh-tools'], /0\.3\.0-rc\.1/);
  assert.equal(pkg.repository?.url, 'git+https://github.com/beacon-ai-labs/dsh-dongleya.git');

  const zhLocale = JSON.parse(readFileSync(path.join(root, 'locale/zh.json'), 'utf8'));
  const enLocale = JSON.parse(readFileSync(path.join(root, 'locale/en.json'), 'utf8'));
  assert.equal(zhLocale.meta?.detail, 'README.zh.md');
  assert.equal(enLocale.meta?.detail, 'README.en.md');
  assert.ok(existsSync(path.join(root, zhLocale.meta.detail)));
  assert.ok(existsSync(path.join(root, enLocale.meta.detail)));
  assert.deepEqual(Object.keys(zhLocale.messages).sort(), Object.keys(enLocale.messages).sort());
});

test('cordis.patch.yml, icons, screenshots.json, and built artifacts exist and match contract', () => {
  const patch = readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8');
  assert.match(patch, /id:\s*dongleya/);
  assert.match(patch, /name:\s*dsh-dongleya/);

  assert.ok(existsSync(path.join(root, 'assets/icon-180.png')));
  assert.ok(existsSync(path.join(root, 'assets/icon-512.png')));

  const screenshots = JSON.parse(readFileSync(path.join(root, 'screenshots.json'), 'utf8'));
  assert.ok(Array.isArray(screenshots) && screenshots.length >= 1 && screenshots.length <= 8);
  for (const rel of screenshots) {
    assert.ok(!rel.startsWith('/') && !rel.includes('..'));
    assert.ok(existsSync(path.join(root, rel)), `missing screenshot ${rel}`);
  }

  const skillMd = readFileSync(path.join(root, 'skills/dly-html/SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\nname:\s*dly-html\n/);

  const clientBundle = readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(clientBundle.startsWith('window.__ModuleLoader__.load({'));
  assert.ok(clientBundle.includes('"dsh-dongleya"'));
  assert.ok(existsSync(path.join(root, 'lib/index.js')));

  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const marketIndex = JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8'));
  assert.equal(marketIndex.format, 1);
  assert.equal(marketIndex.plugins?.[0]?.name, pkg.name);
  assert.ok(marketIndex.plugins?.[0]?.versions?.some((v) => v.version === pkg.version));
});
