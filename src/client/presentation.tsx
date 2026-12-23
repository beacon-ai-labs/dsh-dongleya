import { contentLabel, headingKey } from './display';
import { useState } from 'react';
import { cover, page, type View } from '../cloud';
import type { Translate } from './i18n';

declare const __DONGLEYA_ICON__: string;
export function Mark() {
  return <img className="dly-mark" width="24" height="24" src={__DONGLEYA_ICON__} alt="" />;
}
const paths = {
  edit: 'M13 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-7M10 11l8-8a2.12 2.12 0 0 1 3 3l-8 8-4 1z',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  halt: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9h6v6H9z',
  folder: 'M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18',
  coins:
    'M16 7a7 3 0 1 1-14 0 7 3 0 1 1 14 0M2 7v5c0 2 3 3 6 3M16 7v2M22 13a6 2.5 0 1 1-12 0 6 2.5 0 1 1 12 0M10 13v4c0 3.5 12 3.5 12 0v-4',
  panel: 'M4 4h16v16H4z M14 4v16',
  arrow: 'M6 18 18 6M7 6h11v11',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12 4 4L19 6',
  info: 'M12 11v5m0-9v.2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  stop: 'M8 8h8v8H8z',
  close: 'M6 6l12 12M6 18 18 6',
  refresh: 'M20 5v6h-6M4 19v-6h6M5 9a7.5 7.5 0 0 1 14-1l1 3M4 13l1 3a7.5 7.5 0 0 0 14-1',
  book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  game: 'M8 6h8c3 0 4 2 5 6l1 5c.3 3-2.4 4-4 2l-3-3H9l-3 3c-1.6 2-4.3 1-4-2l1-5c1-4 2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2.9-2h.1',
  interactive: 'M5 16H3V4h18v8M9 9l3 12 3-4 4 4 2-2-4-4 4-2Z',
  file: 'M6 2h8l5 5v15H5V2h1M14 2v6h5M8 12h8M8 16h5',
};
export function Glyph({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} fill={name === 'stop' ? 'currentColor' : 'none'} />
    </svg>
  );
}
export function Heading({
  t,
  status,
  open,
  v,
  compact,
}: {
  t: Translate;
  status: string;
  open?: (ref: string) => void;
  v: View;
  compact?: boolean;
}) {
  const working = !v.paused && ['checking', 'submitting', 'running'].includes(v.status);
  const done = ['completed', 'account', 'works', 'tasks'].includes(v.status);
  const warning = ['error', 'failed', 'outcome_unknown', 'insufficient_credits', 'stop_unconfirmed'].includes(
    v.status,
  );
  return (
    <div className="dly-head">
      <Mark />
      <strong>{t(compact ? 'panelTitle' : headingKey(v.tool))}</strong>
      <span
        role="status"
        className="dly-state"
        data-tone={working ? 'active' : done ? 'done' : warning ? 'warn' : 'quiet'}
      >
        {working ? (
          <i className="dly-spin" />
        ) : done ? (
          <Glyph name="check" />
        ) : warning ? (
          <Glyph name="info" />
        ) : null}
        {status}
      </span>
      {open && (
        <button
          className="dly-icon-btn"
          title={t('openPanel')}
          aria-label={t('openPanel')}
          onClick={() => open(v.task_ref)}
        >
          <Glyph name="panel" />
        </button>
      )}
    </div>
  );
}

export function Activity({ v, t }: { v: View; t: Translate }) {
  const steps = v.progress ?? [];
  const running = v.status === 'running' && !v.paused;
  const current = running ? [...steps].reverse().find((step) => step.status === 'running') : undefined;
  const summary = current?.name || t('activity');
  if (!steps.length && !v.text) return null;
  return (
    <details className="dly-log">
      <summary>
        <Glyph name="down" />
        <span>{summary}</span>
        {steps.length > 0 && <small>{t('stepsCount', { count: steps.length })}</small>}
      </summary>
      <div className="dly-scroll" tabIndex={0} role="region" aria-label={t('activity')}>
        {steps.map((p, i) => (
          <div className="dly-step" key={i} data-step={p.status}>
            {p.status === 'running' ? (
              <i className="dly-spin" />
            ) : (
              <Glyph name={p.status === 'completed' ? 'check' : 'close'} />
            )}
            <span>{p.name}</span>
            <small>
              {t(
                p.status === 'failed' ? 'stepFailed' : p.status === 'completed' ? 'completed' : 'stepRunning',
              )}
            </small>
          </div>
        ))}
        {v.text && <p className="dly-text">{v.text}</p>}
      </div>
    </details>
  );
}

function Thumbnail({ src, kind, title, t }: { src?: string; kind: string; title: string; t: Translate }) {
  const [expanded, expand] = useState(false);
  const icon = ['picture_book', 'picture-book'].includes(kind)
    ? 'book'
    : ['game', 'knowledge-game'].includes(kind)
      ? 'game'
      : ['interactive-simulation', 'playground', 'html'].includes(kind)
        ? 'interactive'
        : 'file';
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div className="dly-thumb" data-art={icon}>
        <Glyph name={icon} />
      </div>
    );
  return (
    <button
      type="button"
      className="dly-thumb dly-cover"
      aria-expanded={expanded}
      aria-label={t(expanded ? 'closeCover' : 'workCover') + ' · ' + title}
      onClick={() => expand(!expanded)}
    >
      <img alt="" loading="lazy" src={src} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <span>{t(expanded ? 'closeCover' : 'workCover')}</span>
    </button>
  );
}
export function Works({ v, t, onTask, busy }: { v: View; t: Translate; onTask?: (task: string) => void; busy: boolean }) {
  const items = v.works ?? [];
  return (
    <>
      {(v.works_unavailable || (v.status === 'completed' && !items.length)) && (
        <p className="dly-note">{t(v.result_kind === 'text' ? 'textOnly' : v.result_kind === 'empty' ? 'emptyResult' : 'missingWorks')}</p>
      )}
      {!items.length && !v.works_unavailable && v.status === 'works' && <p>{t('emptyCloud')}</p>}
      {items.length > 0 && (
        <div className="dly-works" role="list" aria-label={t('results')}>
          {items.map((w) => {
            const url = page(w.url, v.base_url, w.id, 'view');
            const src = v.historyOnly ? undefined : cover(w.cover_url);
            const kind = contentLabel(t, w.display_content_type, w.type);
            return (
              <div key={w.id} className="dly-work" role="listitem">
                <Thumbnail
                  key={src}
                  src={src}
                  t={t}
                  title={w.title}
                  kind={w.display_content_type || w.type}
                />
                <div className="dly-work-copy">
                  <strong title={w.title}>{w.title}</strong>
                  <small>
                    {kind} <span aria-hidden="true">·</span>{' '}
                    {w.published ? t('publishedCloud') : t('draftCloud')}
                  </small>
                  {onTask && w.task_id && w.available_actions.includes('continue_task') && (
                    <button type="button" className="dly-text-link" disabled={busy} onClick={() => onTask(w.task_id!)}>
                      {t('canRevise')} · {t('checkTask')}
                    </button>
                  )}
                </div>
                <div className="dly-work-actions">
                  {url ? (
                    <a
                      className="dongleya-primary"
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={t('sameAccount')}
                      aria-label={t('openWorkCloud') + ' · ' + w.title}
                    >
                      {t('openShort')}
                      <Glyph name="arrow" />
                    </a>
                  ) : (
                    <small>{t('linkMissing')}</small>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
