import { useEffect, useState, useId, useRef, useSyncExternalStore, type ReactNode } from 'react';
import {
  atComposer,
  auditOffer,
  creationPhase,
  waitingTime,
  submissionMessage,
  textResultMessage,
  needsWebContext,
  panelStart,
  showLibrary,
  type PanelRefs,
  answerError,
  answerFor,
  contentLabel,
  questionHeading,
  retryMessage,
  selection,
  siteBadge,
  type Draft,
} from './display';
import { Glyph, Heading, Works } from './presentation';
import {
  activeWaits,
  cloudResult,
  answerSlot,
  displaySlots,
  receiptFor,
  scheduleView,
  withReceipt,
  type Timeline,
  type Receipt,
} from './history';
import { answers, page, type View, type Action, type Question } from '../cloud';
import { scopes, toolScopes } from '../scopes';
import { dictionaries, localeNamespace, type Translate, type MessageKey } from './i18n';
import { accountChanged, clearVisibleResults, requestLogin, safeAuthorizeUrl, loginErrorKey, LoginRequestError } from './login';

type DockRefs = { refs: string[]; accountRevision?: string };
const pending = new Map<string, Promise<View | DockRefs>>();
export function post(path: 'creation/view', params: { session: string; dock: true; watch: true }): Promise<DockRefs>;
export function post(path: string, params: object): Promise<View>;
export async function post(path: string, params: object): Promise<View | DockRefs> {
  const body = JSON.stringify(params);
  if (path === 'creation/view' && pending.has(body)) return pending.get(body)!;
  const request = fetch('/api/dongleya/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    cache: 'no-store',
  }).then(async (response) => {
    if (!response.ok) throw new Error('unavailable');
    return response.json();
  });
  if (path === 'creation/view') pending.set(body, request);
  try {
    return await request;
  } finally {
    if (pending.get(body) === request) pending.delete(body);
  }
}
function label(t: Translate, code: string) {
  return Object.hasOwn(dictionaries.zh, code) ? t(code as MessageKey) : t('statusUnknown');
}
function Link({
  url,
  children,
  className = 'dongleya-secondary',
}: {
  url?: string;
  children: string;
  className?: string;
}) {
  return url ? (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : null;
}
function QuestionForm({
  qs,
  children,
  t,
  send,
  busy,
}: {
  qs: Question[];
  children: React.ReactNode;
  t: Translate;
  send: (a: unknown) => void;
  busy: boolean;
}) {
  const [draft, set] = useState<Draft[]>(() => qs.map(() => ({ ids: [], text: new Map() })));
  const [bad, error] = useState(-1);
  const [index, go] = useState(0);
  const [folded, fold] = useState(false);
  const costId = useId();
  const lastQuestion = index === qs.length - 1;
  function move(i: number) {
    error(-1);
    go(i);
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = e.currentTarget.querySelectorAll('fieldset');
    const raw = qs.map((q, i) => answerFor(q, draft[i]));
    for (let i = 0; i <= index; i++) {
      try {
        answers([qs[i]], [raw[i]]);
      } catch {
        error(i);
        go(i);
        requestAnimationFrame(() => (fields[i]?.querySelector('textarea') ?? fields[i])?.focus());
        return;
      }
    }
    error(-1);
    if (index < qs.length - 1) move(index + 1);
    else send(answers(qs, raw));
  }
  return (
    <form className="dly-ask" onSubmit={submit}>
      <div className="dly-ask-scroll" key={index} hidden={folded}>
        {children}
        {qs.map((q, i) => {
          const d = draft[i];
          const option = selection(q, d);
          const input = option?.input;
          const key = option?.id ?? '';
          const edit = (next: Draft) => {
            if (bad === i) error(-1);
            set((old) => old.map((v, index) => (i === index ? next : v)));
          };
          const heading = questionHeading(q.header, i, qs.length);
          const textField = (
            <label className="dly-note-input">
              {input?.label ?? t(input || d.ids.length ? 'extraText' : 'writeAnswer')}
              {input?.required && ' *'}
              <textarea
                rows={2}
                maxLength={input?.max_length ?? 2000}
                placeholder={input?.placeholder}
                aria-required={input?.required}
                aria-invalid={bad === i}
                value={d.text.get(key) ?? ''}
                onChange={(e) => edit({ ...d, text: new Map(d.text).set(key, e.target.value) })}
              />
            </label>
          );
          return (
            <fieldset key={q.id} hidden={index !== i} disabled={busy || index !== i} tabIndex={-1}>
              {heading && <legend>{heading}</legend>}
              <strong>{q.question}</strong>
              {q.options.map((o) => (
                <div key={o.id}>
                  <label className="dly-option">
                    <input
                      type={q.multi_select ? 'checkbox' : 'radio'}
                      name={q.id}
                      checked={d.ids.includes(o.id)}
                      disabled={
                        q.multi_select &&
                        !d.ids.includes(o.id) &&
                        (d.ids.length >= 4 || Boolean(option && o.input))
                      }
                      onChange={(e) =>
                        edit({
                          ...d,
                          ids: !q.multi_select
                            ? [o.id]
                            : e.target.checked
                              ? [...d.ids, o.id]
                              : d.ids.filter((id) => id !== o.id),
                        })
                      }
                    />
                    <span>
                      {o.label}
                      {o.description && <small>{o.description}</small>}
                    </span>
                  </label>
                  {option === o && textField}
                </div>
              ))}
              {!option && q.options.length > 0 && (
                <button
                  type="button"
                  className="dly-text-link"
                  aria-expanded={!!d.expanded}
                  onClick={() => edit({ ...d, expanded: !d.expanded })}
                >
                  {t(d.expanded ? 'hideNote' : d.ids.length ? 'addNote' : 'writeAnswer')}
                </button>
              )}
              {!option && (d.expanded || !q.options.length) && textField}
              {bad === i && <p role="alert">{t(answerError(q, d))}</p>}
            </fieldset>
          );
        })}
      </div>
      {!folded && lastQuestion && (
        <div className="dly-cost dly-answer-cost" id={costId}>
          <Glyph name="info" />
          <span>{t('answerCost')}</span>
        </div>
      )}
      <div className="dly-row dly-question-nav">
        <button
          type="button"
          className="dly-text-link dly-fold"
          aria-expanded={!folded}
          onClick={() => fold(!folded)}
        >
          {t(folded ? 'showQuestions' : 'foldQuestions')} <Glyph name="down" />
        </button>
        {!folded && (
          <>
            {index > 0 && (
              <button
                type="button"
                disabled={busy}
                className="dongleya-secondary"
                onClick={() => move(index - 1)}
              >
                {t('previousQuestion')}
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="dongleya-primary"
              aria-describedby={lastQuestion ? costId : undefined}
            >
              {t(lastQuestion ? 'submitAnswer' : 'nextQuestion')}
            </button>
          </>
        )}
      </div>
    </form>
  );
}

function Connect({
  v,
  session,
  t,
  refresh,
}: {
  v: View;
  session: string;
  t: Translate;
  refresh: () => void;
}) {
  const [detach, allow] = useState(false);
  const [notice, show] = useState<MessageKey>();
  const attempt = v.loginAttempt;
  const [authorize, setAuthorize] = useState<string>();
  const [sending, lock] = useState(false);
  const [consumed, consume] = useState<number>();
  const acting = useRef(false);
  const busy = sending || consumed === v.revision || !!v.busy;
  useEffect(() => { show(undefined); }, [attempt, v.loginIssue]);
  async function login(cancel = false) {
    if (busy || acting.current) return;
    acting.current = true;
    lock(true);
    let tab: Window | null = null;
    try {
      if (cancel && attempt) {
        await requestLogin('cancel', v.base_url, undefined, { attempt_id: attempt });
        consume(v.revision);
      } else if (!attempt) {
        if (!('dshDesktop' in window)) tab = window.open('about:blank', '_blank');
        if (tab) tab.opener = null;
        const start = await requestLogin('start', v.base_url, undefined, {
          session,
          ref: v.task_ref,
          nonce: v.buttons?.authorize,
          revision: v.revision,
          scopes,
          allowDetach: detach,
        });
        const href = safeAuthorizeUrl(start);
        if (!href || !start.attempt_id) throw new Error();
        consume(v.revision);
        setAuthorize(href);
        if (tab) tab.location.replace(href);
        else window.open(href, '_blank', 'noopener,noreferrer');
        tab = null;
        show(undefined);
      }
      refresh();
    } catch (e) {
      tab?.close();
      show(e instanceof LoginRequestError ? loginErrorKey(e.code) : 'loginFailed');
      refresh();
    } finally {
      acting.current = false;
      lock(false);
    }
  }
  if (v.fixed) return <p>{t('fixedCloud')}</p>;
  return (
    <div className="dly-connect">
      {v.required && <strong>{t('scopeRequired', { permission: t(v.required) })}</strong>}
      <small>{t(v.required?.startsWith('creation:') ? 'chooseCreationAccess' : 'chooseAccess')}</small>
      {v.status === 'scope_required' && <p>{t('rotateCloud')}</p>}
      {notice === 'active_tasks' && (
        <label>
          <input type="checkbox" checked={detach} onChange={(e) => allow(e.target.checked)} />
          {t('detachCloud')}
        </label>
      )}
      <div className="dly-row">
        <button type="button" className="dongleya-primary" disabled={busy} onClick={() => void login()}>
          {t(attempt ? 'loginCheckStatus' : v.status === 'scope_required' ? 'addAccess' : 'accountConnect')}
        </button>
        {attempt && (
          <button
            type="button"
            className="dongleya-secondary"
            disabled={busy}
            onClick={() => void login(true)}
          >
            {t('cancelAuthorization')}
          </button>
        )}
      </div>
      {attempt && authorize && (
        <Link url={authorize} className="dly-text-link">
          {t('goAuthorize')}
        </Link>
      )}
      {attempt && <p role="status">{t('loginPendingNotice')}</p>}
      {notice && !v.loginIssue && <p role="status">{t(notice)}</p>}
      {v.loginIssue && <p role="alert">{t(loginErrorKey(v.loginIssue))}</p>}
    </div>
  );
}

const buttons: Partial<Record<Action, MessageKey>> = {
  confirmCreate: 'startCloud',
  edit: 'editBrief',
  restore: 'restoreBrief',
  dismiss: 'cancelCloud',
  stop: 'stopCloud',
  cancelWait: 'pauseCloud',
  dismissNotice: 'dismissNotice',
  verifyLogin: 'verifyLogin',
  retrySame: 'retryCloud',
  resume: 'resumeCloud',
  refresh: 'refreshCloud',
};
// Only one mounted surface owns the form. A collapsed tool view can hand it to the panel.
// The wait tool may finish before the user answers. Keep only live references in the dock.
const dockRefs = new Map<string, { session: string; ref: string }>();
function useDockRef(session: string, ref?: string) {
  const id = useId();
  useEffect(() => {
    if (!ref) return;
    dockRefs.set(id, { session, ref });
    notify();
    return () => {
      dockRefs.delete(id);
      notify();
    };
  }, [session, id, ref]);
}

const mounts = new Map<string, Map<string, number>>();
const watchers = new Set<() => void>();
function notify() {
  watchers.forEach((f) => f());
}
function subscribe(f: () => void) {
  watchers.add(f);
  return () => {
    watchers.delete(f);
  };
}
function useOwner(ref: string | undefined, priority: number) {
  const id = useId();
  useEffect(() => {
    if (!ref) return;
    const group = mounts.get(ref) ?? new Map();
    group.set(id, priority);
    mounts.set(ref, group);
    notify();
    return () => {
      group.delete(id);
      if (!group.size) mounts.delete(ref);
      notify();
    };
  }, [ref, priority, id]);
  return useSyncExternalStore(subscribe, () => {
    const group = ref && mounts.get(ref);
    if (!group) return false;
    return [...group.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] === id;
  });
}
// The host may display the same audit in both the tool details and the end of the turn.
const auditKeys = new WeakMap<object, string>();
let auditSequence = 0;
export function auditKey(message: object, call?: string) {
  if (call) return call;
  if (!auditKeys.has(message)) auditKeys.set(message, 'audit-' + ++auditSequence);
  return auditKeys.get(message)!;
}

export function DraftSettings({ id, session, open, t, tail }: {
  id: string; session?: string; open: () => void; t: Translate; tail?: boolean;
}) {
  const key = JSON.stringify(['local', session, id]);
  const owned = useOwner(key, tail ? 2 : 1);
  if (!owned) return null;
  const button = <button type="button" className="dongleya-secondary" onClick={open}>{t('draftSettings')}</button>;
  return tail ? <div className="dly-card">{button}</div> : button;
}

type Props = {
  settings?: () => void;
  session: string;
  call?: string;
  refId?: string;
  t: Translate;
  open?: (ref: string) => void;
  panel?: boolean;
  inactive?: boolean;
  query?: string;
  nextPage?: (cursor: string) => void;
  openInPanel?: (ref: string) => void;
  tail?: boolean;
  wasQuestion?: boolean;
  questionRound?: string;
  phase?: string;
  resultRevision?: number;
  saved?: Receipt;
  dock?: boolean;
};
function Panel({ refId, session, t, saved, settings }: Props) {
  const [refs, change] = useState<PanelRefs>();
  const [query, search] = useState('');
  const [failed, fail] = useState(false);
  const [busy, lock] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    function clear() {
      change(undefined);
      search('');
      retry(n => n + 1);
    }
    window.addEventListener(accountChanged, clear);
    return () => window.removeEventListener(accountChanged, clear);
  }, []);
  useEffect(() => {
    let live = true;
    post('creation/view', { ref: refId, session })
      .then((v) => {
        if (!live) return;
        change(panelStart(v));
        search(v.query ?? '');
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [session, refId, attempt]);
  if (!refs)
    return (
      <div className="dly-empty">
        {failed ? (
          <button
            className="dongleya-secondary"
            onClick={() => {
              fail(false);
              retry((n) => n + 1);
            }}
          >
            {t('refreshCloud')}
          </button>
        ) : (
          t('working')
        )}
      </div>
    );
  const state = refs;
  const library = state.tab === 'library';
  async function load(cursor?: string) {
    if (busy) return;
    lock(true);
    fail(false);
    try {
      const next = await post('works', {
        session,
        ref: state.library ?? refId,
        query: query.trim() || undefined,
        cursor,
      });
      change((old) => old && showLibrary(old, next.task_ref));
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  const props = { settings, session, t, panel: true, saved };
  return (
    <section className="dly-panel">
      <div className="dly-tabs" role="group" aria-label={t('panelTitle')}>
        <button aria-pressed={!library} onClick={() => change({ ...state, tab: 'task' })}>
          {t('myTasks')}
        </button>
        <button
          aria-pressed={library}
          onClick={() => {
            change({ ...state, tab: 'library' });
            if (!state.library && !busy) void load();
          }}
        >
          {t('openWorks')}
        </button>
      </div>
      <div hidden={library}>
        {state.task ? (
          <Card key={state.task} {...props} inactive={library} refId={state.task} />
        ) : (
          <p className="dly-empty">{t('noTasks')}</p>
        )}
      </div>
      <div hidden={!library}>
        <form
          className="dly-search"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <input
            type="search"
            maxLength={100}
            value={query}
            disabled={busy}
            aria-label={t('searchCloud')}
            placeholder={t('searchCloud')}
            onChange={(e) => search(e.target.value)}
          />
          <button className="dongleya-secondary" disabled={busy}>
            {t('searchAction')}
          </button>
        </form>
        {failed && <p role="alert">{t('worksFailed')}</p>}
        {busy && (
          <p className="dly-empty" role="status">
            {t('checking')}
          </p>
        )}
        {state.library && !busy && (
          <Card
            key={state.library}
            {...props}
            refId={state.library}
            inactive={!library}
            query={query}
            nextPage={load}
            openInPanel={(task) => change(old => old && { ...old, task, tab: 'task' })}
          />
        )}
      </div>
    </section>
  );
}
function DockMenu({ label, children }: { label: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="dly-text-link dly-dock-toggle"
        aria-controls={id}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {label}
        <Glyph name="down" />
      </button>
      <div id={id} className="dly-dock-details" hidden={!expanded}>
        {children}
      </div>
    </>
  );
}

function AnswerSummary({
  slot,
  rows,
  title,
}: {
  slot: ReturnType<typeof answerSlot>;
  rows: NonNullable<View['answerHistory']>[number];
  title: string;
}) {
  const owned = useOwner(slot.priority ? slot.key : undefined, slot.priority);
  if (!owned) return null;
  return (
    <section className="dly-card dly-answered">
      <strong>
        <Glyph name="check" />
        {title}
      </strong>
      <dl>
        {rows.map((row, j) => (
          <div key={j}>
            <dt>{row.title}</dt>
            <dd>{row.values.join(' · ')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Countdown({ until, t, editing }: { until: number; t: Translate; editing: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((until - performance.now()) / 1000));
  return (
    <>
      <small role="timer">{t('confirmTime', { seconds })}</small>
      {editing && seconds <= 20 && <strong role="status">{t('confirmSoon')}</strong>}
    </>
  );
}

type BriefDraft = { ref: string; revision: number; prompt: string; mode: string };

function BriefEditor({
  v,
  t,
  busy,
  draft,
  change,
  save,
  cancel,
}: {
  draft: BriefDraft;
  change: (next: BriefDraft) => void;
  v: View;
  t: Translate;
  busy: boolean;
  save: (data: { prompt: string; content_mode?: string }) => void;
  cancel: () => void;
}) {
  const { prompt, mode } = draft;
  const unsupported = !!mode && !v.modes?.includes(mode);
  return (
    <div className="dly-editor">
      <label>
        {t('briefLabel')}
        <textarea
          value={prompt}
          maxLength={20000}
          rows={5}
          disabled={busy}
          onChange={(e) => change({ ...draft, prompt: e.target.value })}
        />
      </label>
      <label>
        {t('modeLabel')}
        <select value={mode} disabled={busy} onChange={(e) => change({ ...draft, mode: e.target.value })}>
          <option value="">{t('autoMode')}</option>
          {unsupported && <option value={mode} disabled>{contentLabel(t, mode)}</option>}
          {v.modes?.map((m) => (
            <option key={m} value={m}>
              {contentLabel(t, m)}
            </option>
          ))}
        </select>
      </label>
      <div className="dly-row">
        <button
          type="button"
          className="dongleya-primary"
          disabled={busy || !prompt.trim() || unsupported}
          onClick={() => save({ prompt, content_mode: mode || undefined })}
        >
          {t('saveBrief')}
        </button>
        <button type="button" className="dongleya-secondary" disabled={busy} onClick={cancel}>
          {t('cancelEdit')}
        </button>
      </div>
    </div>
  );
}

// An action in the dock must also wake a resting turn tail or sidebar.
// Share the click immediately. Only the service can report acceptance or a result.
const confirmingCards = new Set<string>();
const refreshers = new Set<(session: string, ref: string, round?: string) => void>();
function completedRound(v?: View) {
  if (v?.status === 'completed' && v.task_id && v.round_id)
    return JSON.stringify([v.base_url, v.task_id, v.round_id]);
}

function Card({
  settings,
  session,
  call,
  refId,
  t,
  open,
  panel,
  inactive,
  query,
  nextPage,
  openInPanel,
  tail,
  wasQuestion,
  questionRound,
  phase,
  resultRevision,
  saved,
  dock,
}: Props) {
  const [live, set] = useState<View>();
  const [sending, lock] = useState(false);
  const [consumed, remember] = useState<{ ref: string; revision: number }>();
  const confirmKey = JSON.stringify([session, live?.task_ref, live?.revision]);
  const confirming = useSyncExternalStore(subscribe, () => confirmingCards.has(confirmKey));
  const busy = sending || !!(consumed && consumed.ref === live?.task_ref && consumed.revision === live.revision);
  const [error, show] = useState<MessageKey>();
  const [tick, rerender] = useState(0);
  const [selected, select] = useState<string>();
  const focus = selected ?? refId;
  const loginAttempt = useRef<string | undefined>(undefined);
  const generation = useRef(0);
  const [editor, edit] = useState<BriefDraft>();
  const [parent, back] = useState<string>();
  const [verified, verify] = useState<string>();
  const acting = useRef(false);
  const ref = live?.task_ref;
  useEffect(() => {
    function clear() {
      pending.clear();
      generation.current++;
      loginAttempt.current = undefined;
      set(undefined);
      edit(undefined);
      select(undefined);
      back(undefined);
      verify(undefined);
      remember(undefined);
      rerender(n => n + 1);
    }
    window.addEventListener(accountChanged, clear);
    return () => window.removeEventListener(accountChanged, clear);
  }, []);
  const round = completedRound(live);
  useEffect(() => {
    const wake = (owner: string, id: string, changedRound?: string) => {
      if ((owner === session && id === ref) || (changedRound && changedRound === round)) rerender(n => n + 1);
    };
    refreshers.add(wake);
    return () => { refreshers.delete(wake); };
  }, [session, ref, round]);
  const refresh = (changedRound?: string) => {
    if (ref) {
      pending.delete(JSON.stringify({ session, ref }));
      if (call) pending.delete(JSON.stringify({ session, call }));
      refreshers.forEach(wake => wake(session, ref, changedRound));
    }
    else rerender(n => n + 1);
  };
  useEffect(() => {
    if (inactive) return;
    // The final block may only supply a ref we already resolved by call ID.
    // Keep that completed view mounted. Manual refreshes still revalidate it.
    if (phase === 'result' && focus && live?.task_ref === focus && live.revision === resultRevision && tick === 0 &&
        live.status === 'completed' && !live.busy && !live.retry_after_sec) return;
    const owner = generation.current;
    let cancelled = false,
      failures = 0,
      ref = focus;
    let unsubscribe: (() => void) | undefined;
    async function load() {
      if (cancelled) return;
      if (!document.hidden) {
        try {
          let next = await post('creation/view', ref ? { session, ref } : { session, call });
          if (cancelled || generation.current !== owner) return;
          if (tail && next.historyOnly && next.status === 'completed' && next.round_id &&
              !next.code && !next.result_kind && !next.works && !next.works_unavailable &&
              !withReceipt(next, saved).works) {
            next = await post('creation/view', { session, ref: next.task_ref, recover: true });
          }
          if (cancelled || generation.current !== owner || next.schemaVersion !== 2 || next.kind !== 'cloud') return;
          ref = next.task_ref;
          if (loginAttempt.current && !next.loginAttempt && !next.loginIssue) {
            clearVisibleResults();
            return;
          }
          loginAttempt.current = next.loginAttempt;
          const remaining = next.confirmRemainingMs ?? (next.confirmUntil && next.confirmUntil - Date.now());
          set(remaining === undefined ? next : { ...next, confirmUntil: performance.now() + remaining });
          show(previous => previous === 'staleCloud' || previous === 'history' ? undefined : previous);
          failures = 0;
          const expiresIn = next.recoveryRemainingMs || next.reconcileRemainingMs;
          if (expiresIn && !next.busy && !next.retry_after_sec) {
            const timer = setTimeout(load, expiresIn + 50);
            unsubscribe = () => clearTimeout(timer);
            return;
          }
          if (
            !next.busy &&
            !next.loginAttempt &&
            !(next.status === 'login_required' && !next.dockHidden && next.buttons?.authorize) &&
            !next.retry_after_sec &&
            (next.paused ||
              !['checking', 'pending_confirmation', 'submitting', 'needs_input', 'running'].includes(
                next.status,
              ))
          )
            return;
        } catch {
          if (cancelled) return;
          if (++failures >= 4) {
            show('history');
            set(undefined);
            return;
          }
        }
      }
      if (ref && !failures) unsubscribe = scheduleView(session, ref, load);
      else {
        const timer = setTimeout(load, failures ? 450 : 1800);
        unsubscribe = () => clearTimeout(timer);
      }
    }
    void load();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [session, call, focus, tick, phase, resultRevision, inactive, tail, saved]);
  const v = live && withReceipt(live, saved);
  const interactive = v && atComposer(v);
  useDockRef(session, !dock && !panel && interactive ? v.task_ref : undefined);
  const visible = !inactive && (!dock || interactive);
  const slots = v && displaySlots(session, v);
  // Prefer the result turn for the work and the question turn for its answers.
  const resultTurn =
    tail && saved && saved.round_id === v?.round_id && v?.status === 'completed' && v.works?.length;
  const complete = v?.status === 'completed' && !!v.works?.length && !v.works_unavailable;
  // Keep a single work at its original turn. With the turn unmounted the dock
  // takes over again, including the validated Open action.
  const priority = resultTurn ? 8 : tail && complete ? 7 : dock ? 6 : tail ? 4 : panel ? 2 : 1;
  const note = useOwner(visible && slots && (tail || (dock && complete)) ? 'notice/' + slots.card : undefined,
    dock ? 6 : tail ? 4 : 0);
  const owned = useOwner(visible ? slots?.card : undefined, priority);
  const resolved = wasQuestion && v?.status === 'completed';
  const group = visible && !dock && !panel ? slots?.answers : undefined;
  const summary =
    group &&
    v?.answerHistory
      ?.map((rows, i) => {
        const origin = v.answerOrigins?.[i];
        const slot = origin
          ? answerSlot(group, origin, refId, questionRound, !!tail)
          : { key: group + '/' + i, priority: wasQuestion ? 3 : tail ? 2 : 1 };
        if (!slot.priority) return null;
        const title = t(resolved && !owned ? 'answeredCompleted' : 'answeredCloud');
        return <AnswerSummary key={slot.key} slot={slot} rows={rows} title={title} />;
      })
      .filter(Boolean);
  const submitting = confirming && v?.status === 'pending_confirmation';
  const elapsed = waitingTime(v?.waitingMs);
  const clock = elapsed && v?.status === 'running' && !v.paused &&
    <small className="dly-elapsed" role="timer">{t('waitTime', { time: elapsed })}</small>;
  if (v && !owned && !panel) {
    if (dock && complete && note && v.buttons?.dismissNotice)
      return (
        <div className="dly-card dly-finished" data-dock data-status="completed">
          <Glyph name="check" />
          <span role="status">{t('workNotice')}</span>
          <button className="dly-text-link" type="button" disabled={busy} onClick={() => void act('dismissNotice')}>
            {t('dismissNotice')}
          </button>
        </div>
      );
    if (tail && note && !complete) {
      const state = submitting ? 'submitting' : v.status;
      const line = state === 'submitting' && v.code !== 'CHECKING_SUBMISSION' ? t(submissionMessage(v)) :
        state === 'running' && !v.paused && !v.code ? t('liveCreation') :
        state === 'running' && v.paused ? t('pausedCloud') :
        state === 'completed' ? t(v.result_kind === 'text' ? textResultMessage(v) :
          v.result_kind === 'empty' ? 'emptyResult' : 'missingWorks') :
        ['submitted', 'needs_input', 'outcome_unknown', 'failed', 'error', 'stopped', 'insufficient_credits',
          'stop_unconfirmed'].includes(state) ? label(t, state) : undefined;
      if (line) return (
        <>
          {summary}
          <div className="dly-turn-status" data-status={state}>
            <span role="status">{line}</span>{clock}
          </div>
        </>
      );
    }
    if (visible && resolved && !summary?.length)
      return (
        <div className="dly-resolved">
          <Glyph name="check" />
          {t('completedAfterQuestion')}
        </div>
      );
    return summary || null;
  }
  if (!v) return dock ? null :
    <div className="dly-card">{t(error ?? (tail && saved ? 'historyLoading' : 'working'))}</div>;
  const editing = editor?.ref === v.task_ref && editor.revision === v.revision && !!v.buttons?.edit;
  const selectedMode = editing ? editor.mode : v.content_mode;
  async function act(action: Action, extra: object = {}) {
    if (busy || acting.current || !v) return;
    const view = v;
    acting.current = true;
    if (action === 'confirmCreate') {
      confirmingCards.add(confirmKey);
      notify();
    }
    lock(true);
    show(undefined);
    try {
      const next = await post('creation/act', {
        session,
        ref: view.task_ref,
        revision: view.revision,
        nonce: view.buttons?.[action],
        action,
        ...extra,
      });
      if (['confirmCreate', 'answer', 'retrySame', 'restore', 'dismiss'].includes(action))
        remember({ ref: view.task_ref, revision: view.revision });
      if (next.task_ref && action === 'openTask' && openInPanel) {
        openInPanel(next.task_ref);
      } else if (next.task_ref) {
        if (action === 'openTask') back(view.task_ref);
        set(undefined);
        select(next.task_ref);
      }
      if (action === 'restore' && editor?.ref === view.task_ref && typeof next.revision === 'number')
        edit({ ...editor, revision: next.revision });
      else {
        if (action === 'edit' && editor)
          set({ ...view, prompt: editor.prompt, content_mode: editor.mode || undefined, buttons: {} });
        edit(undefined);
      }
    } catch {
      show('staleCloud');
    } finally {
      acting.current = false;
      if (action === 'confirmCreate' && confirmingCards.delete(confirmKey)) notify();
      lock(false);
      refresh(action === 'refresh' ? round : undefined);
    }
  }
  async function list(cursor?: string) {
    if (!v) return;
    const view = v;
    lock(true);
    show(undefined);
    try {
      const next = await post('works', {
        session,
        ref: view.task_ref,
        query: view.query,
        cursor,
      });
      set(undefined);
      select(next.task_ref);
    } catch {
      show('staleCloud');
    } finally {
      lock(false);
    }
  }
  const openTask = v.buttons?.openTask ? (task_id: string) => void act('openTask', { task_id }) : undefined;
  const title = submitting ? t('submitting') : v.loginAttempt ? t('awaitingLogin') :
    v.code === 'CHECKING_SUBMISSION'
      ? t('checkingSubmission')
      : resolved
        ? t('completedAfterQuestion')
        : v.status === 'running'
          ? t(v.paused ? (v.code ? 'trackingUnknown' : 'paused') : creationPhase(v))
          : label(t, v.status);
  const showSite = siteBadge(v.base_url, v.status);
  const taskUrl = v.task_id && page(v.web_url, v.base_url, v.task_id, 'chat');
  const asking = owned && v.status === 'needs_input' && !!v.questions && !!v.buttons?.answer;
  const compact = dock && v.status === 'running' && !v.paused;
  const taskInDetails = complete || v.status === 'running';
  const controls = (
    <div className="dly-row">
      {(Object.keys(buttons) as Action[])
        .filter(
          (a) =>
            v.buttons?.[a] &&
            !(a === 'refresh' && complete) &&
            !((tail || panel) && complete && a === 'dismissNotice') &&
            (!compact || a === 'stop' || a === 'cancelWait'),
        )
        .map((a) => (
          <button
            key={a}
            type="button"
            disabled={busy || (a === 'confirmCreate' && !!v.confirmUntil && performance.now() >= v.confirmUntil)}
            className={
              ['confirmCreate', 'resume', 'retrySame', 'restore'].includes(a)
                ? 'dongleya-primary'
                : 'dongleya-secondary'
            }
            onClick={(event) =>
              a === 'stop' && event.detail > 1 ? undefined :
              a === 'edit'
                ? edit({
                    ref: v.task_ref,
                    revision: v.revision,
                    prompt: v.prompt ?? '',
                    mode: v.content_mode ?? '',
                  })
                : void act(a)
            }
          >
            {a === 'stop' && <Glyph name="stop" />}
            {a === 'refresh' && <Glyph name="refresh" />}
            {t(buttons[a]!)}
          </button>
        ))}
      {v.buttons?.nextTasks && (
        <button
          type="button"
          className="dongleya-secondary"
          disabled={busy}
          onClick={() => void act('nextTasks')}
        >
          {t('nextCloud')}
        </button>
      )}
      {v.tool === 'list_works' && v.next_cursor && (!panel || query?.trim() === (v.query ?? '')) && (
        <button
          className="dongleya-secondary"
          disabled={busy}
          onClick={() => (nextPage ? nextPage(v.next_cursor!) : void list(v.next_cursor))}
        >
          {t('nextCloud')}
        </button>
      )}
      {!taskInDetails && !asking && (
        <Link className="dly-text-link" url={taskUrl}>
          {t('openTask')}
        </Link>
      )}
    </div>
  );
  const details = (
    <div className="dly-meta">
      {asking && controls}
      {compact && (
        <div className="dly-row dly-account-links">
          <Link className="dly-text-link" url={taskUrl}>
            {t('openTask')}
          </Link>
          {open && (
            <button type="button" className="dly-text-link" onClick={() => open(v.task_ref)}>
              {t('openPanel')}
            </button>
          )}
        </div>
      )}
      {!showSite && <span>{new URL(v.base_url).host}</span>}
      {v.task_id && (
        <span>
          {t('taskId')} <code>{v.task_id}</code>
        </span>
      )}
      {v.round_id && (
        <span>
          {t('roundId')} <code>{v.round_id}</code>
        </span>
      )}
      <div className="dly-row dly-account-links">
        {complete && v.buttons?.refresh && (
          <button disabled={busy} className="dly-text-link" onClick={() => void act('refresh')}>
            {t('refreshCloud')}
          </button>
        )}
        {taskInDetails && !compact && (
          <Link className="dly-text-link" url={taskUrl}>
            {t('openTask')}
          </Link>
        )}
        {settings && (
          <button type="button" className="dly-text-link" onClick={settings}>
            {t('openSettingsCloud')}
          </button>
        )}
        <Link className="dly-text-link" url={v.base_url + '/tokens'}>
          {t('tokens')}
        </Link>
      </div>
      <small>{t('sameAccount')}</small>
    </div>
  );
  return (
    <>
      {summary}
      <section
        className="dly-card"
        data-tool="dongleya-cloud"
        data-compact={compact || undefined}
        data-status={v.status}
        data-dock={dock || undefined}
      >
        <Heading t={t} v={v} status={title} compact={compact} open={compact ? undefined : open} />
        {clock}
        {v.status === 'failed' && <p>{t('failureHelp')}</p>}
        {v.background && <small>{t('backgroundTracking')}</small>}
        {showSite && <small className="dly-site">{showSite}</small>}
        {panel && !nextPage && !!v.recent?.length && (v.recent.length > 1 || !v.task_id) && (
          <select
            className="dongleya-secondary"
            aria-label={t('recentTasks')}
            value={v.recent.find((r) => r.task === v.task_id)?.ref ?? ''}
            onChange={(e) => {
              set(undefined);
              select(e.target.value);
              show(undefined);
            }}
          >
            {!v.task_id && (
              <option disabled value="">
                {t('recentTasks')}
              </option>
            )}
            {v.recent.map((r, i) => (
              <option key={r.ref} value={r.ref}>
                {t('taskNumber', { number: v.recent!.length - i })} · {label(t, r.status)} ·{' '}
                {new Date(r.updated).toLocaleTimeString()}
              </option>
            ))}
          </select>
        )}
        {v.status === 'outcome_unknown' && v.buttons?.retrySame && <strong>{t('cost')}</strong>}
        {(v.unresolved || (v.status === 'outcome_unknown' && !v.buttons?.retrySame)) && (
          <>
            <p>{t('checkWebsite')}</p>
            <Link className="dly-text-link" url={taskUrl || v.base_url}>{t('reviewWebsite')}</Link>
            {!!v.reconcileRemainingMs && v.status === 'outcome_unknown' && (
              <small>{t('reconcileLater')}</small>
            )}
            {owned && v.buttons?.acknowledge && (
              <div className="dly-connect">
                <label>
                  <input type="checkbox" checked={verified === v.task_ref}
                    onChange={e => verify(e.target.checked ? v.task_ref : undefined)} />
                  {t('verifiedOutcome')}
                </label>
                <button type="button" className="dongleya-secondary" disabled={busy || verified !== v.task_ref}
                  onClick={() => void act('acknowledge', { verified: true })}>
                  {t('releaseHold')}
                </button>
              </div>
            )}
          </>
        )}
        {parent && (
          <button
            type="button"
            className="dly-text-link"
            disabled={busy}
            onClick={() => {
              set(undefined);
              select(parent);
              back(undefined);
            }}
          >
            {t('backList')}
          </button>
        )}
        {!submitting && v.confirmUntil && <Countdown until={v.confirmUntil} t={t} editing={editing} />}
        {v.status === 'confirmation_expired' && <p>{t(v.buttons?.restore ? 'expiredHelp' : 'draftClosed')}</p>}
        {v.status === 'error' && v.buttons?.restore && <p>{t('draftRetained')}</p>}
        {editing && editor && (
          <BriefEditor
            draft={editor}
            change={edit}
            v={v}
            t={t}
            busy={busy}
            cancel={() => edit(undefined)}
            save={(data) => void act('edit', data)}
          />
        )}
        {v.status === 'pending_confirmation' && selectedMode && v.modes && !v.modes.includes(selectedMode) &&
          <p role="alert">{t('UNSUPPORTED_MODE')}</p>}
        {v.status === 'pending_confirmation' && !!v.retry_after_sec && <p>{retryMessage(t, v.retry_after_sec)}</p>}
        {v.prompt && !editing && (
          <>
            <div className="dly-request" tabIndex={0}>
              {v.prompt}
            </div>
            <div className="dly-cost">
              <Glyph name="info" />
              <span>
                <b>{v.content_mode ? contentLabel(t, v.content_mode) : t('autoMode')} · </b>
                {t('cost')}
              </span>
            </div>
          </>
        )}
        {v.tracking === false && v.tool === 'create_task' && (v.prompt || v.task_id) && (
          <div>{t('writeOnly')}</div>
        )}
        {v.tasks &&
          (v.tasks.length ? (
            <div className="dly-scroll" role="list" aria-label={t('tasksHeading')}>
              {v.tasks.map((row) => (
                <div className="dly-task" key={row.task_id} role="listitem">
                  <div>
                    <strong>{row.title || row.task_id}</strong>
                    <small>
                      {label(t, row.status)} · {new Date(row.updated_at).toLocaleString()}
                    </small>
                    {row.available_actions.includes('continue_task') && <small>{t('canRevise')}</small>}
                  </div>
                  {openTask && (
                    <button
                      type="button"
                      className="dongleya-secondary"
                      disabled={busy}
                      onClick={() => openTask(row.task_id)}
                    >
                      {t('checkTask')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p>{t('emptyTasks')}</p>
          ))}
        <Works v={v} t={t} onTask={openTask} busy={busy} />
        {v.credits !== undefined && (
          <div className="dly-balance">
            <div>
              <strong>{v.nickname?.trim() || t('unnamedAccount')}</strong>
              <small>{t('creditsCloud')}</small>
            </div>
            <b>{v.credits}</b>
          </div>
        )}
        {v.connection_budget && (
          <strong>{t('remainingBudget', { amount: v.connection_budget.remaining })}</strong>
        )}
        {(v.status === 'account' || v.code === 'CREATION_DAILY_BUDGET_REACHED') && (
          <small>{t('budgetHelp')}</small>
        )}
        {v.paused && ['running', 'paused', 'submitted'].includes(v.status) && <p>{t('pausedCloud')}</p>}
        {(v.code || v.error_code) &&
          v.code !== 'CHECKING_SUBMISSION' &&
          !(owned && v.status === 'scope_required' && v.required && v.buttons?.authorize) && (
            <div role="alert">
              {v.status === 'scope_required' && v.required
                ? t(v.required)
                : label(t, v.code || v.error_code!)}{' '}
              {retryMessage(t, v.retry_after_sec)}
            </div>
          )}
        {!v.round_id && v.status === 'needs_input' && v.code !== 'ROUND_REQUIRED' && (
          <p>{t('ROUND_REQUIRED')}</p>
        )}
        {v.status === 'needs_input' && v.questions && !v.busy && !v.buttons?.answer && (
          <div className="dly-request">
            {v.questions.map((q) => (
              <p key={q.id}>{q.question}</p>
            ))}
            {v.round_id && <small>{t('readOnlyQuestion')}</small>}
          </div>
        )}
        {owned && v.round_id && v.questions && v.buttons?.answer && (
          <QuestionForm
            key={v.round_id + JSON.stringify(v.questions)}
            qs={v.questions}
            t={t}
            busy={busy}
            send={(answers) => void act('answer', { answers })}
          >
            <div className="dly-context">
              {v.text?.trim() && (
                <div className="dly-brief" aria-label={t('questionContext')}>
                  {v.text}
                </div>
              )}
              {needsWebContext(v.questions!) && <small>{t('questionSource')}</small>}
              <Link url={taskUrl} className="dly-text-link">
                {t('openTask')}
              </Link>
            </div>
          </QuestionForm>
        )}
        {owned && (v.loginAttempt || v.buttons?.authorize || (v.fixed && v.required)) && (
          <Connect key={v.task_ref} v={v} session={session} t={t} refresh={refresh} />
        )}
        {((v.fixed && v.required) ||
          v.status === 'insufficient_credits' ||
          v.code === 'CREATION_DAILY_BUDGET_REACHED') && (
          <div className="dly-row">
            {settings && v.fixed && (
              <button className="dongleya-secondary" onClick={settings}>
                {t('openSettingsCloud')}
              </button>
            )}
            <Link className="dly-text-link" url={v.base_url + '/tokens'}>
              {t('tokens')}
            </Link>
          </div>
        )}
        {error && <div role="alert">{t(error)}</div>}
        {!asking && !editing && controls}
        {compact ? (
          <DockMenu label={t('dockMore')}>{details}</DockMenu>
        ) : (
          <details className="dly-more">
            <summary>
              <Glyph name="down" />
              {t(asking ? 'moreActions' : v.task_id ? 'taskDetails' : 'moreCloud')}
            </summary>
            {details}
          </details>
        )}
      </section>
    </>
  );
}
export function registerCloud(ctx: any, t: Translate) {
  const kind = 'dongleya-creation';
  const resource = 'dsh-resource://dongleya-work/';
  let sequence = 0;
  const settings = () => ctx.get?.('pluginNavigation')?.openBundle('dsh-dongleya');
  const navigation = () => (ctx.get?.('pluginNavigation') ? settings : undefined);
  // The panel shares only mounted, read-only receipts. Tab navigation stores just a reference.
  const receipts = new Map<string, Receipt>();
  function Tail({ saved, ...props }: Props) {
    useEffect(() => {
      if (!saved) return;
      receipts.set(saved.task_ref, saved);
      notify();
      return () => {
        if (receipts.get(saved.task_ref) === saved) {
          receipts.delete(saved.task_ref);
          notify();
        }
      };
    }, [saved]);
    return <Card {...props} saved={saved} tail />;
  }
  function openFor(sessionId: string) {
    const right = ctx.get?.('sidebarRight');
    if (!right) return;
    return (ref: string) => {
      if (right.mounted.getSnapshot() !== sessionId) return;
      const serial = String(++sequence);
      const params = { ref, session: sessionId, serial };
      if (right.openResource) right.openResource(resource + ref, { kind, params });
      else right.openTab(kind, { params });
    };
  }
  for (const name of Object.keys(toolScopes)) {
    ctx.slots.inject('tool.call.toolview', () =>
      ctx.slots.register(
        { name: 'tool.call.toolview', key: 'dongleya_' + name, locale: localeNamespace },
        (p: any) => {
          const open = openFor(p.sessionId);
          const result = p.phase === 'result' ? cloudResult(p.block, name) : undefined;
          return (
            <Card
              settings={navigation()}
              key={JSON.stringify([p.sessionId, p.callId])}
              refId={result?.task_ref}
              call={p.callId}
              session={p.sessionId}
              phase={p.phase}
              resultRevision={result?.revision}
              open={open}
              t={p.t ?? t}
            />
          );
        },
      ),
    );
  }
  ctx.inject?.(['uiConversation'], (c: any) => {
    function WaitDock(p: any) {
      const calls = p.useChat((snapshot: any) => snapshot.legacy?.runningCalls);
      const session = p.sessionId ?? p.session?.id;
      const refs = useSyncExternalStore(subscribe, () =>
        JSON.stringify([
          ...new Set([...dockRefs.values()].filter((r) => r.session === session).map((r) => r.ref)),
        ]),
      );
      // A virtualized turn may never mount. Ask only for this session's live references.
      const [found, setFound] = useState<{ session: string; mounted: string; refs: string[] }>();
      const account = useRef<string | undefined>(undefined);
      const running = calls?.length ?? 0;
      useEffect(() => {
        if (!session) return;
        let closed = false;
        const params = { session: String(session), dock: true, watch: true } as const;
        let reading: Promise<DockRefs> | undefined;
        let timer: ReturnType<typeof setTimeout>;
        async function discover() {
          if (closed || reading) return;
          if (!document.hidden) {
            const request = post('creation/view', params);
            reading = request;
            try {
              const next = await request;
              if (closed || reading !== request) return;
              if (next.accountRevision) {
                const previous = account.current;
                if (previous && previous !== next.accountRevision) {
                  clearVisibleResults();
                  return; // reset starts a fresh read for the new connection.
                }
                account.current = next.accountRevision;
              }
              if (Array.isArray(next.refs)) {
                setFound({ session, mounted: refs, refs: next.refs });
                // A dismissed or retired ref must also disappear from a still-mounted turn.
                for (const ref of JSON.parse(refs))
                  if (!next.refs.includes(ref)) refreshers.forEach(wake => wake(session, ref));
              }
            } catch {
              // A transient bridge failure must not unmount an open editor.
              if (reading !== request) return;
            } finally {
              if (reading === request) reading = undefined;
            }
          }
          if (!closed) timer = setTimeout(discover, 5000);
        }
        function visible() {
          if (document.hidden) return;
          clearTimeout(timer);
          void discover();
        }
        function reset() {
          // Discard the old request even when no cards are mounted to clear
          // the shared cache. Only the replacement may publish refs or poll again.
          account.current = undefined;
          reading = undefined;
          pending.delete(JSON.stringify(params));
          visible();
        }
        window.addEventListener(accountChanged, reset);
        document.addEventListener('visibilitychange', visible);
        void discover();
        return () => {
          closed = true;
          clearTimeout(timer);
          window.removeEventListener(accountChanged, reset);
          document.removeEventListener('visibilitychange', visible);
        };
      }, [session, running, refs]);
      if (!session) return null;
      const waits = activeWaits(calls);
      const current = found && found.session === session ? found : undefined;
      const active = current?.mounted === refs ? current.refs :
        [...new Set<string>([...JSON.parse(refs), ...(current?.refs ?? [])])];
      if (!waits.length && !active.length) return null;
      return (
        <div className="dly-dock">
          {active.map((ref) => (
            <Card
              key={session + '/' + ref}
              dock
              session={session}
              refId={ref}
              open={openFor(session)}
              t={p.t ?? t}
            />
          ))}
          {waits.map((call) => (
            <Card key={call} dock session={session} call={call} open={openFor(session)} t={p.t ?? t} />
          ))}
        </div>
      );
    }
    c.slots.inject('conversation.input.dock', () =>
      c.slots.register(
        { name: 'conversation.input.dock', id: 'dongleya-progress', locale: localeNamespace },
        (p: any) => (typeof p.useChat === 'function' ? <WaitDock {...p} /> : null),
      ),
    );
    const kind = 'dongleya-cloud-results';
    function extract(e: any) {
      if (e.type !== 'tool/result') return;
      const message = e.data?.message;
      const name = message?.toolName ?? message?.name ?? e.data?.name;
      if (name && (typeof name !== 'string' || !name.startsWith('dongleya_'))) return;
      return cloudResult(message, name?.slice('dongleya_'.length));
    }
    function localOffer(e: any) {
      const message = e.data?.message;
      return e.type === 'tool/result' && !message?.isError &&
        (message?.toolName ?? message?.name ?? e.data?.name) === 'dongleya_audit_html' &&
        Array.isArray(message?.content) && message.content.some((part: any) =>
          part?.type === 'text' && typeof part.text === 'string' && auditOffer(part.text) !== undefined);
    }
    function collect(cards: Timeline, e: any) {
      if (localOffer(e)) {
        const message = e.data.message;
        const ref = auditKey(message, message.toolCallId ?? e.data.callId);
        cards.set('local', { ref, localOffer: true, wasQuestion: false });
      }
      const v = extract(e);
      if (v)
        cards.set(v.base_url + '/' + (v.task_id || v.task_ref), {
          ref: v.task_ref,
          receipt: receiptFor(v),
          wasQuestion: v.status === 'needs_input',
          questionRound: v.status === 'needs_input' ? v.round_id : undefined,
        });
      return cards;
    }
    c.uiConversation.events.register({
      kind,
      match(e: any) {
        return extract(e) || localOffer(e) ? { id: String(e.data.turn), role: 'start' } : null;
      },
      start(_: unknown, { event }: any) {
        return collect(new Map(), event);
      },
      update({ state }: any, { event }: any) {
        return collect(new Map(state), event);
      },
      buildLocationData({ id, state }: any, scope: string) {
        return scope === 'turn' && state?.size
          ? { kind: 'turn', turn: Number(id), key: kind, value: state }
          : null;
      },
    });
    c.slots.inject('conversation.chat.turnTail', () =>
      c.slots.register(
        { name: 'conversation.chat.turnTail', id: kind, locale: localeNamespace },
        (p: any) => {
          const cards: Timeline | undefined = p.turn?.data?.get(kind);
          if (!cards || !p.sessionId) return null;
          return [...cards.values()].map(({ ref, localOffer, receipt, wasQuestion, questionRound }) => localOffer ?
            navigation() && <DraftSettings key="local" id={ref} session={p.sessionId} tail open={settings} t={p.t ?? t} /> : (
            <Tail
              settings={navigation()}
              key={p.sessionId + ref}
              session={p.sessionId}
              refId={ref}
              saved={receipt}
              wasQuestion={wasQuestion}
              questionRound={questionRound}
              t={p.t ?? t}
              open={openFor(p.sessionId)}
            />
          ));
        },
      ),
    );
  });
  ctx.inject?.(['sidebarRightTabs', 'sidebarRight'], (c: any) => {
    c.sidebarRightTabs.register({
      id: kind,
      kind,
      patterns: [resource + '**'],
      title: () => t('panelTitle'),
    });
    c.slots.inject('sidebar.right.pane.tab', () =>
      c.slots.register({ name: 'sidebar.right.pane.tab', key: kind, locale: localeNamespace }, (p: any) => {
        const nav = p.useTabInfo()?.tab?.navigation;
        const params = nav?.params;
        const address = nav?.address;
        const restored =
          typeof address === 'string' && address.startsWith(resource) ? address.slice(resource.length) : '';
        const ref = params?.ref ?? (/^[a-f0-9-]{36}$/.test(restored) ? restored : undefined);
        const saved = useSyncExternalStore(subscribe, () => receipts.get(ref));
        const mounted = c.sidebarRight.mounted;
        const current = useSyncExternalStore(
          (fn) => mounted.subscribe(fn),
          () => mounted.getSnapshot(),
        );
        if (
          !ref ||
          typeof current !== 'string' ||
          !current ||
          (params?.session && current !== params.session)
        )
          return <p className="dly-empty">{(p.t ?? t)('reopenPanel')}</p>;
        return (
          <Panel
            settings={navigation()}
            key={JSON.stringify([current, ref, params?.serial])}
            refId={ref}
            saved={saved}
            session={current}
            t={p.t ?? t}
          />
        );
      }),
    );
  });
}
