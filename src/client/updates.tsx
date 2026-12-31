import { useEffect, useState } from 'react';
import type { PluginUpdateStatus as UpdateStatus, InstallSource } from '../updater';
import type { MessageKey, TranslatedProps } from './i18n';

const sources = {
  npm: ['updateSourceNpm', 'updateNpmHelp'],
  git: ['updateSourceGit', 'updateGitHelp'],
  archive: ['updateSourceArchive', 'updateArchiveHelp'],
  local: ['updateSourceLocal', 'updateLocalHelp'],
  unknown: ['updateSourceUnknown', 'updateUnknownHelp'],
} as const satisfies Record<InstallSource, [MessageKey, MessageKey]>;

async function fetchUpdateStatus(signal?: AbortSignal): Promise<UpdateStatus | null> {
  const res = await fetch('/api/dongleya/updates', { signal });
  return res.ok ? ((await res.json()) as UpdateStatus) : null;
}

async function postUpdateAction(
  body: { action: 'check' | 'update' | 'set_auto'; enabled?: boolean; gitVersion?: string },
  signal?: AbortSignal,
): Promise<UpdateStatus | null> {
  const res = await fetch('/api/dongleya/updates', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  return res.ok ? ((await res.json()) as UpdateStatus) : null;
}

function inProgress(status: UpdateStatus | null) {
  return status?.state === 'checking' || status?.state === 'updating';
}

function updateChannel() {
  try {
    return new BroadcastChannel('dsh-dongleya-updates');
  } catch {
    // 受限环境仍可在页面重新获得焦点时同步。
    return undefined;
  }
}

export function DongleyaUpdateSection({ t }: TranslatedProps) {
  const [status, setStatus] = useState<UpdateStatus | null>(null);
  const [busy, setBusy] = useState<'check' | 'update' | 'toggle'>();
  const [localError, setLocalError] = useState(false);

  useEffect(() => {
    // 标签页之间仅通知状态变化。版本和安装权限始终从当前宿主读取。
    const channel = updateChannel();
    if (busy) {
      channel?.postMessage('refresh');
      return () => {
        channel?.postMessage('refresh');
        channel?.close();
      };
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | undefined;
    function schedule(delay: number) {
      clearTimeout(timer);
      timer = setTimeout(refresh, delay);
    }
    async function refresh() {
      clearTimeout(timer);
      request?.abort();
      const controller = request = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const next = await fetchUpdateStatus(controller.signal);
        if (!next) throw new Error('Update status unavailable');
        if (request !== controller) return;
        setStatus(next);
        setLocalError(false);
        if (inProgress(next)) schedule(1000);
      } catch {
        // 旧宿主没有版本接口时不展示。同步中断时解除忙态，不保留旧的安装操作。
        if (request === controller) {
          setStatus(previous => previous && inProgress(previous)
            ? { ...previous, state: 'error', hasUpdate: false, availableVersion: undefined, errorCode: undefined }
            : previous);
        }
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!status || inProgress(status)) void refresh();
    if (channel) channel.onmessage = () => schedule(150);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      channel?.close();
      clearTimeout(timer);
      request?.abort();
      request = undefined;
    };
  }, [busy]);

  if (!status) return null;

  async function runCheck() {
    setBusy('check');
    setLocalError(false);
    try {
      const next = await postUpdateAction({ action: 'check' });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(undefined);
    }
  }

  async function runUpdate() {
    setBusy('update');
    setLocalError(false);
    try {
      const next = await postUpdateAction({
        action: 'update',
        ...(status?.installSource === 'git' ? { gitVersion: status.availableVersion } : {}),
      });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(undefined);
    }
  }

  async function toggleAuto(enabled: boolean) {
    setBusy('toggle');
    setLocalError(false);
    try {
      const next = await postUpdateAction({ action: 'set_auto', enabled });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(undefined);
    }
  }

  const [sourceLabel, sourceHelp] = sources[status.installSource] ?? sources.unknown;
  const canUpdate = (status.installSource === 'npm' || status.installSource === 'git') && status.canSelfUpdate;
  const showUpdate = canUpdate && status.hasUpdate && status.state !== 'applied' && status.state !== 'restart_required';
  const readOnly = status.unsupportedReason === 'readonly_install';
  const managedSource = readOnly && sourceLabel === 'updateSourceUnknown';
  const stateBadge = (() => {
    if (busy === 'check' || status.state === 'checking') return t('updateChecking');
    if (busy === 'update' || status.state === 'updating') return t('updateUpdating');
    if (status.state === 'applied' && status.availableVersion) {
      return t('updateApplied', { version: status.availableVersion });
    }
    if (status.state === 'restart_required' && status.availableVersion) {
      return t('updateRestartRequired', { version: status.restartVersion ?? status.availableVersion });
    }
    if (status.state === 'error' || localError) return undefined;
    if (!canUpdate && status.availableVersion) {
      return t('updateNpmLatest', { version: status.availableVersion });
    }
    if (status.hasUpdate && status.availableVersion) {
      return t('updateAvailable', { version: status.availableVersion });
    }
    if (status.state === 'up_to_date') return t('updateUpToDate');
    return undefined;
  })();

  const disabled = busy !== undefined || inProgress(status);
  const isError = !disabled && (localError || status.state === 'error');
  const errorKey: MessageKey = localError ? 'updateFailed'
    : status.errorCode === 'timeout' ? 'updateTimeout'
    : status.errorCode === 'recheck' ? 'updateRecheck'
    : status.errorCode === 'install' ? 'updateInstallFailed'
    : 'updateFailed';

  return (
    <div className="dly-update-divider">
      <div className="dly-update-row">
        <div className="dly-update-meta">
          <span className="dly-update-title">{t('updateSectionTitle')}</span>
          <span className="dly-update-caption" role="status">
            {t('updateCurrentVersion', { version: status.installedVersion })} · {t(managedSource ? 'updateSourceManaged' : sourceLabel)}
            {stateBadge ? ` · ${stateBadge}` : ''}
          </span>
        </div>

        <div className="dly-update-actions">
          {canUpdate && status.installSource === 'npm' && (
            <label className="dly-update-toggle">
              <input
                type="checkbox"
                checked={status.autoUpdate}
                disabled={disabled}
                onChange={(event) => void toggleAuto(event.currentTarget.checked)}
              />
              <span title={t('updateAutoHint')}>{t('updateAutoLabel')}</span>
            </label>
          )}

          {showUpdate ? (
            <button
              type="button"
              className="dongleya-primary"
              disabled={disabled}
              onClick={() => void runUpdate()}
            >
              {busy === 'update' || status.state === 'updating' ? t('updateUpdating') : t('updateNowBtn')}
            </button>
          ) : (
            <button
              type="button"
              className="dongleya-secondary"
              disabled={
                disabled || status.state === 'applied' || status.state === 'restart_required'
              }
              onClick={() => void runCheck()}
            >
              {busy === 'check' || status.state === 'checking' ? t('updateChecking') : t(canUpdate ? 'updateCheckBtn' : 'updateCheckNpmBtn')}
            </button>
          )}
        </div>
      </div>

      {showUpdate && status.installSource === 'git' && <p className="dly-update-hint">{t('updateGitReturnHint')}</p>}
      {!canUpdate && <p className="dly-update-hint">{t(readOnly ? 'updateReadOnly' : sourceHelp)}</p>}

      {isError ? (
        <p role="alert" className="dly-update-error">
          {t(errorKey)}
        </p>
      ) : null}
    </div>
  );
}
