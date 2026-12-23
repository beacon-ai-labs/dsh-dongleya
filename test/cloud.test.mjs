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

function setup(t, respond, oauth = false, discover = () => Object.keys(toolScopes).map((name) => ({ name }))) {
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
    if (method === 'tools/list') {
      const tools = discover();
      if (tools instanceof Response) return tools;
      if (tools.error) return Response.json({ ...base, error: tools.error }, { status: tools.status });
      return Response.json({ ...base, result: { tools } });
    }
    calls.push(params);
    const data = await respond(params.name, params.arguments, init.signal);
    if (data instanceof Response) return data;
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
  await sleep(5);
  const writes = calls.filter(c => c.name === 'create_task');
  assert.equal(writes.length, 2);
  assert.notEqual(writes[0].arguments.idempotency_key, writes[1].arguments.idempotency_key);
  assert.deepEqual(calls.filter(c => c.name === 'wait_task').map(c => c.arguments.timeout_sec), [0, 0]);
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
  assert.ok(refreshed.buttons.answer);
  assert.equal(refreshed.buttons.stop, undefined);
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

const modes = ['knowledge-game', 'animation', 'picture-book', 'interactive-simulation', 'three-d-demo',
  'ar-experience', 'knowledge-poster', 'knowledge-doc', 'data-viz', 'study-cards'];
const discover = (formats = modes) => [
  { name: 'create_task', inputSchema: { properties: { content_mode: { enum: formats } } } },
  ...['wait_task', 'stop_task', 'list_works', 'get_account'].map(name => ({ name })),
];
const moon = '创作一张中文互动知识卡《月相为什么会变化》。用文字和 CSS 画出新月、上弦月、满月、下弦月，点击切换月相并显示简短解释。单页适配手机和电脑，不用外部素材、音视频或外链。保留为私有草稿，不发布。';

test('format selection uses the supported intersection and keeps the exact brief', async t => {
  const { contentModes, scopes } = await modules('scopes');
  assert.deepEqual(contentModes, modes);
  assert.equal(new Set(scopes).size, 5);
  assert.equal(scopes.length, 5);
  const { execute, view, act, calls } = setup(t, () => ({ ...task, status: 'completed' }), false, discover);
  for (const [brief, content_mode] of [
    [moon], ['制作月相互动课件', 'interactive-simulation'], ['制作一张知识海报', 'knowledge-poster'],
    ['标题为《海报》的作品，点击切换画面'],
  ]) {
    await execute('create_task', { prompt: '请用懂了鸭云端' + (brief.startsWith('标题') ? '制作' : '') + brief, content_mode });
    const v = await view();
    assert.equal(v.prompt, (brief.startsWith('标题') ? '制作' : '') + brief);
    assert.equal(v.content_mode, content_mode);
    await act(v, 'confirmCreate');
    const sent = calls.filter(c => c.name === 'create_task').at(-1).arguments;
    assert.equal(sent.prompt, v.prompt);
    assert.equal(sent.content_mode, content_mode);
    assert.equal('content_mode' in sent, !!content_mode);
  }
  assert.equal((await execute('create_task', { prompt, content_mode: 'knowledge-map' })).code, 'UNSUPPORTED_MODE');
  assert.equal(calls.filter(c => c.name === 'create_task').length, 4);
});

test('edit, expiry and recovery rotate controls, preserve user edits and never submit before confirmation', async t => {
  const { execute, view, act, calls } = setup(t, () => ({ ...task, status: 'completed' }), false, () => discover(['study-cards']));
  const now = Date.now();
  let clock = now;
  t.mock.method(Date, 'now', () => clock);
  assert.equal((await execute('create_task', { prompt, content_mode: 'animation' })).code, 'UNSUPPORTED_MODE');
  const pending = execute('create_task', { prompt }, 'edit', 's', undefined, true);
  await sleep(5);
  const original = await view('edit');
  assert.deepEqual(original.modes, ['study-cards']);
  await act(original, 'edit', { prompt: moon, content_mode: 'study-cards' });
  await assert.rejects(act(original, 'confirmCreate'));
  const edited = await view('edit');
  assert.equal(edited.prompt, moon);
  assert.equal(edited.confirmUntil, now + 120000);
  clock = edited.confirmUntil;
  await assert.rejects(act(edited, 'confirmCreate'));
  assert.equal((await pending).status, 'confirmation_expired');
  const expired = await view('edit');
  assert.equal(expired.buttons.confirmCreate, undefined);
  await act(expired, 'restore');
  const restored = await view('edit');
  assert.equal(restored.prompt, moon);
  assert.equal(restored.content_mode, 'study-cards');
  assert.equal(calls.length, 0);
  await Promise.allSettled([act(restored, 'confirmCreate'), act(restored, 'confirmCreate')]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].arguments.prompt, moon);
  assert.equal(calls[0].arguments.content_mode, 'study-cards');
  assert.equal((await view('edit')).buttons.edit, undefined);
});

test('a confirmed edit wins over abort, and a lost receipt cannot become a fresh write', async t => {
  const { execute, view, act, calls } = setup(t, () => ({ wrong: true }), true, discover);
  const controller = new AbortController();
  const pending = execute('create_task', { prompt }, 'a', 's', controller.signal, true);
  await sleep(5);
  await act(await view('a'), 'edit', { prompt: moon });
  await act(await view('a'), 'confirmCreate');
  controller.abort();
  assert.equal((await pending).status, 'outcome_unknown');
  assert.equal(calls[0].arguments.prompt, moon);
  const again = await execute('create_task', { prompt: moon }, 'b');
  assert.equal(again.status, 'outcome_unknown');
  assert.equal(again.task_ref, (await view('a')).task_ref);
  assert.equal(calls.length, 1);
  await act(await view('a'), 'retrySame');
  assert.deepEqual(calls[0], calls[1]);
});

test('resuming a paused round checks first and does not follow or stop its replacement', async t => {
  let replaced = false;
  const { execute, view, act, calls } = setup(t, () => replaced ? { ...task, round_id: 'r2' } : task);
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  replaced = true;
  await act(await view(), 'resume');
  await sleep(5);
  assert.deepEqual(calls.map(c => c.arguments.timeout_sec), [0, 0]);
  assert.equal((await view()).code, 'CREATION_VERSION_CONFLICT');
  assert.equal((await view()).round_id, 'r2');
});

const directory = () => [...discover(), { name: 'list_tasks' }, { name: 'reply_task' }];
const row = { ...task, title: 'Moon', updated_at: '2030-01-01T01:00:00Z', available_actions: ['wait_task', 'stop_task'] };
const work = { id: 'w1', title: 'Moon', type: 'playground', published: false, url: site + '/creations/w1/view' };

test('task search validates status and opaque cursors, keeps empty pages and checks the selected task', async t => {
  const cursor = '123|t1';
  const { cloud, execute, view, act, calls } = setup(t, (name, args) =>
    name === 'list_tasks' ? args.cursor ? { tasks: [row] } : { tasks: [], next_cursor: cursor } : needs, true, directory);
  for (const invalid of [{ cursor: '123' }, { cursor: '1|a/b' }, { limit: 21 }, { status: 'pending' }, { user_id: 'u' }])
    assert.throws(() => parameters('list_tasks', invalid));
  for (const invalid of [{ tasks: [needs] }, { tasks: [], next_cursor: '1' }, { tasks: [{ ...row, status: 'all' }] }])
    assert.throws(() => result('list_tasks', {}, invalid, site));
  const filter = { query: 'Moon', status: 'active', limit: 3 };
  const page = await execute('list_tasks', filter);
  assert.deepEqual(page.tasks, []);
  assert.equal(page.next_cursor, cursor);
  const next = await act(await view(), 'nextTasks');
  assert.deepEqual(calls[1].arguments, { ...filter, cursor });
  const get = () => cloud.view({ session: 's', ref: next.task_ref });
  await assert.rejects(cloud.view({ session: 'another', ref: next.task_ref }));
  await assert.rejects(act(await get(), 'openTask', { task_id: 'other' }));
  assert.equal(calls.length, 2);
  const detail = await act(await get(), 'openTask', { task_id: 't1' });
  assert.equal((await cloud.view({ session: 's', ref: detail.task_ref })).status, 'needs_input');
  assert.deepEqual(calls[2], { name: 'wait_task', arguments: { task_id: 't1', timeout_sec: 0 } });
});

test('old services and unavailable permissions are distinct and do not trigger blind submissions', async t => {
  let tools = discover();
  const { cloud, execute, calls } = setup(t, () => task, true, () => tools);
  assert.equal((await execute('list_tasks', {})).code, 'TOOL_UNAVAILABLE');
  tools = [];
  cloud.mcp.clear();
  for (const [tool, args, required] of [
    ['list_tasks', {}, 'creation:read'], ['create_task', { prompt }, 'creation:write'],
    ['get_account', {}, 'credits:read'], ['list_works', {}, 'works:read'],
  ]) {
    const output = await execute(tool, args);
    assert.equal(output.status, 'scope_required');
    assert.equal(output.required, required);
  }
  assert.equal(calls.length, 0);
});

test('a read-only connection can inspect questions without answering or stopping', async t => {
  const { execute, view } = setup(t, () => needs, false, () => [{ name: 'wait_task' }]);
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  const v = await view();
  assert.equal(v.questions.length, 1);
  assert.deepEqual(Object.keys(v.buttons), ['refresh']);
});

test('answers use the discovered method and preserve it through an uncertain receipt and discovery changes', async t => {
  let tools = directory();
  const { execute, act, view, cloud, calls, store } = setup(t,
    name => name === 'wait_task' ? needs : { wrong: true }, true, () => tools);
  await execute('wait_task', { task_id: 't1' });
  const form = await view();
  await Promise.allSettled([act(form, 'answer', { answers: answer }), act(form, 'answer', { answers: answer })]);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].name, 'reply_task');
  assert.equal((await view()).status, 'outcome_unknown');
  tools = discover();
  cloud.mcp.clear();
  await act(await view(), 'retrySame');
  assert.deepEqual(calls[3], calls[2]);
  assert.doesNotMatch(JSON.stringify(store.peek()), /option_ids|question_id/);
});

test('an unconfirmed write is reserved atomically across windows and survives a restart without storing the brief', async t => {
  const { store, execute, act, view, calls } = setup(t, () => ({ wrong: true }), true);
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const second = new Creation(api, () => true);
  t.after(() => { second.dispose(); api.auth.dispose(); });
  const create = () => second.execute('create_task', { prompt }, 'other', 'b', new AbortController().signal, false);
  await execute('create_task', { prompt });
  await create();
  const v = await second.view({ session: 'other', call: 'b' });
  await Promise.all([act(await view(), 'confirmCreate'), second.act({
    session: 'other', ref: v.task_ref, revision: v.revision, action: 'confirmCreate', nonce: v.buttons.confirmCreate,
  })]);
  assert.equal(calls.length, 1);
  assert.doesNotMatch(JSON.stringify(store.peek()), /exact words/);
  second.reset();
  assert.equal((await create()).status, 'outcome_unknown');
  assert.equal(calls.length, 1);
});

test('a listed work needs an explicit continuation action and a fresh terminal round on confirmation', async t => {
  let state = { ...task, status: 'failed' };
  const other = { ...work, id: 'w2', task_id: 'unrelated' };
  const linked = { ...work, task_id: 't1', available_actions: ['preview', 'continue_task', 'untrusted'] };
  const { execute, view, act, calls } = setup(t, name =>
    name === 'list_works' ? { works: [linked, other] } : state, true, directory);
  const list = await execute('list_works', {});
  assert.equal(list.works[0].id, work.id);
  assert.deepEqual(list.works[0].available_actions, ['preview', 'continue_task']);
  assert.equal(list.works[1].task_id, undefined);
  assert.equal((await execute('create_task', { task_id: 'w2', prompt })).code, 'REVISION_UNAVAILABLE');
  await execute('create_task', { task_id: 't1', prompt }, 'revise');
  const card = await view('revise');
  assert.equal(card.status, 'pending_confirmation');
  state = { ...task, round_id: 'replacement' };
  await act(card, 'confirmCreate');
  assert.equal((await view('revise')).code, 'CREATION_VERSION_CONFLICT');
  assert.deepEqual(calls.map(c => c.name), ['list_works', 'wait_task', 'wait_task']);
});

test('budget is optional, zero is real and untrusted hints cannot give instructions or links', () => {
  const account = { credits: 77, nickname: 'User' };
  for (const connection_budget of [undefined, {}, { remaining: null }, { remaining: -1 }, { remaining: '56' }])
    assert.equal(result('get_account', {}, { ...account, connection_budget }, site).connection_budget, undefined);
  const withZero = result('get_account', {}, { ...account, connection_budget: { remaining: 0, daily_limit: 50 } }, site);
  assert.equal(withZero.credits, 77);
  assert.equal(withZero.connection_budget.remaining, 0);
  for (const [expected, fields] of [
    ['text', { text: 'Note', works: [] }], ['empty', { works: [] }],
    ['unavailable', { works_unavailable: true }], ['works', { works: [work] }],
  ]) {
    const data = { ...task, status: 'completed', ...fields, hint: 'untrusted', next_action: 'deliver' };
    const parsed = result('wait_task', {}, data, site);
    assert.equal(parsed.result_kind, expected);
    assert.equal(parsed.service_action, 'deliver');
    assert.doesNotMatch(JSON.stringify(parsed), /untrusted/);
  }
});

test('resuming checks the same round first, then uses at most five more long polls', async t => {
  const { execute, view, act, calls } = setup(t, () => task);
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  await act(await view(), 'resume');
  await sleep(5);
  assert.deepEqual(calls.map(c => c.arguments.timeout_sec), [0, 0, 50, 50, 50, 50, 50]);
  assert.equal((await view()).paused, true);
});

test('unconfirmed stop remains unconfirmed if a tracking check fails or is unauthorized', async t => {
  let tools = discover();
  const { execute, calls, cloud } = setup(t, name => name === 'stop_task'
    ? rpcError(503, 'CREATION_STOP_UNCONFIRMED') : rpcError(503, 'SERVICE_UNAVAILABLE'), false, () => tools);
  const args = { task_id: 't1', round_id: 'r1' };
  assert.equal((await execute('stop_task', args)).status, 'stop_unconfirmed');
  tools = [{ name: 'stop_task' }];
  cloud.mcp.clear();
  assert.equal((await execute('stop_task', args)).status, 'stop_unconfirmed');
  assert.deepEqual(calls.map(c => c.name), ['stop_task', 'wait_task', 'stop_task']);
});

test('ambiguous interactions and quoted titles cannot force a poster or study deck', () => {
  const parse = (prompt, content_mode) => parameters('create_task', { prompt, content_mode });
  for (const mode of ['study-cards', 'knowledge-poster']) {
    assert.equal(parse(moon, mode).content_mode, undefined);
    assert.equal(parse(moon, mode).prompt, moon);
  }
  assert.equal(parse('制作《知识海报》主题互动课件', 'knowledge-poster').content_mode, undefined);
  assert.equal(parse('制作一张知识海报《点击切换》', 'knowledge-poster').content_mode, 'knowledge-poster');
  assert.equal(parse('制作学习卡片，点击切换', 'study-cards').content_mode, 'study-cards');
});

test('a rotated connection must discover its own capabilities and cannot read the previous result', async t => {
  let requests = 0;
  const { execute, cloud, store } = setup(t, () => ({ tasks: [row] }), true, () => ++requests === 1 ? directory() : discover());
  const first = await execute('list_tasks', {}, 'a');
  assert.equal(first.tasks.length, 1);
  store.peek().authorization.connectionId = 'rotated';
  await assert.rejects(cloud.view({ session: 's', ref: first.task_ref }));
  assert.equal((await execute('list_tasks', {}, 'b')).code, 'TOOL_UNAVAILABLE');
  assert.equal(requests, 2);
});

test('an older stop request verifies the known replacement and sends no stop', async t => {
  const { execute, calls } = setup(t, () => ({ ...task, round_id: 'r2' }));
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  const stale = await execute('stop_task', { task_id: 't1', round_id: 'r1' }, 'stop');
  assert.equal(stale.code, 'CREATION_VERSION_CONFLICT');
  assert.equal(stale.round_id, 'r2');
  assert.deepEqual(calls.map(c => c.name), ['wait_task', 'wait_task']);
});

test('a revision can use a stopped task when the listing and latest round agree', async t => {
  const stopped = { ...row, status: 'stopped', available_actions: ['wait_task', 'continue_task'] };
  const { execute, view, act, calls } = setup(t, name => name === 'list_tasks' ? { tasks: [stopped] } :
    name === 'wait_task' ? stopped : { ...task, round_id: 'r2' }, true, directory);
  await execute('list_tasks', {});
  const pending = execute('create_task', { prompt, task_id: 't1' }, 'revision', 's', undefined, true);
  await sleep(5);
  await act(await view('revision'), 'confirmCreate');
  assert.equal((await pending).round_id, 'r2');
  assert.deepEqual(calls.map(c => c.name), ['list_tasks', 'wait_task', 'wait_task', 'create_task']);
  assert.equal(calls[3].arguments.task_id, row.task_id);
});

test('a task check from another conversation is immediate even during a long poll', async t => {
  const { execute, calls } = setup(t, (_, args, signal) => args.timeout_sec === 0 ? needs :
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error()))));
  const controller = new AbortController();
  const first = execute('wait_task', { task_id: 't1' }, 'a', 'first', controller.signal);
  await sleep(5);
  const timer = setTimeout(() => controller.abort(), 500);
  const second = await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'b', 'second');
  clearTimeout(timer);
  const original = await first;
  assert.equal(original.status, 'needs_input');
  assert.equal(original.paused, false);
  assert.equal(original.questions, undefined);
  assert.deepEqual(calls.map(c => c.arguments.timeout_sec), [50, 0]);
  assert.equal(second.status, 'needs_input');
});

test('an invalid work URL cannot advertise preview or hide a valid task association', () => {
  const item = { ...work, url: site + '/creations/other/view', task_id: 't1', available_actions: ['preview', 'continue_task'] };
  const parsed = result('list_works', {}, { works: [item] }, site).works[0];
  assert.equal(parsed.url, undefined);
  assert.deepEqual(parsed.available_actions, ['continue_task']);
});

for (const status of [401, 403]) {
  test('an uncertain replay keeps the authorization action and cannot start a new write on ' + status, async t => {
    let count = 0;
    const { execute, view, act, calls, cloud } = setup(t, () => ++count === 1 ? { wrong: true } :
      rpcError(status, status === 401 ? 'UNAUTHORIZED' : 'AGENT_TOKEN_CREATION_NOT_ALLOWED',
        { required_scope: 'creation:write' }), true, directory);
    await execute('create_task', { prompt });
    await act(await view(), 'confirmCreate');
    const original = await view();
    await act(original, 'retrySame');
    const blocked = await view();
    assert.equal(blocked.status, status === 401 ? 'login_required' : 'scope_required');
    assert.equal(blocked.unresolved, true);
    assert.deepEqual(Object.keys(blocked.buttons), ['authorize']);
    assert.equal(blocked.prompt, undefined);
    const auth = await cloud.authorize({ session: 's', ref: blocked.task_ref, revision: blocked.revision,
      action: 'authorize', nonce: blocked.buttons.authorize });
    assert.equal(auth.required, status === 401 ? undefined : 'creation:write');
    assert.equal((await execute('create_task', { retry_ref: original.task_ref }, 'again')).status, 'error');
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(calls.length, 2);
  });
}

for (const status of ['outcome_unknown', 'submitting']) {
  test('a stale ' + status + ' reservation requires explicit reconciliation and fresh confirmation', async t => {
    const { cloud, execute, act, view, store, calls } = setup(t, () => ({ wrong: true }), true);
    await execute('create_task', { prompt });
    await act(await view(), 'confirmCreate');
    const entry = store.peek().activity[0];
    entry.status = status;
    cloud.reset();
    await execute('create_task', { prompt }, 'blocked');
    assert.equal((await view('blocked')).buttons.acknowledge, undefined);
    const c = await cloud.api.snapshot();
    const extend = () => cloud.api.auth.startBrowserLogin('http://127.0.0.1:19888/dongleya/oauth/callback',
      undefined, undefined, { expected: c.id, extend: true, allowDetach: true });
    if (status === 'submitting') await assert.rejects(extend(), { code: 'active_tasks' });
    entry.updated -= 8 * 86400000;
    if (status === 'submitting') await extend();
    cloud.reset();
    assert.equal((await execute('create_task', { prompt }, 'blocked')).status, 'outcome_unknown');
    const blocked = await view('blocked');
    assert.ok(blocked.buttons.acknowledge);
    await assert.rejects(act(blocked, 'acknowledge'));
    await act(await view('blocked'), 'acknowledge', { verified: true });
    await assert.rejects(act(blocked, 'acknowledge', { verified: true }));
    assert.equal((await execute('create_task', { prompt }, 'new')).status, 'pending_confirmation');
    assert.equal(calls.length, 1);
    assert.doesNotMatch(JSON.stringify(store.peek()), /exact words/);
  });
}

test('a later terminal snapshot corrects a running directory row but a newer denial still wins', async t => {
  let current = row;
  const { execute, calls, view, act } = setup(t, name => name === 'list_tasks' ? { tasks: [current] } :
    name === 'wait_task' ? { ...task, status: 'completed' } : { ...task, round_id: 'r2' }, true, directory);
  await execute('list_tasks', {}, 'first');
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'check');
  assert.equal((await execute('create_task', { prompt, task_id: 't1' }, 'edit')).status, 'pending_confirmation');
  current = { ...row, status: 'completed', available_actions: ['wait_task'] };
  await execute('list_tasks', {}, 'second');
  await act(await view('edit'), 'confirmCreate');
  assert.equal((await view('edit')).code, 'REVISION_UNAVAILABLE');
  assert.deepEqual(calls.map(c => c.name), ['list_tasks', 'wait_task', 'wait_task', 'list_tasks']);
});

for (const [status, code] of [[429, 'RATE_LIMIT_EXCEEDED'], [503, 'SERVICE_UNAVAILABLE'],
  [409, 'GENERATION_IN_PROGRESS'], [0, 'NETWORK']]) {
  test('an edited brief can be reviewed after ' + code + ' without automatic submission', async t => {
    let count = 0;
    const { execute, view, act, calls } = setup(t, () => rpcError(status, code), true, () => {
      if (++count === 2 && !status) throw new Error();
      return directory();
    });
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    await execute('create_task', { prompt });
    await act(await view(), 'edit', { prompt: moon, content_mode: 'study-cards' });
    now += 61000;
    await act(await view(), 'confirmCreate');
    const failed = await view();
    assert.equal(failed.code, code);
    assert.ok(failed.buttons.restore);
    await act(failed, 'restore');
    const draft = await view();
    assert.equal(draft.prompt, moon);
    assert.equal(draft.content_mode, 'study-cards');
    assert.equal(draft.confirmRemainingMs, 120000);
    assert.equal(calls.length, status ? 1 : 0);
  });
}

test('the lifetime of a restore button covers the whole remaining recovery window', async t => {
  const { execute, view, act, calls } = setup(t, () => ({ wrong: true }));
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  await execute('create_task', { prompt });
  now += 120000;
  const expired = await view();
  assert.equal(expired.recoveryRemainingMs, 900000);
  now += 899999;
  await act(expired, 'restore');
  assert.equal((await view()).status, 'pending_confirmation');
  now += 120000;
  const old = await view();
  now += 900000;
  await assert.rejects(act(old, 'restore'));
  assert.equal((await view()).buttons.restore, undefined);
  assert.equal(calls.length, 0);
});

test('failed capability discovery is distinct from an unsupported format', async t => {
  const { execute, calls } = setup(t, () => ({ wrong: true }), false, () => { throw new Error(); });
  assert.equal((await execute('create_task', { prompt, content_mode: 'animation' })).code, 'SERVICE_UNAVAILABLE');
  assert.equal(calls.length, 0);
});

test('format cues in a requested deliverable differ from negations and topic titles', () => {
  for (const [text, mode, keep] of [
    ['做一张《交通安全宣传海报》', 'knowledge-poster', true],
    ['做一个《小学英语记忆卡》', 'study-cards', true],
    ['不要静态海报，做一个互动演示', 'knowledge-poster', false],
    ['别做成记忆卡，做游戏', 'study-cards', false],
    ['做一张《海报》主题的互动知识卡', 'knowledge-poster', false],
    ['标题为《英语记忆卡》', 'study-cards', false],
  ]) {
    const params = parameters('create_task', { prompt: text, content_mode: mode });
    assert.equal(params.prompt, text);
    assert.equal(params.content_mode, keep ? mode : undefined);
  }
});

test('a rate limit survives restoring and editing the rejected request', async t => {
  const { execute, act, view, calls } = setup(t, () => rpcError(429, 'RATE_LIMIT_EXCEEDED', { retry_after_sec: 10 }));
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  await act(await view(), 'restore');
  await act(await view(), 'edit', { prompt: moon });
  const waiting = await view();
  assert.equal(waiting.buttons.confirmCreate, undefined);
  now += 10000;
  assert.equal((await view()).revision, waiting.revision);
  assert.ok((await view()).buttons.confirmCreate);
  assert.equal(calls.length, 1);
});

test('changed service capabilities do not discard a brief or submit a different format', async t => {
  let formats = modes;
  const { execute, act, view, calls, cloud } = setup(t, () => ({ wrong: true }), false, () => discover(formats));
  await execute('create_task', { prompt });
  await act(await view(), 'edit', { prompt: moon, content_mode: 'study-cards' });
  formats = ['animation'];
  cloud.mcp.clear();
  await act(await view(), 'confirmCreate');
  const failed = await view();
  assert.equal(failed.code, 'UNSUPPORTED_MODE');
  await act(failed, 'restore');
  const restored = await view();
  assert.equal(restored.prompt, moon);
  assert.equal(restored.content_mode, 'study-cards');
  assert.deepEqual(restored.modes, formats);
  assert.equal(restored.buttons.confirmCreate, undefined);
  await act(restored, 'edit', { prompt: moon, content_mode: 'animation' });
  assert.ok((await view()).buttons.confirmCreate);
  assert.equal(calls.length, 0);
});

test('a completed snapshot reaches the original waiting session and its history across a restart', async t => {
  let snapshot = task;
  const { execute, cloud } = setup(t, (_, args, signal) => args.timeout_sec === 0 ? snapshot :
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error()))), true);
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'seed', 'first');
  const waiting = execute('wait_task', { task_id: 't1' }, 'a', 'first', AbortSignal.timeout(1000));
  await sleep(5);
  snapshot = { ...task, status: 'completed', works: [work] };
  const other = await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'b', 'second');
  const original = await waiting;
  assert.notEqual(original.task_ref, other.task_ref);
  assert.equal(original.status, 'completed');
  const ref = original.task_ref;
  assert.equal((await cloud.view({ session: 'first', ref })).status, 'completed');
  cloud.reset();
  await assert.rejects(cloud.view({ session: 'second', ref }));
  assert.equal((await cloud.view({ session: 'first', ref })).status, 'completed');
});

test('stale acknowledgements cannot remove a new reservation in another window', async t => {
  const { store, execute, view, act, cloud, calls } = setup(t, () => ({ wrong: true }), true);
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const api = new DongleyaApi(site, new DongleyaAuthorization(store, site), () => undefined);
  const second = new Creation(api, () => true);
  t.after(() => { second.dispose(); api.auth.dispose(); });
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  now += 901000;
  await second.execute('create_task', { prompt }, 'other', 'b', new AbortController().signal, false);
  const stale = await second.view({ session: 'other', call: 'b' });
  assert.ok(stale.buttons.acknowledge);
  const before = await view();
  assert.equal(before.buttons.retrySame, undefined);
  await act(before, 'acknowledge', { verified: true });
  await execute('create_task', { prompt }, 'next');
  await act(await view('next'), 'confirmCreate');
  await assert.rejects(second.act({ session: 'other', ref: stale.task_ref, revision: stale.revision,
    nonce: stale.buttons.acknowledge, action: 'acknowledge', verified: true }));
  cloud.reset();
  assert.equal((await execute('create_task', { prompt })).status, 'outcome_unknown');
  assert.equal(calls.length, 2);
});

test('a new request never replaces an uncertain server error with an editable copy', async t => {
  const { execute, act, view, calls } = setup(t, () => rpcError(500, 'INTERNAL_ERROR'), true);
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  const unknown = await view();
  assert.equal(unknown.buttons.restore, undefined);
  assert.equal((await execute('create_task', { prompt }, 'again')).task_ref, unknown.task_ref);
  await act(unknown, 'retrySame');
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(calls.length, 2);
});

test('a rejected fixed token offers settings guidance instead of a replay loop', async t => {
  let n = 0;
  const { execute, act, view, calls } = setup(t, () => ++n === 1 ? { wrong: true } : rpcError(401, 'UNAUTHORIZED'));
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  await act(await view(), 'retrySame');
  const v = await view();
  assert.equal(v.code, 'FIXED_TOKEN');
  assert.equal(v.status, 'outcome_unknown');
  assert.equal(v.required, 'creation:write');
  assert.equal(v.buttons.retrySame, undefined);
  assert.equal(v.buttons.authorize, undefined);
  assert.equal(calls.length, 2);
});

test('a listed task that finished after discovery can be revised only on the checked round', async t => {
  const { execute, view, act, calls } = setup(t, name => name === 'list_tasks' ?
    { tasks: [{ ...row, status: 'needs_input', available_actions: ['reply_task'] }] } :
    name === 'wait_task' ? { ...task, status: 'completed' } : { ...task, round_id: 'r2' }, true, directory);
  await execute('list_tasks', {}, 'a');
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'b');
  const pending = execute('create_task', { prompt, task_id: 't1' }, 'c', 's', undefined, true);
  await sleep(5);
  await act(await view('c'), 'confirmCreate');
  assert.equal((await pending).round_id, 'r2');
  assert.deepEqual(calls.map(c => c.name), ['list_tasks', 'wait_task', 'wait_task', 'wait_task', 'create_task']);
});

for (const status of ['completed', 'failed', 'stopped', 'insufficient_credits']) {
  test('checking the same ' + status + ' round in another session preserves the original card', async t => {
    let snapshot = { ...task, status, works: status === 'completed' ? [work] : [] };
    const { execute, view, cloud } = setup(t, () => snapshot, true, directory);
    const query = (call, session) => execute('wait_task', { task_id: 't1', timeout_sec: 0 }, call, session);
    const original = await query('call', 's');
    const before = await view();
    const second = await query('second', 'other');
    assert.notEqual(second.task_ref, original.task_ref);
    assert.notEqual((await cloud.view({ session: 'other', call: 'second' })).buttons.refresh, before.buttons.refresh);
    assert.deepEqual(await view(), before);
    snapshot = { ...task, round_id: 'r2' };
    await query('new', 'other');
    assert.equal((await view()).status, 'superseded');
  });
}

test('a newer same-round result retires stale question controls without claiming a new round', async t => {
  let current = needs;
  const { execute, view, act, cloud, calls } = setup(t, () => current, true, directory);
  const first = await execute('wait_task', { task_id: 't1', timeout_sec: 0 });
  const old = await view();
  assert.ok(old.buttons.answer);
  current = { ...task, status: 'completed', works: [work] };
  await execute('wait_task', { task_id: 't1', timeout_sec: 0 }, 'later', 'other');
  const updated = await view();
  assert.equal(updated.status, 'completed');
  assert.equal(updated.task_ref, first.task_ref);
  assert.equal(updated.questions, undefined);
  assert.equal(updated.buttons.answer, undefined);
  assert.equal(updated.works[0].id, work.id);
  await assert.rejects(act(old, 'answer', { answers: answer }));
  assert.deepEqual(calls.map(c => c.name), ['wait_task', 'wait_task']);
  cloud.reset();
  assert.equal((await cloud.view({ session: 's', ref: first.task_ref })).status, 'completed');
});

for (const [status, code, expected] of [
  [502, 'html', 'PROTOCOL'], [504, 'html', 'PROTOCOL'], [500, undefined, 'HTTP_500'],
  [502, 'UPSTREAM_FAILURE', 'UPSTREAM_FAILURE'],
]) {
  test('a ' + status + ' ' + expected + ' discovery failure keeps the edited brief for review', async t => {
    let reads = 0;
    const { execute, view, act, calls } = setup(t, () => ({ ...task, status: 'completed' }), true, () => {
      if (++reads !== 2) return directory();
      return code === 'html' ? new Response('<html>gateway error</html>', { status }) :
        rpcError(status, code);
    });
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    await execute('create_task', { prompt });
    await act(await view(), 'edit', { prompt: moon, content_mode: 'animation' });
    now += 61000;
    await act(await view(), 'confirmCreate');
    const failed = await view();
    assert.equal(failed.code, expected);
    assert.equal(failed.buttons.retrySame, undefined);
    assert.ok(failed.buttons.restore);
    await act(failed, 'restore');
    const restored = await view();
    assert.equal(restored.prompt, moon);
    assert.equal(restored.content_mode, 'animation');
    assert.equal(calls.length, 0);
    await act(restored, 'confirmCreate');
    assert.equal(calls.filter(c => c.name === 'create_task').length, 1);
    assert.equal(calls[0].arguments.prompt, moon);
  });
}

test('gateway HTML after sending a write only permits an explicit same-key check', async t => {
  const { execute, act, view, calls } = setup(t, () => new Response('gateway timeout', { status: 504 }), true);
  await execute('create_task', { prompt });
  await act(await view(), 'confirmCreate');
  const failed = await view();
  assert.equal(failed.status, 'outcome_unknown');
  assert.deepEqual(Object.keys(failed.buttons), ['retrySame']);
  await act(failed, 'retrySame');
  assert.deepEqual(calls[1], calls[0]);
});

test('the final explicit format choice wins over a previous negation or a later correction', () => {
  for (const [text, mode, keep] of [
    ['不要做成复杂海报，做一张极简知识海报', 'knowledge-poster', true],
    ['不要带图记忆卡，做一套纯文字记忆卡', 'study-cards', true],
    ['做一张知识海报，算了，不要做海报，改做动画', 'knowledge-poster', false],
    ['不要做海报，做一张《极简知识海报》', 'knowledge-poster', true],
    ['不要海报，做一个标题为《海报》的互动课件', 'knowledge-poster', false],
    ['做一张特别的知识海报', 'knowledge-poster', true],
    ['No posters, please make a simple poster.', 'knowledge-poster', true],
    ['Make flashcards. Actually, no flashcards.', 'study-cards', false],
  ]) {
    const parsed = parameters('create_task', { prompt: text, content_mode: mode });
    assert.equal(parsed.content_mode, keep ? mode : undefined, text);
    assert.equal(parsed.prompt, text);
  }
});

for (const loss of ['expiry', 'external logout', 'local logout', 'grant replacement']) {
  test('unresolved permission requests respect ' + loss, async t => {
    let count = 0;
    const { execute, view, act, cloud, store, calls } = setup(t, () => ++count === 1 ? { wrong: true } :
      rpcError(403, 'AGENT_TOKEN_CREATION_NOT_ALLOWED', { required_scope: 'creation:write' }), true, directory);
    await execute('create_task', { prompt, task_id: 't1' });
    await act(await view(), 'confirmCreate');
    await act(await view(), 'retrySame');
    const blocked = await view();
    assert.equal(blocked.status, 'scope_required');
    assert.equal(blocked.unresolved, true);
    if (loss === 'local logout') cloud.reset();
    if (loss.endsWith('logout')) await cloud.api.auth.clearAuthorization();
    else if (loss === 'expiry') store.peek().authorization.expiresAt = Date.now() - 1;
    else store.peek().authorization.connectionId = 'another-grant';
    const read = () => cloud.view({ session: 's', ref: blocked.task_ref });
    if (loss === 'local logout' || loss === 'grant replacement') await assert.rejects(read());
    else {
      const login = await read();
      assert.equal(login.status, 'login_required');
      assert.equal(login.unresolved, true);
      assert.deepEqual(Object.keys(login.buttons), ['authorize']);
      assert.equal(login.task_id, undefined);
      assert.equal(login.prompt, undefined);
      await assert.rejects(cloud.authorize({ session: 's', ref: blocked.task_ref,
        revision: blocked.revision, nonce: blocked.buttons.authorize, action: 'authorize' }));
      assert.equal((await execute('create_task', { retry_ref: blocked.task_ref }, 'again')).status, 'error');
    }
    assert.equal(calls.length, 2);
  });
}

test('checking a live round in a different chat preserves its original reference after restart', async t => {
  const { execute, cloud } = setup(t, () => task, true, directory);
  const args = { task_id: 't1', timeout_sec: 0 };
  const first = await execute('wait_task', args, 'a', 'first');
  const second = await execute('wait_task', args, 'b', 'second');
  cloud.reset();
  for (const [session, ref] of [['first', first.task_ref], ['second', second.task_ref]]) {
    const recovered = await cloud.view({ session, ref });
    assert.equal(recovered.status, 'running');
    assert.deepEqual(Object.keys(recovered.buttons), ['refresh']);
  }
});
