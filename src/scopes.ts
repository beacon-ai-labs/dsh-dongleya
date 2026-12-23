export const toolScopes = {
  create_task: 'creation:write',
  wait_task: 'creation:read',
  stop_task: 'creation:stop',
  list_works: 'works:read',
  list_tasks: 'creation:read',
  get_account: 'credits:read',
} as const;
export type CloudTool = keyof typeof toolScopes;
export type Scope = (typeof toolScopes)[CloudTool];
// Answers are only accepted by the owner's question card.
export const rpcScopes = { ...toolScopes, reply_task: 'creation:write' } as const;
export type RpcTool = keyof typeof rpcScopes;
export const scopes = [...new Set(Object.values(rpcScopes))];
export const taskFilters = [
  'all',
  'active',
  'running',
  'needs_input',
  'completed',
  'failed',
  'stopped',
  'insufficient_credits',
];

export function parseScopes(raw: unknown): Scope[] {
  const values = typeof raw === 'string' ? raw.split(' ') : [];
  return scopes.filter((scope) => values.includes(scope));
}

export function requestedScopes(input: unknown): Scope[] {
  if (!Array.isArray(input) || input.some((item) => !scopes.includes(item)))
    throw new Error('授权选项无效。');
  return scopes.filter((item) => input.includes(item));
}

export const contentModes = [
  'knowledge-game',
  'animation',
  'picture-book',
  'interactive-simulation',
  'three-d-demo',
  'ar-experience',
  'knowledge-poster',
  'knowledge-doc',
  'data-viz',
  'study-cards',
];
