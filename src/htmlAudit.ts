import { readFile, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

export interface HtmlAuditIssue {
  level: 'error' | 'warn';
  code: string;
  message: string;
}

export interface HtmlAuditResult {
  ok: boolean;
  filePath: string;
  title: string;
  bytes: number;
  errors: HtmlAuditIssue[];
  warnings: HtmlAuditIssue[];
}

const MAX_FALLBACK_HTML_BYTES = 100 * 1024 * 1024;
const LARGE_INLINE_WARN_BYTES = 10 * 1024 * 1024;

/** 从 HTML 头部提取标题，规则与懂了鸭导入服务一致（优先 title，其次 h1）。 */
export function extractHtmlTitle(html: string): string {
  const head = html.slice(0, 256 * 1024);
  const match = head.match(/<title[^>]*>([\s\S]*?)<\/title>/iu) ?? head.match(/<h1[^>]*>([\s\S]*?)<\/h1>/iu);
  return match?.[1]?.replace(/<[^>]+>/gu, '').replace(/\s+/gu, ' ').trim() ?? '';
}

/** 校验工作区路径并解析目标 HTML 文件（支持传入目录或具体 .html 文件）。 */
export function resolveHtmlFilePath(workspaceRoot: string, inputPath?: string): string {
  const root = resolve(workspaceRoot);
  const raw = inputPath?.trim() || 'index.html';
  const candidate = isAbsolute(raw) ? resolve(raw) : resolve(root, raw);
  const prefix = root.endsWith(sep) ? root : root + sep;
  if (candidate !== root && !candidate.startsWith(prefix)) {
    throw new Error(`路径 ${JSON.stringify(raw)} 超出当前工作区范围。`);
  }
  return candidate;
}

/** 对 HTML 内容执行懂了鸭自包含与多端适配静态检查（纯本地运行，无需登录）。 */
export function auditHtmlContent(
  html: string,
  filePath: string,
  maxBytes = MAX_FALLBACK_HTML_BYTES,
): HtmlAuditResult {
  const errors: HtmlAuditIssue[] = [];
  const warnings: HtmlAuditIssue[] = [];
  const bytes = Buffer.byteLength(html, 'utf8');
  const title = extractHtmlTitle(html);

  if (!html.trim()) {
    errors.push({ level: 'error', code: 'empty_html', message: 'HTML 内容为空，请先写入完整网页代码。' });
  }
  if (bytes > maxBytes) {
    errors.push({
      level: 'error',
      code: 'file_too_large',
      message: `文件体积 ${bytes} 字节超出当前上限 ${maxBytes} 字节，请精简资源或外链大型媒体。`,
    });
  } else if (bytes > LARGE_INLINE_WARN_BYTES) {
    warnings.push({
      level: 'warn',
      code: 'large_html',
      message: `单文件体积较大（${(bytes / (1024 * 1024)).toFixed(2)} MB），建议压缩内联图片以提升移动端加载速度。`,
    });
  }

  if (!/<meta\s+[^>]*name=["']viewport["']/iu.test(html)) {
    errors.push({
      level: 'error',
      code: 'missing_viewport',
      message: '缺少 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">，手机端将无法正常适配。',
    });
  }

  if (!/<meta\s+[^>]*name=["']eureka:viewport["']/iu.test(html)) {
    warnings.push({
      level: 'warn',
      code: 'missing_eureka_viewport',
      message: '建议补充 <meta name="eureka:viewport" content=\'{"mode":"responsive"}\'> 声明响应式模式。',
    });
  }

  if (!title) {
    warnings.push({
      level: 'warn',
      code: 'missing_title',
      message: '未检测到 <title> 或 <h1> 标题，上传草稿时建议补充清晰标题。',
    });
  }

  const localRefs = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/giu)]
    .map((m) => m[1].trim())
    .filter((ref) =>
      ref
      && !ref.startsWith('#')
      && !ref.startsWith('data:')
      && !ref.startsWith('blob:')
      && !/^https?:\/\//iu.test(ref)
      && !ref.startsWith('//'),
    );

  if (localRefs.length > 0) {
    const sample = localRefs.slice(0, 3).join('、');
    errors.push({
      level: 'error',
      code: 'unbundled_local_assets',
      message: `检测到未内联的本地资源引用（如 ${sample}）。懂了鸭单文件上传不会携带同目录外部文件，请将 CSS/JS/小图片内联或改用 HTTPS 地址。`,
    });
  }

  if (/\.\.\//u.test(html) && /\b(?:src|href|fetch)\s*[:=(]/iu.test(html)) {
    warnings.push({
      level: 'warn',
      code: 'relative_parent_ref',
      message: '检测到包含 ../ 的相对路径写法，请确认作品内不存在跨目录依赖。',
    });
  }

  if (/(?:width\s*:\s*1440px[\s\S]{0,120}height\s*:\s*810px|transform\s*:\s*scale\()/iu.test(html)
    && !/eureka:viewport[^>]*fixed/iu.test(html)) {
    warnings.push({
      level: 'warn',
      code: 'possible_fixed_1440_canvas',
      message: '疑似固定画布或整页缩放。请用自适应布局，先检查手机 390×844 和电脑 1440×810。另测 352×447，确保关键操作与反馈仍可见、可用。',
    });
  }

  return {
    ok: errors.length === 0,
    filePath,
    title,
    bytes,
    errors,
    warnings,
  };
}

/** 读取并检查本地 HTML 文件（如果传入目录路径，会自动定位其中的 index.html）。 */
export async function auditHtmlFile(
  workspaceRoot: string,
  inputPath?: string,
  maxBytes?: number,
): Promise<HtmlAuditResult & { html: string; displayPath: string }> {
  let target = resolveHtmlFilePath(workspaceRoot, inputPath);
  const info = await stat(target).catch(() => null);
  if (info?.isDirectory()) {
    target = join(target, 'index.html');
  }
  const html = await readFile(target, 'utf8').catch(() => {
    throw new Error(`找不到 HTML 文件：${relative(workspaceRoot, target) || target}`);
  });
  const result = auditHtmlContent(html, target, maxBytes);
  return {
    ...result,
    html,
    displayPath: relative(workspaceRoot, target) || 'index.html',
  };
}
