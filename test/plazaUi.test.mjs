import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { modules } from './cloud-fixtures.mjs';

const { discover, appendPage } = await modules('client/plazaFeed');

test('搜索与频道切到最新，限流后用同一游标重试、追加去重且不改已有页', async t => {
  const queries = [];
  const previous = [{ id: 'a' }];
  t.mock.method(globalThis, 'fetch', async path => {
    const url = new URL(path, 'http://dsh.internal');
    queries.push(Object.fromEntries(url.searchParams));
    if (queries.length === 1) return new Response('', { status: 429 });
    return Response.json({ items: [{ id: 'a' }, { id: 'b' }, { id: 'b' }], hasMore: false });
  });
  const filters = { keyword: '数学', category: { field: 'section', value: 'science-lab' }, order: 'recommended' };
  const read = () => discover(filters, new AbortController().signal, 'a+b/');
  await assert.rejects(read, /plazaLimited/);
  assert.deepEqual(appendPage(previous, await read()), { items: [{ id: 'a' }, { id: 'b' }], next: undefined });
  assert.equal(previous.length, 1);
  assert.deepEqual(queries[0], { keyword: '数学', section: 'science-lab', order: 'latest', cursor: 'a+b/' });
  assert.deepEqual(queries[0], queries[1]);
  await discover({ keyword: '', order: 'recommended' }, new AbortController().signal);
  assert.deepEqual(queries[2], { order: 'recommended' });
});

for (const lang of ['zh', 'en']) {
  test('打包后按宿主能力注册广场、绑定站点订阅和双语文案 ' + lang, () => {
    let plugin;
    const jsx = (type, props, key) => ({ type, props, key });
    const form = {
      subscribe() { assert.equal(this, form); return () => {}; },
      getSnapshot() { assert.equal(this, form); return { value: { site: 'production' } }; },
    };
    const react = { useSyncExternalStore(subscribe, getSnapshot) { subscribe(() => {})(); return getSnapshot(); } };
    const window = { __ModuleLoader__: { load({ factory }) {
      plugin = factory(name => name === 'react' ? react : { jsx, jsxs: jsx });
    } } };
    runInNewContext(readFileSync('lib/client.js', 'utf8'), { window, URL });
    const messages = JSON.parse(readFileSync('locale/' + lang + '.json')).messages;
    const translate = key => messages[key];
    for (const extended of [false, true]) {
      const slots = new Map();
      plugin.apply({
        locale: { bind: () => translate }, configForms: { get: () => form }, effect() {},
        slots: {
          inject(name, fn) { if (extended || !['sidebar.panellist', 'main'].includes(name)) fn(); },
          register(options, render) { slots.set(options.name, { options, render }); },
        },
      });
      assert.ok(slots.has('plugins.bundle.config') && slots.has('tool.call.toolview'));
      assert.equal(slots.has('main'), extended);
      assert.equal(slots.has('sidebar.panellist'), extended);
      if (!extended) continue;
      const { options: sidebar, render: renderLogo } = slots.get('sidebar.panellist');
      const logo = renderLogo({});
      assert.equal(logo.type, 'img');
      assert.equal(logo.props.alt, '');
      assert.equal(logo.props.width, 18);
      assert.equal(logo.props.height, 18);
      assert.ok(logo.props.src === 'data:image/png;base64,' + readFileSync('assets/icon-180.png').toString('base64'));
      assert.equal(sidebar.order, 6);
      assert.equal(sidebar.label(), lang === 'zh' ? '懂了鸭' : 'Dongleya');
      const main = slots.get('main');
      assert.equal(main.options.key, sidebar.id);
      const { props } = main.render({});
      assert.equal(props.site, 'production');
      assert.equal(props.t('plazaTitle'), lang === 'zh' ? '懂了鸭广场' : 'Dongleya Plaza');
    }
  });
}
