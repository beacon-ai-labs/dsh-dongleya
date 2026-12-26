import test from 'node:test';
import assert from 'node:assert/strict';
import { modules, deferred, credentials, stored, site } from './cloud-fixtures.mjs';

const { Creation, DongleyaAuthorization, DongleyaApi, cloudResult, receiptFor, withReceipt, activeWaits, displaySlots } = await modules(
  'creation',
  'api',
  'auth',
  'client/history',
);
const work = {
  id: 'work',
  type: 'playground',
  display_content_type: 'interactive-simulation',
  url: site + '/creations/work/view',
  title: 'Water',
  published: false,
};
const task = {
  status: 'completed',
  task_id: 'job',
  round_id: 'round',
  web_url: site + '/chat/job',
  works: [work],
};

function create(t) {
  const record = stored();
  record.expiresAt += 7200000;
  const store = credentials({ authorization: record });
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const cloud = new Creation(api, () => true);
  t.after(() => {
    cloud.dispose();
    api.auth.dispose();
  });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const { id, method, params } = JSON.parse(init.body);
    if (method === 'tools/list')
      return Response.json({
        id,
        jsonrpc: '2.0',
        result: { tools: [{ name: 'wait_task' }, { name: 'list_works' }] },
      });
    calls.push(params);
    assert.equal(params.name, 'wait_task');
    assert.equal(url, site + '/api/mcp/agent/creation-tasks');
    assert.equal(init.redirect, 'error');
    return Response.json({
      jsonrpc: '2.0',
      id,
      result: { content: [{ type: 'text', text: JSON.stringify(task) }] },
    });
  });
  const run = () =>
    cloud.execute(
      'wait_task',
      { task_id: 'job', timeout_sec: 0 },
      'chat',
      'wait',
      new AbortController().signal,
    );
  const view = (ref) => cloud.view({ ref, session: 'chat' });
  return { store, calls, run, view };
}

test('reopening an expired completed card restores the matching work from history without any remote calls', async (t) => {
  let sweep;
  const interval = setInterval;
  t.mock.method(globalThis, 'setInterval', (fn, ms, ...args) => {
    if (ms === 15000) sweep = fn;
    return interval(fn, ms, ...args);
  });
  const { run, calls, view, store } = create(t);
  const result = await run();
  const saved = receiptFor(result);
  assert.ok(saved);
  // Simulate an older index. This turn already carries its original work in DSH.
  delete store.peek().activity[0].receipt;
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 80 * 60000);
  sweep();
  const restored = await view(result.task_ref);
  assert.equal(restored.historyOnly, true);
  assert.equal(restored.works, undefined);
  assert.equal(
    restored.updated,
    store.peek().activity.find((entry) => entry.ref === result.task_ref).updated,
  );
  const merged = withReceipt(restored, saved);
  assert.deepEqual(merged.works, result.works);
  assert.equal(merged.web_url, task.web_url);
  assert.deepEqual(Object.keys(merged.buttons), ['refresh']);
  assert.equal(calls.length, 1);
  assert.ok(!JSON.stringify(store.peek().activity).includes(work.url));
  for (const change of [
    { base_url: 'https://other.invalid' },
    { task_id: 'other' },
    { round_id: 'other' },
    { task_ref: 'elsewhere' },
    { fixed: true },
    { status: 'running' },
    { works: [] },
    { result_kind: 'empty' },
    { result_kind: 'text' },
    { result_kind: 'unavailable' },
    { code: 'noHistoryAccess' },
    { works_unavailable: true },
    { historyOnly: false },
  ]) {
    const next = { ...restored, ...change };
    assert.equal(withReceipt(next, saved), next);
  }
});

test('historical tool blocks identify only the original matching cloud call', () => {
  const view = { kind: 'cloud', schemaVersion: 2, tool: 'wait_task', base_url: site, task_ref: 'item' };
  const message = (extra = {}) => ({ content: [{ type: 'text', text: 'ok\n[dongleya-card]' + JSON.stringify({ ...view, ...extra }) }] });
  assert.deepEqual(cloudResult(message(), 'wait_task'), view);
  assert.equal(cloudResult(message(), 'create_task'), undefined);
  assert.equal(cloudResult({ ...message(), isError: true }), undefined);
  for (const invalid of [{ base_url: 'https://invalid.test/path' }, { task_ref: '' }, { tool: 'unknown' }])
    assert.equal(cloudResult(message(invalid)), undefined);
});

test('history does not adopt foreign links, malformed works, actions or caller text', () => {
  const raw = {
    ...task,
    tool: 'wait_task',
    base_url: site,
    task_ref: 'ref',
    web_url: 'https://other.invalid',
    works: [{ ...work, url: 'https://other.invalid' }],
    buttons: { stop: 'test' },
    prompt: 'test',
  };
  const saved = receiptFor(raw);
  assert.equal(saved.web_url, undefined);
  assert.equal(saved.works[0].url, undefined);
  assert.ok(!('buttons' in saved || 'prompt' in saved));
  for (const change of [
    { status: 'running' },
    { round_id: undefined },
    { works: [{}] },
    { tool: 'list_works' },
  ])
    assert.equal(receiptFor({ ...raw, ...change }), undefined);
});

test('only matching completed turns share a work slot and never share action references', () => {
  const old = { ...task, base_url: site, task_ref: 'old', answerHistory: [[{ title: 'Format', values: ['HTML'] }]] };
  const query = { ...old, task_ref: 'new' };
  const slot = displaySlots('chat', old);
  assert.deepEqual(displaySlots('chat', query), slot);
  assert.equal(displaySlots('chat', { ...query, works: undefined }).card, slot.card);
  assert.notEqual(displaySlots('other', query).card, slot.card);
  assert.notEqual(displaySlots('other', query).answers, slot.answers);
  for (const delta of [{ base_url: 'https://other.invalid' }, { task_id: 'different' }]) {
    const other = displaySlots('chat', { ...query, ...delta });
    assert.notEqual(other.card, slot.card);
    assert.notEqual(other.answers, slot.answers);
  }
  assert.notEqual(displaySlots('chat', { ...query, round_id: 'next' }).card, slot.card);
  for (const delta of [{ status: 'running' }, { round_id: undefined }, { code: 'NOT_FOUND' }])
    assert.equal(displaySlots('chat', { ...query, ...delta }).card, 'new');
  assert.equal(displaySlots('chat', { ...old, answerHistory: undefined }).answers, undefined);
  assert.equal(old.task_ref, 'old');
  assert.equal(query.task_ref, 'new');
});

test('answer ownership prefers the original question, not the latest result round', async () => {
  const { answerSlot } = await modules('client/history');
  const first = { round: 'first', ref: 'a' };
  const second = { round: 'second', ref: 'b' };
  const slot = (origin, ref, round) => answerSlot('group', origin, ref, round, true);
  assert.notEqual(slot(first, 'a', 'first').key, slot(second, 'b', 'second').key);
  assert.equal(slot(first, 'a', 'first').key, slot(first, 'z').key);
  assert.ok(slot(first, 'a', 'first').priority > slot(first, 'z').priority);
  assert.ok(slot(first, 'later', 'first').priority > slot(first, 'z').priority);
  assert.equal(slot(second, 'a', 'first').priority, 0);
  assert.ok(slot(second, 'b', 'first').priority > 0);
});

test('view polling shares one timer per session and ref and releases the last subscription', async (t) => {
  const { scheduleView } = await modules('client/history');
  const timers = new Set();
  t.mock.method(globalThis, 'setTimeout', (cb, delay) => {
    assert.equal(delay, 1800);
    timers.add(cb);
    return cb;
  });
  t.mock.method(globalThis, 'clearTimeout', (cb) => timers.delete(cb));
  const seen = [];
  const tool = scheduleView('s', 'r', () => seen.push('tool'));
  const dock = scheduleView('s', 'r', () => seen.push('dock'));
  assert.equal(timers.size, 1);
  const other = scheduleView('other', 'r', () => seen.push('other'));
  const sibling = scheduleView('s', 'another', () => seen.push('sibling'));
  assert.equal(timers.size, 3);
  other();
  sibling();
  assert.equal(timers.size, 1);
  const [fire] = timers;
  timers.delete(fire);
  fire();
  assert.deepEqual(seen, ['tool', 'dock']);
  const current = scheduleView('s', 'r', () => seen.push('current'));
  tool();
  dock();
  assert.equal(timers.size, 1);
  current();
  assert.equal(timers.size, 0);
});

test('only live Dongleya waits appear in the input dock, including nested calls', () => {
  const wait = { name: 'dongleya_wait_task', phase: 'start', callId: 'a' };
  assert.deepEqual(
    activeWaits([
      wait,
      { ...wait, phase: 'end', callId: 'b' },
      { name: 'another', phase: 'start', subCalls: [wait, { ...wait, callId: 'c' }] },
    ]),
    ['a', 'c'],
  );
});

function lateResult(t) {
  const store = credentials({ authorization: stored() });
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  let service = new Creation(api, () => true);
  t.after(() => { service.dispose(); api.auth.dispose(); });
  const calls = [];
  let response = task;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, site + '/api/mcp/agent/creation-tasks');
    const { id, method, params } = JSON.parse(init.body);
    if (method === 'tools/list') return Response.json({ id, jsonrpc: '2.0',
      result: { tools: [{ name: 'create_task' }, { name: 'wait_task' }] } });
    calls.push(params);
    const data = params.name === 'create_task' ? { ...task, status: 'submitted', works: undefined }
      : typeof response === 'function' ? await response(id) : response;
    if (data instanceof Response) return data;
    if (data instanceof Error) throw data;
    return Response.json({ id, jsonrpc: '2.0', result: { content: [{ type: 'text', text: JSON.stringify(data) }] } });
  });
  const session = 'original';
  let ref;
  const view = (id = ref, recover = true, owner = session) => service.view({ session: owner, ref: id, recover });
  return {
    store, calls, view,
    respond(data) { response = data; },
    async refresh(id = ref, owner = session) {
      const card = await view(id, false, owner);
      await service.act({ session: owner, ref: id, action: 'refresh', revision: card.revision, nonce: card.buttons.refresh });
      return view(id, false, owner);
    },
    restart() { service.dispose(); service = new Creation(api, () => true); },
    elsewhere: () => service.view({ session: 'another', ref, recover: true }),
    async finish() {
      const first = await service.execute('create_task', { prompt: 'private brief' }, session, 'call', new AbortController().signal);
      ref = first.task_ref;
      assert.equal(receiptFor(first), undefined);
      const card = await view();
      await service.act({ session, ref, action: 'confirmCreate', revision: card.revision, nonce: card.buttons.confirmCreate });
      for (let n = 0; n < 100 && (await view()).busy; n++) await new Promise(r => setTimeout(r, 2));
      const done = await view();
      assert.equal(done.status, 'completed');
      return done;
    },
  };
}

test('a late work survives restart without replaying the task or storing prompts, links or actions', async t => {
  const h = lateResult(t);
  h.respond({ ...task, works: [{ ...work, cover_url: 'https://cdn.example.org/pic', task_id: 'job',
    available_actions: ['continue_task'] }, { ...work, id: 'w2', url: 'https://other.invalid', published: true }] });
  assert.equal((await h.finish()).works.length, 2);
  assert.doesNotMatch(JSON.stringify(h.store.peek().activity), /private brief|https:|continue_task|cover_url/);
  h.restart();
  await assert.rejects(h.elsewhere());
  const restored = await h.view();
  assert.equal(restored.historyOnly, true);
  assert.deepEqual(restored.works.map(w => [w.title, w.url, w.published]),
    [['Water', work.url, false], ['Water', undefined, true]]);
  assert.equal(restored.works[0].task_id, undefined);
  assert.equal(restored.notice, undefined);
  assert.deepEqual(h.calls.map(c => c.name), ['create_task', 'wait_task']);
  h.store.peek().authorization.connectionId = 'different';
  await assert.rejects(h.view());
});

for (const scenario of ['legacy', 'other round', 'offline', 'no permission', 'empty', 'text']) {
  test('reopen without a saved work · ' + scenario, async t => {
    const h = lateResult(t);
    if (scenario === 'empty' || scenario === 'text')
      h.respond({ ...task, works: [], text: scenario === 'text' ? 'private reply' : undefined });
    await h.finish();
    h.restart();
    const record = h.store.peek();
    const entry = record.activity[0];
    if (!['empty', 'text'].includes(scenario)) delete entry.receipt;
    if (scenario === 'other round') h.respond({ ...task, round_id: 'new' });
    if (scenario === 'offline') h.respond(new Error('offline'));
    if (scenario === 'no permission') record.authorization.optionalScopes = ['creation:write'];
    assert.doesNotMatch(JSON.stringify(record), /private reply/);
    const [a, b] = await Promise.all([h.view(), h.view()]);
    assert.equal(a.round_id, 'round');
    assert.equal(b.status, 'completed');
    if (scenario === 'legacy') {
      assert.equal(a.works?.[0].url, work.url);
      assert.equal(b.works?.[0].title, work.title);
      h.restart();
      assert.equal((await h.view()).works?.[0].title, work.title);
    } else {
      assert.ok(!a.works?.length);
      if (['empty', 'text'].includes(scenario)) assert.equal(a.result_kind, scenario);
      if (scenario === 'other round') assert.equal(a.code, 'CREATION_VERSION_CONFLICT');
      if (scenario === 'offline') assert.equal(a.code, 'NETWORK');
    }
    await h.view();
    const expected = ['empty', 'text', 'no permission'].includes(scenario) ? 2 : 3;
    assert.equal(h.calls.length, expected);
    if (expected === 3) assert.deepEqual(h.calls[2], { name: 'wait_task', arguments: { task_id: 'job', timeout_sec: 0 } });
  });
}

test('refreshing a completed history card never replaces it with a later edit', async t => {
  const h = lateResult(t);
  await h.finish();
  h.restart();
  const before = structuredClone(h.store.peek().activity);
  h.respond({ ...task, round_id: 'next', works: [{ ...work, title: 'Later edit' }] });
  const v = await h.refresh();
  assert.equal(v.code, 'CREATION_VERSION_CONFLICT');
  assert.equal(v.round_id, 'round');
  assert.equal(v.works[0].title, work.title);
  assert.deepEqual(h.store.peek().activity, before);
  h.restart();
  assert.equal((await h.view()).works[0].title, work.title);
  assert.equal(h.calls.length, 3);
});

test('a saved work is hidden if read access is lost before reopening', async t => {
  const h = lateResult(t);
  await h.finish();
  h.restart();
  h.store.peek().authorization.optionalScopes = ['creation:write'];
  const v = await h.view();
  assert.equal(v.code, 'noHistoryAccess');
  assert.equal(v.works, undefined);
  assert.equal(v.buttons.refresh, undefined);
  assert.equal(h.calls.length, 2);
});

for (const change of ['connection', 'scopes']) {
  test('history recovery discards late work after a change of ' + change, async t => {
    const h = lateResult(t);
    await h.finish();
    h.restart();
    const entry = h.store.peek().activity[0];
    delete entry.receipt;
    h.respond(() => {
      const auth = h.store.peek().authorization;
      if (change === 'connection') auth.connectionId = 'replacement';
      else auth.optionalScopes = ['creation:write'];
      return task;
    });
    if (change === 'connection') await assert.rejects(h.view());
    else {
      const v = await h.view();
      assert.equal(v.code, 'noHistoryAccess');
      assert.equal(v.works, undefined);
    }
    assert.equal(h.store.peek().activity[0].receipt, undefined);
    assert.equal(h.calls.length, 3);
  });
}

test('a malformed path in a saved summary cannot open an external or different work', async t => {
  const h = lateResult(t);
  await h.finish();
  for (const path of ['//other.invalid', '/creations/elsewhere/view', '/creations/work/view?next=other']) {
    h.restart();
    h.store.peek().activity[0].receipt.items[0].path = path;
    const v = await h.view();
    assert.equal(v.works[0].title, work.title);
    assert.equal(v.works[0].url, undefined);
  }
  assert.equal(h.calls.length, 2);
});

function historyError(code) {
  return id => code === 'NOT_FOUND'
    ? Response.json({ id, jsonrpc: '2.0', result: { isError: true,
      content: [{ type: 'text', text: JSON.stringify({ error_code: code }) }] } })
    : Response.json({ id, jsonrpc: '2.0', error: { code: -32000,
      data: { code, required_scope: 'creation:read' } } }, { status: 403 });
}

test('parallel history reads share a request but subsequent turns can recover from a network error', async t => {
  const h = lateResult(t);
  await h.finish();
  h.restart();
  const [row] = h.store.peek().activity;
  delete row.receipt;
  h.store.peek().activity.push({ ...row, ref: 'b' }, { ...row, ref: 'c' });
  const failed = deferred();
  h.respond(() => failed.promise);
  const both = Promise.all([h.view(), h.view('b')]);
  await new Promise(resolve => setImmediate(resolve));
  failed.resolve(new Error('offline'));
  for (const view of await both) assert.equal(view.code, 'NETWORK');
  assert.equal(h.calls.length, 3);
  h.respond(task);
  assert.equal((await h.view('c')).works?.[0].title, work.title);
  assert.equal(h.calls.length, 4);
});

for (const denial of ['NOT_FOUND', 'AGENT_TOKEN_CREATION_NOT_ALLOWED']) {
  test('history invalidation removes every matching receipt including old message fallback · ' + denial, async t => {
    const h = lateResult(t);
    await h.finish();
    h.restart();
    const [row] = h.store.peek().activity;
    h.store.peek().activity.push({ ...row, ref: 'b' }, { ...row, ref: 'c' }, { ...row, ref: 'd', round: 'another' });
    delete row.receipt;
    assert.equal((await h.view()).works[0].title, work.title);
    assert.equal((await h.view('b')).works[0].title, work.title);
    h.respond(historyError(denial));
    const code = denial === 'NOT_FOUND' ? denial : 'noHistoryAccess';
    const cleared = v => {
      assert.equal(v.code, code);
      assert.equal(v.buttons.refresh, undefined);
      const saved = receiptFor({ ...task, tool: 'wait_task', task_ref: v.task_ref, base_url: site });
      assert.ok(saved);
      const merged = withReceipt(v, saved);
      for (const field of ['works', 'web_url', 'result_kind', 'text']) assert.equal(merged[field], undefined, field);
    };
    cleared(await h.refresh());
    cleared(await h.view('b'));
    cleared(await h.view('c'));
    h.restart();
    cleared(await h.view());
    cleared(await h.view('b', false));
    assert.ok(h.store.peek().activity.every(a => !!a.receipt === (a.round === 'another')));
    assert.equal(h.calls.length, 4);
  });
}

for (const kind of ['text', 'empty']) {
  test('losing read access clears a historical result kind · ' + kind, async t => {
    const h = lateResult(t);
    h.respond({ ...task, works: [], text: kind === 'text' ? 'reply' : undefined });
    await h.finish();
    h.restart();
    assert.equal((await h.view()).result_kind, kind);
    if (kind === 'text') {
      assert.equal((await h.refresh()).text, 'reply');
      h.respond(historyError('NOT_FOUND'));
    } else h.store.peek().authorization.optionalScopes = [];
    const v = kind === 'text' ? await h.refresh() : await h.view();
    assert.equal(v.code, kind === 'text' ? 'NOT_FOUND' : 'noHistoryAccess');
    assert.equal(v.result_kind, undefined);
    assert.equal(v.text, undefined);
    assert.equal(v.buttons.refresh, undefined);
    assert.equal(h.store.peek().activity[0].receipt, undefined);
  });
}

test('a delayed automatic read cannot undo a manual NOT_FOUND on a sibling card', async t => {
  const h = lateResult(t);
  await h.finish();
  h.restart();
  const [row] = h.store.peek().activity;
  h.store.peek().activity.push({ ...row, ref: 'b' });
  delete row.receipt;
  const started = deferred();
  const finish = deferred();
  h.respond(async () => { started.resolve(); await finish.promise; return task; });
  const reading = h.view();
  await started.promise;
  h.respond(historyError('NOT_FOUND'));
  assert.equal((await h.refresh('b')).code, 'NOT_FOUND');
  finish.resolve();
  assert.equal((await reading).works, undefined);
  assert.ok(h.store.peek().activity.every(a => !a.receipt));
});

function overlap(t, session = 'original') {
  const h = lateResult(t);
  const started = deferred();
  const automatic = deferred();
  const manual = deferred();
  const refreshing = deferred();
  return {
    ...h, automatic, manual,
    async start() {
      await h.finish();
      h.restart();
      const [row] = h.store.peek().activity;
      delete row.receipt;
      h.store.peek().activity.push({ ...row, session, ref: 'second' });
      h.respond(() => { started.resolve(); return automatic.promise; });
      const first = h.view();
      await started.promise;
      h.respond(() => { refreshing.resolve(); return manual.promise; });
      const second = h.refresh('second', session);
      await refreshing.promise;
      return { first, second };
    },
  };
}

for (const session of ['original', 'another']) {
  for (const fast of ['manual', 'automatic']) {
    test('overlapping history views both adopt the manual result · ' + session + ' · ' + fast + ' first', async t => {
      const h = overlap(t, session);
      const { first, second } = await h.start();
      const fresh = { ...task, works: [{ ...work, title: 'Updated', cover_url: 'https://cdn.example.org/image' }] };
      if (fast === 'manual') {
        h.manual.resolve(fresh);
        await second;
        // A slow obsolete read must not keep the original view waiting.
        const arrived = await Promise.race([first, new Promise(resolve => setImmediate(resolve))]);
        h.automatic.resolve(task);
        assert.equal(arrived?.works?.[0].title, 'Updated');
      } else {
        h.automatic.resolve(task);
        await new Promise(resolve => setImmediate(resolve));
        h.manual.resolve(fresh);
      }
      const a = await first;
      const b = await second;
      assert.equal(a.works?.[0].title, 'Updated');
      assert.equal(a.works[0].cover_url, undefined);
      assert.equal(b.works?.[0].title, 'Updated');
      assert.notEqual(a.task_ref, b.task_ref);
      assert.notEqual(a.buttons.refresh, b.buttons.refresh);
      assert.equal((await h.view()).works?.[0].title, 'Updated');
      h.restart();
      assert.equal((await h.view()).works?.[0].title, 'Updated');
      assert.equal((await h.view('second', true, session)).works?.[0].title, 'Updated');
      assert.equal(h.calls.length, 4);
    });
  }
}

for (const reason of ['NETWORK', 'CREATION_VERSION_CONFLICT', 'noHistoryAccess']) {
  test('a superseded response cannot bypass a failed manual check · ' + reason, async t => {
    const h = overlap(t, 'another');
    const { first, second } = await h.start();
    h.automatic.resolve(task);
    await new Promise(resolve => setImmediate(resolve));
    if (reason === 'noHistoryAccess') h.store.peek().authorization.optionalScopes = [];
    h.manual.resolve(reason === 'NETWORK' ? new Error('offline') :
      reason === 'CREATION_VERSION_CONFLICT' ? { ...task, round_id: 'other' } : task);
    for (const v of await Promise.all([first, second])) {
      assert.equal(v.code, reason);
      assert.equal(v.works, undefined);
      assert.equal(!!v.buttons.refresh, reason !== 'noHistoryAccess');
    }
    assert.equal(h.calls.length, 4);
    assert.ok(h.store.peek().activity.every(row => !row.receipt));
    if (reason === 'NETWORK') {
      h.respond(task);
      assert.equal((await h.refresh()).works[0].title, work.title);
      assert.equal(h.calls.length, 5);
    }
  });
}

test('an automatic follower gets a text summary only and never inherits the other chat’s reply', async t => {
  const h = overlap(t, 'another');
  const { first, second } = await h.start();
  h.manual.resolve({ ...task, works: [], text: 'private body' });
  await second;
  h.automatic.resolve(task);
  assert.equal((await first).result_kind, 'text');
  assert.equal((await first).text, undefined);
  assert.equal((await second).text, 'private body');
  assert.doesNotMatch(JSON.stringify(h.store.peek().activity), /private body/);
  assert.equal(h.calls.length, 4);
});

test('several overlapping checks follow the newest manual result without starting a fallback request', async t => {
  const h = overlap(t);
  const { first, second } = await h.start();
  const [row] = h.store.peek().activity;
  h.store.peek().activity.push({ ...row, ref: 'third' });
  h.respond({ ...task, works: [{ ...work, title: 'Latest' }] });
  const third = await h.refresh('third');
  h.manual.resolve(new Error('obsolete request'));
  h.automatic.resolve(task);
  for (const v of [await first, await second, third]) {
    assert.equal(v.works?.[0].title, 'Latest');
    assert.equal(v.code, undefined);
  }
  assert.equal(h.calls.length, 5);
  assert.ok(h.store.peek().activity.every(r => r.receipt?.items[0].title === 'Latest'));
});

test('a connection change invalidates all participants in an overlapping recovery', async t => {
  const h = overlap(t, 'another');
  const { first, second } = await h.start();
  const results = Promise.allSettled([first, second]);
  h.store.peek().authorization.connectionId = 'replacement';
  h.manual.resolve(task);
  h.automatic.resolve(task);
  assert.deepEqual((await results).map(r => r.status), ['rejected', 'rejected']);
  assert.ok(h.store.peek().activity.every(r => !r.receipt));
  assert.equal(h.calls.length, 4);
});
