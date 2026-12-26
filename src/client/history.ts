import { object, page, works, type View } from '../cloud';
import { toolScopes } from '../scopes';
import { normalizeSiteUrl } from '../sites';

// Completed tool calls outlive the process-local call ID map. Use only the
// original result reference. The owner API verifies it against the live grant.
export function cloudResult(message: unknown, expected?: string): View | undefined {
  if (!object(message) || message.isError || !Array.isArray(message.content)) return;
  const marker = '\n[dongleya-card]';
  for (const part of message.content) {
    if (!object(part) || part.type !== 'text' || typeof part.text !== 'string') continue;
    const at = part.text.lastIndexOf(marker);
    if (at < 0) continue;
    try {
      const v = JSON.parse(part.text.slice(at + marker.length));
      if (v?.kind === 'cloud' && v.schemaVersion === 2 && typeof v.task_ref === 'string' &&
          v.task_ref && typeof v.tool === 'string' && Object.hasOwn(toolScopes, v.tool) &&
          (!expected || v.tool === expected) && normalizeSiteUrl(v.base_url) === v.base_url)
        return v;
    } catch {
      return;
    }
  }
}

// DSH already stores tool results. Keep only display data, never historical actions.
export type Receipt = Pick<View, 'base_url' | 'task_ref' | 'task_id' | 'round_id' | 'works' | 'web_url'>;

export function receiptFor(v: View): Receipt | undefined {
  if (v.tool !== 'wait_task' || v.status !== 'completed' || !v.task_id || !v.round_id || !v.works?.length)
    return;
  try {
    return {
      task_ref: v.task_ref,
      task_id: v.task_id,
      round_id: v.round_id,
      base_url: v.base_url,
      works: works(v.works, v.base_url),
      web_url: page(v.web_url, v.base_url, v.task_id, 'chat'),
    };
  } catch {
    return;
  }
}

// Only supplement the exact ref returned by the owner's session and current grant.
// Never replace a fresh response (including an empty result) with old work.
export function withReceipt(current: View, saved?: Receipt): View {
  if (
    !current.historyOnly ||
    current.fixed ||
    current.status !== 'completed' ||
    current.result_kind !== undefined ||
    current.works !== undefined ||
    current.works_unavailable ||
    current.code ||
    !saved ||
    current.base_url !== saved.base_url ||
    current.task_ref !== saved.task_ref ||
    current.task_id !== saved.task_id ||
    current.round_id !== saved.round_id
  )
    return current;
  return { ...current, works: saved.works, web_url: current.web_url ?? saved.web_url };
}

export type Timeline = Map<string, { ref: string; localOffer?: boolean; receipt?: Receipt; wasQuestion: boolean; questionRound?: string }>;

export function answerSlot(
  group: string,
  origin: { round: string; ref: string },
  ref: string | undefined,
  questionRound: string | undefined,
  tail: boolean,
) {
  const key = JSON.stringify([group, origin.round, origin.ref]);
  // A follow-up may arrive on the same card without a new conversation turn.
  if (questionRound === origin.round) return { key, priority: ref === origin.ref ? 5 : 4 };
  if (ref === origin.ref) return { key, priority: 3 };
  return { key, priority: questionRound ? 0 : tail ? 2 : 1 };
}

// Different calls can show the same result. Group only visible output here.
// Actions and saved receipts still require the original, validated task ref.
export function displaySlots(session: string, v: View) {
  const task = v.task_id && [session, v.base_url, v.task_id];
  const completed = task && v.round_id && v.status === 'completed' && !v.code;
  return {
    card: completed ? JSON.stringify(['result', ...task, v.round_id]) : v.task_ref,
    answers: task && v.answerHistory?.length ? JSON.stringify(['answers', ...task]) : undefined,
  };
}

export interface RunningCall {
  name: string;
  phase: string;
  callId: string;
  subCalls?: RunningCall[];
}

// Tool calls and the dock may mount at different times. Once the host resolves
// a call to a ref, wake its views together so they share one in-flight read.
type Wakeup = { timer: ReturnType<typeof setTimeout>; readers: Set<() => void> };
const wakeups = new Map<string, Wakeup>();

export function scheduleView(session: string, ref: string, read: () => void) {
  const key = JSON.stringify([session, ref]);
  let group = wakeups.get(key);
  if (!group) {
    const readers = new Set<() => void>();
    const timer = setTimeout(() => {
      wakeups.delete(key);
      for (const reader of readers) reader();
    }, 1800);
    group = { timer, readers };
    wakeups.set(key, group);
  }
  group.readers.add(read);
  return () => {
    group.readers.delete(read);
    if (!group.readers.size && wakeups.get(key) === group) {
      clearTimeout(group.timer);
      wakeups.delete(key);
    }
  };
}

export function activeWaits(calls: RunningCall[] = []): string[] {
  const ids = new Set<string>();
  function visit(call: RunningCall) {
    if (call.phase !== 'start') return;
    if (call.name === 'dongleya_wait_task' && call.callId) ids.add(call.callId);
    call.subCalls?.forEach(visit);
  }
  calls.forEach(visit);
  return [...ids];
}
