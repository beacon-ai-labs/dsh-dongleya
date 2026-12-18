import { useCallback, useEffect, useId, useState, useSyncExternalStore } from 'react';
import { DONGLEYA_SITES, type DongleyaSite, type SiteOptions } from '../sites';
import { DongleyaAccountStatus } from './account';
import { dictionaries, localeNamespace, type MessageKey, type Translate, type TranslatedProps } from './i18n';
import { loginErrorKey, LoginRequestError, requestLogin, safeAuthorizeUrl } from './login';
import { DongleyaUpdateSection } from './updates';

export const inject = ['slots', 'locale', 'configForms'];

const CARD_MARKER = '[dongleya-card]';
const CARD_TOOLS = [
  'dongleya_upload_work',
  'dongleya_list_drafts',
  'dongleya_get_draft_source',
  'dongleya_login',
  'dongleya_login_wait',
];

interface SettingsSnapshot {
  status: 'loading' | 'ready' | 'unavailable';
  value?: { site?: DongleyaSite };
  revision?: number;
  writable: boolean;
}

interface SettingsForm {
  getSnapshot: () => SettingsSnapshot;
  subscribe: (listener: () => void) => () => void;
  mutate: (operations: readonly { op: 'set'; path: string[]; value: DongleyaSite }[], revision?: number) => Promise<boolean>;
}

interface CardPayload {
  status?: string;
  base_url?: string;
  authorize_url?: string;
  expires_at?: number;
  creation_id?: string;
  title?: string;
  version?: number;
  outcome?: string;
  preview_url?: string;
  local_path?: string;
  account?: string;
  message?: string;
}

function parseCard(block: any): CardPayload | null {
  const content = Array.isArray(block?.content) ? block.content : [];
  for (const part of content) {
    if (part?.type !== 'text' || typeof part.text !== 'string') continue;
    const markerLine = part.text.lastIndexOf(`\n${CARD_MARKER}`);
    const index = markerLine >= 0 ? markerLine + 1 : part.text.startsWith(CARD_MARKER) ? 0 : -1;
    if (index < 0) continue;
    try {
      const parsed = JSON.parse(part.text.slice(index + CARD_MARKER.length).trim());
      if (parsed && typeof parsed === 'object') return parsed as CardPayload;
    } catch {
      return null;
    }
  }
  return null;
}

function errorText(block: any): string {
  if (typeof block?.error?.message === 'string') return block.error.message;
  const content = Array.isArray(block?.content) ? block.content : [];
  return content
    .filter((part: any) => part?.type === 'text' && typeof part.text === 'string')
    .map((part: any) => part.text)
    .join('\n')
    .trim();
}

async function loadSiteOptions(signal: AbortSignal): Promise<SiteOptions | null> {
  const response = await fetch('/api/dongleya/site-options', { signal });
  return response.ok ? response.json() : null;
}

function DongleyaSettings({ form, t }: TranslatedProps & { form: SettingsForm }) {
  const subscribe = useCallback((listener: () => void) => form.subscribe(listener), [form]);
  const getSnapshot = useCallback(() => form.getSnapshot(), [form]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  const headingId = useId();
  const [options, setOptions] = useState<SiteOptions | null>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void loadSiteOptions(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setOptions(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOptions(null);
      });
    return () => controller.abort();
  }, []);

  const site = state.value?.site ?? 'production';
  const ready = state.status === 'ready';
  const configuredHost = options?.configuredHost;
  const productionHost = new URL(DONGLEYA_SITES.production).host;
  const showSiteSelect = ready && configuredHost && configuredHost !== productionHost;

  async function changeSite(nextSite: DongleyaSite) {
    setSaving(true);
    setFailed(false);
    try {
      const accepted = await form.mutate([{ op: 'set', path: ['site'], value: nextSite }], state.revision);
      setFailed(!accepted);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby={headingId} style={styles.section}>
      <div style={styles.header}>
        <h4 id={headingId} style={styles.sectionTitle}>{t('accountTitle')}</h4>
        {showSiteSelect ? (
          <select
            aria-label={t('settingsSite')}
            className="dongleya-secondary"
            value={site}
            disabled={saving || !state.writable || options?.lockedByStartupConfig}
            onChange={(event) => void changeSite(event.currentTarget.value as DongleyaSite)}
          >
            <option value="production">{productionHost}</option>
            <option value="configured">{configuredHost}</option>
          </select>
        ) : null}
      </div>
      {showSiteSelect ? (
        <p style={styles.hint}>
          {t(options?.lockedByStartupConfig ? 'settingsStartupLocked' : 'settingsHelp')}
        </p>
      ) : null}
      {!ready ? <p role="status" style={styles.hint}>{t(state.status === 'loading' ? 'settingsLoading' : 'settingsUnavailable')}</p> : null}
      {saving ? <p role="status" style={styles.hint}>{t('settingsSaving')}</p> : null}
      {failed ? <p role="alert" style={styles.hint}>{t('settingsFailed')}</p> : null}
      {state.status !== 'loading' ? (
        <DongleyaAccountStatus key={site} t={t} disabled={saving} showSite={Boolean(showSiteSelect)} />
      ) : null}
      <DongleyaUpdateSection t={t} />
    </section>
  );
}

function LoginCard({ payload, t }: TranslatedProps & { payload: CardPayload }) {
  const [freshHref, setFreshHref] = useState<string | undefined>();
  const [busy, setBusy] = useState<'start' | 'check'>();
  const [signedInAccount, setSignedInAccount] = useState<string>();
  const [notice, setNotice] = useState<MessageKey>();
  const [error, setError] = useState<MessageKey>();

  const href = freshHref ?? safeAuthorizeUrl(payload);

  async function refreshAndOpen() {
    const desktop = 'dshDesktop' in window;
    const tab = desktop ? null : window.open('about:blank', '_blank');
    if (tab) tab.opener = null;

    setBusy('start');
    setError(undefined);
    setNotice(undefined);
    try {
      const started = await requestLogin('start', payload.base_url);
      if (started.status === 'signed_in') {
        tab?.close();
        setSignedInAccount(started.account);
        setNotice('loginSuccessNotice');
        return;
      }
      const nextHref = safeAuthorizeUrl(started);
      if (!nextHref) {
        tab?.close();
        setError('loginFailed');
        return;
      }
      setFreshHref(nextHref);
      setNotice('loginPendingNotice');
      if (desktop) {
        window.open(nextHref, '_blank', 'noopener,noreferrer');
      } else if (tab && !tab.closed) {
        tab.location.replace(nextHref);
      }
    } catch (reason) {
      tab?.close();
      setError(reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed');
    } finally {
      setBusy(undefined);
    }
  }

  async function checkNow() {
    setBusy('check');
    setError(undefined);
    try {
      const result = await requestLogin('check', payload.base_url);
      if (result.status === 'signed_in') {
        setSignedInAccount(result.account);
        setNotice('loginSuccessNotice');
      } else {
        setNotice('loginPendingNotice');
      }
    } catch (reason) {
      setError(reason instanceof LoginRequestError ? loginErrorKey(reason.code) : 'loginFailed');
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <div style={styles.card} data-tool="dongleya-login">
      <div style={styles.head}>
        <span style={{ ...styles.dot, background: signedInAccount ? '#16a34a' : '#4D6BFE' }} />
        <span style={styles.title}>{t('loginCardTitle')}</span>
      </div>
      <p style={styles.desc}>{t('loginCardDesc')}</p>
      <div style={styles.actions}>
        {!signedInAccount ? (
          <>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="dongleya-primary"
                style={styles.buttonLink}
                onClick={() => setNotice('loginPendingNotice')}
              >
                {t('loginOpenPage')}
              </a>
            ) : (
              <button
                type="button"
                className="dongleya-primary"
                style={styles.button}
                disabled={busy !== undefined}
                onClick={() => void refreshAndOpen()}
              >
                {busy === 'start' ? t('loginGettingLink') : t('loginOpenPage')}
              </button>
            )}
            <button
              type="button"
              className="dongleya-secondary"
              disabled={busy !== undefined}
              onClick={() => void checkNow()}
            >
              {busy === 'check' ? t('loginChecking') : t('loginCheckStatus')}
            </button>
          </>
        ) : null}
      </div>
      {notice ? (
        <div role="status" style={signedInAccount ? styles.success : styles.hint}>
          {t(notice)}{signedInAccount ? `（${signedInAccount}）` : ''}
        </div>
      ) : null}
      {error ? <div role="alert" style={styles.error}>{t(error)}</div> : null}
    </div>
  );
}

function ToolCard(props: any) {
  const { phase, block } = props;
  const t: Translate = props.t;

  if (phase !== 'result') {
    return (
      <div style={styles.card} data-tool="dongleya">
        <div style={styles.head}>
          <span style={styles.dot} />
          <span style={styles.title}>懂了鸭</span>
          <span style={styles.status}>{t('working')}</span>
        </div>
      </div>
    );
  }

  if (block?.isError) {
    const detail = errorText(block);
    return (
      <div style={styles.card} data-tool="dongleya">
        <div style={styles.head}>
          <span style={{ ...styles.dot, background: '#dc2626' }} />
          <span style={styles.title}>{t('toolFailed')}</span>
        </div>
        {detail ? <div style={styles.error}>{detail}</div> : null}
      </div>
    );
  }

  const payload = parseCard(block);
  if (!payload) return null;

  if (payload.status === 'login_required' || payload.status === 'login_pending') {
    return <LoginCard payload={payload} t={t} />;
  }

  if (payload.status === 'signed_in') {
    return (
      <div style={styles.card} data-tool="dongleya">
        <div style={styles.head}>
          <span style={{ ...styles.dot, background: '#16a34a' }} />
          <span style={styles.title}>{t('accountSignedIn')}{payload.account ? `：${payload.account}` : ''}</span>
        </div>
      </div>
    );
  }

  if (payload.status === 'uploaded' && payload.preview_url) {
    return (
      <div style={styles.card} data-tool="dongleya-upload">
        <div style={styles.head}>
          <span style={{ ...styles.dot, background: '#16a34a' }} />
          <span style={styles.title}>
            {payload.title || t('uploadCardTitle')}
          </span>
          {payload.version ? <span style={styles.status}>{t('uploadVersion', { version: payload.version })}</span> : null}
        </div>
        {payload.message ? <p style={styles.desc}>{payload.message}</p> : null}
        <div style={styles.actions}>
          <a
            href={payload.preview_url}
            target="_blank"
            rel="noopener noreferrer"
            className="dongleya-primary"
            style={styles.buttonLink}
          >
            {t('uploadOpenPreview')}
          </a>
        </div>
      </div>
    );
  }

  return null;
}

function ensureStyles(): () => void {
  const id = 'dsh-dongleya-style';
  if (document.getElementById(id)) return () => {};
  const style = document.createElement('style');
  style.id = id;
  style.textContent = [
    '.dongleya-primary{background:#4D6BFE;color:#fff;border:none;border-radius:8px;height:30px;padding:0 12px;font-size:12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}',
    '.dongleya-primary:hover:not(:disabled){background:#3b58e8}',
    '.dongleya-primary:disabled{opacity:.6;cursor:default}',
    '.dongleya-secondary{box-sizing:border-box;height:30px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,inherit);font-size:12px;cursor:pointer}',
    '.dongleya-secondary:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}',
    '.dongleya-secondary:disabled{opacity:.6;cursor:default}',
  ].join('');
  document.head.appendChild(style);
  return () => style.remove();
}

export function apply(ctx: any): void {
  const t: Translate = ctx.locale.bind(localeNamespace);
  const settings: SettingsForm = ctx.configForms.get('dongleya');

  ctx.effect(() => ctx.locale.register(localeNamespace, dictionaries), 'dongleya: dictionaries');
  ctx.effect(() => ensureStyles(), 'dongleya: styles');

  ctx.slots.inject('plugins.bundle.config', () =>
    ctx.slots.register({ name: 'plugins.bundle.config', key: 'dsh-dongleya', locale: localeNamespace }, (props: TranslatedProps) => (
      <DongleyaSettings {...props} form={settings} />
    )),
  );

  for (const tool of CARD_TOOLS) {
    ctx.slots.inject('tool.call.toolview', () =>
      ctx.slots.register({ name: 'tool.call.toolview', key: tool, locale: localeNamespace }, (props: any) => (
        <ToolCard {...props} />
      )),
    );
  }
}

const styles = {
  section: { display: 'grid', gap: 10, minWidth: 0 },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' as const, gap: 8 },
  sectionTitle: { margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 500 },
  card: {
    border: '1px solid var(--dsh-border, rgba(127,127,127,.25))',
    borderRadius: 12,
    padding: '12px 14px',
    margin: '8px 0',
    background: 'var(--dsh-surface, transparent)',
    fontSize: 13,
    lineHeight: 1.5,
    display: 'grid',
    gap: 8,
  },
  head: { display: 'flex', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: '50%', background: '#4D6BFE', flex: 'none' },
  title: { fontWeight: 600, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
  status: { fontSize: 12, color: 'var(--dsh-text-secondary, #888)' },
  desc: { margin: 0, fontSize: 12, color: 'var(--dsh-text-secondary, #888)' },
  actions: { display: 'flex', flexWrap: 'wrap' as const, gap: 8, alignItems: 'center' },
  buttonLink: { textDecoration: 'none' },
  button: {},
  hint: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #888)', margin: 0 },
  success: { fontSize: 12, color: 'var(--dsw-alias-state-success-primary, #16a34a)', margin: 0 },
  error: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #dc2626)', whiteSpace: 'pre-wrap' as const },
} as const;
