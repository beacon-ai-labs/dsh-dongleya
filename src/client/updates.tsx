import { useEffect, useState } from 'react';
import type { TranslatedProps } from './i18n';

interface UpdateStatus {
  packageName: string;
  installedVersion: string;
  availableVersion?: string;
  hasUpdate: boolean;
  canSelfUpdate: boolean;
  unsupportedReason?: string;
  autoUpdate: boolean;
  state:
    | 'idle'
    | 'checking'
    | 'up_to_date'
    | 'available'
    | 'updating'
    | 'applied'
    | 'restart_required'
    | 'error';
  errorMessage?: string;
}

async function fetchUpdateStatus(signal?: AbortSignal): Promise<UpdateStatus | null> {
  const res = await fetch('/api/dongleya/updates', { signal });
  return res.ok ? (await res.json() as UpdateStatus) : null;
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
  return res.ok ? (await res.json() as UpdateStatus) : null;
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

  const stateBadge = (() => {
    if (busy === 'check' || status.state === 'checking') return t('updateChecking');
    if (busy === 'update' || status.state === 'updating') return t('updateUpdating');
    if (status.state === 'applied' && status.availableVersion) {
      return t('updateApplied', { version: status.availableVersion });
    }
    if (status.state === 'restart_required' && status.availableVersion) {
      return t('updateRestartRequired', { version: status.availableVersion });
    }
    if (status.hasUpdate && status.availableVersion) {
      return t('updateAvailable', { version: status.availableVersion });
    }
    if (status.state === 'up_to_date') return t('updateUpToDate');
    return undefined;
  })();

  const isError = localError || status.state === 'error';

  return (
    <div style={styles.divider}>
      <div style={styles.row}>
        <div style={styles.meta}>
          <span style={styles.title}>{t('updateSectionTitle')}</span>
          <span style={styles.caption}>
            {t('updateCurrentVersion', { version: status.installedVersion })}
            {stateBadge ? ` · ${stateBadge}` : ''}
          </span>
        </div>

        <div style={styles.actions}>
          <label style={styles.toggle}>
            <input
              type="checkbox"
              checked={status.autoUpdate}
              disabled={busy !== undefined}
              onChange={(event) => void toggleAuto(event.currentTarget.checked)}
            />
            <span>{t('updateAutoLabel')}</span>
          </label>

          {status.hasUpdate && status.canSelfUpdate && status.state !== 'applied' && status.state !== 'restart_required' ? (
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
              disabled={busy !== undefined || status.state === 'applied' || status.state === 'restart_required'}
              onClick={() => void runCheck()}
            >
              {busy === 'check' ? t('updateChecking') : t('updateCheckBtn')}
            </button>
          )}
        </div>
      </div>

      <p style={styles.hint}>{t('updateAutoHint')}</p>

      {status.hasUpdate && !status.canSelfUpdate ? (
        <p style={styles.hint}>{t('updateCannotSelf')}</p>
      ) : null}

      {isError ? (
        <p role="alert" style={styles.error}>
          {status.errorMessage || t('updateFailed')}
        </p>
      ) : null}
    </div>
  );
}

const styles = {
  divider: {
    borderTop: '.5px solid var(--dsw-alias-border-l2, rgba(127,127,127,.2))',
    paddingTop: 10,
    display: 'grid',
    gap: 6,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  meta: {
    display: 'flex',
    alignItems: 'baseline',
    flexWrap: 'wrap' as const,
    gap: 8,
    minWidth: 0,
  },
  title: { fontSize: 13, fontWeight: 500 },
  caption: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #888)' },
  actions: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: 10,
  },
  toggle: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 12,
    color: 'var(--dsw-alias-label-secondary, #888)',
    cursor: 'pointer',
    userSelect: 'none' as const,
  },
  hint: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #888)', margin: 0 },
  error: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #dc2626)', margin: 0 },
} as const;
