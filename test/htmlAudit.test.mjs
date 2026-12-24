import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: [path.resolve('src/htmlAudit.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { auditHtmlContent, auditHtmlFile, extractHtmlTitle, resolveHtmlFilePath } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
);

test('valid self-contained responsive HTML passes static audit', () => {
  const html = `<!doctype html>
  <html lang="zh-CN">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
      <meta name="eureka:viewport" content='{"mode":"responsive"}'>
      <title>三角形内角和互动演示</title>
    </head>
    <body><main>hello</main></body>
  </html>`;
  const result = auditHtmlContent(html, '/tmp/index.html');
  assert.equal(result.ok, true);
  assert.equal(result.title, '三角形内角和互动演示');
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length, 0);
});

test('missing viewport and unbundled local assets fail static audit', () => {
  const html = `<!doctype html><html><body><h1>演示</h1><script src="./app.js"></script></body></html>`;
  const result = auditHtmlContent(html, '/tmp/index.html');
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'missing_viewport'));
  assert.ok(result.errors.some((e) => e.code === 'unbundled_local_assets'));
  assert.equal(extractHtmlTitle(html), '演示');
});

test('resolveHtmlFilePath blocks directory traversal outside workspace', () => {
  assert.throws(() => resolveHtmlFilePath('/tmp/work', '../secret.html'), /超出当前工作区范围/);
});

test('auditHtmlFile resolves directory to index.html', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'dsh-dly-audit-'));
  try {
    await writeFile(
      path.join(dir, 'index.html'),
      '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Test</title></head><body>ok</body></html>',
    );
    const res = await auditHtmlFile(dir, '.');
    assert.equal(res.ok, true);
    assert.equal(res.displayPath, 'index.html');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('fixed canvas warning distinguishes default checks and narrow layout risk', () => {
  const html = '<main style="width:1440px;height:810px"></main>';
  const warning = auditHtmlContent(html, '/tmp/index.html').warnings.find(w => w.code === 'possible_fixed_1440_canvas');
  assert.match(warning.message, /390×844.*1440×810.*另测 352×447/);
});
