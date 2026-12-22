import { defineTool } from '@deepseek-ai/dsh-tools';
import { contentModes, type CloudTool } from './scopes';
import { object, type Fields } from './cloud';
import type { Creation } from './creation';

const task = { type: 'string', required: true } as const;
const ref = { type: 'string', description: '使用工具结果中的原任务引用。' } as const;
const definitions = {
  create_task: {
    description:
      '仅在用户明确选择懂了鸭云端生成或续改时使用，可能从当前连接的懂了鸭账号扣除创作积分。明确形式才传 content_mode。恢复受阻请求只传 retry_ref。不得代确认或代答。',
    parameters: {
      prompt: {
        type: 'string',
        description: '只传创作需求。省去单纯指定工具的“帮我用懂了鸭”“请用懂了鸭云端”等话语，保留原文中的要求、限制、引文和作品里的品牌名称。含义不明时保留原文。',
      },
      content_mode: { type: 'string', enum: contentModes },
      task_id: { type: 'string' },
      retry_ref: ref,
    },
  },
  wait_task: {
    description:
      '跟踪懂了鸭任务一段时间。0 秒查一次，默认每次 50 秒，最多 55 秒。可能补存作品。暂停、追问、错误后结束本回合。追问时只引导用户查看卡片，卡片会随回答更新。',
    parameters: { task_id: task, task_ref: ref, timeout_sec: { type: 'integer' } },
  },
  stop_task: {
    description: '仅用户明确要求停止生成时停止指定轮次。缺少轮次先查询并让用户确认。取消等待无需调用。',
    parameters: { task_id: task, round_id: task, task_ref: ref },
  },
  list_works: {
    description: '只读查询懂了鸭账号作品。用户要求翻页时沿用原查询及返回的 cursor。',
    parameters: { query: { type: 'string' }, limit: { type: 'integer' }, cursor: { type: 'string' } },
  },
  get_account: { description: '只读查询懂了鸭昵称和可用积分。', parameters: {} },
} as const;

export function cloudTools(ctx: any, current: () => Creation) {
  const running = new Map<AbortController, unknown>();
  ctx.on('agent/inbox/inserted', ({ agent }: any) => {
    if (!agent?.inbox?.nextStep?.some((m: any) => m.source?.kind === 'user')) return;
    for (const [controller, owner] of running) if (owner === agent) controller.abort();
  });
  for (const name of Object.keys(definitions) as CloudTool[]) {
    ctx.tools.register(
      defineTool({
        name: 'dongleya_' + name,
        ...definitions[name],
        output: {
          schema: { type: 'json' },
          render: (_args, value) => [
            {
              type: 'text',
              text:
                (object(value) && value.status === 'needs_input'
                  ? '请在懂了鸭卡片中查看问题和最新进度。'
                  : '懂了鸭 · ' + (object(value) ? value.status : '')) +
                '\n[dongleya-card]' + JSON.stringify(value),
            },
          ],
        },
        async execute(args, exec) {
          const controller = new AbortController();
          running.set(controller, exec.agent);
          try {
            const signal = exec.signal ? AbortSignal.any([exec.signal, controller.signal]) : controller.signal;
            const result = await current().execute(
              name,
              args as Fields,
              exec.agent?.session?.id ?? '',
              exec.callId,
              signal,
              Boolean(exec.callId && ctx.get('connection')),
            );
            return JSON.parse(JSON.stringify(result));
          } finally {
            running.delete(controller);
          }
        },
      }),
    );
  }
}

export async function ownerData(req: Request) {
  const origin = req.headers.get('origin');
  // DSH's buffered HTTP bridge uses a synthetic URL and preserves the browser Host.
  const target = new URL(req.url);
  if (origin) {
    if (!URL.canParse(origin)) return;
    const source = new URL(origin);
    if (source.origin !== origin || !['http:', 'https:'].includes(source.protocol)) return;
    if (target.origin === 'http://dsh.internal') {
      if (source.host !== req.headers.get('host')?.toLowerCase()) return;
    } else if (origin !== target.origin) return;
  }
  if (
    req.method !== 'POST' ||
    !/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type') ?? '') ||
    req.headers.get('sec-fetch-site') === 'cross-site'
  )
    return;
  const raw = await req.text();
  if (Buffer.byteLength(raw) > 256 * 1024) return;
  const data = JSON.parse(raw);
  if (object(data)) return data;
}
