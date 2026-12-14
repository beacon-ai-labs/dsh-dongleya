export const DONGLEYA_SITES = {
  production: 'https://dongleya.qq.com',
} as const;

export const DONGLEYA_SITE_OPTIONS = ['configured', 'production'] as const;
export type DongleyaSite = (typeof DONGLEYA_SITE_OPTIONS)[number];

export interface SiteOptions {
  configuredHost?: string;
  configuredIsProduction: boolean;
  lockedByStartupConfig: boolean;
}

/** 规范化站点根地址，去掉首尾空白与末尾斜杠。 */
export function trimBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/u, '');
}

/** 校验并解析懂了鸭服务地址，仅允许 HTTPS 或本机回环 HTTP。 */
export function normalizeSiteUrl(raw: string): string {
  const cleaned = trimBaseUrl(raw);
  if (!cleaned || !URL.canParse(cleaned)) {
    throw new Error('懂了鸭服务地址格式无效。');
  }
  const url = new URL(cleaned);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('懂了鸭服务地址不能包含账号信息或查询参数。');
  }
  const isLoopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname.toLowerCase());
  if (url.protocol === 'https:' || (url.protocol === 'http:' && isLoopback)) {
    return url.origin;
  }
  throw new Error('懂了鸭服务地址必须使用 HTTPS，或仅在本机调试时使用回环 HTTP。');
}

/**
 * 懂了鸭服务端在所有环境下签发 OAuth 授权码时固定把 iss 设为官网域名，
 * 因此插件端同时放行当前配置站点和官方签发者域名。
 */
export function allowedOauthIssuers(baseUrl: string): Set<string> {
  return new Set([trimBaseUrl(baseUrl), DONGLEYA_SITES.production]);
}
