import { useEffect, useRef, useState } from 'react';
import type { MessageKey, TranslatedProps } from './i18n';
import { loginErrorKey, LoginRequestError, requestLogin, safeAuthorizeUrl, type LoginChallenge } from './login';

type Phase = 'checking' | 'signed_out' | 'pending' | 'signed_in' | 'unavailable';

function siteHost(url?: string): string | undefined {
  if (!url || !URL.canParse(url)) return undefined;
  return new URL(url).host;
}

export function DongleyaAccountStatus({
  t,
  disabled,
  showSite,
}: TranslatedProps & { disabled?: boolean; showSite?: boolean }) {
  const [phase, setPhase] = useState<Phase>('checking');
  const [account, setAccount] = useState<string>();
  const [baseUrl, setBaseUrl] = useState<string>();
  const [challenge, setChallenge] = useState<LoginChallenge>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey>();
  const generation = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const id = ++generation.current;
    void requestLogin('check', undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted || id !== generation.current) return;
        if (result.base_url) setBaseUrl(result.base_url);
        if (result.status === 'signed_in') {
          setAccount(result.account);
          setPhase('signed_in');
        } else {
          setPhase('signed_out');
        }
      })
      .catch((reason) => {
        if (controller.signal.aborted || id !== generation.current) return;
        const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed';
        setPhase(key === 'fixedTokenRejected' ? 'unavailable' : 'signed_out');
        if (key === 'fixedTokenRejected') setError(key);
      });
    return () => controller.abort();
  }, []);

  async function connect() {
    const desktop = 'dshDesktop' in window;
    const tab = desktop ? null : window.open('about:blank', '_blank');
    if (tab) tab.opener = null;

    setBusy(true);
    setError(undefined);
    const id = ++generation.current;
    try {
      const result = await requestLogin('start');
      if (id !== generation.current) {
        tab?.close();
        return;
      }
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === 'signed_in') {
        setAccount(result.account);
        setPhase('signed_in');
        tab?.close();
        return;
      }
      const href = safeAuthorizeUrl(result);
      if (!href) {
        tab?.close();
        setPhase('signed_out');
        setError('loginFailed');
        return;
      }
      setChallenge(result);
      setPhase('pending');
      if (desktop) {
        window.open(href, '_blank', 'noopener,noreferrer');
      } else if (tab && !tab.closed) {
        tab.location.replace(href);
      }

      // 短轮询等待用户完成确认并自动刷新状态。
      for (let round = 0; round < 18; round += 1) {
        const checked = await requestLogin('check', result.base_url);
        if (id !== generation.current) return;
        if (checked.status === 'signed_in') {
          setAccount(checked.account);
          setChallenge(undefined);
          setPhase('signed_in');
          return;
        }
        if (checked.status === 'login_required') {
          setPhase('signed_out');
          return;
        }
      }
    } catch (reason) {
      tab?.close();
      if (id !== generation.current) return;
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed';
      setPhase(key === 'fixedTokenRejected' ? 'unavailable' : 'signed_out');
      setError(key);
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setError(undefined);
    try {
      await requestLogin('logout', baseUrl);
      setAccount(undefined);
      setChallenge(undefined);
      setPhase('signed_out');
    } catch {
      setError('loginFailed');
    } finally {
      setBusy(false);
    }
  }

  const host = showSite ? siteHost(baseUrl) : undefined;
  const statusColor = phase === 'signed_in'
    ? 'var(--dsw-alias-state-success-primary, #16a34a)'
    : phase === 'unavailable'
      ? 'var(--dsw-alias-state-error-primary, #dc2626)'
      : 'var(--dsw-alias-state-idle-primary, #9ca3af)';

  const statusText = phase === 'checking'
    ? t('accountChecking')
    : phase === 'signed_in'
      ? `${t('accountSignedIn')}${account ? `：${account}` : ''}`
      : t('accountSignedOut');

  return (
    <div style={styles.wrap}>
      <div style={styles.row}>
        <div style={styles.status} role="status" aria-live="polite">
          <span style={{ ...styles.dot, background: statusColor }} />
          <span>
            {statusText}
            {host ? <span style={styles.caption}> {t('accountSite', { host })}</span> : null}
          </span>
        </div>

        {phase === 'signed_in' ? (
          <button
            type="button"
            className="dongleya-secondary"
            disabled={disabled || busy}
            onClick={() => void disconnect()}
          >
            {busy ? t('accountLoggingOut') : t('accountLogout')}
          </button>
        ) : phase !== 'checking' && error !== 'fixedTokenRejected' ? (
          <button
            type="button"
            className="dongleya-primary"
            style={styles.primary}
            disabled={disabled || busy}
            onClick={() => void connect()}
          >
            {busy ? t('loginGettingLink') : t('accountConnect')}
          </button>
        ) : null}
      </div>

      {phase === 'pending' && challenge?.authorize_url ? (
        <div style={styles.hint}>{t('loginPendingNotice')}</div>
      ) : null}

      {error ? <div role="alert" style={styles.error}>{t(error)}</div> : null}
    </div>
  );
}

const styles = {
  wrap: { display: 'grid', gap: 8 },
  row: { display: 'flex', alignItems: 'center', gap: 8, minHeight: 28, flexWrap: 'wrap' as const },
  dot: { width: 8, height: 8, borderRadius: '50%', flex: 'none' },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flex: '1 1 auto',
    minWidth: 0,
    fontSize: 13,
    lineHeight: '20px',
  },
  caption: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #888)' },
  hint: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #888)' },
  error: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #dc2626)' },
  primary: {
    height: 28,
    padding: '0 12px',
    border: 'none',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  },
} as const;
