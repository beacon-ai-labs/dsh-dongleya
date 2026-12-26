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

export function submissionMessage(v: View) {
  return v.questions?.length ? 'answerSent' : 'confirmSent';
}

export function textResultMessage(v: View) {
  return v.historyOnly && !v.text ? 'historyText' : 'textOnly';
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

export { atComposer } from '../cloud';

export function auditOffer(text: string) {
  const marker = '[dongleya-card]';
  const start = text.lastIndexOf(marker);
  if (start < 0 || (start > 0 && text[start - 1] !== '\n')) return;
  try {
    if (JSON.parse(text.slice(start + marker.length))?.status === 'local_ready')
      return text.slice(0, start).trimEnd();
  } catch {
    // Plain audit text is still useful if the optional action is malformed.
  }
}

export function waitingTime(ms?: number) {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return;
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

// Only use the latest reported activity. A step failure is not a task outcome.
export function creationPhase(v: View): MessageKey {
  const step = v.progress?.at(-1);
  if (!step || step.status === 'failed') return 'creating';
  switch (step.name.trim()) {
    case '加载技能': case '检索设计参考': case '读取设计参考': case '搜索素材':
    case 'load-skill': case 'read-design-reference':
      return 'preparing';
    case '新建文件': case '编辑文件': case 'create-file': case 'edit-file':
      return 'making';
    case '预览检查': case '检查图片': case 'preview-check': case 'play-check':
      return 'checkingWork';
    default:
      return 'creating';
  }
}
