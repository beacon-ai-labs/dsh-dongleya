export const toolScopes = {
  create_task: 'creation:write',
  wait_task: 'creation:read',
  stop_task: 'creation:stop',
  list_works: 'works:read',
  get_account: 'credits:read',
} as const;
export type CloudTool = keyof typeof toolScopes;
export type Scope = (typeof toolScopes)[CloudTool];
export const scopes = Object.values(toolScopes);

export function parseScopes(raw: unknown): Scope[] {
  const values = typeof raw === 'string' ? raw.split(' ') : [];
  return scopes.filter((scope) => values.includes(scope));
}

export function requestedScopes(input: unknown): Scope[] {
  if (!Array.isArray(input) || input.some((item) => !scopes.includes(item))) throw new Error('授权选项无效。');
  return scopes.filter((item) => input.includes(item));
}

export const contentModes = [
  'knowledge-game',
  'animation',
  'picture-book',
  'interactive-simulation',
  'three-d-demo',
  'ar-experience',
  'knowledge-map',
  'knowledge-poster',
  'knowledge-doc',
  'data-viz',
  'study-cards',
];
