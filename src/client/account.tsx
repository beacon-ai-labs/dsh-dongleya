import { Glyph } from './presentation';
import { scopes } from '../scopes';
import { useEffect, useRef, useState } from 'react';
import type { MessageKey, TranslatedProps } from './i18n';
import {
  accountChanged,
  loginErrorKey,
  LoginRequestError,
  requestLogin,
  safeAuthorizeUrl,
  startSettingsLogin,
  type LoginChallenge,
} from './login';

type Phase = 'checking' | 'signed_out' | 'pending' | 'signed_in' | 'unavailable';

export function DongleyaAccountStatus({
  t,
  disabled,
  headingId,
  siteControl,
}: TranslatedProps & { disabled?: boolean; headingId: string; siteControl?: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>('checking');
  const [baseUrl, setBaseUrl] = useState<string>();
  const [challenge, setChallenge] = useState<LoginChallenge>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey>();
  const [profile, save] = useState<LoginChallenge>();
  const [detach, allow] = useState(false);
  const granted = profile?.scopes ?? [];
  const grouped = ['creation:read', 'creation:write', 'creation:stop'].every(scope => granted.some(s => s === scope));
  const permissions = grouped
    ? [t('groupCreation'), ...granted.filter(s => !s.startsWith('creation:')).map(scope => t(scope))]
    : granted.map(scope => t(scope));
  const canExtend = profile?.connection && !profile.fixed && scopes.some((s) => !granted.includes(s));
  function connected(value: LoginChallenge) {
    allow(false);
    setChallenge(undefined);
    save(value);
    setPhase('signed_in');
  }
  const generation = useRef(0);
  const [check, recheck] = useState(0);

  useEffect(() => {
    function reset() {
      if (busy || !profile) return;
      save(undefined);
      setError(undefined);
      setPhase('checking');
      recheck(n => n + 1);
    }
    window.addEventListener(accountChanged, reset);
    return () => window.removeEventListener(accountChanged, reset);
  }, [busy, profile]);

  useEffect(() => {
    const controller = new AbortController();
    const id = ++generation.current;
    void requestLogin('check', undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted || id !== generation.current) return;
        if (result.base_url) setBaseUrl(result.base_url);
        if (result.status === 'signed_in') {
          connected(result);
        } else {
          setPhase('signed_out');
        }
      })
      .catch((reason) => {
        if (controller.signal.aborted || id !== generation.current) return;
        if (reason instanceof LoginRequestError && reason.baseUrl) setBaseUrl(reason.baseUrl);
        const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed';
        setPhase(key === 'fixedTokenRejected' ? 'unavailable' : 'signed_out');
        if (key === 'fixedTokenRejected' || key === 'reconnectDevice' || key === 'deviceUnavailable') setError(key);
      });
    return () => controller.abort();
  }, [check]);

  async function connect() {
    const desktop = 'dshDesktop' in window;
    const tab = desktop || challenge ? null : window.open('about:blank', '_blank');
    if (tab) tab.opener = null;

    setBusy(true);
    setError(undefined);
    const id = ++generation.current;
    try {
      const result = challenge ?? (await startSettingsLogin(baseUrl, profile, detach));
      allow(false);
      if (id !== generation.current) {
        tab?.close();
        return;
      }
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === 'signed_in') {
        connected(result);
        tab?.close();
        return;
      }
      const href = safeAuthorizeUrl(result);
      if (!href) {
        tab?.close();
        setPhase(profile ? 'signed_in' : 'signed_out');
        setError('loginFailed');
        return;
      }
      setChallenge(result);
      setPhase('pending');
      if (desktop && !challenge) {
        window.open(href, '_blank', 'noopener,noreferrer');
      } else if (tab && !tab.closed) {
        tab.location.replace(href);
      }

      // 短轮询等待用户完成确认并自动刷新状态。
      for (let round = 0; round < 18; round += 1) {
        const checked = await requestLogin('check', result.base_url, undefined, {
          attempt_id: result.attempt_id,
        });
        if (id !== generation.current) return;
        if (checked.status === 'signed_in') {
          connected(checked);
          return;
        }
        if (checked.status === 'login_required') {
          setChallenge(undefined);
          save(undefined);
          allow(false);
          setPhase('signed_out');
          return;
        }
      }
    } catch (reason) {
      tab?.close();
      if (id !== generation.current) return;
      if (reason instanceof LoginRequestError && reason.baseUrl) setBaseUrl(reason.baseUrl);
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed';
      setChallenge(undefined);
      allow(false);
      setPhase(profile ? 'signed_in' : key === 'fixedTokenRejected' ? 'unavailable' : 'signed_out');
      setError(key);
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setError(undefined);
    try {
      const result = await requestLogin('logout', baseUrl);
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.revoked === false) setError('warningCloud');
      save(undefined);
      allow(false);
      setChallenge(undefined);
      setPhase('signed_out');
    } catch {
      setError('loginFailed');
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    const id = ++generation.current;
    setBusy(true);
    setChallenge(undefined);
    allow(false);
    setError(undefined);
    setPhase(profile ? 'signed_in' : 'signed_out');
    try {
      if (challenge?.attempt_id) {
        await requestLogin('cancel', baseUrl, undefined, { attempt_id: challenge.attempt_id });
      }
    } catch {
      if (id === generation.current) setError('loginFailed');
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }

  const challengeUrl = challenge && safeAuthorizeUrl(challenge);
  const pending = phase === 'pending';
  const locked = disabled || busy;
  const deviceIssue = error === 'reconnectDevice' || error === 'deviceUnavailable';
  const status = pending ? 'loginPendingNotice' : phase === 'checking' ? 'accountChecking'
    : deviceIssue ? error : profile ? 'accountSignedIn' : phase === 'unavailable' ? 'fixedTokenRejected' : 'accountSignedOut';
  return (
    <section className="dly-account" aria-labelledby={headingId}>
      <header className="dly-account-head">
        <strong id={headingId}>{t('accountTitle')}</strong>
        {siteControl}
      </header>
      <div className="dly-account-row">
        <div className="dly-identity" role="status">
          <span data-connected={!!profile && !pending}>
            <span>
              {!pending && !deviceIssue && profile?.account
                ? t('connectedAccount', { name: profile.account })
                : t(status)}
            </span>
          </span>
          {profile?.fixed ? (
            <small>{t('fixedCloud')}</small>
          ) : pending && profile ? (
            <small>{t('keepOriginal')}</small>
          ) : profile && (
            <small>{permissions.length ? permissions.join(' · ') : t('uploadOnly')}</small>
          )}
        </div>
        <div className="dly-account-actions">
          {pending && challengeUrl && (
            <a href={challengeUrl} target="_blank" rel="noopener noreferrer" className="dly-text-link">
              {t('goAuthorize')} <Glyph name="arrow" />
            </a>
          )}
          {!pending && !deviceIssue && canExtend && (
            <button type="button" className="dly-text-link"
              disabled={locked || (error === 'active_tasks' && !detach)}
              onClick={() => void connect()}>
              {t('addAccess')}
            </button>
          )}
          {!pending && baseUrl && (
            <a className="dly-text-link" target="_blank" rel="noopener noreferrer" href={baseUrl + '/tokens'}>
              {t('tokens')} <Glyph name="arrow" />
            </a>
          )}
          {error === 'deviceUnavailable' && (
            <button type="button" className="dongleya-secondary" disabled={locked} onClick={() => {
              setPhase('checking');
              save(undefined);
              setError(undefined);
              recheck(n => n + 1);
            }}>
              {t('checkAuth')}
            </button>
          )}
          {phase === 'signed_out' && !deviceIssue && (
            <button type="button" className="dongleya-primary" disabled={locked} onClick={() => void connect()}>
              {t(busy ? 'loginGettingLink' : 'accountConnect')}
            </button>
          )}
          {pending && !busy && (
            <button type="button" className="dly-text-link" disabled={disabled} onClick={() => void connect()}>
              {t('checkAuth')}
            </button>
          )}
          {pending ? (
            <button type="button" className="dongleya-secondary" disabled={disabled} onClick={() => void cancel()}>
              {t('cancelEdit')}
            </button>
          ) : ((profile && !profile.fixed) || deviceIssue) && (
            <button type="button" className="dongleya-secondary" disabled={locked} onClick={() => void disconnect()}>
              {t('accountLogout')}
            </button>
          )}
        </div>
      </div>
      {profile?.warning && <div role="alert">{t('warningCloud')}</div>}
      {error && !deviceIssue && phase !== 'unavailable' && <div role="alert">{t(error)}</div>}
      {error === 'active_tasks' && canExtend && (
        <label className="dly-account-consent">
          <input type="checkbox" disabled={locked} checked={detach} onChange={(e) => allow(e.target.checked)} />
          {t('detachCloud')}
        </label>
      )}
    </section>
  );
}
