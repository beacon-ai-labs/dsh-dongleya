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
    options?: { registry?: string; saveExact?: boolean },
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

export interface PluginUpdateStatus {
  packageName: string;
  installedVersion: string;
  availableVersion?: string;
  hasUpdate: boolean;
  canSelfUpdate: boolean;
  unsupportedReason?: string;
  autoUpdate: boolean;
  state: UpdateLifecycleState;
  registry?: string;
  lastCheckedAt?: number;
  errorMessage?: string;
}

const DEFAULT_REGISTRIES = [
  'https://registry.npmjs.org/',
  'https://registry.npmmirror.com/',
] as const;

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

function isNonRegistrySource(source: string | undefined): boolean {
  if (!source) return false;
  const trimmed = source.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('file:')
    || trimmed.startsWith('link:')
    || trimmed.startsWith('workspace:')
    || trimmed.startsWith('git:')
    || trimmed.startsWith('git+')
    || trimmed.startsWith('github:')
    || trimmed.startsWith('gitlab:')
    || trimmed.startsWith('bitbucket:')
    || trimmed.startsWith('http://')
    || trimmed.startsWith('https://')
    || trimmed.startsWith('/')
    || trimmed.startsWith('./')
    || trimmed.startsWith('../')
    || trimmed.startsWith('~/')
    || /^[a-z]:[\\/]/iu.test(trimmed)
    || trimmed.endsWith('.tgz')
    || trimmed.endsWith('.tar.gz')
  );
}

function evaluateBundleCapability(
  bundle: BundleRecord | undefined,
  packageName: string,
): { canSelfUpdate: boolean; useRegistryUpdate: boolean; unsupportedReason?: string } {
  if (!bundle || !bundle.installed || !bundle.enabled) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: 'not_profile_install' };
  }
  if (bundle.name !== packageName || bundle.availability !== 'profile') {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: 'not_profile_install' };
  }
  if (bundle.official || bundle.removable === false || bundle.readOnlyReason) {
    return {
      canSelfUpdate: false,
      useRegistryUpdate: false,
      unsupportedReason: bundle.readOnlyReason || 'readonly_install',
    };
  }
  if ((bundle.update !== undefined && bundle.update !== 'registry') || isNonRegistrySource(bundle.source)) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: 'non_registry_install' };
  }
  if (bundle.version && !parseSemver(bundle.version)) {
    return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: 'invalid_version' };
  }
  return {
    canSelfUpdate: true,
    useRegistryUpdate: bundle.update === 'registry',
  };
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
  private availableRegistry?: string;
  private lastCheckedAt?: number;
  private errorMessage?: string;
  private canSelfUpdate = false;
  private unsupportedReason?: string;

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

  private async refreshBundleCapability(): Promise<{
    bundle?: BundleRecord;
    canSelfUpdate: boolean;
    useRegistryUpdate: boolean;
    unsupportedReason?: string;
  }> {
    const pm = this.getPluginManager();
    if (!pm || typeof pm.listBundles !== 'function') {
      this.canSelfUpdate = false;
      this.unsupportedReason = 'plugin_manager_unavailable';
      return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: this.unsupportedReason };
    }
    try {
      const rows = await pm.listBundles({ names: [this.packageName] });
      const bundle = rows.find((item) => item.name === this.packageName && item.installed && item.enabled)
        ?? rows.find((item) => item.name === this.packageName);
      const capability = evaluateBundleCapability(bundle, this.packageName);
      this.canSelfUpdate = capability.canSelfUpdate;
      this.unsupportedReason = capability.unsupportedReason;
      return { bundle, ...capability };
    } catch {
      this.canSelfUpdate = false;
      this.unsupportedReason = 'plugin_manager_unavailable';
      return { canSelfUpdate: false, useRegistryUpdate: false, unsupportedReason: this.unsupportedReason };
    }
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
      hasUpdate,
      canSelfUpdate: this.canSelfUpdate,
      ...(this.unsupportedReason ? { unsupportedReason: this.unsupportedReason } : {}),
      autoUpdate: this.autoUpdate,
      state: this.state,
      ...(this.availableRegistry ? { registry: this.availableRegistry } : {}),
      ...(this.lastCheckedAt ? { lastCheckedAt: this.lastCheckedAt } : {}),
      ...(this.errorMessage ? { errorMessage: this.errorMessage } : {}),
    };
  }

  async setAutoUpdate(enabled: boolean): Promise<PluginUpdateStatus> {
    await this.ensureAutoLoaded();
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
    this.inFlight = this.runCheckAndMaybeUpdate(Boolean(options.autoInstall), options.signal).finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  async update(signal?: AbortSignal): Promise<PluginUpdateStatus> {
    if (this.inFlight) return this.inFlight;
    this.inFlight = this.runCheckAndMaybeUpdate(true, signal).finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  private async runCheckAndMaybeUpdate(
    shouldInstall: boolean,
    signal?: AbortSignal,
  ): Promise<PluginUpdateStatus> {
    await this.ensureAutoLoaded();
    if (this.state === 'applied' || this.state === 'restart_required') {
      await this.refreshBundleCapability();
      return this.snapshot();
    }

    this.errorMessage = undefined;
    this.state = 'checking';

    let latest: NpmReleaseInfo;
    try {
      latest = await fetchLatestNpmRelease(this.packageName, this.registries, this.fetchImpl, signal);
    } catch (error) {
      this.state = 'error';
      this.errorMessage = error instanceof Error ? error.message : '检查更新失败';
      await this.refreshBundleCapability();
      return this.snapshot();
    }

    this.lastCheckedAt = Date.now();
    this.availableVersion = latest.version;
    this.availableRegistry = latest.registry;

    const capability = await this.refreshBundleCapability();
    const hasNewer = compareSemver(latest.version, this.installedVersion) > 0;
    if (!hasNewer) {
      this.state = 'up_to_date';
      return this.snapshot();
    }

    const bundleVersion = capability.bundle?.version;
    if (bundleVersion && compareSemver(bundleVersion, latest.version) >= 0) {
      this.state = 'restart_required';
      return this.snapshot();
    }

    if (!shouldInstall || !capability.canSelfUpdate) {
      this.state = 'available';
      return this.snapshot();
    }

    const pm = this.getPluginManager();
    if (!pm) {
      this.state = 'available';
      return this.snapshot();
    }

    this.state = 'updating';
    try {
      let rawResult: unknown;
      if (capability.useRegistryUpdate && typeof pm.updateBundle === 'function') {
        rawResult = await pm.updateBundle(this.packageName, latest.version, {
          registry: latest.registry,
          saveExact: true,
        });
      } else if (typeof pm.installBundle === 'function') {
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
      this.stopTimer();
      return this.snapshot();
    } catch (error) {
      this.state = 'error';
      this.errorMessage = error instanceof Error ? error.message : '安装更新失败';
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
