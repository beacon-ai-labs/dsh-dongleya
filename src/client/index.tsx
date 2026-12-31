import { Glyph, Mark } from './presentation';
import { cloudStyles } from './styles';
import { registerPlaza } from './plaza';
import { plazaStyles } from './plazaStyles';
import { auditKey, DraftSettings, registerCloud } from './creation';
import { auditOffer } from './display';
import { page } from '../cloud';
import { useCallback, useEffect, useId, useState, useSyncExternalStore } from 'react';
import { DONGLEYA_SITES, type DongleyaSite, type SiteOptions } from '../sites';
import { DongleyaAccountStatus } from './account';
import { dictionaries, localeNamespace, type MessageKey, type Translate, type TranslatedProps } from './i18n';
import { accountChanged, clearVisibleResults, loginErrorKey, LoginRequestError, requestLogin, safeAuthorizeUrl } from './login';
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
  mutate: (
    operations: readonly { op: 'set'; path: string[]; value: DongleyaSite }[],
    revision?: number,
  ) => Promise<boolean>;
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
  drafts?: { title: string; version: number }[];
  saved_path?: string;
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
      if (accepted) clearVisibleResults();
      setFailed(!accepted);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const siteControl = showSiteSelect ? (
    <select
      aria-label={t('settingsSite')}
      className="dongleya-secondary"
      value={site}
      title={t(options?.lockedByStartupConfig ? 'settingsStartupLocked' : 'settingsHelp')}
      disabled={saving || !state.writable || options?.lockedByStartupConfig}
      onChange={(e) => void changeSite(e.currentTarget.value as DongleyaSite)}
    >
      <option value="production">{productionHost}</option>
      <option value="configured">{configuredHost}</option>
    </select>
  ) : null;
  return (
    <div className="dly-settings">
      {!ready && (
        <small role="status">
          {t(state.status === 'loading' ? 'settingsLoading' : 'settingsUnavailable')}
        </small>
      )}
      {saving && <small role="status">{t('settingsSaving')}</small>}
      {failed && <p role="alert">{t('settingsFailed')}</p>}
      {state.status !== 'loading' && (
        <DongleyaAccountStatus
          key={site}
          headingId={headingId}
          t={t}
          disabled={saving}
          siteControl={siteControl}
        />
      )}
      <DongleyaUpdateSection t={t} />
    </div>
  );
}

function LoginCard({ payload, t }: TranslatedProps & { payload: CardPayload }) {
  const [freshHref, setFreshHref] = useState<string | undefined>();
  const [busy, setBusy] = useState<'start' | 'check'>();
  const [signedInAccount, setSignedInAccount] = useState<string>();
  useEffect(() => {
    function reset() {
      setSignedInAccount(undefined);
      setNotice(undefined);
      setFreshHref(undefined);
    }
    window.addEventListener(accountChanged, reset);
    return () => window.removeEventListener(accountChanged, reset);
  }, []);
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
    <div className="dly-card" data-tool="dongleya-login">
      <div className="dly-head">
        <Mark />
        <span className="dly-title">{t('loginCardTitle')}</span>
      </div>
      <p className="dly-note">{t('loginCardDesc')}</p>
      <div className="dly-row">
        {!signedInAccount ? (
          <>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="dongleya-primary"

                onClick={() => setNotice('loginPendingNotice')}
              >
                {t('loginOpenPage')}
              </a>
            ) : (
              <button
                type="button"
                className="dongleya-primary"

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
        <div role="status" className="dly-note">
          {t(notice)}
          {signedInAccount ? `（${signedInAccount}）` : ''}
        </div>
      ) : null}
      {error ? <div role="alert">{t(error)}</div> : null}
    </div>
  );
}

function ToolCard(props: any) {
  const { phase, block } = props;
  const t: Translate = props.t;

  if (phase !== 'result') {
    return (
      <div className="dly-card" data-tool="dongleya">
        <div className="dly-head">
          <Mark />
          <span className="dly-title">{t('panelTitle')}</span>
          <span className="dly-state">{t('working')}</span>
        </div>
      </div>
    );
  }

  if (block?.isError) {
    return (
      <div className="dly-card" data-tool="dongleya">
        <div className="dly-head">
          <Mark />
          <span className="dly-title">{t('toolFailed')}</span>
        </div>
        <div role="alert">{t('statusUnknown')}</div>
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
      <div className="dly-card" data-tool="dongleya">
        <div className="dly-head">
          <Mark />
          <span className="dly-title">
            {t('accountSignedIn')}
            {payload.account ? `：${payload.account}` : ''}
          </span>
        </div>
      </div>
    );
  }

  if (payload.status === 'ok' && Array.isArray(payload.drafts)) {
    return (
      <section className="dly-card">
        <div className="dly-head">
          <Mark />
          <strong>{t('draftsTitle')}</strong>
        </div>
        {!payload.drafts.length && <small>{t('emptyCloud')}</small>}
        <div className="dly-works">
          {payload.drafts.map((d, i) => (
            <div key={i} className="dly-work">
              <Glyph name="file" />
              <strong className="dly-work-copy">{d.title}</strong>
              <small>{t('uploadVersion', { version: d.version })}</small>
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (payload.status === 'ok' && payload.creation_id) {
    return (
      <section className="dly-card">
        <div className="dly-head">
          <Mark />
          <strong>{payload.title || t('uploadCardTitle')}</strong>
        </div>
        <small>
          {t(payload.saved_path ? 'draftSaved' : 'sourceRead')} {payload.saved_path}
        </small>
      </section>
    );
  }
  if (payload.status === 'uploaded') {
    const target = page(payload.preview_url, payload.base_url ?? '', payload.creation_id ?? '', 'preview');
    return (
      <div className="dly-card" data-tool="dongleya-upload">
        <div className="dly-head">
          <Mark />
          <span className="dly-title">{payload.title || t('uploadCardTitle')}</span>
          {payload.version ? (
            <span className="dly-state">{t('uploadVersion', { version: payload.version })}</span>
          ) : null}
        </div>
        <p className="dly-note">{t('uploadNotice')}</p>
        <div className="dly-row">
          {target ? (
            <a href={target} target="_blank" rel="noopener noreferrer" className="dongleya-primary">
              {t('uploadOpenPreview')} <Glyph name="arrow" />
            </a>
          ) : (
            <small>{t('linkMissing')}</small>
          )}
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
  style.textContent = cloudStyles + plazaStyles;
  document.head.appendChild(style);
  return () => style.remove();
}

export function apply(ctx: any): void {
  const t: Translate = ctx.locale.bind(localeNamespace);
  registerCloud(ctx, t);
  const settings: SettingsForm = ctx.configForms.get('dongleya');
  registerPlaza(ctx, t, settings);

  ctx.effect(() => ctx.locale.register(localeNamespace, dictionaries), 'dongleya: dictionaries');
  ctx.effect(() => ensureStyles(), 'dongleya: styles');

  ctx.slots.inject('plugins.bundle.config', () =>
    ctx.slots.register(
      { name: 'plugins.bundle.config', key: 'dsh-dongleya', locale: localeNamespace },
      (props: TranslatedProps) => <DongleyaSettings {...props} form={settings} />,
    ),
  );

  ctx.slots.inject('tool.call.toolview', () =>
    ctx.slots.register(
      { name: 'tool.call.toolview', key: 'dongleya_audit_html', locale: localeNamespace },
      (props: any) => {
        if (props.phase !== 'result') return null;
        const parts = props.block?.content;
        if (!Array.isArray(parts)) return null;
        const text = parts.filter(part => part?.type === 'text').map(part => part.text).join('\n');
        const body = props.block.isError ? undefined : auditOffer(text);
        const navigation = body !== undefined && ctx.get?.('pluginNavigation');
        return (
          <div className="dly-card" data-tool="dongleya-audit">
            <div className="dly-text">{body ?? text}</div>
            {navigation && (
              <DraftSettings id={auditKey(props.block, props.callId ?? props.block.toolCallId)}
                session={props.sessionId} open={() => navigation.openBundle('dsh-dongleya')} t={props.t ?? t} />
            )}
          </div>
        );
      },
    ),
  );

  for (const tool of CARD_TOOLS) {
    ctx.slots.inject('tool.call.toolview', () =>
      ctx.slots.register({ name: 'tool.call.toolview', key: tool, locale: localeNamespace }, (props: any) => (
        <ToolCard {...props} />
      )),
    );
  }
}
