import test from 'node:test';
import assert from 'node:assert/strict';
import { modules, credentials, stored, site } from './cloud-fixtures.mjs';

const { Creation, DongleyaAuthorization, DongleyaApi, receiptFor, withReceipt, activeWaits, displaySlots } = await modules(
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
    { works_unavailable: true },
    { historyOnly: false },
  ]) {
    const next = { ...restored, ...change };
    assert.equal(withReceipt(next, saved), next);
  }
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
