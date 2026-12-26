import { page, works, type Result } from './cloud';

// The task index is local to a site and connection. Store only display fields
// for this exact round. No generated text, external images or action state.
type WorkSummary = Pick<NonNullable<Result['works']>[number],
  'id' | 'title' | 'type' | 'display_content_type' | 'published'> & { path?: string };

export interface TaskReceipt {
  task: string;
  round: string;
  kind: 'works' | 'text' | 'empty';
  items?: WorkSummary[];
}

export function summarize(v: Result, base: string): TaskReceipt | undefined {
  if (v.status !== 'completed' || !v.task_id || !v.round_id || v.works_unavailable) return;
  const identity = { task: v.task_id, round: v.round_id };
  if (v.result_kind === 'empty' || v.result_kind === 'text') return { ...identity, kind: v.result_kind };
  if (!v.works?.length || v.works.length > 12) return;
  const items = v.works.map(({ id, title, type, display_content_type, published, url }) => {
    const valid = page(url, base, id, 'view');
    return { id, title, type, display_content_type, published, path: valid && new URL(valid).pathname };
  });
  if (Buffer.byteLength(JSON.stringify(items)) > 16384) return;
  return { ...identity, kind: 'works', items };
}

export function restoreReceipt(receipt: TaskReceipt | undefined, base: string, task?: string, round?: string) {
  if (!receipt || !task || !round || receipt.task !== task || receipt.round !== round) return;
  if (receipt.kind === 'text' || receipt.kind === 'empty') return { result_kind: receipt.kind };
  if (receipt.kind !== 'works' || !receipt.items?.length || receipt.items.length > 12) return;
  try {
    const items = receipt.items.map(({ id, title, type, display_content_type, published, path }) => ({
      id, title, type, display_content_type, published,
      url: typeof path === 'string' ? page(base + path, base, id, 'view') : undefined,
    }));
    return { result_kind: receipt.kind, works: works(items, base) };
  } catch {
    return;
  }
}
