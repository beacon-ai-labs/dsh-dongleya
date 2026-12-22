import { contentModes, type CloudTool, type Scope } from './scopes';
import { normalizeSiteUrl } from './sites';

export type Fields = Record<string, unknown>;
export function object(x: unknown): x is Fields {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}
export function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('invalid');
}
export function keys(data: Fields, allowed: string[]) {
  check(Object.keys(data).every((k) => allowed.includes(k)));
}
function str(value: unknown, max: number) {
  check(typeof value === 'string' && value.trim() && value.length <= max);
  return value;
}

// 有些宿主会把整句传进来。只识别句首明确的工具指令，保留标题、引文和创作约束。
function creativeBrief(prompt: string) {
  const zh = /^\s*(?:请\s*)?(?:帮我\s*)?用\s*懂了鸭(?:\s*云端)?\s*[，,：:]?\s*(?:帮我\s*)?/u.exec(prompt);
  if (zh) {
    const body = prompt.slice(zh[0].length);
    // “用懂了鸭生成的图片”指素材，“用懂了鸭做主角”指定作品内容。
    if (/^(?:生成|制作|创作|设计|绘制|修改|续改|做)(?:好|出|过|完成)?的/u.test(body)) return prompt;
    if (/^做(?:一)?(?:个|次)(?:例子|示例|主角|角色|标题|案例)/u.test(body)) return prompt;
    if (/^(?:生成|制作|创作|设计|绘制|修改|续改|把|将|做(?:一|个|份|张|套|段|本|款|下))\s*\S/u.test(body)) return body;
    if (zh[0].includes('云端') && /^(?:为|给|面向|围绕)\S/u.test(body)) return body;
    return prompt;
  }
  const en = /^\s*(?:please\s+)?use\s+dongleya(?:\s+cloud)?\s+to\s+(?=(?:create|make|generate|design|revise|edit)\s+\S)/i;
  return prompt.replace(en, '');
}

function optional(value: unknown, max = 2000) {
  if (value == null || value === '') return;
  return str(value, max);
}
export function id(value: unknown) {
  check(typeof value === 'string' && /^[a-zA-Z0-9:_-]{1,192}$/u.test(value));
  return value;
}
function integer(value: unknown, low: number, high: number) {
  check(typeof value === 'number' && Number.isInteger(value) && value >= low && value <= high);
  return value;
}
function cursor(value: unknown) {
  if (value === undefined) return;
  check(typeof value === 'string' && /^\d{1,5}$/u.test(value));
  return value;
}
export function parameters(name: CloudTool, data: Fields): Fields {
  const task = () => id(data.task_id);
  if (name === 'create_task') {
    if (data.retry_ref !== undefined) {
      keys(data, ['retry_ref']);
      return { retry_ref: id(data.retry_ref) };
    }
    keys(data, ['prompt', 'task_id', 'content_mode']);
    const mode = data.content_mode;
    check(mode === undefined || (typeof mode === 'string' && contentModes.includes(mode)));
    return {
      prompt: creativeBrief(str(data.prompt, 20000)),
      task_id: data.task_id === undefined ? undefined : task(),
      content_mode: mode,
    };
  }
  if (name === 'list_works') {
    keys(data, ['query', 'limit', 'cursor']);
    return {
      query: optional(data.query, 100),
      limit: integer(data.limit === undefined ? 10 : data.limit, 1, 20),
      cursor: cursor(data.cursor),
    };
  }
  if (name === 'get_account') {
    keys(data, []);
    return {};
  }
  const wait = name === 'wait_task';
  keys(data, ['task_id', 'task_ref', wait ? 'timeout_sec' : 'round_id']);
  if (data.task_ref !== undefined) id(data.task_ref);
  return wait
    ? { task_id: task(), timeout_sec: integer(data.timeout_sec === undefined ? 50 : data.timeout_sec, 0, 55) }
    : { task_id: task(), round_id: id(data.round_id) };
}

export function page(raw: unknown, base: string, target: string, kind: 'view' | 'preview' | 'chat') {
  try {
    const path = kind === 'chat' ? '/chat/' + id(target) : '/creations/' + id(target) + '/' + kind;
    const url = new URL(String(raw));
    if (
      url.href === normalizeSiteUrl(base) + path ||
      url.href === normalizeSiteUrl(base) + path.replaceAll(':', '%3A')
    )
      return url.href;
  } catch {
    /* Keep the result without a link. */
  }
}
// Cover URLs are also included in tool history. Only retain public rendering options.
function publicImageQuery(url: URL) {
  for (const [key, value] of url.searchParams) {
    if (/^(?:w|h|width|height|q|quality)$/i.test(key) && /^\d{1,5}$/.test(value)) continue;
    if (/^(?:v|ver|version)$/i.test(key) && /^[\w.-]{1,64}$/.test(value)) continue;
    if (/^(?:format|fmt)$/i.test(key) && /^(?:webp|png|jpe?g|avif|gif)$/i.test(value)) continue;
    if (!value && /^(?:imageMogr2|imageView2)\/[\w./!%-]+$/.test(key)) continue;
    return false;
  }
  return true;
}

export function cover(raw: unknown) {
  try {
    if (typeof raw !== 'string') return;
    const src = raw.trim();
    if (src.length > 2048 || /[\s\\#]/u.test(src)) return;
    const u = new URL(src);
    if (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      publicImageQuery(u) &&
      /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname) &&
      !/\.(local|internal|localhost)$/i.test(u.hostname)
    )
      return src;
  } catch {
    /* Use the placeholder. */
  }
}
function questions(value: unknown) {
  check(Array.isArray(value) && value.length >= 1 && value.length <= 4);
  const ids = new Set<string>();
  return value.map((q) => {
    check(
      object(q) && q.ask_id === value[0].ask_id && typeof q.multi_select === 'boolean' && Array.isArray(q.options),
    );
    const key = str(q.id, 32);
    check(!ids.has(key));
    ids.add(key);
    const seen = new Set<string>();
    const options = q.options.map((o) => {
      check(object(o));
      const key = str(o.id, 32);
      check(!seen.has(key));
      seen.add(key);
      const input = o.input;
      check(
        input == null
          ? !o.needs_text
          : object(input) && (input.required === undefined || typeof input.required === 'boolean'),
      );
      return {
        id: key,
        label: str(o.label, 2000),
        description: optional(o.description),
        input: object(input)
          ? {
              label: optional(input.label),
              placeholder: optional(input.placeholder),
              required: input.required !== false,
              max_length: Math.min(2000, integer(input.max_length ?? 2000, 1, Number.MAX_SAFE_INTEGER)),
            }
          : undefined,
      };
    });
    return {
      id: key,
      ask_id: str(q.ask_id, 128),
      question: str(q.question, 20000),
      header: optional(q.header),
      multi_select: q.multi_select,
      options,
    };
  });
}
export type Question = ReturnType<typeof questions>[number];
export function answers(qs: Question[], raw: unknown) {
  check(Array.isArray(raw) && raw.length === qs.length && qs.length > 0 && qs.length <= 4);
  return qs.map((q, i) => {
    const a = raw[i];
    check(object(a) && a.ask_id === q.ask_id && a.question_id === q.id && Array.isArray(a.option_ids));
    keys(a, ['ask_id', 'question_id', 'option_ids', 'text']);
    const ids: unknown[] = a.option_ids;
    check(new Set(ids).size === ids.length && ids.length <= (q.multi_select ? 4 : 1));
    const selected = q.options.filter((o) => ids.includes(o.id));
    const inputs = selected.filter((o) => o.input);
    check(selected.length === ids.length && inputs.length <= 1);
    const input = inputs[0]?.input;
    const text = optional(a.text, input?.max_length ?? 2000);
    check(text || (selected.length && !input?.required));
    return { ask_id: q.ask_id, question_id: q.id, option_ids: ids, text };
  });
}
export function works(value: unknown, base: string) {
  check(Array.isArray(value));
  const rows = value.map((w) => {
    check(object(w) && typeof w.published === 'boolean');
    const key = id(w.id);
    return {
      id: key,
      title: str(w.title, 2000),
      type: str(w.type, 128),
      display_content_type: optional(w.display_content_type, 128),
      published: w.published,
      updated_at: optional(w.updated_at, 64),
      url: page(w.url, base, key, 'view'),
      cover_url: cover(w.cover_url),
    };
  });
  return [...new Map(rows.map((w) => [w.id, w])).values()];
}
export interface Result {
  status: string;
  task_id?: string;
  round_id?: string;
  web_url?: string;
  text?: string;
  progress?: { name: string; status: string }[];
  works?: ReturnType<typeof works>;
  works_unavailable?: boolean;
  questions?: Question[];
  credits?: number;
  nickname?: string;
  next_cursor?: string;
  error_code?: string;
}
export const actions = [
  'confirmCreate',
  'dismiss',
  'retrySame',
  'answer',
  'stop',
  'cancelWait',
  'resume',
  'refresh',
  'authorize',
] as const;
export type Action = (typeof actions)[number];
export interface View extends Result {
  schemaVersion: 2;
  kind: 'cloud';
  task_ref: string;
  retry_ref?: string;
  base_url: string;
  revision: number;
  updated: number;
  tool: CloudTool;
  required?: Scope;
  fixed?: boolean;
  tracking?: boolean;
  paused?: boolean;
  busy?: boolean;
  code?: string;
  retry_after_sec?: number;
  next_action?: string;
  // Owner-only fields. Never included in the tool output.
  historyOnly?: boolean;
  answerHistory?: { title: string; values: string[] }[][];
  answerOrigins?: { round: string; ref: string }[];
  query?: string;
  buttons?: Partial<Record<Action, string>>;
  prompt?: string;
  content_mode?: string;
  recent?: { ref: string; task: string; status: string; updated: number }[];
}
export function result(name: CloudTool, args: Fields, data: unknown, base: string): Result {
  check(object(data) && !data.error);
  if (name === 'get_account') {
    check(typeof data.credits === 'number' && Number.isFinite(data.credits));
    check(typeof data.nickname === 'string' && data.nickname.length <= 512);
    return { status: 'account', credits: data.credits, nickname: data.nickname };
  }
  if (name === 'list_works')
    return { status: 'works', works: works(data.works, base), next_cursor: cursor(data.next_cursor) };
  const task_id = id(data.task_id);
  check(!args.task_id || task_id === args.task_id);
  if (name === 'stop_task') {
    check(data.stopped === true);
    return { task_id, round_id: id(args.round_id), status: 'stopped' };
  }
  const status = str(data.status, 64);
  const create = name === 'create_task';
  check(
    ['running', 'needs_input', 'completed', 'stopped', 'failed', 'insufficient_credits'].includes(status) ||
      (create && ['submitted', 'superseded'].includes(status)),
  );
  const baseResult = {
    task_id,
    // Keep the key even when absent so a merged snapshot clears any stale round.
    round_id: !create && data.round_id === undefined ? undefined : id(data.round_id),
    status,
    web_url: page(data.web_url, base, task_id, 'chat'),
  };
  if (create) return baseResult;
  check(data.progress === undefined || Array.isArray(data.progress));
  check(data.works_unavailable === undefined || typeof data.works_unavailable === 'boolean');
  const items = data.works === undefined ? undefined : works(data.works, base);
  const note = optional(data.text, 100000);
  return {
    ...baseResult,
    // Once a work exists, its validated receipt supersedes the generated closing message.
    text: status === 'completed' && items?.length ? undefined : note,
    progress: data.progress?.map((p) => {
      check(object(p) && typeof p.status === 'string' && ['running', 'completed', 'failed'].includes(p.status));
      return { name: str(p.name, 1000), status: p.status };
    }),
    questions: status === 'needs_input' ? questions(data.questions) : undefined,
    works: items,
    works_unavailable: data.works_unavailable,
    error_code: safeCode(data.error_code),
  };
}
export function safeCode(value: unknown) {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(value) ? value : undefined;
}
