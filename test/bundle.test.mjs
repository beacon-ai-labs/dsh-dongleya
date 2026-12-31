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

test('the packaged settings distinguish npm release checks from in-place updates in both languages', async () => {
  let plugin, settings, status;
  const actions = [];
  const react = {
    useCallback: fn => fn, useEffect() {}, useId: () => 'id',
    useSyncExternalStore: () => ({ status: 'loading' }),
    useState: initial => [initial === null ? status : initial, () => {}],
  };
  const jsx = (type, props) => typeof type === 'function' ? type(props) : { ...props, type };
  const window = { __ModuleLoader__: { load({ factory }) {
    plugin = factory(name => name === 'react' ? react : { jsx, jsxs: jsx });
  } } };
  runInNewContext(readFileSync('lib/client.js', 'utf8'), {
    URL, window,
    async fetch(url, options) {
      actions.push([url, JSON.parse(options.body)]);
      return Response.json(status);
    },
  });
  plugin.apply({
    locale: { bind: () => key => key }, configForms: { get: () => ({}) }, effect() {}, inject() {},
    slots: {
      inject(_, fn) { fn(); },
      register(item, render) { if (item.name === 'plugins.bundle.config') settings = render; },
    },
  });
  for (const lang of ['zh', 'en']) {
    const { messages } = JSON.parse(readFileSync('locale/' + lang + '.json', 'utf8'));
    const t = (key, params) => messages[key].replace(/\{version\}/g, () => params.version);
    for (const [source, label, hint, state = 'available', reason] of [
      ['git', 'updateSourceGit', 'updateGitHelp'],
      ['archive', 'updateSourceArchive', 'updateArchiveHelp'],
      ['local', 'updateSourceLocal', 'updateLocalHelp'],
      ['unknown', 'updateSourceUnknown', 'updateUnknownHelp'],
      ['npm', 'updateSourceNpm', 'updateReadOnly', 'available', 'readonly_install'],
      ['unknown', 'updateSourceManaged', 'updateReadOnly', 'available', 'readonly_install'],
      ['npm', 'updateSourceNpm', 'updateNpmHelp', 'available', 'update_unavailable'],
      [undefined, 'updateSourceUnknown', 'updateUnknownHelp'],
      ['git', 'updateSourceGit', 'updateGitHelp', 'up_to_date'],
      ['git', 'updateSourceGit', 'updateGitHelp', 'error'],
      ['git', 'updateSourceGit', '', 'up_to_date'],
      ['git', 'updateSourceGit', '', 'restart_required'],
      ['git', 'updateSourceGit', ''],
      ['npm', 'updateSourceNpm', '', 'up_to_date'],
      ['npm', 'updateSourceNpm', '', 'restart_required'],
      ['npm', 'updateSourceNpm', ''],
    ]) {
      const writable = !hint;
      status = {
        installSource: source, installedVersion: '0.2.3', availableVersion: '0.2.4',
        state, hasUpdate: state !== 'up_to_date', canSelfUpdate: writable || source === undefined,
        autoUpdate: true, unsupportedReason: reason,
        restartVersion: state === 'restart_required' ? '0.2.5' : undefined,
      };
      const elements = [];
      function visit(node) {
        if (Array.isArray(node)) return node.map(visit).join('');
        if (typeof node === 'string') return node;
        if (!node?.type) return '';
        elements.push(node);
        return visit(node.children);
      }
      const copy = visit(settings({ t }));
      assert.ok(copy.includes(messages[label]));
      if (hint) assert.ok(copy.includes(messages[hint]));
      if (state === 'error') {
        assert.ok(copy.includes(messages.updateFailed));
        assert.ok(!copy.includes('0.2.4'));
      } else if (state === 'restart_required') {
        assert.ok(copy.includes(t('updateRestartRequired', { version: '0.2.5' })));
      } else if (writable && state === 'up_to_date') {
        assert.ok(copy.includes(messages.updateUpToDate));
      } else {
        assert.ok(copy.includes(t(writable ? 'updateAvailable' : 'updateNpmLatest', { version: '0.2.4' })));
      }
      assert.equal(elements.some(node => node.type === 'input'), writable && source === 'npm');
      const buttons = elements.filter(node => node.type === 'button');
      assert.equal(buttons.length, 1);
      const install = writable && state === 'available';
      assert.equal(copy.includes(messages.updateGitReturnHint), install && source === 'git');
      assert.equal(buttons[0].children, messages[install ? 'updateNowBtn' : writable ? 'updateCheckBtn' : 'updateCheckNpmBtn']);
      assert.equal(buttons[0].disabled, state === 'restart_required');
      if (!buttons[0].disabled) {
        await buttons[0].onClick();
        assert.deepEqual(actions.pop(), ['/api/dongleya/updates', {
          action: install ? 'update' : 'check',
          ...(install && source === 'git' ? { gitVersion: '0.2.4' } : {}),
        }]);
      }
    }
  }
});

async function updatePanel(t, initial, language = 'zh') {
  const { createRequire } = await import('node:module');
  const { act, create } = await import('react-test-renderer');
  const window = new EventTarget();
  const timers = new Map();
  let plugin, settings, view, current = initial;
  const calls = [];
  const messages = JSON.parse(readFileSync('locale/' + language + '.json', 'utf8')).messages;
  window.__ModuleLoader__ = { load({ factory }) { plugin = factory(createRequire(import.meta.url)); } };
  runInNewContext(readFileSync('lib/client.js', 'utf8'), {
    window, URL, AbortController, AbortSignal,
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    async fetch(url, options) {
      if (url !== '/api/dongleya/updates') return Response.json({});
      calls.push(options?.method ?? 'GET');
      if (!current) throw new Error('offline');
      return Response.json(current);
    },
  });
  const snapshot = { status: 'loading' };
  plugin.apply({
    locale: { bind: () => key => key }, configForms: { get: () => ({
      subscribe: () => () => {}, getSnapshot: () => snapshot,
    }) }, effect() {}, inject() {},
    slots: {
      inject(name, fn) { if (name === 'plugins.bundle.config') fn(); },
      register(item, render) { if (item.name === 'plugins.bundle.config') settings = render; },
    },
  });
  await act(async () => { view = create(settings({ t: key => messages[key] })); });
  t.after(() => act(() => view.unmount()));
  return {
    calls, timers, messages,
    button: () => view.root.findByType('button').props,
    toggle: () => view.root.findByType('input').props,
    text: () => JSON.stringify(view.toJSON()),
    focus: next => act(async () => { current = next; window.dispatchEvent(new Event('focus')); }),
    async tick(next) {
      current = next;
      assert.equal(timers.size, 1);
      const fn = timers.keys().next().value;
      timers.delete(fn);
      await act(async () => { await fn(); });
    },
  };
}

test('an update in another tab disables actions, recovers on completion and stops polling', async t => {
  const status = { installSource: 'npm', canSelfUpdate: true, state: 'checking' };
  const ui = await updatePanel(t, status);
  assert.equal(ui.button().disabled, true);
  assert.equal(ui.toggle().disabled, true);
  await ui.tick({ ...status, state: 'updating', hasUpdate: true });
  assert.equal(ui.button().disabled, true);
  await ui.tick({ ...status, state: 'up_to_date' });
  assert.equal(ui.button().disabled, false);
  assert.equal(ui.toggle().disabled, false);
  assert.equal(ui.timers.size, 0);
  await ui.focus(status);
  assert.equal(ui.button().disabled, true);
  await ui.tick(null);
  assert.equal(ui.button().disabled, false);
  assert.equal(ui.timers.size, 0);
  assert.deepEqual(ui.calls, Array(5).fill('GET'));
});

test('update failures offer localized recovery steps without rendering the raw message', async t => {
  for (const lang of ['zh', 'en']) {
    for (const [errorCode, key] of [['timeout', 'updateTimeout'], ['recheck', 'updateRecheck'], ['install', 'updateInstallFailed']]) {
      const ui = await updatePanel(t, { installSource: 'git', canSelfUpdate: true, state: 'error', errorCode, errorMessage: 'private diagnostic' }, lang);
      assert.ok(ui.messages[key] && ui.text().includes(ui.messages[key]), key);
      assert.ok(!ui.text().includes('private diagnostic'));
      assert.equal(ui.button().disabled, false);
    }
  }
});
