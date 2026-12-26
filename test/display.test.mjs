import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modules, site } from './cloud-fixtures.mjs';

const {
  contentModes,
  dictionaries,
  contentLabel,
  atComposer,
  creationPhase,
  waitingTime,
  needsWebContext,
  headingKey,
  siteBadge,
  retryMessage,
  questionHeading,
  answerError,
  answerFor,
  answers,
  panelStart,
  showLibrary,
  page,
} = await modules('scopes', 'client/i18n', 'client/display', 'cloud');

const translate =
  (locale) =>
  (key, params = {}) =>
    dictionaries[locale][key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
const zh = translate('zh'),
  en = translate('en');

test('elapsed time is measured in minutes and seconds and never estimated', () => {
  assert.equal(waitingTime(undefined), undefined);
  assert.equal(waitingTime(-1), undefined);
  assert.equal(waitingTime(0), '0:00');
  assert.equal(waitingTime(61999), '1:01');
  assert.equal(waitingTime(1800000), '30:00');
});

test('creation and work types are readable in both languages, including fallback formats', () => {
  assert.equal(contentModes.length, 10);
  for (const kind of [
    ...contentModes,
    'playground',
    'html',
    'game',
    'picture_book',
    'document',
    'image',
    'video',
    'quiz-practice',
    'knowledge-video',
    'audio-explainer',
    'visual-reading',
  ]) {
    assert.notEqual(contentLabel(zh, kind), zh('kind-other'));
    assert.match(contentLabel(zh, kind), /[\p{Script=Han}]/u);
    assert.notEqual(contentLabel(en, kind), en('kind-other'));
    assert.match(contentLabel(en, kind), /^[A-Z0-9]/);
  }
  assert.equal(contentLabel(zh, 'interactive-simulation', 'playground'), '交互模拟');
  assert.equal(contentLabel(en, 'interactive-simulation'), 'Interactive Simulation');
  assert.equal(contentLabel(en, 'picture_book'), 'Picture book');
  assert.equal(contentLabel(zh, 'new-format', 'playground'), '互动作品');
  assert.equal(contentLabel(zh, 'new-format'), '作品');
  assert.equal(contentLabel(zh, '__proto__'), '作品');
});
test('status, origins and retry hints respect the initiating tool and locale', () => {
  assert.equal(headingKey('get_account'), 'creditsHeading');
  assert.equal(headingKey('list_works'), 'worksHeading');
  assert.equal(headingKey('wait_task'), 'cloud');
  for (const n of [undefined, 0, -1]) assert.equal(retryMessage(zh, n), '');
  assert.equal(retryMessage(zh, 12), '12 秒后重试');
  assert.equal(retryMessage(en, 12), 'Retry in 12s');
});
test('only authorization and paid decisions show the custom site outside details', () => {
  for (const status of ['pending_confirmation', 'needs_input', 'login_required', 'scope_required', 'outcome_unknown']) {
    assert.equal(siteBadge(site, status), 'example.invalid');
    assert.equal(siteBadge('http://127.0.0.1:1234', status), '127.0.0.1:1234');
    assert.equal(siteBadge('https://dongleya.qq.com/', status), undefined);
  }
  for (const status of ['running', 'submitted', 'completed', 'paused', 'account', 'works', 'error', 'stopped'])
    assert.equal(siteBadge(site, status), undefined);
});
test('the dock distinguishes stopping cloud generation from cancelling a local wait', () => {
  assert.equal(zh('stopCloud'), '停止云端生成');
  assert.equal(en('stopCloud'), 'Stop cloud generation');
  assert.notEqual(zh('stopCloud'), zh('pauseCloud'));
  assert.equal(zh('dockMore'), '更多');
  assert.equal(en('dockMore'), 'More');
});
test('question headings and validation omit empty punctuation and identify missing fields', () => {
  assert.equal(questionHeading(undefined, 0, 1), '');
  assert.equal(questionHeading('  ', 0, 2), '1 / 2');
  assert.equal(questionHeading('Format', 0, 1), 'Format');
  assert.equal(questionHeading('Format', 1, 3), '2 / 3 · Format');
  const q = {
    id: 'q',
    ask_id: 'ask',
    options: [{ id: 'plain' }, { id: 'extra', input: { required: true, max_length: 20 } }],
  };
  const draft = { ids: [], text: new Map([['', 'note']]) };
  assert.equal(answerError(q, draft), 'questionEmpty');
  assert.equal(answerFor(q, draft).text, undefined);
  assert.equal(answerFor(q, { ...draft, expanded: true }).text, 'note');
  assert.equal(answerFor({ ...q, options: [] }, draft).text, 'note');
  const required = { ...draft, ids: ['extra'], expanded: true };
  assert.equal(answerError(q, required), 'questionRequired');
  assert.throws(() => answers([q], [answerFor(q, required)]));
  draft.text.set('extra', 'more');
  assert.equal(answers([q], [answerFor(q, required)])[0].text, 'more');
  const plain = { ...draft, ids: ['plain'] };
  assert.equal(answerFor(q, plain).text, undefined);
  assert.equal(answerFor(q, { ...plain, expanded: true }).text, 'note');
});
test('library paging and permission responses preserve the selected task reference', () => {
  const initial = panelStart({ tool: 'wait_task', task_ref: 'current' });
  assert.deepEqual(initial, { task: 'current', tab: 'task' });
  const one = showLibrary({ ...initial, tab: 'library' }, 'first');
  const two = showLibrary(one, 'second');
  assert.equal(two.task, 'current');
  assert.equal(two.library, 'second');
  assert.equal(initial.tab, 'task');
  assert.equal(showLibrary({ ...one, tab: 'task' }, 'late').tab, 'task');
  const denied = panelStart({
    tool: 'list_works',
    task_ref: 'blocked',
    status: 'scope_required',
    recent: [{ ref: 'current' }],
  });
  assert.deepEqual(denied, { task: 'current', tab: 'library', library: 'blocked' });
  assert.equal(panelStart({ tool: 'list_works', task_ref: 'only' }).task, undefined);
});
test('work cards link to validated work pages, with no embedded content or source request', () => {
  const link = site + '/creations/item/view';
  assert.equal(page(link, site, 'item', 'view'), link);
  for (const bad of [
    link + '?x=1',
    link + '#section',
    link.replace('item', 'other'),
    link.replace('example', 'other'),
  ]) {
    assert.equal(page(bad, site, 'item', 'view'), undefined);
  }
  const client = readFileSync('lib/client.js', 'utf8');
  assert.doesNotMatch(client, /["']iframe["']|srcDoc|creation\/preview|get_my_draft_source/);
  assert.doesNotMatch(readFileSync('lib/index.js', 'utf8'), /creation\/preview/);
});

test('only actionable questions and running waits move to the composer', () => {
  const ask = { status: 'needs_input', questions: [{}], buttons: { answer: 'action' } };
  assert.ok(atComposer(ask));
  for (const override of [
    { historyOnly: true },
    { paused: true },
    { code: 'QUESTION_CHANGED' },
    { error_code: 'BUSY' },
    { questions: [] },
    { buttons: {} },
    { status: 'completed' },
  ])
    assert.equal(atComposer({ ...ask, ...override }), false);
  assert.equal(atComposer({ status: 'running', buttons: { cancelWait: 'action' } }), true);
  assert.equal(atComposer({ status: 'running', buttons: { resume: 'action' } }), false);
});

test('questions direct the user to check referenced files even when mentioned only in an option', () => {
  const base = { question: 'Select a color', options: [{ label: 'Green' }] };
  assert.equal(needsWebContext([base]), false);
  for (const value of ['DESIGN.md', '附件', 'slides.PPTX', 'workspace']) {
    assert.ok(needsWebContext([{ ...base, question: value }]));
    assert.ok(needsWebContext([base, { ...base, options: [{ label: 'Read', description: value }] }]));
  }
});

test('confirmation and recovery stay accessible outside the tool log', () => {
  for (const [status, action] of [
    ['login_required', 'authorize'], ['scope_required', 'authorize'],
    ['pending_confirmation', 'confirmCreate'], ['confirmation_expired', 'restore'],
  ]) {
    const v = { status, tool: 'create_task', buttons: { [action]: 'owner' } };
    assert.ok(atComposer(v), status);
    assert.equal(atComposer({ ...v, historyOnly: true }), false);
  }
});

test('only the latest reliable activity determines the phase', () => {
  const progress = Array(4).fill({ name: '加载技能', status: 'completed' });
  const phase = () => creationPhase({ progress, text: '好嘞' });
  assert.equal(phase(), 'preparing');
  for (const [name, status, expected] of [
    ['读取设计参考', 'running', 'preparing'], ['新建文件', 'failed', 'creating'],
    ['新建文件', 'failed', 'creating'], ['编辑文件', 'running', 'making'],
    ['预览检查', 'completed', 'checkingWork'], ['unknown', 'running', 'creating'],
  ]) {
    progress.push({ name, status });
    assert.equal(phase(), expected);
    assert.ok(zh(expected) && en(expected));
  }
});

test('dock keeps uncertain and recoverable submissions until dismissed', () => {
  for (const v of [{ status: 'outcome_unknown' }, { status: 'error', buttons: { restore: 'a' } },
    { status: 'login_required', unresolved: true }, { status: 'completed', notice: true }]) {
    assert.equal(atComposer(v), true);
    assert.equal(atComposer({ ...v, dockHidden: true }), false);
  }
});

test('optional local audit marker is removed at the start or on its own line', async () => {
  const { auditOffer } = await modules('client/display');
  const marker = '[dongleya-card]{"status":"local_ready"}';
  assert.equal(auditOffer(marker), '');
  assert.equal(auditOffer('OK\n' + marker), 'OK');
  assert.equal(auditOffer('OK' + marker), undefined);
  assert.equal(auditOffer('OK\n' + marker.slice(0,-1)), undefined);
});

test('answer submission and fetched historical text describe what the owner is seeing', async () => {
  const { submissionMessage, textResultMessage } = await modules('client/display');
  const v = { tool: 'create_task', status: 'submitting' };
  assert.equal(submissionMessage(v), 'confirmSent');
  const answer = submissionMessage({ ...v, questions: [{ id: 'q' }] });
  assert.equal(answer, 'answerSent');
  assert.match(zh(answer), /回答/);
  assert.match(en(answer), /answer/);
  const history = { status: 'completed', result_kind: 'text', historyOnly: true };
  assert.equal(textResultMessage(history), 'historyText');
  assert.equal(textResultMessage({ ...history, text: 'reply' }), 'textOnly');
  assert.equal(textResultMessage({ ...history, historyOnly: false }), 'textOnly');
});
