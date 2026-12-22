import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { site, modules, credentials, stored } from './cloud-fixtures.mjs';

const {
  Creation,
  DongleyaApi,
  DongleyaAuthorization,
  parameters,
  answers,
  result,
  page,
  cover,
  safeCode,
  toolScopes,
} = await modules('creation', 'api', 'auth', 'cloud', 'scopes');
const task = { task_id: 't1', round_id: 'r1', status: 'running', web_url: site + '/chat/t1' };
const question = {
  ask_id: 'a',
  id: 'q',
  header: 'Header',
  question: 'Choose',
  multi_select: true,
  options: [
    { id: 'o1', label: 'Same' },
    { id: 'o2', label: 'Same', needs_text: false, input: { required: false, max_length: 3 } },
    { id: 'o3', label: 'Other', input: { label: 'Required' } },
  ],
};
const needs = { ...task, status: 'needs_input', questions: [question] };
const answer = [{ ask_id: 'a', question_id: 'q', option_ids: ['o1', 'o2'], text: 'ok' }];
const prompt = '  Use my exact words.  ';
const rpcError = (status, code, extra = {}) => ({
  status,
  error: { code: -32000, message: 'sensitive', data: { code, ...extra } },
});
const toolError = (error_code) => ({ isError: true, error_code });

function setup(t, respond, oauth = false) {
  const auth = stored();
  const store = credentials({ authorization: auth });
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () =>
    oauth ? undefined : auth.accessToken,
  );
  let current = true;
  const cloud = new Creation(api, () => current);
  const calls = [];
  t.after(() => {
    cloud.dispose();
    api.auth.dispose();
  });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, site + '/api/mcp/agent/creation-tasks');
    assert.equal(init.redirect, 'error');
    assert.equal(init.cache, 'no-store');
    assert.equal(init.headers['X-Agent-Token'], auth.accessToken);
    const { id, method, params } = JSON.parse(init.body);
    const base = { id, jsonrpc: '2.0' };
    if (method === 'tools/list')
      return Response.json({ ...base, result: { tools: Object.keys(toolScopes).map((name) => ({ name })) } });
    calls.push(params);
    const data = await respond(params.name, params.arguments, init.signal);
    if (data.error) return Response.json({ ...base, error: data.error }, { status: data.status });
    if (data.wrong) return Response.json({ ...base, id: 'wrong' });
    return Response.json({
      ...base,
      result: { isError: !!data.isError, content: [{ type: 'text', text: JSON.stringify(data) }] },
    });
  });
  const execute = (
    tool,
    args,
    call = 'call',
    session = 's',
    signal = new AbortController().signal,
    blocking = false,
  ) => cloud.execute(tool, args, session, call, signal, blocking);
  const view = (call = 'call') => cloud.view({ session: 's', call });
  const act = (v, action, extra = {}) =>
    cloud.act({ session: 's', ref: v.task_ref, revision: v.revision, nonce: v.buttons[action], action, ...extra });
  return {
    execute,
    view,
    act,
    cloud,
    store,
    calls,
    leave() {
      current = false;
    },
  };
}

test('reject unexpected arguments, invalid IDs, unsafe pages, malformed answers and mixed batches', () => {
  const args = { prompt };
  assert.equal(parameters('create_task', args).prompt, prompt);
  for (const extra of [
    { confirmed: true },
    { answers: [] },
    { content_mode: 'unknown' },
    { task_id: '../t' },
    { prompt: ' ' },
    { retry_ref: 'ref' },
    { prompt: 'x'.repeat(20001) },
  ])
    assert.throws(() => parameters('create_task', { ...args, ...extra }));
  for (const timeout_sec of [-1, 56, 0.1, null])
    assert.throws(() => parameters('wait_task', { task_id: 't', timeout_sec }));
  for (const bad of [{ limit: 21 }, { cursor: '1.1' }, { query: 'a'.repeat(101) }])
    assert.throws(() => parameters('list_works', bad));
  assert.equal(page(task.web_url, site, 't1', 'chat'), task.web_url);
  for (const url of [
    'javascript:alert(1)',
    'https://other.invalid/chat/t1',
    task.web_url + '?token=x',
    task.web_url + '#x',
    site + '/chat/t2',
  ])
    assert.equal(page(url, site, 't1', 'chat'), undefined);
  for (const url of ['http://example.com', 'https://127.0.0.1', 'https://name@host.com', 'https://cdn.test/?code=x'])
    assert.equal(cover(url), undefined);
  const qs = result('wait_task', { task_id: 't1' }, needs, site).questions;
  assert.deepEqual(answers(qs, answer), answer);
  assert.doesNotThrow(() => answers(qs, [{ ...answer[0], text: undefined }]));
  for (const bad of [
    { option_ids: ['o1', 'o1'] },
    { option_ids: ['o2', 'o3'] },
    { option_ids: ['o3'], text: '' },
    { text: 'long' },
    { ask_id: 'x' },
    { option_ids: ['missing'] },
  ])
    assert.throws(() => answers(qs, [{ ...answer[0], ...bad }]));
  for (const q of [question, { ...question, id: 'q2', ask_id: 'b' }])
    assert.throws(() => result('wait_task', { task_id: 't1' }, { ...needs, questions: [question, q] }, site));
});

test('blocking confirmation, rejection of replay, cross-session, arbitrary parameters and termination', async (t) => {
  const { execute, view, act, calls, cloud, store } = setup(t, () => task, true);
  const p = execute('create_task', { prompt }, 'call', 's', undefined, true);
  await sleep(5);
  const v = await view();
  assert.equal(v.status, 'pending_confirmation');
  assert.equal(v.prompt, prompt);
  await assert.rejects(cloud.view({ session: 'elsewhere', ref: v.task_ref }));
  await assert.rejects(act(v, 'confirmCreate', { prompt: 'changed' }));
  await assert.rejects(act(v, 'confirmCreate', { action: 'stop' }));
  assert.equal(calls.length, 0);
  const clicks = await Promise.allSettled([act(v, 'confirmCreate'), act(v, 'confirmCreate')]);
  assert.equal(clicks.filter((r) => r.status === 'fulfilled').length, 1);
  const accepted = await p;
  assert.equal(accepted.next_action, 'wait');
  assert.equal(JSON.stringify(accepted).includes(prompt), false);
  assert.equal(JSON.stringify(store.peek().activity).includes(prompt), false);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].arguments.prompt, prompt);
  assert.deepEqual(Object.keys(calls[0].arguments), ['prompt', 'idempotency_key']);
  const controller = new AbortController();
  const cancel = execute('create_task', { prompt }, 'second', 's', controller.signal, true);
  await sleep(5);
  controller.abort();
  assert.equal((await cancel).status, 'cancelled');
  assert.equal(calls.length, 1);
});

test('the confirmation, submission and explicit retry share the same creative brief', async (t) => {
  const { execute, view, act, calls } = setup(t, () => ({ wrong: true }));
  const brief = '做一个分数课件，标题写「用懂了鸭」。\n保留两道题，不要配音。';
  await execute('create_task', { prompt: '帮我用懂了鸭' + brief });
  const v = await view();
  assert.equal(v.prompt, brief);
  assert.equal(calls.length, 0);
  await act(v, 'confirmCreate');
  assert.equal(calls[0].arguments.prompt, brief);
  await act(await view(), 'retrySame');
  assert.deepEqual(calls[1].arguments, calls[0].arguments);
});

test('only clear tool directions at the start are omitted, including for revisions', () => {
  const brief = (prompt) => parameters('create_task', { prompt, task_id: 't1' }).prompt;
  assert.equal(brief('请用懂了鸭云端，生成一个动画'), '生成一个动画');
  assert.equal(brief('用懂了鸭云端把背景改为夜晚'), '把背景改为夜晚');
  assert.equal(brief('请用懂了鸭云端：\n制作一张卡片'), '制作一张卡片');
  assert.equal(brief('请用懂了鸭云端，为三年级制作课件'), '为三年级制作课件');
  assert.equal(brief('用懂了鸭云端生成 3 张卡片'), '生成 3 张卡片');
  assert.equal(brief('Please use Dongleya Cloud to create a lesson.'), 'create a lesson.');
  for (const original of [
    '用懂了鸭做主角，讲一个故事', '用懂了鸭的形象做海报', '用懂了鸭云端',
    '原样展示“请用懂了鸭云端制作海报”', '不要用懂了鸭生成图片',
    '用懂了鸭生成的图片做封面', '用懂了鸭设计好的模板做三张卡片',
    '请用懂了鸭云端做标题', '用懂了鸭做一个例子说明品牌定位', '  Keep this text.  ',
  ]) assert.equal(brief(original), original);
});

test('nonblocking user confirmation, stale site cannot send', async (t) => {
  const { execute, view, act, calls, leave } = setup(t, () => task);
  assert.equal((await execute('create_task', { prompt })).status, 'pending_confirmation');
  const v = await view();
  leave();
  await assert.rejects(act(v, 'confirmCreate'));
  assert.equal(calls.length, 0);
});

test('unconfirmed write never automatically retried, explicit retry preserves key and body', async (t) => {
  const { execute, view, act, calls } = setup(t, () => ({ wrong: true }));
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  const v = await view();
  assert.equal(v.status, 'outcome_unknown');
  assert.equal(calls.length, 1);
  await act(v, 'retrySame');
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
});

test('answer rechecks question, posts once and resumes with the new round', async (t) => {
  let submitted = false;
  const { execute, view, act, calls, store } = setup(
    t,
    (tool) => {
      if (tool === 'create_task') {
        submitted = true;
        return { ...task, round_id: 'r2' };
      }
      return submitted ? { ...task, round_id: 'r2', status: 'completed', works: [] } : needs;
    },
    true,
  );
  const first = await execute('wait_task', { task_id: 't1' });
  assert.equal(first.questions, undefined);
  const v = await view();
  await act(v, 'answer', { answers: answer });
  await sleep(5);
  assert.deepEqual(
    calls.map((c) => c.name),
    ['wait_task', 'wait_task', 'create_task', 'wait_task'],
  );
  assert.equal(calls[1].arguments.timeout_sec, 0);
  const { idempotency_key, ...args } = calls[2].arguments;
  assert.ok(idempotency_key);
  assert.deepEqual(args, { task_id: 't1', answers: answer });
  assert.deepEqual((await view()).answerHistory, [[{ title: 'Header', values: ['Same', 'Same', 'ok'] }]]);
  assert.deepEqual((await view()).answerOrigins, [{ round: 'r1', ref: v.task_ref }]);
  assert.equal((await view()).status, 'completed');
  await assert.rejects(act(v, 'answer', { answers: answer }));
  assert.equal(JSON.stringify(store.peek().activity).includes('option_ids'), false);
});
test('a changed question is never answered', async (t) => {
  let count = 0;
  const { execute, view, act, calls } = setup(t, () =>
    ++count === 1 ? needs : { ...needs, questions: [{ ...question, question: 'Changed' }] },
  );
  await execute('wait_task', { task_id: 't1' });
  await act(await view(), 'answer', { answers: answer });
  assert.equal((await view()).code, 'QUESTION_CHANGED');
  assert.equal((await view()).answerHistory, undefined);
  assert.equal(calls.filter((c) => c.name === 'create_task').length, 0);
});
test('long waits are bounded, short wait never loops on running', async (t) => {
  const { execute, calls } = setup(t, () => task);
  const v = await execute('wait_task', { task_id: 't1', timeout_sec: 55 });
  assert.equal(v.paused, true);
  assert.equal(calls.length, 5);
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  assert.equal(calls.length, 6);
  assert.ok(calls.every((c) => c.name === 'wait_task'));
});
test('shared wait, two slots, cancellation of one subscriber and no remote stop', async (t) => {
  const { execute, calls } = setup(
    t,
    (_, args, signal) =>
      new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error()))),
  );
  const controllers = [0, 1, 2].map(() => new AbortController());
  const jobs = controllers.map((c, i) =>
    execute('wait_task', { task_id: i === 2 ? 't2' : 't1' }, 'c' + i, 's' + i, c.signal),
  );
  await sleep(10);
  assert.equal(calls.length, 2);
  const third = await execute('wait_task', { task_id: 't3' });
  assert.equal(third.code, 'BUSY');
  for (const c of controllers) c.abort();
  await Promise.all(jobs);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.name === 'wait_task'));
});
for (const error of ['CREATION_STOP_UNCONFIRMED', 'CREATION_VERSION_CONFLICT']) {
  test('stop ' + error + ' checks once without chasing the new round', async (t) => {
    const { execute, calls } = setup(t, (tool) =>
      tool === 'stop_task'
        ? rpcError(error.endsWith('CONFLICT') ? 409 : 503, error)
        : { ...task, round_id: 'r2', status: 'completed' },
    );
    const v = await execute('stop_task', { task_id: 't1', round_id: 'r1' });
    assert.equal(v.status, 'completed');
    assert.deepEqual(
      calls.map((c) => c.name),
      ['stop_task', 'wait_task'],
    );
    assert.deepEqual(calls[0].arguments, { task_id: 't1', round_id: 'r1' });
    assert.equal(calls[1].arguments.timeout_sec, 0);
  });
}
for (const [status, scope, expected] of [
  [403, 'credits:read', true],
  [403, 'works:read', false],
  [503, 'credits:read', false],
  [200, 'credits:read', false],
]) {
  test('scope binding ' + status + ' ' + scope, async (t) => {
    const { execute } = setup(
      t,
      () => rpcError(status, 'AGENT_TOKEN_CREATION_NOT_ALLOWED', { required_scope: scope }),
      true,
    );
    const v = await execute('get_account', {});
    assert.equal(v.status === 'scope_required', expected);
    assert.equal(JSON.stringify(v).includes('sensitive'), false);
    assert.equal(v.credits, undefined);
  });
}
test('inner errors never trigger rotation, 401 clears only rejected credentials', async (t) => {
  let count = 0;
  const { execute, store } = setup(
    t,
    () => (++count === 1 ? toolError('AGENT_TOKEN_CREATION_NOT_ALLOWED') : rpcError(401, 'UNAUTHORIZED')),
    true,
  );
  assert.equal((await execute('get_account', {})).status, 'error');
  assert.equal((await execute('get_account', {})).status, 'login_required');
  assert.equal(store.peek().authorization, undefined);
});

test('cancel before first progress keeps the accepted round resumable, no remote stop', async (t) => {
  const { execute, view, act, calls } = setup(t, (tool, args, signal) =>
    tool === 'create_task'
      ? task
      : new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error()))),
  );
  const create = execute('create_task', { prompt }, 'create', 's', undefined, true);
  await sleep(5);
  await act(await view('create'), 'confirmCreate');
  const accepted = await create;
  const job = execute('wait_task', { task_id: 't1', task_ref: accepted.task_ref });
  await sleep(5);
  await act(await view(), 'cancelWait');
  const paused = await job;
  assert.equal(paused.status, 'running');
  assert.equal(paused.paused, true);
  assert.ok((await view()).buttons.resume);
  assert.deepEqual(
    calls.map((c) => c.name),
    ['create_task', 'wait_task'],
  );
});

test('a completed work supersedes generated links in the live card and tool result', async (t) => {
  const work = { id: 'w', type: 'html', title: 'Example', published: false, url: site + '/creations/w/view' };
  const { execute, view } = setup(t, () => ({
    ...task, status: 'completed', works: [work], text: site + '/draft/other',
  }));
  const result = await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  for (const v of [await view(), result]) {
    assert.equal(v.works[0].url, work.url);
    assert.equal(v.text, undefined);
  }
});

test('task notes stay in the live card, including question context and text-only results', async (t) => {
  let snapshot;
  const { execute, view } = setup(t, () => snapshot);
  for (const state of [task, needs, { ...task, status: 'completed', works: [] }]) {
    snapshot = { ...state, text: 'Read this note', progress: [{ name: 'Step', status: 'completed' }] };
    const v = await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, state.status);
    assert.equal(v.status, state.status);
    assert.equal(v.text, undefined);
    assert.equal(v.progress, undefined);
    const card = await view(state.status);
    assert.equal(card.text, snapshot.text);
    assert.deepEqual(card.progress, snapshot.progress);
    if (state === needs) assert.equal(card.questions[0].id, question.id);
  }
});

test('restart restores only an authenticated reference and requires an explicit short check', async (t) => {
  const { cloud, store, execute, calls } = setup(t, () => task, true);
  const previous = await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  cloud.dispose();
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const restarted = new Creation(api, () => true);
  t.after(() => restarted.dispose());
  const ref = previous.task_ref;
  const v = await restarted.view({ session: 's', ref });
  assert.deepEqual(Object.keys(v.buttons), ['refresh']);
  assert.equal(calls.length, 1);
  await restarted.act({ session: 's', ref, revision: v.revision, action: 'refresh', nonce: v.buttons.refresh });
  await sleep(5);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].arguments.timeout_sec, 0);
});

test('no write on dismiss or before confirmation and no reuse for a fresh request', async (t) => {
  const { execute, view, act, calls } = setup(t, () => ({ ...task, status: 'completed' }));
  for (const call of ['a', 'b', 'c']) {
    const v = await execute('create_task', { prompt }, call);
    assert.equal(v.status, 'pending_confirmation');
    const card = await view(call);
    await act(card, call === 'a' ? 'dismiss' : 'confirmCreate');
    await assert.rejects(act(card, 'confirmCreate'));
  }
  assert.equal(calls.length, 2);
  assert.notEqual(calls[0].arguments.idempotency_key, calls[1].arguments.idempotency_key);
});

test('rate limit retries a read, distinguishes zero credits and does not infer balance from failure', async (t) => {
  let count = 0;
  const { execute, calls } = setup(t, () => {
    if (++count === 1) return { ...toolError('RATE_LIMIT_EXCEEDED'), retry_after_sec: 0 };
    if (count === 2) return { nickname: 'User', credits: 0 };
    return rpcError(503, 'SERVICE_UNAVAILABLE');
  });
  assert.equal((await execute('get_account', {})).credits, 0);
  const unavailable = await execute('get_account', {});
  assert.equal(unavailable.credits, undefined);
  assert.equal(unavailable.code, 'SERVICE_UNAVAILABLE');
  assert.equal(calls.length, 3);
});

test('stop rejected for previously completed round and job cannot be rebound to another task', async (t) => {
  const { execute, calls } = setup(t, () => ({ ...task, status: 'completed' }));
  const done = await execute('wait_task', { task_id: 't1' });
  const stop = await execute('stop_task', { task_id: 't1', round_id: 'r1', task_ref: done.task_ref });
  assert.equal(stop.code, 'CREATION_VERSION_CONFLICT');
  const wrong = await execute('wait_task', { task_id: 't2', task_ref: done.task_ref });
  assert.equal(wrong.status, 'error');
  assert.equal(calls.length, 1);
});

test('cloud result list deduplicates works and never accepts untrusted pages', () => {
  const work = { id: 'work', type: 'html', title: 'Test', url: site + '/creations/work/view', published: false };
  const data = result('list_works', {}, { works: [work, work, { ...work, id: 'other' }], next_cursor: '2' }, site);
  assert.equal(data.works.length, 2);
  assert.equal(data.works[0].url, work.url);
  assert.equal(data.works[1].url, undefined);
  assert.equal(data.next_cursor, '2');
  for (const status of ['stopped', 'failed', 'insufficient_credits', 'completed', 'running'])
    assert.equal(result('wait_task', { task_id: 't1' }, { ...task, status }, site).status, status);
});

test('draft upload keeps its original grant and never calls creation MCP', async (t) => {
  const first = stored(),
    second = stored();
  const store = credentials({ authorization: first });
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const base = site + '/api/agent/content-assets/';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push(url);
    assert.equal(init.redirect, 'error');
    if (url === base + 'uploads/asset') {
      assert.equal(init.headers['X-Agent-Token'], undefined);
      await store.modifyRecord('', async () => ({ kind: 'grant', payload: { authorization: second } }));
      return Response.json({ success: true });
    }
    assert.equal(init.headers['X-Agent-Token'], first.accessToken);
    const data = url.endsWith('uploads')
      ? { uploadId: 'asset', uploadToken: stored().accessToken, uploadUrl: base + 'uploads/asset', maxBytes: 500 }
      : {
          id: 'result',
          version: 1,
          title: 'Test',
          outcome: 'created',
          previewUrl: site + '/creations/result/preview',
        };
    return Response.json({ success: true, data });
  });
  assert.equal((await api.uploadHtmlWork({ html: '<html></html>', fileName: 'index.html' })).outcome, 'created');
  assert.deepEqual(calls, [base + 'uploads', base + 'uploads/asset', base + 'imports']);
});

test('empty account nickname preserves the real balance without relaxing other fields', async (t) => {
  const { execute } = setup(t, () => ({ nickname: '', credits: 0 }));
  const account = await execute('get_account', {});
  assert.equal(account.status, 'account');
  assert.equal(account.nickname, '');
  assert.equal(account.credits, 0);
  for (const nickname of [null, undefined, 123, 'a'.repeat(513)]) {
    assert.throws(() => result('get_account', {}, { nickname, credits: 0 }, site));
  }
  assert.throws(() => result('get_account', {}, { nickname: '', credits: null }, site));
});

const noRound = { ...needs, round_id: undefined };
test('only wait results allow an omitted round, invalid round values still fail', () => {
  for (const status of ['failed', 'stopped', 'completed', 'running', 'insufficient_credits', 'needs_input']) {
    const data = { ...noRound, status };
    const snapshot = result('wait_task', { task_id: 't1' }, data, site);
    assert.equal(snapshot.round_id, undefined);
    assert.equal(snapshot.status, status);
    assert.throws(() => result('create_task', {}, data, site));
  }
  for (const round_id of [null, '', 'a/b', false, 42]) {
    assert.throws(() => result('wait_task', {}, { ...task, round_id }, site));
  }
  assert.throws(() => parameters('stop_task', { task_id: 't1' }));
});

test('missing round blocks both writes until a fresh snapshot supplies a round', async (t) => {
  let current = noRound;
  const { execute, view, act, calls } = setup(t, () => current);
  const saved = await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  const card = await view();
  assert.equal(card.status, 'needs_input');
  assert.deepEqual(Object.keys(card.buttons), ['refresh']);
  for (const action of ['answer', 'stop']) await assert.rejects(act(card, action, { nonce: card.buttons.refresh }));
  const stop = await execute('stop_task', { task_id: 't1', round_id: 'r1', task_ref: saved.task_ref }, 'stop');
  assert.equal(stop.code, 'ROUND_REQUIRED');
  assert.deepEqual(
    calls.map((c) => c.name),
    ['wait_task'],
  );
  current = needs;
  await act(card, 'refresh');
  await sleep(5);
  const refreshed = await view();
  assert.equal(refreshed.round_id, 'r1');
  assert.ok(refreshed.buttons.answer && refreshed.buttons.stop);
  assert.equal(calls[1].arguments.timeout_sec, 0);
});

test('losing the round during answer recheck clears the old round and cannot submit', async (t) => {
  let current = needs;
  const { execute, view, act, calls } = setup(t, () => current);
  await execute('wait_task', { task_id: 't1' });
  const card = await view();
  current = noRound;
  await act(card, 'answer', { answers: answer });
  const latest = await view();
  assert.equal(latest.round_id, undefined);
  assert.equal(latest.status, 'needs_input');
  assert.deepEqual(Object.keys(latest.buttons), ['refresh']);
  await assert.rejects(act(card, 'stop'));
  assert.deepEqual(
    calls.map((c) => c.name),
    ['wait_task', 'wait_task'],
  );
});

test('a later roundless snapshot invalidates previous task actions and stale stop arguments', async (t) => {
  let current = needs;
  const { execute, view, act, calls } = setup(t, () => current, true);
  await execute('wait_task', { task_id: 't1' });
  const previous = await view();
  current = noRound;
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'later');
  await assert.rejects(act(previous, 'answer', { answers: answer }));
  await assert.rejects(act(previous, 'stop'));
  const stop = await execute('stop_task', { task_id: 't1', round_id: 'r1' }, 'stop');
  assert.equal(stop.code, 'ROUND_REQUIRED');
  assert.deepEqual(
    calls.map((c) => c.name),
    ['wait_task', 'wait_task'],
  );
});

test('stop verification without a round is not evidence of a new round', async (t) => {
  const { execute, calls } = setup(t, (tool) =>
    tool === 'stop_task'
      ? rpcError(503, 'CREATION_STOP_UNCONFIRMED')
      : { ...task, round_id: undefined, status: 'completed' },
  );
  const v = await execute('stop_task', { task_id: 't1', round_id: 'r1' });
  assert.equal(v.status, 'completed');
  assert.equal(v.round_id, undefined);
  assert.notEqual(v.code, 'CREATION_VERSION_CONFLICT');
  assert.deepEqual(
    calls.map((c) => c.name),
    ['stop_task', 'wait_task'],
  );
});

test('public cover URLs keep image transforms and versions but reject credentials and unsafe origins', () => {
  const src = 'https://img.example.com/cover.jpg';
  for (const query of [
    '?w=320',
    '?w=320&h=180&v=20261221',
    '?version=2.0',
    '?imageMogr2/thumbnail/320x/quality/85',
    '?imageView2/2/w/320',
  ]) {
    const url = src + query;
    assert.equal(cover(url), url);
    const work = { id: 'item', title: 'Example', type: 'html', published: false, cover_url: url };
    assert.equal(result('list_works', {}, { works: [work] }, site).works[0].cover_url, url);
    assert.equal(page(site + '/chat/t1' + query, site, 't1', 'chat'), undefined);
  }
  for (const q of [
    '?token=x',
    '?access_token=x',
    '?Authorization=x',
    '?sig=x',
    '?SECRET=x',
    '?w=320&%63ode=x',
    '?imageMogr2/thumbnail/320x&q-signature=x',
    '?X-Amz-Signature=x',
    '?v=1#part',
    '?w=320%26token%3Dx',
  ]) {
    assert.equal(cover(src + q), undefined);
  }
  for (const host of [
    'user@img.example.com',
    '127.0.0.1',
    'site.local',
    'cdn.example.com:8443',
    '[::1]',
    'example..com',
  ]) {
    assert.equal(cover('https://' + host + '/a?w=320'), undefined);
  }
});

test('stable error codes begin with a letter and may include digits in both error layers', async (t) => {
  for (const code of ['A1', 'MODEL_429', 'A' + '0'.repeat(63)]) assert.equal(safeCode(code), code);
  for (const code of ['_BAD', '7BAD', 'A', 'A' + '0'.repeat(64), 'B-b', 'lower', 123])
    assert.equal(safeCode(code), undefined);
  assert.equal(
    result('wait_task', {}, { ...task, status: 'failed', error_code: 'MODEL_429' }, site).error_code,
    'MODEL_429',
  );
  let error = toolError('MODEL_429');
  const { execute, view, act, calls } = setup(t, () => error);
  for (const call of ['inner', 'outer']) {
    await execute('create_task', { prompt }, call);
    await act(await view(call), 'confirmCreate');
    const card = await view(call);
    assert.equal(card.status, 'error');
    assert.equal(card.code, 'MODEL_429');
    assert.equal(card.buttons.retrySame, undefined);
    error = rpcError(200, 'MODEL_429');
  }
  assert.equal(calls.length, 2);
});

test('restart cannot turn a caller-supplied round into a verified stop target', async (t) => {
  const { cloud, store, execute, calls } = setup(t, () => noRound, true);
  await execute('wait_task', { task_id: 't1' });
  cloud.dispose();
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const restarted = new Creation(api, () => true);
  t.after(() => restarted.dispose());
  const response = await restarted.execute(
    'stop_task',
    { task_id: 't1', round_id: 'old' },
    's',
    'afterRestart',
    new AbortController().signal,
  );
  assert.equal(response.code, 'ROUND_REQUIRED');
  assert.deepEqual(
    calls.map((c) => c.name),
    ['wait_task'],
  );
});

test('a round conflict followed by an unnumbered active snapshot still allows a refresh', async (t) => {
  const { execute, view, calls } = setup(t, (tool) =>
    tool === 'stop_task' ? rpcError(409, 'CREATION_VERSION_CONFLICT') : noRound,
  );
  const state = await execute('stop_task', { task_id: 't1', round_id: 'r1' });
  assert.equal(state.code, 'CREATION_VERSION_CONFLICT');
  assert.deepEqual(Object.keys((await view()).buttons), ['refresh']);
  assert.deepEqual(
    calls.map((c) => c.name),
    ['stop_task', 'wait_task'],
  );
});

test('answer receipts stay in the owner view and never enter credentials or tool results', async (t) => {
  const { execute, view, act, cloud, store } = setup(
    t,
    (tool) =>
      tool === 'create_task'
        ? { ...task, status: 'completed' }
        : { ...needs, questions: [{ ...question, header: '', question: 'Format' }] },
    true,
  );
  const first = await execute('wait_task', { task_id: 't1' });
  assert.equal(first.answerHistory, undefined);
  const v = await view();
  await act(v, 'answer', { answers: [{ ...answer[0], option_ids: [], text: 'My choice' }] });
  assert.deepEqual((await view()).answerHistory, [[{ title: 'Format', values: ['My choice'] }]]);
  await assert.rejects(cloud.view({ session: 'other', ref: v.task_ref }));
  assert.doesNotMatch(JSON.stringify(store.peek()), /My choice|answerHistory/);
  const next = await execute('wait_task', { task_id: 't1' }, 'other-call');
  assert.doesNotMatch(JSON.stringify(next), /My choice|answerHistory/);
});

test('reopening after a result query keeps accepted answers in the same session and grant only', async (t) => {
  const done = { ...task, status: 'completed', round_id: 'r2' };
  let answered = false;
  const { execute, view, act, cloud, store, calls } = setup(t, (tool, args) => {
    if (tool === 'create_task') answered = true;
    return answered ? { ...done, task_id: args.task_id } : needs;
  }, true);
  const first = await execute('wait_task', { task_id: 't1' });
  await act(await view(), 'answer', { answers: [{ ...answer[0], option_ids: [], text: 'Private choice' }] });
  const latest = await execute('wait_task', { task_id: 't1', task_ref: first.task_ref }, 'query');
  assert.notEqual(first.task_ref, latest.task_ref);
  const count = calls.length;
  for (const ref of [latest.task_ref, first.task_ref]) {
    const reopened = await cloud.view({ session: 's', ref });
    assert.equal(reopened.status, 'completed');
    assert.equal(reopened.round_id, 'r2');
    assert.deepEqual(reopened.answerHistory, [[{ title: 'Header', values: ['Private choice'] }]]);
    assert.equal(reopened.buttons.answer, undefined);
  }
  assert.equal(calls.length, count);
  const other = await execute('wait_task', { task_id: 't1' }, 'new', 'another');
  assert.equal((await cloud.view({ session: 'another', ref: other.task_ref })).answerHistory, undefined);
  await execute('wait_task', { task_id: 't2' }, 'unrelated');
  assert.equal((await view('unrelated')).answerHistory, undefined);
  assert.doesNotMatch(JSON.stringify([store.peek(), latest, other]), /Private choice|answerHistory/);
  cloud.reset();
  assert.equal((await cloud.view({ session: 's', ref: latest.task_ref })).answerHistory, undefined);
});

test('an answer log follows later questions, keeps four batches and stops at a grant change', async (t) => {
  let index = 0;
  const { execute, view, act, store, cloud } = setup(t, (tool) => {
    if (tool === 'create_task') {
      index++;
      return { ...task, round_id: 'r' + index, status: 'completed' };
    }
    return { ...needs, round_id: 'r' + index, questions: [{ ...question, ask_id: 'a' + index }] };
  }, true);
  let previous;
  const origins = [];
  for (let i = 0; i < 5; i++) {
    const call = 'ask' + i;
    await execute('wait_task', { task_id: 't1' }, call);
    const v = await view(call);
    origins.push({ round: 'r' + i, ref: v.task_ref });
    await act(v, 'answer', {
      answers: [{ ...answer[0], ask_id: 'a' + i, option_ids: [], text: 'Choice ' + i }],
    });
    previous = await view(call);
  }
  assert.deepEqual(previous.answerHistory.map(([row]) => row.values[0]), ['Choice 1', 'Choice 2', 'Choice 3', 'Choice 4']);
  assert.deepEqual(previous.answerOrigins, origins.slice(-4));
  const check = await execute('wait_task', { task_id: 't1' }, 'check');
  assert.equal(check.answerOrigins, undefined);
  assert.deepEqual((await view('check')).answerOrigins, origins.slice(-4));
  await store.modifyRecord('grant', (record) => {
    record.payload.authorization.connectionId = 'new-grant';
    return record;
  });
  await assert.rejects(cloud.view({ session: 's', ref: previous.task_ref }));
  await execute('wait_task', { task_id: 't1' }, 'another-grant');
  assert.equal((await view('another-grant')).answerHistory, undefined);
  assert.doesNotMatch(JSON.stringify(store.peek()), /Choice |answerHistory|answerOrigins/);
});

test('a rejected submission does not produce a success receipt', async (t) => {
  const { execute, view, act } = setup(t, (tool) =>
    tool === 'create_task' ? rpcError(409, 'CREATION_VERSION_CONFLICT') : needs,
  );
  await execute('wait_task', { task_id: 't1' });
  await act(await view(), 'answer', { answers: answer });
  assert.equal((await view()).answerHistory, undefined);
});
