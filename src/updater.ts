import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export interface BundleRecord {
  name?: string;
  version?: string;
  installed?: boolean;
  enabled?: boolean;
  availability?: string;
  readOnlyReason?: string;
  official?: boolean;
  removable?: boolean;
  update?: string;
  source?: string;
}

export interface BundleUpdateResult {
  application?: string;
}

export interface DshPluginManager {
  listBundles(query?: { names?: readonly string[] }): Promise<readonly BundleRecord[]>;
  updateBundle?(
    name: string,
    version: string,
    options?: { registry?: string; saveExact?: boolean; spec?: string },
  ): Promise<{ result?: BundleUpdateResult } | BundleUpdateResult>;
  installBundle?(
    spec: string,
    options?: {
      registry?: string;
      saveExact?: boolean;
      enabled?: boolean;
      expected?: { name: string; version: string };
    },
  ): Promise<BundleUpdateResult>;
}

export interface NpmReleaseInfo {
  name: string;
  version: string;
  registry: string;
  integrity?: string;
  tarball?: string;
  gitHead?: string;
}

export type UpdateLifecycleState =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'available'
  | 'updating'
  | 'applied'
  | 'restart_required'
  | 'error';

export type InstallSource = 'npm' | 'git' | 'archive' | 'local' | 'unknown';

export interface PluginUpdateStatus {
  installSource: InstallSource;
  packageName: string;
  installedVersion: string;
  availableVersion?: string;
  restartVersion?: string;
  hasUpdate: boolean;
  canSelfUpdate: boolean;
  unsupportedReason?: string;
  autoUpdate: boolean;
  state: UpdateLifecycleState;
  registry?: string;
  lastCheckedAt?: number;
  errorMessage?: string;
  errorCode?: 'timeout' | 'recheck' | 'install';
}

const DEFAULT_REGISTRIES = [
  'https://registry.npmjs.org/',
  'https://registry.npmmirror.com/',
] as const;

const GIT_URL = 'git+https://github.com/beacon-ai-labs/dsh-dongleya.git';
// 宿主按原始大小写比较仓库路径。只允许官方 GitHub 简写或 HTTPS 固定提交，SSH 保留原安装方式。
const OFFICIAL_PIN = /^(?:dsh-dongleya@)?(?:github:|(?:git\+)?https:\/\/github\.com\/)(beacon-ai-labs\/dsh-dongleya)(?:\.git)?#([a-f0-9]{40})$/i;

class RecheckRequired extends Error {}

const STABLE_VERSION = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const INITIAL_DELAY_MS = 8 * 1000;
const RETRY_BASE_MS = 60 * 1000;

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  pre: readonly string[];
}

export function parseSemver(input: string): ParsedSemver | null {
  const m = SEMVER_RE.exec(input.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ? m[4].split('.') : [],
  };
}

/** 按 SemVer 2.0.0 规则比较版本号：a > b 返回 1，a < b 返回 -1，相等返回 0。 */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (pa[key] !== pb[key]) return pa[key] > pb[key] ? 1 : -1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const maxLen = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < maxLen; i += 1) {
    const la = pa.pre[i];
    const lb = pb.pre[i];
    if (la === undefined) return -1;
    if (lb === undefined) return 1;
    if (la === lb) continue;
    const na = /^\d+$/u.test(la);
    const nb = /^\d+$/u.test(lb);
    if (na && nb) return Number(la) > Number(lb) ? 1 : -1;
    if (na) return -1;
    if (nb) return 1;
    return la > lb ? 1 : -1;
  }
  return 0;
}

export async function fetchLatestNpmRelease(
  packageName: string,
  registries: readonly string[] = DEFAULT_REGISTRIES,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<NpmReleaseInfo> {
  let lastError: unknown;
  for (const registry of registries) {
    const base = registry.endsWith('/') ? registry : `${registry}/`;
    const url = new URL(`${encodeURIComponent(packageName)}/latest`, base);
    try {
      const timeout = AbortSignal.timeout(8000);
      const mergedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
      const res = await fetchImpl(url.href, {
        cache: 'no-store',
        ...(base === DEFAULT_REGISTRIES[0] ? { redirect: 'error' } : {}),
        headers: { accept: 'application/json' },
        signal: mergedSignal,
      });
      if (!res.ok) {
        lastError = new Error(`Registry ${base} returned HTTP ${res.status}`);
        continue;
      }
      const data = await res.json() as {
        name?: string;
        version?: string;
        gitHead?: unknown;
        repository?: { type?: string; url?: string; directory?: unknown };
        dist?: { integrity?: string; tarball?: string };
      };
      if (data?.name !== packageName || typeof data.version !== 'string' || !parseSemver(data.version)) {
        lastError = new Error(`Invalid package manifest from ${base}`);
        continue;
      }
      return {
        name: data.name,
        version: data.version,
        registry: base,
        ...(base === DEFAULT_REGISTRIES[0] && data.repository?.type === 'git' && data.repository.url === GIT_URL
          && (data.repository.directory === undefined || data.repository.directory === '')
          && typeof data.gitHead === 'string' && /^[a-f0-9]{40}$/u.test(data.gitHead)
          ? { gitHead: data.gitHead } : {}),
        integrity: typeof data.dist?.integrity === 'string' ? data.dist.integrity : undefined,
        tarball: typeof data.dist?.tarball === 'string' ? data.dist.tarball : undefined,
      };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Failed to check npm updates');
}

function defaultStateFilePath(packageName: string): string {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh');
  return join(home, packageName, 'auto-update.json');
}

// DSH 的 source 可能含本机路径、仓库地址或查询参数。只向客户端发送分类。
function installSourceOf(bundle: BundleRecord): InstallSource {
  const source = bundle.source?.trim() ?? '';
  const prefix = bundle.name + '@';
  const spec = source.startsWith(prefix) ? source.slice(prefix.length).trim() : source;
  if (bundle.update === 'git') return 'git';
  if (/\.(?:tgz|tar\.gz)(?:[?#]|$)/iu.test(spec)) return 'archive';
  if (bundle.update === 'local' || /^(?:file:|link:|workspace:|[a-z]:[\\/]|[\\/]|(?:\.{1,2}|~)(?:[\\/]|$))/iu.test(spec)) {
    return 'local';
  }
  if (/^(?:git(?:\+[\w.-]+)?:|git@|github:|gitlab:|bitbucket:|gist:|ssh:\/\/)/iu.test(spec)
    || /^https?:\/\/(?:github\.com|gitlab\.com|bitbucket\.org)\/[^/?#]+\/[^/?#]+(?:[/?#]|$)/iu.test(spec)
    || /^https?:\/\/[^?#]+\.git(?:[?#]|$)/iu.test(spec)) return 'git';
  if (!source && bundle.update === 'registry') return 'npm';
  if (source === bundle.name || (source.startsWith(prefix) && /^[\w.*~^<>=| +\-]+$/u.test(spec))) return 'npm';
  return 'unknown';
}

interface UpdateCapability {
  installSource: InstallSource;
  canSelfUpdate: boolean;
  useRegistryUpdate: boolean;
  gitCommit?: string;
  gitUrl?: string;
  unsupportedReason?: string;
}

function unavailable(unsupportedReason: string, installSource: InstallSource = 'unknown'): UpdateCapability {
  return { installSource, canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason };
}

function evaluateBundleCapability(
  bundle: BundleRecord | undefined,
  pm: DshPluginManager,
): UpdateCapability {
  if (!bundle?.enabled || bundle.availability === 'missing') {
    return unavailable('not_profile_install');
  }
  const source = installSourceOf(bundle);
  // DSH 随附的插件可以已启用，但未在用户配置中声明安装。
  if (bundle.availability === 'installation' || bundle.official || bundle.removable === false || bundle.readOnlyReason) {
    return unavailable('readonly_install', source);
  }
  if (!bundle.installed || bundle.availability !== 'profile') return unavailable('not_profile_install');
  if (bundle.update === 'git' && bundle.name === 'dsh-dongleya' && typeof pm.updateBundle === 'function') {
    const pin = OFFICIAL_PIN.exec(bundle.source ?? '');
    if (pin && bundle.version && parseSemver(bundle.version)) {
      return {
        installSource: source, canSelfUpdate: true, useRegistryUpdate: false,
        gitCommit: pin[2].toLowerCase(), gitUrl: 'git+https://github.com/' + pin[1] + '.git',
      };
    }
  }
  if (source !== 'npm' || (bundle.update !== undefined && bundle.update !== 'registry')) {
    return unavailable('non_registry_install', source);
  }
  if (bundle.version && !parseSemver(bundle.version)) return unavailable('invalid_version', source);
  // 新宿主未给出 update 时，不能绕过其限制改走安装接口。旧宿主只提供 installBundle。
  const useRegistryUpdate = typeof pm.updateBundle === 'function';
  if (useRegistryUpdate ? bundle.update !== 'registry' : typeof pm.installBundle !== 'function') {
    return unavailable('update_unavailable', source);
  }
  return { installSource: source, canSelfUpdate: true, useRegistryUpdate };
}

function extractApplicationResult(raw: unknown): string | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as { application?: unknown; result?: { application?: unknown } };
  if (typeof obj.application === 'string') return obj.application;
  if (obj.result && typeof obj.result.application === 'string') return obj.result.application;
  return undefined;
}

export interface DongleyaUpdaterOptions {
  packageName: string;
  installedVersion: string;
  getPluginManager: () => DshPluginManager | undefined;
  stateFilePath?: string;
  registries?: readonly string[];
  fetchImpl?: typeof fetch;
}

export class DongleyaUpdater {
  private readonly packageName: string;
  private readonly installedVersion: string;
  private readonly getPluginManager: () => DshPluginManager | undefined;
  private readonly stateFilePath: string;
  private readonly registries: readonly string[];
  private readonly fetchImpl: typeof fetch;

  private autoUpdate = true;
  private autoLoaded = false;
  private state: UpdateLifecycleState = 'idle';
  private availableVersion?: string;
  private checkedGit?: { from: string; to: string; version: string; url: string };
  private restartVersion?: string;
  private availableRegistry?: string;
  private lastCheckedAt?: number;
  private errorMessage?: string;
  private errorCode?: PluginUpdateStatus['errorCode'];
  private capability = unavailable('plugin_manager_unavailable');

  private timer?: ReturnType<typeof setTimeout>;
  private retryDelayMs = RETRY_BASE_MS;
  private stopped = false;
  private inFlight?: Promise<PluginUpdateStatus>;

  constructor(options: DongleyaUpdaterOptions) {
    this.packageName = options.packageName;
    this.installedVersion = options.installedVersion;
    this.getPluginManager = options.getPluginManager;
    this.stateFilePath = options.stateFilePath ?? defaultStateFilePath(options.packageName);
    this.registries = options.registries ?? DEFAULT_REGISTRIES;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async ensureAutoLoaded(): Promise<void> {
    if (this.autoLoaded) return;
    this.autoLoaded = true;
    try {
      const raw = JSON.parse(await readFile(this.stateFilePath, 'utf8')) as { autoUpdate?: unknown };
      if (typeof raw?.autoUpdate === 'boolean') {
        this.autoUpdate = raw.autoUpdate;
      }
    } catch {
      // 首次运行时本地偏好文件不存在，默认开启自动更新。
    }
  }

  private async refreshBundleCapability() {
    let pm: DshPluginManager | undefined;
    let bundle: BundleRecord | undefined;
    try {
      pm = this.getPluginManager();
      const rows = await pm?.listBundles({ names: [this.packageName] });
      const active = rows?.filter((item) => item.name === this.packageName && item.enabled);
      bundle = active?.find((item) => item.installed && item.availability === 'profile') ?? active?.[0];
      this.capability = pm ? evaluateBundleCapability(bundle, pm) : unavailable('plugin_manager_unavailable');
    } catch {
      this.capability = unavailable('plugin_manager_unavailable');
    }
    if (this.state === 'available' && (this.checkedGit?.from !== this.capability.gitCommit ||
        this.checkedGit?.url !== this.capability.gitUrl)) {
      this.clearRelease();
    }
    return { pm, bundle, ...this.capability };
  }

  private clearRelease(): void {
    this.checkedGit = undefined;
    this.availableVersion = undefined;
    this.availableRegistry = undefined;
    this.state = 'idle';
  }

  async getStatus(): Promise<PluginUpdateStatus> {
    await this.ensureAutoLoaded();
    await this.refreshBundleCapability();
    return this.snapshot();
  }

  private snapshot(): PluginUpdateStatus {
    const hasUpdate = Boolean(
      this.availableVersion && compareSemver(this.availableVersion, this.installedVersion) > 0,
    );
    return {
      packageName: this.packageName,
      installedVersion: this.installedVersion,
      ...(this.availableVersion ? { availableVersion: this.availableVersion } : {}),
      ...(this.restartVersion ? { restartVersion: this.restartVersion } : {}),
      hasUpdate,
      installSource: this.capability.installSource,
      canSelfUpdate: this.capability.canSelfUpdate,
      ...(this.capability.unsupportedReason ? { unsupportedReason: this.capability.unsupportedReason } : {}),
      autoUpdate: this.capability.installSource === 'npm' && this.capability.canSelfUpdate && this.autoUpdate,
      state: this.state,
      ...(this.availableRegistry ? { registry: this.availableRegistry } : {}),
      ...(this.lastCheckedAt ? { lastCheckedAt: this.lastCheckedAt } : {}),
      ...(this.errorCode ? { errorCode: this.errorCode } : {}),
      ...(this.errorMessage ? { errorMessage: this.errorMessage } : {}),
    };
  }

  async setAutoUpdate(enabled: boolean): Promise<PluginUpdateStatus> {
    await this.ensureAutoLoaded();
    const capability = await this.refreshBundleCapability();
    if (capability.installSource !== 'npm' || !capability.canSelfUpdate) return this.snapshot();
    this.autoUpdate = Boolean(enabled);
    try {
      await mkdir(dirname(this.stateFilePath), { recursive: true, mode: 0o700 });
      await writeFile(
        this.stateFilePath,
        JSON.stringify({ autoUpdate: this.autoUpdate }, null, 2),
        { mode: 0o600 },
      );
    } catch {
      // 即使目录不可写，也保持内存中的开关状态生效。
    }
    if (!this.stopped) {
      if (this.autoUpdate) {
        this.schedule(INITIAL_DELAY_MS);
      } else if (this.timer) {
        clearTimeout(this.timer);
        this.timer = undefined;
      }
    }
    await this.refreshBundleCapability();
    return this.snapshot();
  }

  async check(options: { autoInstall?: boolean; signal?: AbortSignal } = {}): Promise<PluginUpdateStatus> {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.runCheckAndMaybeUpdate(options.autoInstall ? 'auto' : 'check', options.signal).finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  async update(signal?: AbortSignal, gitVersion?: string): Promise<PluginUpdateStatus> {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.runCheckAndMaybeUpdate('manual', signal, gitVersion).finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  private async runCheckAndMaybeUpdate(
    mode: 'check' | 'auto' | 'manual',
    signal?: AbortSignal,
    gitVersion?: string,
  ): Promise<PluginUpdateStatus> {
    await this.ensureAutoLoaded();
    if (mode === 'auto' && (this.stopped || !this.autoUpdate)) return this.snapshot();
    if (this.state === 'applied' || this.state === 'restart_required') {
      await this.refreshBundleCapability();
      return this.snapshot();
    }

    const before = await this.refreshBundleCapability();
    const from = before.gitCommit;
    if (mode === 'auto' && (from || this.stopped || !this.autoUpdate)) return this.snapshot();
    this.errorMessage = undefined;
    this.errorCode = undefined;
    this.state = 'checking';

    let latest: NpmReleaseInfo;
    let capability: typeof before;
    try {
      // Git 只用官方发布元数据寻找版本对应的提交，绝不从镜像、请求参数或远端分支选择安装目标。
      const checked = this.checkedGit;
      if (mode === 'manual' && (from || gitVersion !== undefined) &&
          (!from || !checked || checked.from !== from || checked.url !== before.gitUrl || gitVersion !== checked.version)) {
        throw new RecheckRequired();
      }
      latest = await fetchLatestNpmRelease(
        this.packageName, from ? [DEFAULT_REGISTRIES[0]] : this.registries, this.fetchImpl, signal,
      );
      capability = await this.refreshBundleCapability();
      if (from !== capability.gitCommit || before.gitUrl !== capability.gitUrl) throw new RecheckRequired();
      this.checkedGit = undefined;
      if (from) {
        const { version, gitHead } = latest;
        if (this.stopped || signal?.aborted || !capability.gitUrl || !gitHead || !STABLE_VERSION.test(version)) {
          throw new Error('Git update target could not be verified');
        }
        if (mode === 'manual' && (checked?.to !== gitHead || checked.version !== version)) {
          throw new RecheckRequired();
        }
        if (compareSemver(version, this.installedVersion) > 0) {
          if (from === gitHead && compareSemver(version, capability.bundle?.version ?? this.installedVersion) > 0) {
            throw new Error('Release points to the installed commit');
          }
          this.checkedGit = { from, to: gitHead, version, url: capability.gitUrl };
        }
      }
    } catch (error) {
      this.clearRelease();
      this.state = 'error';
      if (error instanceof RecheckRequired) this.errorCode = 'recheck';
      else if (error instanceof Error && error.name === 'TimeoutError') this.errorCode = 'timeout';
      this.errorMessage = this.errorCode === 'timeout' ? '检查更新超时' : '检查更新失败';
      await this.refreshBundleCapability();
      return this.snapshot();
    }

    this.lastCheckedAt = Date.now();
    this.availableVersion = latest.version;
    this.availableRegistry = latest.registry;

    const hasNewer = compareSemver(latest.version, this.installedVersion) > 0;
    if (!hasNewer) {
      this.state = 'up_to_date';
      return this.snapshot();
    }

    const bundleVersion = capability.bundle?.version;
    if (capability.canSelfUpdate && bundleVersion && compareSemver(bundleVersion, latest.version) >= 0) {
      this.restartVersion = bundleVersion;
      this.state = 'restart_required';
      this.stopTimer();
      return this.snapshot();
    }

    const { pm } = capability;
    if (mode === 'check' || (mode === 'auto' && (this.stopped || !this.autoUpdate)) || !capability.canSelfUpdate || !pm) {
      this.state = 'available';
      return this.snapshot();
    }

    this.state = 'updating';
    try {
      let rawResult: unknown;
      if (from) {
        if (!pm.updateBundle || !this.checkedGit || mode !== 'manual') throw new Error('Git update unavailable');
        rawResult = await pm.updateBundle(this.packageName, latest.version, { spec: this.checkedGit.url + '#' + this.checkedGit.to });
      } else if (capability.useRegistryUpdate && typeof pm.updateBundle === 'function') {
        rawResult = await pm.updateBundle(this.packageName, latest.version, {
          registry: latest.registry,
          saveExact: true,
        });
      } else if (!capability.useRegistryUpdate && typeof pm.installBundle === 'function') {
        rawResult = await pm.installBundle(`${this.packageName}@${latest.version}`, {
          registry: latest.registry,
          saveExact: true,
          enabled: true,
          expected: { name: this.packageName, version: latest.version },
        });
      } else {
        throw new Error('当前 DSH 版本不支持插件内自动安装更新');
      }

      const app = extractApplicationResult(rawResult);
      if (app !== 'applied' && app !== 'restart-required') {
        throw new Error('DSH 未接受此次插件更新');
      }
      this.state = app === 'applied' ? 'applied' : 'restart_required';
      if (app === 'restart-required') this.restartVersion = latest.version;
      this.stopTimer();
      return this.snapshot();
    } catch (error) {
      if (from) {
        this.clearRelease();
        await this.refreshBundleCapability();
      }
      this.state = 'error';
      this.errorCode = 'install';
      // 宿主的原始错误可能含仓库地址、凭据或本机路径，只返回已知诊断。
      this.errorMessage = error instanceof Error && /\bminimumReleaseAge\b/iu.test(error.message)
        ? 'pnpm minimumReleaseAge blocked ' + latest.version
        : '安装更新失败';
      return this.snapshot();
    }
  }

  startAutoCheck(): void {
    if (this.stopped) return;
    void this.ensureAutoLoaded().then(() => {
      if (!this.stopped && this.autoUpdate) {
        this.schedule(INITIAL_DELAY_MS);
      }
    });
  }

  private schedule(delayMs: number): void {
    this.stopTimer();
    if (this.stopped || !this.autoUpdate) return;
    if (this.state === 'applied' || this.state === 'restart_required') return;
    this.timer = setTimeout(() => {
      void this.tick();
    }, delayMs);
    this.timer.unref?.();
  }

  private async tick(): Promise<void> {
    if (this.stopped || !this.autoUpdate) return;
    // 不可升级的来源只定期复核本地能力。手动查询仍可查看 npm 版本。
    const capability = await this.refreshBundleCapability();
    if (this.stopped || !this.autoUpdate) return;
    if (!capability.canSelfUpdate || capability.installSource === 'git') {
      this.retryDelayMs = RETRY_BASE_MS;
      this.schedule(CHECK_INTERVAL_MS);
      return;
    }
    const status = await this.check({ autoInstall: true });
    if (status.state === 'error') {
      const next = this.retryDelayMs;
      this.retryDelayMs = Math.min(CHECK_INTERVAL_MS, this.retryDelayMs * 5);
      this.schedule(next);
      return;
    }
    this.retryDelayMs = RETRY_BASE_MS;
    this.schedule(CHECK_INTERVAL_MS);
  }

  private stopTimer(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }

  stop(): void {
    this.stopped = true;
    this.stopTimer();
  }
}
