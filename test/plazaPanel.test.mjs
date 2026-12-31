import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import { deferred, modules, site } from './cloud-fixtures.mjs';

const messages = JSON.parse(readFileSync('locale/zh.json', 'utf8')).messages;
const client = readFileSync('lib/client.js', 'utf8');
const signedIn = (id, scopes = ['works:read']) => ({
  status: 'signed_in', base_url: site, connection: id, fixed: false, account: '昵称' + id, scopes,
});
const page = id => ({ works: [{ id, title: '私有作品' + id, available_actions: [] }], next_cursor: '18' });

const poetry = { id: 'poetry', zh: '古诗长卷', en: 'Poetry' };
async function panel(t, { overview, works, items = [], language = 'zh', loading = false,
  directory, discover, settings = true }) {
  const window = new EventTarget();
  let plugin, Main, view, changed, localeChanged;
  window.__ModuleLoader__ = { load: ({ factory }) => { plugin = factory(createRequire(import.meta.url)); } };
  const calls = { account: 0, works: [], items: 0, channels: 0 };
  const fetch = async (url, init) => {
    const path = url.split('?')[0].split('/').at(-1);
    let data;
    if (path === 'items') {
      calls.items++;
      data = discover ? await discover(new URL(url, site).searchParams) : { items, hasMore: false };
    } else if (path === 'channels') {
      calls.channels++;
      data = directory ? await directory(calls.channels) : { baseUrl: site, channels: [poetry] };
    } else if (path === 'account') {
      data = await overview(++calls.account);
    } else {
      assert.equal(path, 'works');
      const body = JSON.parse(init.body);
      calls.works.push(body);
      data = await works(body, calls.works.length);
    }
    if (data instanceof Response) return data;
    return typeof data === 'number' ? Response.json({}, { status: data }) : Response.json(data);
  };
  runInNewContext(client, { window, URL, URLSearchParams, AbortController, fetch });
  const form = {
    subscribe(fn) { changed = fn; return () => {}; },
    getSnapshot() { return loading ? { status: 'loading' } : { status: 'ready', value: { site: 'production' } }; },
  };
  plugin.apply({
    locale: {
      bind: () => key => messages[key],
      ...(language ? {
        getSnapshot: () => ({ active: language }),
        subscribe(fn) { localeChanged = fn; return () => { localeChanged = undefined; }; },
      } : {}),
    },
    configForms: { get: () => form }, effect() {},
    get: name => settings && name === 'pluginNavigation' ? { openBundle() {} } : undefined,
    slots: {
      inject(name, run) { if (name === 'main') run(); },
      register(spec, render) { if (spec.name === 'main') Main = render; },
    },
  });
  await act(async () => { view = create(createElement(Main)); });
  t.after(() => act(() => view.unmount()));
  return {
    calls, window, root: view.root,
    ready: () => act(async () => { loading = false; changed(); }),
    switchLanguage: next => act(async () => { language = next; localeChanged(); }),
    tree: () => view.toJSON(),
    cards: () => view.root.findAllByType('article'),
    text: () => JSON.stringify(view.toJSON()),
    click: label => act(async () => {
      const button = view.root.findAllByType('button').find(b => b.children.includes(label) || b.props['aria-label'] === label);
      assert.ok(button, label);
      await button.props.onClick();
    }),
  };
}

const guest = () => ({ status: 'login_required' });
const other = { id: 'other', zh: '其他', en: 'Other' };
const selected = (ui, text) => ui.root.findAllByType('button').find(b => b.children.includes(text))?.props['aria-pressed'];

test('目录确认频道下线后回到全部，保留已提交关键词和未提交的输入', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    directory: n => ({ channels: n === 1 ? [poetry] : [other] }),
    discover: params => { queries.push(Object.fromEntries(params)); return { items: [] }; },
  });
  await ui.click(messages.plazaCategories);
  await ui.click(poetry.zh);
  const input = ui.root.findByType('input');
  const type = value => act(() => input.props.onChange({ currentTarget: { value } }));
  type('诗');
  await act(async () => ui.root.findByType('form').props.onSubmit({ preventDefault() {} }));
  type('诗词');
  await ui.click(messages.plazaRefresh);
  assert.equal(ui.root.findAllByProps({ className: 'dly-selection' }).length, 0);
  assert.equal(input.props.value, '诗词');
  assert.deepEqual(queries.at(-1), { keyword: '诗', order: 'latest' });
});

test('翻页时频道过期，自动清空失效筛选和游标，不重复请求旧频道', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    directory: n => ({ channels: n === 1 ? [poetry] : [other] }),
    discover(params) {
      queries.push(Object.fromEntries(params));
      if (params.has('cursor')) return Response.json({ code: 'unknown_section' }, { status: 400 });
      return { items: [], hasMore: params.has('section'), nextCursor: 'next' };
    },
  });
  await ui.click(messages.plazaCategories);
  await ui.click(poetry.zh);
  await ui.click(messages.plazaLoadMore);
  assert.equal(ui.root.findAllByProps({ className: 'dly-selection' }).length, 0);
  assert.equal(selected(ui, poetry.zh), undefined);
  assert.deepEqual(queries.slice(2), [{ order: 'latest', section: 'poetry', cursor: 'next' }, { order: 'recommended' }]);
  assert.ok(!ui.text().includes(messages.plazaError));
});

test('临时兜底、限流和普通参数错误都不会清除已选频道', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    directory: n => n === 1 ? { channels: [poetry] } : { channels: [other], stale: true },
    discover(params) {
      queries.push(params.get('section'));
      if (queries.length === 3) return 429;
      if (queries.length === 4) return Response.json({ code: 'invalid_request' }, { status: 400 });
      return { items: [] };
    },
  });
  await ui.click(messages.plazaCategories);
  await ui.click(poetry.zh);
  await ui.click(messages.plazaRefresh);
  assert.ok(ui.root.findByProps({ className: 'dly-selection' }).children.includes(poetry.zh));
  assert.ok(ui.text().includes(messages.plazaLimited));
  await ui.click(messages.plazaRetry);
  assert.ok(ui.text().includes(messages.plazaError));
  await ui.click(messages.plazaRetry);
  assert.deepEqual(queries, [null, 'poetry', 'poetry', 'poetry', 'poetry']);
});

test('取消授权成功后重新获取账号并恢复私有列表，保留公开列表', async t => {
  const { requestLogin } = await modules('client/login');
  const ui = await panel(t, {
    overview: n => n === 1 ? { status: 'waiting' } : signedIn('A'),
    works: () => page('A'),
  });
  await ui.click(messages.plazaLibrary);
  assert.ok(ui.text().includes(messages.plazaSettings));
  const previous = globalThis.window;
  globalThis.window = ui.window;
  t.after(() => previous === undefined ? delete globalThis.window : globalThis.window = previous);
  let status = 503;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ status: 'cancelled' }, { status }));
  const cancel = () => requestLogin('cancel', site, undefined, { attempt_id: 'attempt' });
  await assert.rejects(cancel);
  assert.equal(ui.calls.account, 1);
  status = 200;
  await act(async () => { await cancel(); });
  assert.match(ui.text(), /私有作品A/);
  assert.equal(ui.root.findByProps({ className: 'dly-plaza-account' }).props.title, '昵称A');
  assert.equal(ui.calls.items, 1);
  assert.equal(ui.calls.channels, 1);
  assert.equal(ui.calls.account, 2);
});

test('无设置入口时刷新按钮不使用账号样式，频道展开和收起同步切换箭头', async t => {
  const { plazaStyles } = await modules('client/plazaStyles');
  const ui = await panel(t, {
    overview: guest, settings: false,
    directory: () => ({ channels: Array.from({ length: 9 }, (_, i) => ({ ...poetry, id: String(i) })) }),
  });
  const tools = ui.root.findByProps({ className: 'dly-plaza-tools' });
  const refresh = tools.findByType('button');
  assert.equal(refresh.props['aria-label'], messages.plazaRefresh);
  assert.doesNotMatch(plazaStyles, /dly-plaza-tools button:last-child/);
  assert.match(plazaStyles, /dly-plaza-tools \.dly-plaza-account/);
  assert.notEqual(refresh.props.className, 'dly-plaza-account');
  await ui.click(messages.plazaCategories);
  assert.ok(ui.root.findByProps({ 'aria-expanded': true }).findByType('svg'));
  assert.match(plazaStyles, /aria-expanded=true\] svg\s*\{\s*transform: rotate\(180deg\)/);
  await ui.click(messages.plazaCollapse);
  assert.ok(ui.root.findByProps({ 'aria-expanded': false }));
});

test('公开作品的封面、标题和唯一主操作直达同一站点，不操作宿主对话', async t => {
  const playUrl = site + '/presets/demo';
  const ui = await panel(t, {
    overview: guest,
    items: [{ id: 'preset:demo', source: 'preset', title: '实验', tags: [], playUrl }],
  });
  const [card] = ui.cards();
  assert.equal(card.findAllByType('button').length, 0);
  assert.equal(card.findAllByType('a').length, 2);
  for (const link of card.findAllByType('a')) {
    assert.equal(link.props.href, playUrl);
    assert.equal(link.props.target, '_blank');
    assert.equal(link.props.rel, 'noopener noreferrer');
  }
  assert.ok(card.findByProps({ className: 'dly-primary' }).children.includes(messages.plazaPlay));
  assert.ok(!client.includes('requestDraftInitialization'));
});

test('发现首屏的 17 个分类顺序、请求和清除筛选', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest, discover: params => { queries.push(Object.fromEntries(params)); return { items: [] }; },
  });
  const expected = [
    ['精选', 'listing', 'featured'], ['学前启蒙', 'stage', 'preschool'], ['绘本', 'contentType', 'picture-book'],
    ['动态课件', 'contentType', 'interactive-simulation'], ['3D 演示', 'contentType', 'three-d-demo'],
    ['玩一玩', 'contentType', 'knowledge-game'], ['做实验', 'section', 'lab'], ['动画', 'contentType', 'animation'],
    ['练习自测', 'section', 'practice'], ['语文', 'topic', 'chinese'], ['数学', 'topic', 'mathematics'],
    ['外语', 'topic', 'foreign-language'], ['科学', 'topic', 'science-introduction'], ['物理', 'topic', 'physics'],
    ['化学', 'topic', 'chemistry'], ['生物', 'topic', 'biology'], ['科技', 'section', 'tech'],
  ];
  const labels = ui.root.findByProps({ className: 'dly-shortcuts' }).findAllByType('button').map(b => b.children[0]);
  assert.deepEqual(labels, [...expected.map(row => row[0]), '全部分类']);
  await ui.click(messages.plazaLatest);
  for (const [label, key, value] of expected) {
    await ui.click(label);
    assert.equal(selected(ui, label), true);
    assert.deepEqual(queries.at(-1), { [key]: value, order: 'latest' });
  }
  await ui.click(messages.plazaRefresh);
  assert.equal(selected(ui, '科技'), true);
  await ui.click(messages.plazaViewAll);
  assert.equal(selected(ui, messages.plazaLatest), true);
  assert.deepEqual(queries.at(-1), { order: 'latest' });
});

test('全部分类折叠动态合集和其他玩法，去除快捷分类重复项，切换分类重置游标', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    directory: () => ({ channels: [poetry, { id: 'lab', zh: '做实验' }, { id: 'tech', zh: '科技' },
      { id: 'room', zh: '多人联机' }, other] }),
    discover: params => {
      queries.push(Object.fromEntries(params));
      return { items: [{ id: 'a', title: 'A', tags: [] }], hasMore: true, nextCursor: 'page2' };
    },
  });
  assert.ok(!ui.text().includes('古诗长卷'));
  await ui.click('全部分类');
  const groups = ui.root.findByProps({ className: 'dly-extra' });
  assert.deepEqual(groups.findAllByType('button').map(b => b.children[0]), ['古诗长卷', '其他', '多人联机']);
  assert.ok(ui.text().includes('特色合集'));
  await ui.click('古诗长卷');
  assert.equal(ui.root.findAllByProps({ className: 'dly-extra' }).length, 0);
  await ui.click(messages.plazaLoadMore);
  assert.deepEqual(queries.at(-1), { order: 'latest', section: 'poetry', cursor: 'page2' });
  await ui.click('数学');
  assert.deepEqual(queries.at(-1), { order: 'latest', topic: 'mathematics' });
  await ui.click('数学');
  assert.deepEqual(queries.at(-1), { order: 'recommended' });
});

test('广场和云端作品的类型标签在标题区，封面和缺图占位上不叠字', async t => {
  const coverUrl = 'https://cdn.example.com/cover.webp';
  const playUrl = site + '/presets/demo';
  const ui = await panel(t, {
    overview: () => signedIn('A'),
    items: [{ id: 'preset:demo', source: 'preset', title: '光的折射', tags: [], coverUrl, playUrl }],
    works: () => ({ works: [{ id: 'book', title: '云端绘本', type: 'picture-book', available_actions: [] }] }),
  });
  function check(card, title, badge) {
    const cover = card.findByProps({ className: 'dly-plaza-cover' });
    assert.equal(cover.findAllByType('span').length, 0);
    const heading = card.findByProps({ className: 'dly-card-heading' });
    assert.deepEqual(heading.findByType('strong').children, [title]);
    assert.equal(heading.findByType('strong').props.title, title);
    assert.deepEqual(heading.findByType('span').children, [badge]);
    return cover;
  }
  const [item] = ui.cards();
  const link = item.findByProps({ className: 'dly-card-link' });
  assert.equal(link.props.href, playUrl);
  const image = check(link, '光的折射', messages.plazaOfficial).findByType('img');
  assert.equal(image.props.src, coverUrl);
  act(() => image.props.onError());
  assert.ok(check(link, '光的折射', messages.plazaOfficial).findByType('svg'));
  await ui.click(messages.plazaLibrary);
  const [, work] = ui.cards();
  assert.ok(check(work, '云端绘本', messages['kind-picture-book']).findByType('svg'));
});

for (const status of [401, 403, 409]) {
  test('私有列表翻页 ' + status + ' 立即清空旧内容，复核后仅新连接可重新加载', async t => {
    const gate = deferred();
    const ui = await panel(t, {
      overview: n => n === 1 ? signedIn('A') : gate.promise,
      works: body => body.cursor ? status : page(body.connection),
    });
    await ui.click(messages.plazaLibrary);
    assert.match(ui.text(), /私有作品A/);
    await ui.click(messages.plazaLoadMore);
    assert.doesNotMatch(ui.text(), /私有作品A|昵称A/);
    assert.equal(ui.calls.account, 2);
    await act(async () => gate.resolve(status === 409 ? signedIn('B') :
      status === 403 ? signedIn('A', []) : { status: 'login_required' }));
    assert.doesNotMatch(ui.text(), /私有作品A/);
    if (status === 409) {
      assert.match(ui.text(), /私有作品B/);
      assert.equal(ui.calls.works.at(-1).connection, 'B');
      assert.equal(ui.calls.works.at(-1).cursor, undefined);
    } else {
      assert.ok(ui.text().includes(messages.plazaSettings));
      assert.equal(ui.calls.works.length, 2);
    }
    assert.equal(ui.calls.items, 1);
  });
}

test('概览仍称原连接有权限时，作品拒绝后不自动循环', async t => {
  const ui = await panel(t, {
    overview: n => n <= 3 ? signedIn('A') : 503,
    works: () => 403,
  });
  await ui.click(messages.plazaLibrary);
  await ui.click(messages.plazaDiscover);
  await ui.click(messages.plazaLibrary);
  assert.equal(ui.calls.account, 2);
  assert.equal(ui.calls.works.length, 1);
  assert.ok(ui.text().includes(messages.plazaSettings));
});

test('切号后列表成功，再次进入我的作品时仍可复核下一次换号', async t => {
  const ui = await panel(t, {
    overview: n => signedIn(['A', 'B', 'C'][n - 1]),
    works: (_, n) => [page('A'), 409, page('B'), 409, page('C')][n - 1],
  });
  await ui.click(messages.plazaLibrary);
  await ui.click(messages.plazaLoadMore);
  assert.match(ui.text(), /私有作品B/);
  assert.equal(ui.calls.account, 2);
  await ui.click(messages.plazaDiscover);
  await ui.click(messages.plazaLibrary);
  assert.match(ui.text(), /私有作品C/);
  assert.doesNotMatch(ui.text(), /私有作品[AB]|昵称[AB]/);
  assert.equal(ui.calls.account, 3);
  assert.deepEqual(ui.calls.works.map(w => [w.connection, w.cursor]), [
    ['A', undefined], ['A', '18'], ['B', undefined], ['B', undefined], ['C', undefined],
  ]);
});

test('自动切到新连接后首屏也被拒绝时停止复核并清除两边的私有信息', async t => {
  const ui = await panel(t, {
    overview: n => n <= 2 ? signedIn(n === 1 ? 'A' : 'B') : 503,
    works: (_, n) => [page('A'), 409, 403][n - 1],
  });
  await ui.click(messages.plazaLibrary);
  await ui.click(messages.plazaLoadMore);
  assert.equal(ui.calls.account, 2);
  assert.deepEqual(ui.calls.works.map(w => w.connection), ['A', 'A', 'B']);
  assert.ok(ui.text().includes(messages.plazaSettings));
  assert.doesNotMatch(ui.text(), /私有作品[AB]|昵称[AB]/);
});

test('作品服务失败时保留当前页，按原游标重试', async t => {
  const ui = await panel(t, {
    overview: () => signedIn('A'),
    works: (_, n) => n === 2 ? 502 : page('A' + n),
  });
  await ui.click(messages.plazaLibrary);
  await ui.click(messages.plazaLoadMore);
  assert.match(ui.text(), /私有作品A1/);
  await ui.click(messages.plazaRetry);
  assert.match(ui.text(), /私有作品A3/);
  assert.equal(ui.calls.account, 1);
  assert.deepEqual(ui.calls.works.map(w => w.cursor), [undefined, '18', '18']);
});

for (const status of [401, 409, 503]) {
  test('账号概览 ' + status + ' 区分重新连接和重试', async t => {
    const ui = await panel(t, { overview: n => n === 1 ? status : signedIn('A'), works: () => page('A') });
    await ui.click(messages.plazaLibrary);
    assert.equal(ui.text().includes(messages.plazaSettings), status !== 503);
    assert.equal(ui.text().includes(messages.plazaRetry), status === 503);
    if (status === 503) {
      await ui.click(messages.plazaRetry);
      assert.match(ui.text(), /私有作品A/);
    }
  });
}

for (const [language, title] of [['zh-CN', '古诗长卷'], ['zh-Hans', '古诗长卷'], [null, '古诗长卷'], ['en-US', 'Poetry']]) {
  test('频道语言匹配宿主或翻译回退 ' + language, async t => {
    const ui = await panel(t, { language, overview: () => ({ status: 'login_required' }) });
    await ui.click(messages.plazaCategories);
    assert.ok(ui.text().includes(title));
  });
}

test('宿主运行期切换语言时更新频道名且不重新请求首屏', async t => {
  const ui = await panel(t, { overview: () => ({ status: 'login_required' }) });
  await ui.click(messages.plazaCategories);
  assert.ok(ui.text().includes('古诗长卷'));
  await ui.switchLanguage('en-US');
  assert.ok(ui.text().includes('Poetry'));
  await ui.switchLanguage('zh-Hans');
  assert.ok(ui.text().includes('古诗长卷'));
  assert.deepEqual(ui.calls, { account: 1, items: 1, channels: 1, works: [] });
});

test('等待站点配置就绪后只拉取一组首屏数据', async t => {
  const ui = await panel(t, { loading: true, overview: () => ({ status: 'login_required' }) });
  assert.deepEqual(ui.calls, { account: 0, items: 0, channels: 0, works: [] });
  const loading = ui.tree();
  assert.equal(loading.props.className, 'dly-plaza');
  assert.equal(loading.children[0].props.role, 'status');
  assert.equal(loading.children[0].props.className, 'dly-feed-end');
  assert.deepEqual(loading.children[0].children, [messages.plazaLoading]);
  await ui.ready();
  assert.deepEqual(ui.calls, { account: 1, items: 1, channels: 1, works: [] });
});

test('目录失败时仍能用快捷分类，重试成功后保留已选学科', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    directory: n => n === 1 ? 502 : { channels: [poetry] },
    discover: params => { queries.push(Object.fromEntries(params)); return { items: [] }; },
  });
  await ui.click('物理');
  await ui.click(messages.plazaCategories);
  assert.ok(ui.text().includes(messages.plazaError));
  await ui.click(messages.plazaRetry);
  assert.ok(ui.text().includes('古诗长卷'));
  assert.equal(selected(ui, '物理'), true);
  assert.deepEqual(queries.at(-1), { order: 'latest', topic: 'physics' });
});

test('局部重试分类不重载作品、账号或重置翻页游标', async t => {
  const cursors = [];
  const ui = await panel(t, {
    overview: guest,
    directory: n => n === 1 ? 502 : { channels: [poetry] },
    discover(params) {
      cursors.push(params.get('cursor'));
      const id = String(cursors.length);
      return { items: [{ id, source: 'preset', title: id, playUrl: site, tags: [] }],
        hasMore: cursors.length < 3, nextCursor: 'after-' + id };
    },
  });
  await ui.click(messages.plazaLoadMore);
  await ui.click(messages.plazaCategories);
  await ui.click(messages.plazaRetry);
  assert.ok(ui.text().includes(poetry.zh));
  assert.equal(ui.cards().length, 2);
  assert.deepEqual(ui.calls, { account: 1, items: 2, channels: 2, works: [] });
  await ui.click(messages.plazaLoadMore);
  assert.deepEqual(cursors, [null, 'after-1', 'after-2']);
  assert.equal(ui.cards().length, 3);
});

test('临时分类可继续使用，重试中保留目录，失败可再试，恢复后移除提示', async t => {
  const pending = deferred();
  const ui = await panel(t, {
    overview: guest,
    directory: n => n === 1 ? { channels: [poetry], stale: true }
      : n === 2 ? pending.promise : { channels: [other] },
  });
  await ui.click(messages.plazaCategories);
  assert.ok(ui.text().includes(messages.plazaStaleCategories));
  assert.equal(selected(ui, poetry.zh), false);
  await ui.click(messages.plazaRetry);
  assert.ok(ui.text().includes(messages.plazaLoadingCategories));
  assert.equal(selected(ui, poetry.zh), false);
  assert.ok(!ui.text().includes(messages.plazaRetry));
  await act(async () => pending.resolve(502));
  assert.ok(ui.text().includes(messages.plazaStaleCategories));
  assert.equal(selected(ui, poetry.zh), false);
  await ui.click(messages.plazaRetry);
  assert.equal(selected(ui, other.zh), false);
  assert.equal(selected(ui, poetry.zh), undefined);
  assert.ok(!ui.text().includes(messages.plazaStaleCategories));
  assert.ok(!ui.text().includes(messages.plazaRetry));
  assert.deepEqual(ui.calls, { account: 1, items: 1, channels: 3, works: [] });
});

test('全局刷新遇到临时目录仍保留原分类，局部重试仅在确认下线后清除筛选', async t => {
  const ui = await panel(t, {
    overview: guest,
    directory: n => ({ channels: n === 1 ? [poetry] : [other], stale: n === 2 }),
  });
  await ui.click(messages.plazaCategories);
  await ui.click(poetry.zh);
  await ui.click(messages.plazaRefresh);
  await ui.click(messages.plazaCategories);
  assert.equal(selected(ui, poetry.zh), true);
  assert.ok(ui.text().includes(messages.plazaStaleCategories));
  assert.deepEqual(ui.calls, { account: 2, items: 3, channels: 2, works: [] });
  await ui.click(messages.plazaRetry);
  assert.equal(selected(ui, poetry.zh), undefined);
  assert.equal(ui.root.findAllByProps({ className: 'dly-selection' }).length, 0);
  assert.deepEqual(ui.calls, { account: 2, items: 4, channels: 3, works: [] });
});

test('分类内搜索、刷新及清空搜索时保留当前分类，切换标签页不重复加载', async t => {
  const queries = [];
  const ui = await panel(t, {
    overview: guest,
    discover: params => { queries.push(Object.fromEntries(params)); return { items: [] }; },
  });
  await ui.click('绘本');
  act(() => ui.root.findByType('input').props.onChange({ currentTarget: { value: ' 月亮 ' } }));
  await act(async () => ui.root.findByType('form').props.onSubmit({ preventDefault() {} }));
  await ui.click(messages.plazaRefresh);
  await ui.click(messages.plazaLibrary);
  await ui.click(messages.plazaDiscover);
  await ui.click(messages.plazaClear);
  const books = { order: 'latest', contentType: 'picture-book' };
  const search = { ...books, keyword: '月亮' };
  assert.deepEqual(queries, [{ order: 'recommended' }, books, search, search, books]);
  assert.equal(selected(ui, '绘本'), true);
});
