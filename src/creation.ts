import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { FixedTokenRejected, LoginRequired, type Activity } from './auth';
import type { Connection, DongleyaApi } from './api';
import { answers, check, keys, parameters, type Action, type Fields, type Result, type View } from './cloud';
import { CreationMcp, CloudError } from './mcp';
import { toolScopes, type CloudTool } from './scopes';

interface Card {
  session: string;
  call: string;
  connection?: string;
  view: View;
  intent?: Fields;
  query?: string;
  expires: number;
  key?: string;
  digest?: string;
  issued?: { expires: number; buttons: View['buttons'] };
  decide?: (yes: boolean) => void;
  cancel?: () => void;
  acceptedAsk?: string;
  answers?: { origin: { round: string; ref: string }; rows: NonNullable<View['answerHistory']>[number] }[];
  restored?: boolean;
  cooldown?: number;
}
interface Flight {
  controller: AbortController;
  subscribers: Set<Card>;
  done: Promise<void>;
}
const active = (v: Result) => ['running', 'submitted', 'needs_input', 'stop_unconfirmed'].includes(v.status);
// A valid wait snapshot may lack a round. It is still authoritative for display,
// but cannot identify the target of a stop or an answer.
function missingRound(v: Result) {
  return (
    v.task_id &&
    !v.round_id &&
    [
      'running',
      'needs_input',
      'completed',
      'failed',
      'insufficient_credits',
      'stopped',
      'stop_unconfirmed',
    ].includes(v.status)
  );
}
const hash = (args: Fields) => createHash('sha256').update(JSON.stringify(args)).digest('hex');
const taskKey = (card: Card) => card.connection + '/' + card.view.task_id;

function patch(card: Card, data: Partial<View>) {
  card.issued = undefined;
  card.view = { ...card.view, ...data, revision: card.view.revision + 1, updated: Date.now() };
}
function update(card: Card, data: Result) {
  patch(card, {
    questions: undefined,
    text: undefined,
    progress: undefined,
    works: undefined,
    works_unavailable: undefined,
    error_code: undefined,
    code: undefined,
    retry_after_sec: undefined,
    required: undefined,
    paused: false,
    ...data,
  });
}
function failure(card: Card, error: unknown, fallback = 'error') {
  const e = error instanceof CloudError ? error : undefined;
  const login = error instanceof LoginRequired;
  const fixed = error instanceof FixedTokenRejected;
  if (e?.retryAfter) card.cooldown = Date.now() + e.retryAfter * 1000;
  const status = login ? 'login_required' : e?.required ? 'scope_required' : fallback;
  patch(card, {
    status,
    code: fixed ? 'FIXED_TOKEN' : login ? undefined : (e?.code ?? 'UNAVAILABLE'),
    required: e?.required ?? (login ? toolScopes[card.view.tool] : undefined),
    retry_after_sec: e?.retryAfter,
  });
}
function publicView(card: Card): View {
  const v = card.view;
  const canRetry =
    card.intent &&
    !card.intent.answers &&
    ['outcome_unknown', 'scope_required', 'login_required'].includes(v.status);
  return {
    ...v,
    retry_ref: canRetry ? v.task_ref : undefined,
    // Generated notes and step labels can contain speculative links. Keep them in the live UI only.
    questions: undefined,
    text: undefined,
    progress: undefined,
    next_action:
      v.tool === 'create_task' && (active(v) || v.status === 'completed') && v.tracking && !v.questions
        ? 'wait'
        : 'end_turn',
  };
}

export class Creation {
  readonly mcp: CreationMcp;
  private cards = new Map<string, Card>();
  private flights = new Map<string, Flight>();
  private writes = new Set<string>();
  private answering = new Map<string, Promise<void>>();
  private timer: NodeJS.Timeout;
  private disposed = false;

  constructor(
    readonly api: DongleyaApi,
    private current: () => boolean,
  ) {
    this.mcp = new CreationMcp(api);
    this.timer = setInterval(() => {
      for (const [ref, card] of this.cards) {
        if (card.expires <= Date.now()) card.intent = undefined;
        if (!card.view.busy && !card.decide && Date.now() - card.view.updated > 3600000)
          this.cards.delete(ref);
      }
    }, 15000);
    this.timer.unref();
  }

  reset() {
    this.mcp.clear();
    for (const card of this.cards.values()) {
      card.decide?.(false);
      card.cancel?.();
      card.intent = undefined;
    }
    this.cards.clear();
  }
  dispose() {
    this.disposed = true;
    clearInterval(this.timer);
    this.reset();
  }

  private newCard(tool: CloudTool, session: string, call: string, ref: string = randomUUID()) {
    const card: Card = {
      session,
      call,
      expires: Date.now() + 900000,
      view: {
        schemaVersion: 2,
        kind: 'cloud',
        base_url: this.api.baseUrl,
        tool,
        task_ref: ref,
        revision: 0,
        updated: Date.now(),
        status: 'checking',
        fixed: this.api.usesFixedToken,
      },
    };
    this.cards.set(ref, card);
    return card;
  }

  private async bind(card: Card) {
    const c = await this.api.snapshot();
    check(!this.disposed && this.current() && c.id === card.connection);
    return c;
  }

  private async remember(card: Card) {
    const v = card.view;
    if (!card.connection || v.fixed) return;
    const entry: Activity = {
      ref: v.task_ref,
      session: card.session,
      task: v.task_id,
      round: v.round_id,
      status: v.status,
      updated: v.updated,
      key: card.key,
      digest: card.digest,
    };
    await this.api.auth.record(card.connection, entry);
  }

  private async restore(session: string, ref: string) {
    if (this.cards.has(ref)) return;
    const c = await this.api.snapshot();
    const entry = (await this.api.auth.activities(c.id)).find((a) => a.ref === ref && session === a.session);
    if (!entry) return;
    const card = this.newCard('wait_task', session, '', ref);
    card.connection = c.id;
    card.restored = true;
    patch(card, {
      status: entry.status === 'submitting' ? 'outcome_unknown' : entry.status,
      task_id: entry.task,
      round_id: entry.round,
      paused: true,
    });
    // A replay is not a new task event. Keep the original sort order.
    card.view.updated = entry.updated;
    return card;
  }

  private async lookup(data: Fields) {
    check(this.current() && typeof data.session === 'string' && data.session);
    const ref = data.ref;
    const card =
      typeof ref === 'string' && ref
        ? (this.cards.get(ref) ?? (await this.restore(data.session, ref)))
        : [...this.cards.values()]
            .reverse()
            .find((c) => c.call && c.call === data.call && c.session === data.session);
    check(card && card.session === data.session);
    if (card.connection && card.view.status !== 'login_required' && card.view.code !== 'FIXED_TOKEN')
      await this.bind(card);
    // A previous tool call may point at an older view of this session's task.
    if (
      card.view.task_id &&
      (card.view.round_id || missingRound(card.view)) &&
      !card.decide &&
      !card.view.busy &&
      !['scope_required', 'outcome_unknown', 'error', 'pending_confirmation'].includes(card.view.status)
    ) {
      const latest = [...this.cards.values()]
        .reverse()
        .find(
          (other) =>
            other.session === card.session &&
            taskKey(other) === taskKey(card) &&
            (other.view.round_id || missingRound(other.view)) &&
            !other.decide &&
            !['scope_required', 'outcome_unknown', 'error', 'pending_confirmation', 'cancelled'].includes(
              other.view.status,
            ),
        );
      if (latest && latest !== card && latest.view.updated >= card.view.updated) return latest;
    }
    return card;
  }

  private available(card: Card): Action[] {
    const v = card.view;
    if (!this.current()) return [];
    if (v.busy) return card.cancel ? ['cancelWait', ...(v.round_id ? ['stop' as const] : [])] : [];
    if (v.status === 'login_required' || v.status === 'scope_required') return v.fixed ? [] : ['authorize'];
    if (v.status === 'pending_confirmation')
      return card.intent && card.expires > Date.now() ? ['confirmCreate', 'dismiss'] : [];
    if (v.status === 'outcome_unknown') {
      const allowed: Action[] = v.task_id ? ['refresh'] : [];
      if (card.intent && card.expires > Date.now() && !(card.cooldown && card.cooldown > Date.now()))
        allowed.push('retrySame');
      return allowed;
    }
    if (missingRound(v)) return ['refresh'];
    if (card.restored) return v.task_id ? ['refresh'] : [];
    if (v.status === 'superseded') return [];
    if (v.status === 'paused' && !v.round_id) return ['refresh', 'resume'];
    if (!v.task_id || v.code === 'NOT_FOUND' || !card.connection || v.status === 'cancelled') return [];
    const available: Action[] = ['refresh'];
    if (active(v) && v.round_id && v.status !== 'stop_unconfirmed') available.push('stop');
    if (v.status === 'needs_input' && v.questions?.length && v.questions[0].ask_id !== card.acceptedAsk)
      available.push('answer');
    else if ((active(v) || (v.paused && v.status === 'paused')) && v.tracking !== false)
      available.push('resume');
    return available;
  }

  // A later wait can replace the card's ref. Keep one in-memory answer log per
  // task, scoped to the same authenticated connection and conversation.
  private answerOwner(card: Card) {
    if (!card.session || !card.connection || !card.view.task_id) return;
    for (const other of this.cards.values()) {
      if (
        other.answers &&
        other.session === card.session &&
        other.connection === card.connection &&
        other.view.task_id === card.view.task_id
      )
        return other;
    }
  }

  async view(data: Fields): Promise<View> {
    const card = await this.lookup(data);
    if (card.cooldown && card.cooldown <= Date.now()) {
      card.cooldown = undefined;
      patch(card, { retry_after_sec: undefined });
    }
    if (!card.issued || card.issued.expires <= Date.now()) {
      card.issued = {
        expires: Date.now() + 300000,
        buttons: Object.fromEntries(this.available(card).map((a) => [a, randomUUID()])),
      };
    }
    const history = [...this.cards.values()]
      .reverse()
      .filter(
        (c) =>
          c.session === card.session &&
          c.connection === card.connection &&
          c.view.task_id &&
          (c.view.round_id || missingRound(c.view)),
      )
      .map(({ view: v }) => ({ ref: v.task_ref, task: v.task_id!, status: v.status, updated: v.updated }));
    const recent = history.filter((item, i) => history.findIndex((x) => x.task === item.task) === i);
    const intent = card.view.status === 'pending_confirmation' ? card.intent : undefined;
    const log = this.answerOwner(card)?.answers;
    return {
      ...card.view,
      historyOnly: card.restored,
      answerHistory: log?.map((entry) => entry.rows),
      answerOrigins: log?.map((entry) => entry.origin),
      query: card.query,
      buttons: card.issued.buttons,
      prompt: intent?.prompt as string | undefined,
      content_mode: intent?.content_mode as string | undefined,
      recent,
    };
  }

  private consume(card: Card, data: Fields, action: Action) {
    check(
      card.view.task_ref === data.ref &&
        card.view.revision === data.revision &&
        card.issued &&
        card.issued.expires > Date.now() &&
        this.available(card).includes(action) &&
        typeof data.nonce === 'string' &&
        card.issued.buttons?.[action] === data.nonce,
    );
    patch(card, {});
  }

  async authorize(data: Fields) {
    const card = await this.lookup(data);
    this.consume(card, data, 'authorize');
    return {
      expected: card.connection,
      required: card.view.status === 'scope_required' ? card.view.required : undefined,
    };
  }

  async act(data: Fields) {
    keys(data, [
      'session',
      'ref',
      'revision',
      'nonce',
      'action',
      ...(data.action === 'answer' ? ['answers'] : []),
    ]);
    const card = await this.lookup(data);
    const action = data.action as Action;
    check(action !== 'authorize');
    const c = await this.bind(card);
    this.consume(card, data, action);
    if (action === 'dismiss') {
      card.decide?.(false);
      patch(card, { status: 'cancelled' });
      card.intent = undefined;
    } else if (action === 'cancelWait') card.cancel?.();
    else if (action === 'confirmCreate' && card.decide) card.decide(true);
    else {
      const v = card.view;
      if (action === 'refresh' && v.status === 'outcome_unknown') {
        const state = await this.mcp.call(c, 'wait_task', { task_id: v.task_id, timeout_sec: 0 });
        // A snapshot alone cannot identify a submission that lost its receipt.
        patch(card, { web_url: state.web_url, progress: state.progress });
        return { ok: true };
      }
      if (action === 'confirmCreate' || action === 'retrySame') {
        check(card.intent && card.expires > Date.now());
        await this.submit(card, c, card.intent, action === 'retrySame');
      } else if (action === 'answer') {
        const items = answers(v.questions!, data.answers);
        const key = taskKey(card);
        check(!this.answering.has(key));
        const submission = this.answer(card, c, items);
        this.answering.set(key, submission);
        try {
          await submission;
        } finally {
          this.answering.delete(key);
        }
      } else if (action === 'stop') await this.stop(card, c);
      if (
        action === 'refresh' ||
        action === 'resume' ||
        (action !== 'stop' && card.view.status === 'running' && card.view.tracking)
      ) {
        card.restored = false;
        void this.wait(card, c, action === 'refresh' ? 0 : 50).catch(() => failure(card, undefined));
      }
    }
    return { ok: true };
  }

  private confirm(card: Card, signal: AbortSignal) {
    patch(card, { status: 'pending_confirmation' });
    return new Promise<boolean>((resolve) => {
      const abort = () => decide(false);
      const timer = setTimeout(abort, 120000);
      const decide = (yes: boolean) => {
        clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        card.decide = undefined;
        patch(card, { status: yes ? 'submitting' : 'cancelled', busy: yes });
        resolve(yes);
      };
      card.decide = decide;
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    });
  }

  async execute(
    tool: CloudTool,
    raw: Fields,
    session: string,
    call: string,
    signal: AbortSignal,
    blocking = true,
  ) {
    const card = this.newCard(tool, session, call);
    try {
      let args: Fields;
      try {
        args = parameters(tool, raw);
      } catch {
        throw new CloudError('INVALID_ARGUMENTS');
      }
      if (tool === 'list_works') card.query = args.query as string | undefined;
      if (tool === 'create_task' && !session) throw new CloudError('SESSION_REQUIRED');
      let retry: Card | undefined;
      if (args.retry_ref) {
        retry = this.cards.get(String(args.retry_ref));
        check(
          retry &&
            retry.session === session &&
            retry.intent &&
            retry.expires > Date.now() &&
            ['login_required', 'scope_required', 'outcome_unknown'].includes(retry.view.status),
        );
        args = retry.intent;
        if (retry.view.status !== 'outcome_unknown') retry.intent = undefined;
      }
      if (tool === 'create_task') {
        if (retry?.view.status === 'outcome_unknown') {
          await this.bind(retry);
          this.cards.delete(card.view.task_ref);
          retry.call = call;
          return publicView(retry);
        }
        card.intent = args;
      }
      const c = await this.api.snapshot();
      check(this.current());
      card.connection = c.id;
      if (retry) check(!args.answers && (!args.task_id || !retry.connection || retry.connection === c.id));
      if (args.task_id) {
        const conflicting = [...this.cards.values()].some(
          (existing) =>
            existing.session === session &&
            existing.connection &&
            existing.connection !== c.id &&
            existing.view.task_id === args.task_id,
        );
        if (conflicting && !raw.task_ref) throw new CloudError('CONNECTION_CHANGED');
        const task = String(args.task_id);
        if (raw.task_ref) {
          const target =
            this.cards.get(String(raw.task_ref)) ?? (await this.restore(session, String(raw.task_ref)));
          check(
            target &&
              target.connection === c.id &&
              target.session === session &&
              target.view.task_id === task,
          );
        }
        const known = [...this.cards.values()]
          .reverse()
          .filter(
            (x) =>
              x.session === session &&
              x.view.task_id === task &&
              x.connection === c.id &&
              x.view.status !== 'superseded' &&
              (x.view.round_id || missingRound(x.view)),
          )
          .sort((a, b) => b.view.updated - a.view.updated)[0]?.view;
        if (tool === 'stop_task') {
          if (known && missingRound(known)) throw new CloudError('ROUND_REQUIRED');
          // A model can pass an older round from conversation history after restart.
          if (!known && !c.fixed) {
            const latest = (await this.api.auth.activities(c.id)).find(
              (entry) => entry.task === task && entry.status !== 'superseded',
            );
            if (latest && missingRound({ task_id: task, round_id: latest.round, status: latest.status })) {
              throw new CloudError('ROUND_REQUIRED');
            }
          }
        }
        if (
          tool === 'stop_task' &&
          known?.round_id &&
          (known.round_id !== args.round_id ||
            ['stopped', 'failed', 'completed', 'insufficient_credits'].includes(known.status))
        )
          throw new CloudError('CREATION_VERSION_CONFLICT');
        patch(card, {
          task_id: task,
          round_id: (args.round_id as string | undefined) ?? known?.round_id,
          web_url: known?.web_url,
          ...(tool === 'wait_task' && known && ['running', 'submitted'].includes(known.status)
            ? { status: known.status, progress: known.progress }
            : {}),
        });
      }
      const tools = await this.mcp.list(c, signal).catch((e) => {
        if (e instanceof LoginRequired || e instanceof FixedTokenRejected) throw e;
        return undefined;
      });
      patch(card, { tracking: tools?.includes('wait_task') ?? c.scopes.includes('creation:read') });
      signal.throwIfAborted();
      await this.bind(card);
      if (tool === 'create_task') {
        if (!blocking) patch(card, { status: 'pending_confirmation' });
        else if (await this.confirm(card, signal)) await this.submit(card, c, args);
        else card.intent = undefined;
      } else if (tool === 'wait_task') await this.wait(card, c, Number(args.timeout_sec), signal);
      else if (tool === 'stop_task') await this.stop(card, c);
      else update(card, await this.mcp.call(c, tool, args, signal));
    } catch (err) {
      failure(card, err);
    }
    return publicView(card);
  }

  private async answer(card: Card, c: Connection, items: ReturnType<typeof answers>) {
    const v = card.view;
    const key = taskKey(card);
    check(v.round_id && !this.writes.has(c.id) && !this.writes.has(key) && !this.flights.has(key));
    this.writes.add(key);
    patch(card, { busy: true });
    try {
      const latest = await this.mcp.call(c, 'wait_task', { task_id: v.task_id, timeout_sec: 0 });
      if (
        !latest.round_id ||
        latest.round_id !== v.round_id ||
        !latest.questions ||
        JSON.stringify(latest.questions) !== JSON.stringify(v.questions)
      ) {
        update(card, latest);
        patch(card, { code: latest.round_id ? 'QUESTION_CHANGED' : 'ROUND_REQUIRED' });
        await this.persistTask(card);
        return;
      }
      const checked = answers(latest.questions, items);
      const accepted = await this.submit(card, c, { task_id: v.task_id, answers: checked });
      // Only the owner view may read this in-memory receipt. Never include it in tool results or storage.
      if (accepted) {
        const rows = latest.questions.map((q, i) => {
          const a = checked[i];
          const values = q.options.filter((o) => a.option_ids.includes(o.id)).map((o) => o.label);
          if (a.text) values.push(a.text);
          return { title: q.header?.trim() || q.question, values };
        });
        const previous = this.answerOwner(card);
        // Submission starts a new round. Attribute the reply to the question we verified.
        const origin = { round: latest.round_id, ref: v.task_ref };
        card.answers = [...(previous?.answers ?? []), { origin, rows }].slice(-4);
        if (previous && previous !== card) previous.answers = undefined;
      }
    } catch (e) {
      failure(card, e);
    } finally {
      this.writes.delete(key);
      patch(card, { busy: false });
    }
  }

  private async submit(card: Card, c: Connection, args: Fields, retry = false) {
    if (this.writes.has(c.id) || (!args.answers && this.writes.has(taskKey(card)))) {
      patch(card, { busy: false, status: 'error', code: 'GENERATION_IN_PROGRESS' });
      return;
    }
    this.writes.add(c.id);
    patch(card, { status: 'submitting', busy: true, code: undefined });
    let sent = false;
    try {
      await this.bind(card);
      if (args.task_id && !retry) {
        const ongoing = this.flights.get(taskKey(card));
        ongoing?.controller.abort();
        await ongoing?.done;
      }
      const digest = hash(args);
      if (retry) check(card.key && digest === card.digest && card.expires > Date.now());
      else {
        card.key = randomUUID();
        card.digest = digest;
        card.intent = args;
        card.expires = Date.now() + 900000;
      }
      await this.remember(card);
      await this.bind(card);
      sent = true;
      const accepted = await this.mcp.call(c, 'create_task', { ...args, idempotency_key: card.key });
      if (Array.isArray(args.answers)) card.acceptedAsk = args.answers[0]?.ask_id;
      update(card, accepted);
      card.intent = undefined;
      await this.persistTask(card);
      return ['submitted', 'running', 'completed'].includes(accepted.status);
    } catch (err) {
      const uncertain =
        sent &&
        err instanceof CloudError &&
        (err.unknownOutcome || err.code === 'IDEMPOTENCY_STORE_UNAVAILABLE');
      failure(card, err, uncertain ? 'outcome_unknown' : 'error');
      if (!uncertain && (card.view.status !== 'scope_required' || args.answers || args.task_id))
        card.intent = undefined;
      if (sent) await this.remember(card).catch(() => {});
    } finally {
      this.writes.delete(c.id);
      patch(card, { busy: false });
    }
  }

  private async persistTask(card: Card) {
    const v = card.view;
    if (!v.task_id) return;
    for (const other of this.cards.values()) {
      if (other === card || taskKey(other) !== taskKey(card) || other.view.busy || other.decide) continue;
      if ((!other.view.round_id && !missingRound(other.view)) || other.view.status === 'outcome_unknown')
        continue;
      if (
        other.view.round_id !== v.round_id ||
        !active(v) ||
        (card.acceptedAsk === other.view.questions?.[0]?.ask_id && card.acceptedAsk)
      ) {
        patch(other, { status: 'superseded', questions: undefined, paused: false });
        other.view.updated = v.updated;
      }
    }
    await this.remember(card).catch(() => patch(card, { code: 'STORAGE' }));
  }

  private async wait(card: Card, c: Connection, seconds: number, signal?: AbortSignal) {
    const key = taskKey(card);
    const task_id = card.view.task_id;
    if (!task_id || signal?.aborted) return;
    if (this.writes.has(c.id)) throw new CloudError('BUSY');
    if (this.writes.has(key)) throw new CloudError('BUSY');
    let flight = this.flights.get(key);
    if (!flight) {
      if (seconds && this.flights.size >= 2) {
        patch(card, { status: 'running', paused: true, code: 'BUSY' });
        return;
      }
      const controller = new AbortController();
      const subscribers = new Set<Card>();
      flight = { controller, subscribers, done: Promise.resolve() };
      this.flights.set(key, flight);
      flight.done = Promise.resolve()
        .then(() => this.poll(c, task_id, seconds, controller.signal, subscribers))
        .finally(() => this.flights.delete(key));
    }
    flight.subscribers.add(card);
    patch(card, { busy: true, paused: false });
    let release!: () => void;
    const interrupted = new Promise<void>((resolve) => {
      release = resolve;
    });
    const abort = () => {
      flight.subscribers.delete(card);
      if (!flight.subscribers.size) flight.controller.abort();
      patch(card, { paused: true, status: card.view.status === 'checking' ? 'paused' : card.view.status });
      release();
    };
    card.cancel = abort;
    signal?.addEventListener('abort', abort, { once: true });
    try {
      await Promise.race([flight.done, interrupted]);
    } finally {
      signal?.removeEventListener('abort', abort);
      card.cancel = undefined;
      patch(card, { busy: false });
    }
  }

  private async poll(
    c: Connection,
    task_id: string,
    seconds: number,
    stop: AbortSignal,
    subscribers: Set<Card>,
  ) {
    const deadline = AbortSignal.timeout(260000);
    const signal = AbortSignal.any([stop, deadline]);
    const until = Date.now() + 260000;
    let backoff = 0,
      saves = 0,
      longs = 0;
    let timeout_sec = seconds;
    try {
      while (!signal.aborted && subscribers.size) {
        const first = subscribers.values().next().value!;
        await this.bind(first);
        if (timeout_sec) longs++;
        let data: Result;
        try {
          data = await this.mcp.call(c, 'wait_task', { task_id, timeout_sec }, signal);
        } catch (err) {
          const rate =
            err instanceof CloudError && (err.httpStatus === 429 || err.code === 'RATE_LIMIT_EXCEEDED');
          if (
            signal.aborted ||
            !(err instanceof CloudError) ||
            backoff >= 2 ||
            (!rate && !['NETWORK', 'TIMEOUT'].includes(err.code))
          )
            throw err;
          const delay = 1000 * (err.retryAfter ?? (backoff + 1) * 2);
          if (delay >= until - Date.now() || longs >= 5) throw err;
          backoff++;
          await sleep(delay, undefined, { signal });
          continue;
        }
        if (signal.aborted || !this.current()) break;
        await this.bind(first);
        if (signal.aborted) break;
        for (const card of subscribers) {
          const old = card.view;
          update(card, data);
          if (data.status === 'needs_input' && data.questions?.[0].ask_id === card.acceptedAsk) {
            patch(card, { questions: undefined, code: 'ALREADY_ANSWERED' });
          }
          if (old.round_id !== data.round_id || old.status !== data.status || (!card.key && longs <= 1))
            await this.persistTask(card);
        }
        if (data.status === 'completed' && data.works_unavailable && saves++ < 2) {
          timeout_sec = 0;
          await sleep(2000 * saves, undefined, { signal });
          continue;
        }
        if (data.status !== 'running') return;
        if (!timeout_sec || longs >= 5) break;
      }
    } catch (err) {
      if (!signal.aborted) {
        for (const card of subscribers) failure(card, err, active(card.view) ? card.view.status : 'error');
      }
    }
    for (const card of subscribers) patch(card, { paused: true });
  }

  private async stop(card: Card, c: Connection) {
    const key = taskKey(card);
    const { task_id, round_id } = card.view;
    check(task_id && round_id);
    const answer = this.answering.get(key);
    if (answer) {
      await answer;
      const changed = [...this.cards.values()].some(
        (item) =>
          taskKey(item) === key &&
          item.view.round_id &&
          (item.view.status === 'outcome_unknown' ||
            (item.view.round_id !== round_id && item.view.status !== 'superseded')),
      );
      if (changed) throw new CloudError('CREATION_VERSION_CONFLICT');
    }
    if (this.writes.has(key) || this.writes.has(c.id)) throw new CloudError('BUSY');
    this.writes.add(key);
    try {
      const flight = this.flights.get(key);
      flight?.controller.abort();
      await flight?.done;
      await this.bind(card);
      if ([...this.cards.values()].some((other) => taskKey(other) === key && missingRound(other.view))) {
        throw new CloudError('ROUND_REQUIRED');
      }
      patch(card, { busy: true });
      try {
        const stopped = await this.mcp.call(c, 'stop_task', { task_id, round_id });
        update(card, stopped);
      } catch (e) {
        if (
          !(e instanceof CloudError) ||
          (!e.unknownOutcome && !['CREATION_STOP_UNCONFIRMED', 'CREATION_VERSION_CONFLICT'].includes(e.code))
        ) {
          failure(card, e);
          return;
        }
        const conflict = e.code === 'CREATION_VERSION_CONFLICT';
        patch(card, {
          status: conflict ? 'superseded' : 'stop_unconfirmed',
          code: e.code,
          questions: undefined,
        });
        if (card.view.tracking !== false) {
          for (const delay of [0, 2000, 5000]) {
            if (delay) await sleep(delay);
            await this.bind(card);
            const actual = await this.mcp
              .call(c, 'wait_task', { task_id, timeout_sec: 0 })
              .catch(() => undefined);
            if (!actual) break;
            const different = actual.round_id !== undefined && actual.round_id !== round_id;
            if (!actual.round_id && active(actual)) {
              update(card, actual);
              patch(card, {
                status: conflict ? actual.status : 'stop_unconfirmed',
                code: conflict ? 'CREATION_VERSION_CONFLICT' : 'ROUND_REQUIRED',
              });
              break;
            }
            if (different || conflict || !active(actual)) {
              update(card, actual);
              if (conflict || different) patch(card, { code: 'CREATION_VERSION_CONFLICT' });
              break;
            }
          }
        }
      }
      await this.persistTask(card);
    } finally {
      this.writes.delete(key);
      patch(card, { busy: false });
    }
  }
}
