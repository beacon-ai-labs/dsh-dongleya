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
  body: { action: 'check' | 'update' | 'set_auto'; enabled?: boolean },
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

export function DongleyaUpdateSection({ t }: TranslatedProps) {
  const [status, setStatus] = useState<UpdateStatus | null>(null);
  const [busy, setBusy] = useState<'check' | 'update' | 'toggle'>();
  const [localError, setLocalError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetchUpdateStatus(controller.signal)
      .then((next) => {
        if (!controller.signal.aborted && next) setStatus(next);
      })
      .catch(() => {
        // 兼容旧宿主：若未注册更新路由则静默保持折叠状态。
      });
    return () => controller.abort();
  }, []);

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
      const next = await postUpdateAction({ action: 'update' });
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
  const canUpdate = status.installSource === 'npm' && status.canSelfUpdate;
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

  const isError = localError || status.state === 'error';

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
          {canUpdate && (
            <label className="dly-update-toggle">
              <input
                type="checkbox"
                checked={status.autoUpdate}
                disabled={busy !== undefined}
                onChange={(event) => void toggleAuto(event.currentTarget.checked)}
              />
              <span title={t('updateAutoHint')}>{t('updateAutoLabel')}</span>
            </label>
          )}

          {status.hasUpdate &&
          canUpdate &&
          status.state !== 'applied' &&
          status.state !== 'restart_required' ? (
            <button
              type="button"
              className="dongleya-primary"
              disabled={busy !== undefined}
              onClick={() => void runUpdate()}
            >
              {busy === 'update' ? t('updateUpdating') : t('updateNowBtn')}
            </button>
          ) : (
            <button
              type="button"
              className="dongleya-secondary"
              disabled={
                busy !== undefined || status.state === 'applied' || status.state === 'restart_required'
              }
              onClick={() => void runCheck()}
            >
              {busy === 'check' ? t('updateChecking') : t(canUpdate ? 'updateCheckBtn' : 'updateCheckNpmBtn')}
            </button>
          )}
        </div>
      </div>

      {!canUpdate && <p className="dly-update-hint">{t(readOnly ? 'updateReadOnly' : sourceHelp)}</p>}

      {isError ? (
        <p role="alert" className="dly-update-error">
          {t('updateFailed')}
        </p>
      ) : null}
    </div>
  );
}
