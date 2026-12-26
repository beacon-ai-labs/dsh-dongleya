import { defineTool } from '@deepseek-ai/dsh-tools';
import { contentModes, taskFilters, type CloudTool } from './scopes';
import { object, type Fields } from './cloud';
import type { Creation } from './creation';

const task = { type: 'string', required: true } as const;
const ref = { type: 'string', description: '使用工具结果中的原任务引用。' } as const;
const definitions = {
  create_task: {
    description:
      '用户点名用懂了鸭做新作品时优先使用，也用于云端续改。明确本地、离线、可编辑 HTML 或仅上传时不用。只传文字，不上传本地文件。每次可能消耗创作积分，原卡授权后仍需本人确认。若仍待确认，引导用户核对卡片，进度和结果以卡片为准，不要求回复或重发。不得代确认或代答。',
    parameters: {
      prompt: {
        type: 'string',
        description:
          '只传创作需求。省去单纯指定工具的“帮我用懂了鸭”“请用懂了鸭云端”等话语，不附加本地验收清单或渠道指令。保留原文中的要求、限制、引文和作品里的品牌名称。含义不明时保留原文。',
      },
      content_mode: {
        type: 'string',
        enum: contentModes,
        description:
          '用户明确指定交互模拟（互动课件、动态课件）用 interactive-simulation，学习卡片用 study-cards，知识海报用 knowledge-poster。互动知识卡、点击切换或标题中的“海报”不能单独确定形式，保留交互要求并省略此字段。无法支持时先告知，勿改成其他形式。',
      },
      task_id: {
        type: 'string',
        description:
          '续改用原任务号。通过列表找回时先查询最新状态，只用允许 continue_task 的关联任务号，不能用作品号。',
      },
      retry_ref: { ...ref, description: '仅按需重新查看原卡时单独传入。不会重新提交或续期。' },
    },
  },
  wait_task: {
    description:
      '跟踪懂了鸭任务一段时间。0 秒查一次，默认每次 50 秒，最多 55 秒。可能补存作品。暂停、追问、错误后结束本回合。追问时只引导用户查看卡片，卡片会随回答更新。',
    parameters: { task_id: task, task_ref: ref, timeout_sec: { type: 'integer' } },
  },
  stop_task: {
    description: '仅用户明确要求停止生成时停止指定轮次。缺少轮次先查询并让用户确认。暂停查询无需调用。',
    parameters: { task_id: task, round_id: task, task_ref: ref },
  },
  list_tasks: {
    description:
      '查找当前连接的云端任务，包括其他对话中尚未生成作品的任务。服务需支持此功能。列表是快照，先用原任务号和 dongleya_wait_task（timeout_sec=0） 核对进度。空页也可能有 next_cursor，翻页沿用原筛选。',
    parameters: {
      query: { type: 'string' },
      limit: { type: 'integer' },
      cursor: { type: 'string' },
      status: { type: 'string', enum: taskFilters, description: 'active 包含生成中和待回答。' },
    },
  },
  list_works: {
    description:
      '只读查询懂了鸭账号作品。仅当作品有 task_id 和 continue_task 才可在原任务续改。用户要求翻页时沿用原查询及返回的 cursor。',
    parameters: { query: { type: 'string' }, limit: { type: 'integer' }, cursor: { type: 'string' } },
  },
  get_account: {
    description: '只读查询懂了鸭昵称、可用积分和服务提供的连接预算。余额不代表可提交，未返回预算时额度未知。',
    parameters: {},
  },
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
                  : object(value) && typeof value.hint === 'string'
                    ? value.hint
                    : '懂了鸭 · ' + (object(value) ? value.status : '')) +
                '\n[dongleya-card]' +
                JSON.stringify(value),
            },
          ],
        },
        async execute(args, exec) {
          const controller = new AbortController();
          running.set(controller, exec.agent);
          try {
            const signal = exec.signal
              ? AbortSignal.any([exec.signal, controller.signal])
              : controller.signal;
            const result = await current().execute(
              name,
              args as Fields,
              exec.agent?.session?.id ?? '',
              exec.callId,
              signal,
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
