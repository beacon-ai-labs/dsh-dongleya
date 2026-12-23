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
    const events = [];
    runInNewContext(readFileSync('lib/client.js', 'utf8'), {
      URL,
      window: {
        __ModuleLoader__: {
          load({ factory }) {
            plugin = factory((name) => {
              assert.ok(['react', 'react/jsx-runtime'].includes(name));
              return {};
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
        register(item) {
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
