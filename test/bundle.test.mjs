import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { runInNewContext } from 'node:vm';
import test from 'node:test';

function checkInputs(map) {
  assert.ok(!map.sourceRoot);
  assert.ok(map.sources.length > 0);
  assert.equal(map.sources.length, map.sourcesContent.length);
  for (const [i, name] of map.sources.entries()) {
    assert.ok(!isAbsolute(name));
    const file = resolve('lib', name);
    const allowed = /^(src|locale)\//;
    assert.match(relative('.', file).replaceAll('\\', '/'), allowed);
    assert.match(relative('.', realpathSync(file)).replaceAll('\\', '/'), allowed);
    assert.ok(map.sourcesContent[i] === readFileSync(file, 'utf8'), 'embedded file differs from source: ' + name);
  }
}
test('bundle source maps embed only matching plugin sources and locales', () => {
  for (const name of ['index', 'client']) {
    const map = JSON.parse(readFileSync('lib/' + name + '.js.map', 'utf8'));
    checkInputs(map);
    for (const path of ['../../outside.ts', '../src/../../../outside.ts', '/outside.ts']) {
      assert.throws(() => checkInputs({ ...map, sources: [path], sourcesContent: [''] }), assert.AssertionError);
    }
    assert.throws(
      () => checkInputs({ ...map, sourcesContent: map.sourcesContent.map((x) => x + '!') }),
      assert.AssertionError,
    );
  }
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(lock.packages[''].version, manifest.version);
  assert.equal(lock.version, manifest.version);
  for (const entry of Object.values(lock.packages)) {
    if (entry.resolved) assert.equal(new URL(entry.resolved).origin, 'https://registry.npmjs.org');
    assert.ok(!entry.link);
  }
});
for (const extended of [true, false])
  test('browser bundle registers tools with optional UI ' + extended, () => {
    let plugin;
    const rows = [];
    const views = new Map();
    const events = [];
    runInNewContext(readFileSync('lib/client.js', 'utf8'), {
      URL,
      window: {
        __ModuleLoader__: {
          load({ factory }) {
            plugin = factory((name) => {
              assert.ok(['react', 'react/jsx-runtime'].includes(name));
              return name === 'react' ? {} : { jsx: (type, props, key) => ({ type, props, key }) };
            });
          },
        },
      },
    });
    const ctx = {
      locale: { bind: () => (key) => key },
      configForms: { get: () => ({}) },
      effect() {},
      slots: {
        inject(name, fn) {
          fn();
        },
        register(item, render) {
          if (item.name === 'tool.call.toolview') views.set(item.key, render);
          rows.push(item);
        },
      },
      inject(deps, fn) {
        if (extended) fn(this);
      },
      sidebarRightTabs: { register: (config) => rows.push(config) },
      uiConversation: { events: { register: (def) => events.push(def) } },
    };
    plugin.apply(ctx);
    const tools = rows.filter((row) => row.name === 'tool.call.toolview').map((row) => row.key);
    for (const operation of [
      'create_task',
      'wait_task',
      'stop_task',
      'list_tasks',
      'list_works',
      'get_account',
      'login',
      'upload_work',
    ]) {
      assert.ok(tools.includes('dongleya_' + operation));
    }
    assert.equal(
      rows.some((item) => item.name === 'sidebar.right.pane.tab'),
      extended,
    );
    assert.equal(
      rows.some((item) => item.name === 'conversation.chat.turnTail'),
      extended,
    );
    assert.equal(rows.some((item) => item.name === 'conversation.input.dock'), extended);
    if (extended) {
      const [projection] = events;
      const event = (ref, extra = {}) => ({
        type: 'tool/result',
        data: {
          turn: 1,
          message: {
            content: [
              {
                type: 'text',
                text:
                  'ok\n[dongleya-card]' +
                  JSON.stringify({
                    kind: 'cloud',
                    schemaVersion: 2,
                    task_ref: ref,
                    base_url: 'https://example.invalid',
                    task_id: 'same',
                    tool: 'wait_task',
                    ...extra,
                  }),
              },
            ],
          },
        },
      });
      const toolView = views.get('dongleya_wait_task');
      const running = toolView({ sessionId: 'ab', callId: 'c', phase: 'running' });
      const done = toolView({ sessionId: 'ab', callId: 'c', phase: 'result', block: event('a').data.message });
      assert.equal(running.key, done.key);
      assert.equal(done.props.refId, 'a');
      assert.notEqual(done.key, toolView({ sessionId: 'a', callId: 'bc', phase: 'running' }).key);
      assert.equal(projection.match(event('a')).id, '1');
      const state = projection.start(null, { event: event('a') });
      const ask = projection.update({ state }, { event: event('q', { status: 'needs_input', round_id: 'q1' }) });
      assert.equal([...ask.values()][0].wasQuestion, true);
      assert.equal([...ask.values()][0].questionRound, 'q1');
      const next = projection.update({ state }, { event: event('b') });
      assert.deepEqual([...next.values()].map(({ ref }) => ref), ['b']);
      const base = 'https://example.invalid';
      const completed = event('b', {
        base_url: base,
        round_id: 'round',
        status: 'completed',
        works: [{ id: 'work', published: false, title: 'Water', type: 'playground', url: base + '/creations/work/view' }],
        buttons: { refresh: 'obsolete' },
      });
      const [item] = projection.update({ state: next }, { event: completed }).values();
      assert.equal(item.receipt.works[0].url, base + '/creations/work/view');
      assert.equal(item.receipt.buttons, undefined);
      assert.equal(projection.match({ type: 'tool/result', data: { message: { content: [] } } }), null);
    }
  });

test('dock ignores late results across account changes and keeps a single polling timer', async t => {
  const { deferred } = await import('./cloud-fixtures.mjs');
  const window = new EventTarget();
  const document = new EventTarget();
  const event = 'dongleya:account-changed';
  const pending = [];
  const timers = new Set();
  const published = [];
  const flush = () => new Promise(resolve => setImmediate(resolve));
  let notifications = 0;
  window.addEventListener(event, () => notifications++);
  let dock, plugin;
  // Run the registered input dock's effect with a controllable bridge and clock.
  const react = {
    useRef: current => ({ current }),
    useState: () => [undefined, value => published.push([...value.refs])],
    useSyncExternalStore: (_, snapshot) => snapshot(),
    useEffect(fn) { t.after(fn()); },
  };
  window.__ModuleLoader__ = { load({ factory }) {
    plugin = factory(name => name === 'react' ? react : { jsx: (type, props) => type(props) });
  } };
  runInNewContext(readFileSync('lib/client.js', 'utf8'), {
    URL, window, document, Event,
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    fetch() {
      const request = deferred();
      pending.push(revision => request.resolve(revision
        ? Response.json({ refs: [revision], accountRevision: revision })
        : new Response(null, { status: 503 })));
      return request.promise;
    },
  });
  plugin.apply({
    locale: { bind: () => key => key }, configForms: { get: () => ({}) }, effect() {},
    inject(deps, fn) { if (deps.includes('uiConversation')) fn(this); },
    uiConversation: { events: { register() {} } },
    slots: {
      inject(_, fn) { fn(); },
      register(item, render) { if (item.id === 'dongleya-progress') dock = render; },
    },
  });
  dock({ sessionId: 's', useChat: f => f({ legacy: { runningCalls: [] } }) });
  pending.shift()('first');
  await flush();
  const poll = () => document.dispatchEvent(new Event('visibilitychange'));
  poll();
  const old = pending.shift();
  window.dispatchEvent(new Event(event));
  assert.equal(pending.length, 1, 'the new account must not reuse the pending old request');
  pending.shift()('second');
  await flush();
  old('first');
  await flush();
  assert.deepEqual(published, [['first'], ['second']]);
  assert.equal(timers.size, 1);
  poll();
  pending.shift()('second');
  await flush();
  assert.equal(notifications, 1, 'the next poll must not clear the newly opened editor');
  poll();
  pending.shift()('third');
  await flush();
  assert.equal(notifications, 2, 'a later external account change still clears results');
  if (pending.length) pending.shift()('third');
  await flush();
  assert.equal(timers.size, 1);
  assert.deepEqual(published.at(-1), ['third']);

  // A failed old request cannot unlock or schedule over a pending replacement.
  poll();
  const staleFailure = pending.shift();
  window.dispatchEvent(new Event(event));
  staleFailure();
  await flush();
  assert.equal(timers.size, 0);
  poll();
  assert.equal(pending.length, 1);
  pending.shift()('fourth');
  await flush();
  assert.equal(notifications, 3);
  assert.deepEqual(published.at(-1), ['fourth']);
  assert.equal(timers.size, 1);
});
