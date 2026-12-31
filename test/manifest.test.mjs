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
  assert.ok(pkg.files.includes('docs'));
  for (const [lang, locale] of Object.entries({ zh: zhLocale, en: enLocale })) {
    const file = path.join(root, 'docs', 'DETAIL.' + lang + '.md');
    assert.equal(locale.meta.detail, 'docs/DETAIL.' + lang + '.md');
    const detail = readFileSync(file, 'utf8').trim();
    const readme = readFileSync(path.join(root, 'README.' + lang + '.md'), 'utf8');
    const examples = [...readme.matchAll(/<a href="(https:\/\/dongleya\.qq\.com\/community\/items\/plaza_\w+)"[^>]*><img src="[^"]+\/works\/([^"]+\.webp)"/g)];
    assert.equal(new Set(examples.map(([, url]) => url)).size, 6);
    const rows = detail.split('\n').filter((line) => line.startsWith('|'));
    assert.equal(rows.length, 3);
    assert.equal(rows[1], '| :---: | :---: | :---: |');
    const links = rows.flatMap((line, i) => {
      if (i === 1) return [];
      const cells = [...line.matchAll(/\[!\[[^\]]+\]\(works\/([\w-]+\.webp)\)\]\(([^)]+)\)/g)];
      assert.equal(cells.length, 3);
      return cells.map(([, file, url]) => [url, file]);
    });
    assert.deepEqual(links, examples.map(([, url, file]) => [url, file]));
    for (const [, file] of links) {
      const image = readFileSync(path.join(root, 'docs', 'works', file));
      assert.equal(image.toString('ascii', 8, 12), 'WEBP');
      assert.deepEqual(image, readFileSync(path.join(root, '.github/screenshots/works', file)));
    }
    assert.doesNotMatch(detail, /gallery-|install-step-|raw\.githubusercontent|<img/);
    const billing = lang === 'zh' ? /可能从当前连接的懂了鸭账号扣除创作积分/ : /may use creation credits from your connected Dongleya account/i;
    for (const copy of [readme, locale.messages.cost, locale.messages.answerCost]) assert.match(copy, billing);
    const intro = detail.slice(0, detail.indexOf('|')).trim();
    assert.match(intro, lang === 'zh' ? /点击封面.*浏览器/ : /click a cover.*browser/i);
    assert.doesNotMatch(intro, /免费|登录|积分|\bfree\b|sign in|credits/i);
    assert.equal(locale.meta.description, pkg.dsh.catalog.summary[lang]);
    const enableStep = readme.split('\n').find(line => line.startsWith('3.') && /立即启用|Enable now/.test(line));
    assert.match(enableStep, lang === 'zh' ? /插件 → 我的.*已安装/ : /Plugins → My plugins.*Installed/);
    const add = lang === 'zh' ? '补充权限' : 'Add permissions';
    assert.equal(locale.messages.addAccess, add);
    assert.ok(readme.includes(lang === 'zh' ? '「' + add + '」' : '**' + add + '**'));
  }
  assert.deepEqual(Object.keys(zhLocale.messages).sort(), Object.keys(enLocale.messages).sort());
});

test('cordis.patch.yml, icons, screenshots.json, and built artifacts exist and match contract', async () => {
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
  // The public index lists npm releases only. A development version can be ahead.
  const versions = marketIndex.plugins[0].versions;
  assert.ok(versions.length);
  assert.ok(versions.some((v) => v.version === '0.1.1'));
  for (const v of versions) {
    assert.equal(v.source.type, 'npm');
    assert.ok(Number.isInteger(v.publishTimestamp) && v.publishTimestamp > 0);
  }
  const { compareSemver } = await import('../lib/index.js');
  assert.ok(compareSemver(pkg.version, versions[0].version) >= 0);
  if (process.env.CHECK_PUBLISHED_INDEX === '1') assert.equal(versions[0].version, pkg.version);
});

test('search metadata identifies the author, local sign-in boundary and optional cloud creation', () => {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const term of [
    '懂了鸭互动创作', '互动创作', '交互模拟', 'interactive simulation', '互动课件',
    '3D 演示', '知识小游戏', '云端创作', 'interactive courseware', 'cloud creation',
  ])
    assert.ok(pkg.keywords.includes(term), term);
  assert.match(pkg.description, /懂了鸭团队.*无需登录懂了鸭/);
  assert.match(pkg.description, /青少年.*确认.*云端.*私有草稿.*HTML5/);
  assert.match(pkg.dsh.catalog.summary.zh, /青少年.*确认.*云端.*私有草稿.*HTML5.*无需登录懂了鸭/);
  assert.match(pkg.dsh.catalog.summary.en, /Dongleya team.*young learners.*confirm.*cloud.*private draft.*HTML5.*without signing in/i);
  assert.equal(readFileSync('README.md', 'utf8'), readFileSync('README.zh.md', 'utf8'));
});

test('both READMEs introduce guest play and show the Plaza screenshot listed by DSH', () => {
  const screenshots = JSON.parse(readFileSync(path.join(root, 'screenshots.json'), 'utf8'));
  const images = { zh: 'assets/screenshot-plaza.png', en: 'assets/screenshot-plaza-en.png' };
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const [plugin] = JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8')).plugins;
  for (const lang of ['zh', 'en']) {
    const readme = readFileSync(path.join(root, 'README.' + lang + '.md'), 'utf8');
    const intro = readme.split('\n## ')[0];
    for (const copy of [intro, pkg.description, pkg.dsh.catalog.summary[lang], plugin.description[lang]]) {
      assert.match(copy, lang === 'zh' ? /免登录.*广场.*直接玩/ : /Plaza.*without signing in.*play/i);
    }
    assert.ok(screenshots.includes(images[lang]));
    const url = 'https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/' + images[lang];
    assert.ok(readme.includes('](' + url + ')'));
    assert.ok(existsSync(path.join(root, images[lang])));
    if (lang === 'zh') assert.equal(readFileSync(path.join(root, 'README.md'), 'utf8'), readme);
    const detail = readFileSync('docs/DETAIL.' + lang + '.md', 'utf8');
    const locale = JSON.parse(readFileSync('locale/' + lang + '.json', 'utf8'));
    for (const text of [readme, detail]) {
      assert.ok(text.includes(locale.messages.plazaCategories));
      assert.ok(text.includes(locale.messages.plazaPlay));
      assert.doesNotMatch(text, /做个?同款|\bremix\b/i);
    }
    assert.ok(!Object.keys(locale.messages).some(key => /^plaza(Remix|Copy|Prompt|Preserved|NavigationFailed|Copied|Manual)$/.test(key)));
  }
});

test('teaching keywords and phone-first checks ship together', () => {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(new Set(pkg.keywords).size, pkg.keywords.length);
  for (const term of ['教师备课', '课堂演示', '教学演示', '制作课件', '月相变化', '物理实验', '几何演示', '科学实验',
    'lesson planning', 'classroom demonstrations', 'moon phases', 'lunar phases', 'physics experiments',
    'geometry demonstrations', 'science simulations']) assert.ok(pkg.keywords.includes(term), term);
  for (const file of ['README.md', 'README.zh.md', 'README.en.md', 'skills/dly-html/SKILL.md']) {
    const body = readFileSync(path.join(root, file), 'utf8');
    assert.match(body, /390×844.*1440×810/);
    assert.match(body, /352×447/);
  }
});

test('DSH peers cover supported release candidates and agree with the lockfile and published index', async () => {
  const { default: semver } = await import('semver');
  const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
  const pkg = read('package.json');
  const locked = read('package-lock.json').packages[''];
  const latest = read('index.json').plugins[0].versions[0];
  assert.deepEqual(locked.peerDependencies, pkg.peerDependencies);
  assert.equal(locked.engines.dsh, pkg.engines.dsh);
  assert.equal(latest.engines.dsh, pkg.engines.dsh);
  const peers = Object.entries(pkg.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh-'));
  assert.equal(peers.length, 5);
  for (const [name, range] of peers) {
    for (const version of ['0.2.1-rc.1', '0.2.2-rc.1', '0.2.2', '0.3.0-rc.5', '0.3.1', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1']) {
      assert.ok(semver.satisfies(version, range), name + ' ' + version);
      assert.ok(semver.satisfies(version, pkg.engines.dsh, { includePrerelease: true }));
    }
    for (const version of ['0.2.0', '0.4.0-beta.1', '0.4.0-rc.0', '0.5.0-rc.1', '0.5.0']) {
      assert.equal(semver.satisfies(version, range, { includePrerelease: true }), false, name + ' ' + version);
    }
  }
});
