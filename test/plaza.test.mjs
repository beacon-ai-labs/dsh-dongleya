import assert from 'node:assert/strict';
import test from 'node:test';
import { modules, site, deferred } from './cloud-fixtures.mjs';

const { Plaza } = await modules('plaza');
const ok = data => Response.json({ success: true, data });
const dir = [{ id: 'science-lab', zh: '科学实验室', en: 'Science Lab', path: 'https://other.invalid' }];
const fixture = { id: 'plaza_example', title: 'Moon', data: { hidden: true }, displayContentType: 'three-d-demo' };
const page = { items: [fixture], hasMore: false, nextCursor: null };
const request = (params = '', signal) => new Request('http://dsh.internal/api/dongleya/plaza/items?' + params, {
  signal, headers: { Authorization: 'ignored', Cookie: 'ignored', 'X-Agent-Token': 'ignored', Origin: 'https://other.invalid' },
});
const plaza = fetch => new Plaza(site, '0.2.5', fetch);

test('匿名广场只向配置站点的两个发现接口发送插件 UA 和公开参数', async () => {
  const calls = [];
  const client = plaza(async (input, init) => {
    const req = new Request(input, init);
    assert.equal(req.method, 'GET');
    assert.equal(req.redirect, 'error');
    assert.equal(req.credentials, 'omit');
    assert.deepEqual([...req.headers.keys()].sort(), ['accept', 'user-agent']);
    assert.equal(req.headers.get('user-agent'), 'dsh-dongleya/0.2.5');
    const url = new URL(input);
    assert.equal(url.origin, site);
    calls.push(url);
    return ok(url.pathname.endsWith('/featured-channels') ? dir : page);
  });
  const cursor = 'a+b/='.repeat(280);
  const params = new URLSearchParams({ keyword: '  数学 ', order: 'recommended', section: 'science-lab', limit: '30', cursor });
  const res = await client.handle('items', request(params));
  assert.equal(res.status, 200);
  assert.deepEqual(calls.map(url => url.pathname), ['/api/plaza/discovery/featured-channels', '/api/plaza/discovery/items']);
  assert.deepEqual(Object.fromEntries(calls[1].searchParams), { device: 'desktop', limit: '30', keyword: '数学', order: 'latest', section: 'science-lab', cursor });
  for (const query of ['', 'order=latest&limit=1']) assert.equal((await client.handle('items', request(query))).status, 200);
  assert.deepEqual(Object.fromEntries(calls[2].searchParams), { device: 'desktop', limit: '18', order: 'recommended' });
  assert.equal(calls[3].searchParams.get('limit'), '1');
});

test('拒绝重复或未知参数、越界输入及未登记频道', async () => {
  let calls = 0;
  const client = plaza(async () => { calls++; return ok(dir); });
  for (const query of ['q=x', 'device=phone', 'limit=0', 'limit=31', 'limit=1.5', 'limit=3&limit=4',
    'order=shuffle', 'section=../', 'section=ABC', 'order=', 'keyword=' + 'x'.repeat(101),
    'cursor=' + 'x'.repeat(32769), 'baseUrl=https://other.invalid']) {
    assert.equal((await client.handle('items', request(query))).status, 400);
  }
  assert.equal((await client.handle('channels', request('path=/'))).status, 400);
  assert.equal(calls, 0);
  assert.equal((await client.handle('items', request('section=unknown'))).status, 400);
  assert.equal(calls, 1);
});

test('投影卡片、过滤危险封面、区分作品路由并统一标记来源', async () => {
  const items = [
    { ...fixture, coverUrl: 'https://cdn.example.com/ok.webp', tags: ['标签', 1], viewCount: 12, likeCount: -1 },
    { id: 'preset:demo', title: 'Demo', coverUrl: 'javascript:alert(1)' },
    { id: 'other', contentId: '预设', source: 'preset', title: 'Title', coverUrl: 'http://other.invalid/' },
    { id: 'preset:wrong', contentId: 'preset:correct', title: 'Demo' },
    { id: '..', title: 'bad' }, { id: 'preset:', title: 'bad' }, null,
  ];
  const client = plaza(async () => ok({ items, hasMore: true, nextCursor: 'next' }));
  const body = await (await client.handle('items', request())).json();
  const links = body.items.map(i => new URL(i.playUrl));
  assert.deepEqual(links.map(u => decodeURIComponent(u.pathname)), ['/community/items/plaza_example', '/presets/demo', '/presets/预设', '/presets/correct']);
  for (const url of links) {
    assert.equal(url.origin, site);
    assert.deepEqual(Object.fromEntries(url.searchParams), { utm_source: 'dsh_plugin', utm_medium: 'referral', channel_link: 'dsh_plugin' });
  }
  assert.equal(body.items[0].contentType, 'three-d-demo');
  assert.deepEqual(body.items[0].tags, ['标签']);
  assert.equal(body.items[0].viewCount, 12);
  assert.equal(body.items[0].likeCount, undefined);
  assert.equal(body.items[0].data, undefined);
  assert.deepEqual(body.items.map(i => i.coverUrl), [items[0].coverUrl, undefined, undefined, undefined]);
  assert.equal(body.nextCursor, 'next');
});

test('HTTP 错误、超时及业务错误不泄漏上游正文', async () => {
  for (const reply of [
    () => Response.json({ success: false, data: page }),
    () => ok({ items: {} }), () => ok({ items: [null] }), () => new Response('secret'),
    () => new Response('secret', { status: 403 }), () => new Response('secret', { status: 500 }),
    () => { throw new DOMException('secret', 'TimeoutError'); },
  ]) {
    const result = await plaza(reply).handle('items', request());
    assert.equal(result.status, 502);
    assert.deepEqual(await result.json(), { code: 'unavailable' });
  }
  const res = await plaza(() => new Response('secret', { status: 429 })).handle('items', request());
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { code: 'rate_limited' });
});

test('频道缓存有效五分钟，按站点隔离，失败时提供内置频道', async t => {
  let now = Date.now(), calls = 0;
  t.mock.method(Date, 'now', () => now);
  const client = plaza(() => { calls++; return ok(dir); });
  const list = async c => (await c.handle('channels', request())).json();
  const first = await list(client);
  assert.equal(first.channels[0].path, undefined);
  assert.equal(new URL(first.homeUrl).pathname, '/community');
  assert.equal(new URL(first.homeUrl).searchParams.get('channel_link'), 'dsh_plugin');
  now += 299999;
  await list(client);
  assert.equal(calls, 1);
  now++;
  await list(client);
  assert.equal(calls, 2);
  client.reset();
  await list(client);
  assert.equal(calls, 3);
  const alternate = new Plaza('http://localhost:1111', '0.2.5', () => { throw new Error('network'); });
  const backup = await list(alternate);
  assert.equal(backup.siteHost, 'localhost:1111');
  assert.ok(backup.channels.length > 1);
});

test('频道目录短暂失败仍可翻页，恢复后采用新目录，切站不复用历史频道', async t => {
  let now = Date.now(), calls = 0, items = 0;
  t.mock.method(Date, 'now', () => now);
  const poetry = [{ id: 'poetry', zh: '古诗长卷', en: 'Poetry' }];
  const client = plaza(url => {
    if (url.includes('/items?')) { items++; return ok(page); }
    calls++;
    if (calls === 1) return ok(poetry);
    if (calls === 3) return ok(dir);
    return new Response('', { status: 503 });
  });
  const read = () => client.handle('items', request('section=poetry&cursor=next'));
  assert.equal((await read()).status, 200);
  now += 300001;
  assert.equal((await read()).status, 200);
  assert.deepEqual((await (await client.handle('channels', request())).json()).channels, poetry);
  assert.equal(calls, 2);
  now += 30001;
  const removed = await read();
  assert.equal(removed.status, 400);
  assert.equal((await removed.json()).code, 'unknown_section');
  assert.equal(items, 2);
  client.reset();
  assert.equal((await read()).status, 502);
  assert.equal(calls, 4);
});

for (const [status, expected] of [[429, 429], [503, 502], [200, 502]]) {
  test('冷启动频道目录异常 ' + status + ' 不误判为频道下线，恢复后可重试', async () => {
    let ready = false, lists = 0;
    const client = plaza(url => {
      if (url.includes('/items?')) { lists++; return ok(page); }
      if (ready) return ok([{ id: 'poetry', zh: '古诗长卷', en: 'Poetry' }]);
      return status === 200 ? ok([]) : new Response('', { status });
    });
    const read = () => client.handle('items', request('section=poetry'));
    const backup = await (await client.handle('channels', request())).json();
    assert.ok(backup.channels.some(c => c.id === 'science-lab'));
    const failed = await read();
    assert.equal(failed.status, expected);
    assert.equal((await failed.json()).code, expected === 429 ? 'rate_limited' : 'unavailable');
    assert.equal(lists, 0);
    assert.equal(backup.stale, true);
    ready = true;
    assert.equal((await read()).status, 200);
    assert.equal(lists, 1);
  });
}

test('过期目录遇到限流仍可读已知频道，未收录频道不能据此判断下线', async t => {
  let now = Date.now(), calls = 0;
  t.mock.method(Date, 'now', () => now);
  const client = plaza(url => {
    if (url.includes('/items?')) return ok(page);
    return ++calls === 1 ? ok(dir) : new Response('', { status: 429 });
  });
  await client.handle('channels', request());
  now += 300001;
  const stale = await (await client.handle('channels', request())).json();
  assert.equal(stale.stale, true);
  assert.equal((await client.handle('items', request('section=science-lab'))).status, 200);
  assert.equal((await client.handle('items', request('section=poetry'))).status, 429);
  assert.equal(calls, 2);
});

test('频道校验期间取消或切站不会误报频道下线，也不继续请求列表', async () => {
  for (const section of ['poetry', 'science-lab']) for (const reset of [false, true]) {
    const wait = deferred();
    const control = new AbortController();
    let calls = 0;
    const client = plaza(() => ++calls === 1 ? wait.promise : ok(page));
    const pending = client.handle('items', request('section=' + section, control.signal));
    if (reset) client.reset();
    else control.abort();
    wait.resolve(ok(dir));
    assert.equal((await pending).status, 502);
    assert.equal(calls, 1);
  }
});

test('并发刷新时先发请求晚返回，不能让新频道消失或误拒其列表', async () => {
  const first = deferred();
  let calls = 0;
  const client = plaza(url => {
    if (url.includes('/items?')) return ok(page);
    return ++calls === 1 ? first.promise : ok(dir);
  });
  const read = async () => (await (await client.handle('channels', request())).json()).channels[0].id;
  const slow = read();
  assert.equal(await read(), 'science-lab');
  first.resolve(ok([{ id: 'poetry', zh: '古诗长卷', en: 'Poetry' }]));
  assert.equal(await slow, 'science-lab');
  assert.equal(await read(), 'science-lab');
  assert.equal((await client.handle('items', request('section=science-lab'))).status, 200);
  assert.equal(calls, 2);
});

test('并发刷新时后发请求失败，仍接受先发请求的有效频道', async () => {
  const first = deferred();
  let calls = 0;
  const client = plaza(() => ++calls === 1 ? first.promise : new Response('', { status: 503 }));
  const read = async () => (await (await client.handle('channels', request())).json()).channels;
  const slow = read();
  assert.ok((await read()).length > 1);
  const poetry = [{ id: 'poetry', zh: '古诗长卷', en: 'Poetry' }];
  first.resolve(ok(poetry));
  assert.deepEqual(await slow, poetry);
  assert.deepEqual(await read(), poetry);
  assert.equal(calls, 2);
});

test('频道目录失效时的取消不会污染其他请求的频道缓存', async () => {
  const wait = deferred();
  let calls = 0;
  const client = plaza(() => ++calls === 1 ? wait.promise : ok(dir));
  const control = new AbortController();
  const first = client.handle('channels', request('', control.signal));
  control.abort();
  wait.resolve(ok([{ id: 'old', zh: '旧', en: 'Old' }]));
  assert.equal((await first).status, 502);
  const result = await (await client.handle('channels', request())).json();
  assert.equal(result.channels[0].id, dir[0].id);
});

test('切换站点和取消请求都使在途结果失效', async () => {
  for (const reset of [true, false]) {
    const wait = deferred();
    const controller = new AbortController();
    let upstream;
    const client = plaza((_url, opts) => { upstream = opts.signal; return wait.promise; });
    const pending = client.handle('items', request('', controller.signal));
    if (reset) client.reset();
    else controller.abort();
    assert.ok(upstream.aborted);
    wait.resolve(ok(page));
    assert.equal((await pending).status, 502);
  }
});

test('快捷分类使用对应的公开参数，独立于特色合集目录，支持关键词和翻页', async () => {
  const calls = [];
  const client = plaza(async url => { calls.push(new URL(url)); return ok(page); });
  for (const pair of ['stage=preschool', 'listing=featured', 'topic=mathematics', 'contentType=picture-book',
    'section=practice', 'section=tech', 'section=lab']) {
    const params = new URLSearchParams(pair + '&keyword=桥&cursor=next');
    const res = await client.handle('items', request(params));
    assert.equal(res.status, 200, pair);
    const url = calls.at(-1);
    assert.equal(url.pathname, '/api/plaza/discovery/items');
    assert.deepEqual(Object.fromEntries(url.searchParams),
      { ...Object.fromEntries(params), device: 'desktop', order: 'latest', limit: '18' });
  }
  assert.equal(calls.length, 7);
});

test('拒绝跨类型、未知、重复或混用的分类，不发上游请求', async () => {
  let calls = 0;
  const client = plaza(async () => { calls++; return ok(page); });
  for (const query of ['topic=preschool', 'contentType=physics', 'listing=latest', 'stage=unknown',
    'topic=', 'topic=physics&topic=physics', 'section=lab&topic=physics', 'listing=featured&stage=preschool']) {
    assert.equal((await client.handle('items', request(query))).status, 400);
  }
  assert.equal(calls, 0);
});
