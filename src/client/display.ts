import { DONGLEYA_SITES } from '../sites';
import type { View, Question } from '../cloud';
import { dictionaries, type Translate, type MessageKey } from './i18n';

export function contentLabel(t: Translate, ...values: (string | undefined)[]) {
  for (const value of values) {
    if (!value) continue;
    const kind = value.toLowerCase().replaceAll('_', '-');
    const alias: Record<string, string> = { markdown: 'document', 'flashcard-deck': 'study-cards' };
    const key = 'kind-' + (Object.hasOwn(alias, kind) ? alias[kind] : kind);
    if (Object.hasOwn(dictionaries.zh, key)) return t(key as MessageKey);
  }
  return t('kind-other');
}

export function headingKey(tool: View['tool']) {
  return tool === 'list_tasks' ? 'tasksHeading' : tool === 'list_works' ? 'worksHeading' : tool === 'get_account' ? 'creditsHeading' : 'cloud';
}

export function siteBadge(base: string, status: View['status']) {
  if (!['login_required', 'scope_required', 'pending_confirmation', 'needs_input', 'outcome_unknown'].includes(status))
    return;
  const url = new URL(base);
  return url.origin === DONGLEYA_SITES.production ? undefined : url.host;
}

export function retryMessage(t: Translate, seconds?: number) {
  return typeof seconds === 'number' && seconds > 0 ? t('retrySeconds', { seconds }) : '';
}

export function questionHeading(header: string | undefined, index: number, total: number) {
  return [total > 1 ? index + 1 + ' / ' + total : '', header?.trim()].filter(Boolean).join(' · ');
}

export type Draft = { ids: string[]; text: Map<string, string>; expanded?: boolean };
export function selection(q: Question, d: Draft) {
  return q.options.find((o) => d.ids.includes(o.id) && o.input);
}
export function answerFor(q: Question, d: Draft) {
  const option = selection(q, d);
  const visible = option || d.expanded || !q.options.length;
  const text = visible ? d.text.get(option?.id ?? '') : undefined;
  return { ask_id: q.ask_id, question_id: q.id, option_ids: d.ids, text: text?.trim() ? text : undefined };
}

export function answerError(q: Question, d: Draft) {
  if (answerFor(q, d).text) return 'answerInvalid';
  if (selection(q, d)?.input?.required) return 'questionRequired';
  return d.ids.length ? 'answerInvalid' : 'questionEmpty';
}

export type PanelRefs = { task?: string; library?: string; tab: 'task' | 'library' };
export function panelStart(v: View): PanelRefs {
  if (v.tool === 'list_works') return { tab: 'library', library: v.task_ref, task: v.recent?.[0]?.ref };
  return { tab: 'task', task: v.task_ref };
}
export function showLibrary(state: PanelRefs, ref: string): PanelRefs {
  return { ...state, library: ref };
}

export function needsWebContext(qs: Question[]) {
  return qs.some((q) =>
    [q.header, q.question, ...q.options.flatMap((o) => [o.label, o.description])].some(
      (line) =>
        line &&
        /(?:\.(?:md|pdf|docx?|pptx?|html?|xlsx?|txt|png|jpg|webp)\b|附件|工作区|创作台|attached file|workspace)/i.test(
          line,
        ),
    ),
  );
}

export function atComposer(v: View) {
  if (v.historyOnly || v.paused || v.code || v.error_code) return false;
  return (
    (v.status === 'needs_input' && !!v.buttons?.answer && !!v.questions?.length) ||
    (v.status === 'running' && !!v.buttons?.cancelWait)
  );
}
