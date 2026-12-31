import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { PlazaCardItem, PlazaChannel } from '../plaza';
import { DONGLEYA_SITES } from '../sites';
import { contentLabel } from './display';
import { dictionaries, localeNamespace, type Translate } from './i18n';
import { accountChanged, loginCancelled, type LoginChallenge } from './login';
import { shortcutFor, shortcuts, type Category } from '../plazaCategories';
import { appendPage, discover, library, request, type Directory, type Filters, type Page, type PageError, type Work } from './plazaFeed';
import { Glyph, Mark, SidebarMark } from './presentation';

function CoverPlaceholder() {
  return <svg aria-hidden="true" width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 11a5 5 0 1 1 9-4l4 1.5-4 2a6 6 0 0 1-1.5 2A5 5 0 0 1 19 17c0 3-3.6 4-8 4-6 0-9-4-9-10 2.2 1.4 4.7 1.4 7 0Z"/>
    <path d="M7 15c1 2 4 2.5 6 1"/><circle cx="14.5" cy="7" r="1" fill="currentColor" stroke="none"/>
  </svg>;
}

const external = { target: '_blank', rel: 'noopener noreferrer' };
function CardHeader({ src, badge, title }: { src?: string; badge: string; title: string }) {
  const [failed, fail] = useState<string>();
  return <>
    <div className="dly-plaza-cover">
      {src && failed !== src
        ? <img loading="lazy" referrerPolicy="no-referrer" src={src} alt="" onError={() => fail(src)} />
        : <CoverPlaceholder />}
    </div>
    <div className="dly-card-heading">
      <span className="dly-card-badge">{badge}</span>
      <strong title={title}>{title}</strong>
    </div>
  </>;
}

function Popularity({ item, t }: { item: PlazaCardItem; t: Translate }) {
  const stats = [
    [item.viewCount, t('plazaViews'), 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z'],
    [item.likeCount, t('plazaLikes'), 'M12 21 4 13C-2 7 6 0 12 6 18 0 26 7 20 13Z'],
    [item.eggReceived, t('plazaEggs'), 'M12 2C7 2 4 11 4 14a8 8 0 0 0 16 0C20 11 17 2 12 2Z'],
  ] as const;
  return <>{stats.map(([n, label, path]) => n ? <span title={label + ' ' + n} key={label}>
    <svg aria-label={label} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d={path} /></svg>
    {n < 1000 ? n : (Math.round(n / 100) / 10) + 'k'}
  </span> : null)}</>;
}

function Card({ item, t }: { item: PlazaCardItem; t: Translate }) {
  const official = item.source === 'preset';
  const badge = official ? t('plazaOfficial') : contentLabel(t, item.contentType);
  const category = contentLabel(t, item.category);
  const topic = item.tags[0] || (category === t('kind-other') ? item.category : category);
  return <article>
    <a href={item.playUrl} {...external} className="dly-card-link">
      <CardHeader src={item.coverUrl} badge={badge} title={item.title} />
    </a>
    {item.description && <p>{item.description}</p>}
    <div className="dly-byline">
      <span title={item.authorName}>{item.authorName || (official ? t('plazaBrand') : t('plazaUnknown'))}</span>
      {topic && <small>{topic}</small>}
      <Popularity item={item} t={t} />
    </div>
    <div className="dly-card-actions">
      <a className="dly-primary" {...external} href={item.playUrl}>{t('plazaPlay')} <Glyph name="arrow" /></a>
    </div>
  </article>;
}

function PrivateCard({ work, t }: { work: Work; t: Translate }) {
  return <article>
    <CardHeader src={work.cover_url} badge={contentLabel(t, work.display_content_type, work.type)} title={work.title} />
    <div className="dly-byline">{t(work.published ? 'publishedCloud' : 'plazaPrivate')}</div>
    <div className="dly-card-actions">
      {work.url && work.available_actions.includes('preview')
        ? <a {...external} className="dly-primary" href={work.url}>{t('plazaPreview')} <Glyph name="arrow" /></a>
        : t('plazaNoLink')}
    </div>
  </article>;
}

// 每组筛选条件拥有独立的组件和请求。翻页失败只重试当前页，保留已读作品。
function Feed<T extends { id: string }>({ load, t, render, empty, onDenied, onLoaded, onSectionMissing }: {
  load: (signal: AbortSignal, cursor?: string) => Promise<Page<T>>;
  t: Translate; render: (item: T) => ReactNode; empty: ReactNode;
  onDenied?: () => void; onLoaded?: () => void; onSectionMissing?: () => void;
}) {
  const [page, show] = useState<Page<T>>({ items: [] });
  const [error, fail] = useState<PageError>();
  const [busy, loading] = useState(true);
  const active = useRef<AbortController>();
  async function more() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    loading(true);
    fail(undefined);
    try {
      const next = await load(controller.signal, page.next);
      if (!controller.signal.aborted) {
        show(previous => appendPage(previous.items, next));
        onLoaded?.();
      }
    } catch (reason) {
      if (!controller.signal.aborted) {
        const code = reason instanceof Error ? reason.message : '';
        if (code === 'plazaConnectHint' && onDenied) {
          show({ items: [] });
          onDenied();
        } else if (code === 'unknown_section' && onSectionMissing) {
          onSectionMissing();
        } else fail(code === 'plazaLimited' ? code : 'plazaError');
      }
    } finally {
      if (active.current === controller) {
        active.current = undefined;
        loading(false);
      }
    }
  }
  useEffect(() => {
    void more();
    return () => { active.current?.abort(); active.current = undefined; };
  }, []);
  return <>
    <div className="dly-grid">{page.items.map(render)}</div>
    <div className="dly-feed-end" role="status">
      {busy ? t('plazaLoading') :
        error ? <>{t(error)}<button onClick={more}>{t('plazaRetry')}</button></> :
        !page.items.length && empty}
      {page.next && !error && <button disabled={busy} onClick={more}>{t('plazaLoadMore')}</button>}
    </div>
  </>;
}

const extraSections = new Set(['machines', 'make', 'room', 'rank', 'collab']);

function dynamicSection(category?: Category) {
  return category?.field === 'section' && !shortcutFor('section', category.value) ? category.value : undefined;
}

interface Memory { filters: Filters; site?: string; mine?: boolean }
const initial: Filters = { keyword: '', order: 'recommended' };

function PlazaPanel({ ctx, t, memory, site, language }: {
  ctx: any; t: Translate; memory: Memory; site: string; language?: string;
}) {
  const [filters, select] = useState(memory.site === site ? memory.filters : initial);
  const [mine, tab] = useState(memory.site === site && !!memory.mine);
  const [text, type] = useState(filters.keyword);
  const [directory, setDirectory] = useState<Directory>();
  const [directoryStatus, setDirectoryStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [directoryRetry, retryDirectory] = useState(0);
  const [expanded, expand] = useState(false);
  const [account, profile] = useState<LoginChallenge>();
  const [accountCheck, checkAccount] = useState(0);
  const rejectedConnection = useRef<string>();
  const [revision, reload] = useState(0);
  const pane = useRef<HTMLDivElement>(null);
  const signedIn = account?.status === 'signed_in';
  const settings = ctx.get?.('pluginNavigation');
  const chinese = language ? /^zh(?:-|$)/i.test(language) : t('plazaBrand') === dictionaries.zh.plazaBrand;
  const accountLabel = signedIn ? account?.account || t('accountSignedIn') : t('plazaConnect');
  const open = () => settings?.openBundle('dsh-dongleya');
  const connect = <>{t('plazaConnectHint')}{settings && <button onClick={open}>{t('plazaSettings')}</button>}</>;

  useEffect(() => {
    memory.filters = filters;
    memory.mine = mine;
    memory.site = site;
  }, [filters, mine, site]);
  function refreshAccount(rejected?: string) {
    rejectedConnection.current = rejected;
    profile(undefined);
    checkAccount(n => n + 1);
  }
  function accessDenied() {
    // 每次失权只复核一次。新连接成功读取作品后，才允许下一次自动复核。
    if (rejectedConnection.current) profile({ status: 'login_required' });
    else refreshAccount(account?.connection);
  }
  useEffect(() => {
    const reset = () => { refreshAccount(); setDirectory(undefined); reload(n => n + 1); };
    const recheck = () => refreshAccount();
    window.addEventListener(accountChanged, reset);
    window.addEventListener(loginCancelled, recheck);
    return () => {
      window.removeEventListener(accountChanged, reset);
      window.removeEventListener(loginCancelled, recheck);
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setDirectoryStatus('loading');
    void request('plaza/channels', signal).then((value: Directory) => {
      if (signal.aborted) return;
      if (value.stale) {
        setDirectory(current => current ?? value);
        setDirectoryStatus('error');
        return;
      }
      setDirectory(value);
      setDirectoryStatus('ready');
      select(current => {
        const section = dynamicSection(current.category);
        return section && !value.channels.some(c => c.id === section) ? { ...current, category: undefined } : current;
      });
    }).catch(() => {
      if (!signal.aborted) setDirectoryStatus('error');
    });
    return () => controller.abort();
  }, [revision, directoryRetry]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const rejected = rejectedConnection.current;
    void request('account', signal, { action: 'overview' }).then(value => {
      if (signal.aborted) return;
      // 同一连接的作品接口已明确拒绝，即使概览仍保留旧权限也不能重新加载。
      profile(rejected && value.connection === rejected
        ? { status: 'login_required' } : value);
    }).catch(reason => {
      if (!signal.aborted) profile({ status: reason instanceof Error && reason.message === 'plazaConnectHint'
        ? 'login_required' : 'unavailable' });
    });
    return () => controller.abort();
  }, [accountCheck]);

  useEffect(() => {
    if (pane.current) pane.current.scrollTop = 0;
  }, [filters.category]);

  function sectionMissing() {
    // 翻页可能先于面板刷新发现频道已下线。保留搜索输入和排序，仅移除失效频道。
    select(current => current.category === filters.category ? { ...current, category: undefined } : current);
    setDirectory(current => current && { ...current, channels: current.channels.filter(c => c.id !== filters.category?.value) });
  }

  function filter(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    select(next);
    type(next.keyword);
    if (pane.current) pane.current.scrollTop = 0;
  }
  const { category } = filters;
  const active = category && shortcutFor(category.field, category.value);
  const channels = directory?.channels.filter(c => !shortcutFor('section', c.id)) ?? [];
  const selected = channels.find(c => c.id === dynamicSection(category));
  const channelName = (channel: PlazaChannel) => chinese ? channel.zh : channel.en;
  const groups = [
    { label: 'plazaCollections', entries: channels.filter(c => !extraSections.has(c.id)) },
    { label: 'plazaMore', entries: channels.filter(c => extraSections.has(c.id)) },
  ] as const;
  function choose(next?: Category) {
    expand(false);
    filter({ category: next && next.field === category?.field && next.value === category.value ? undefined : next });
  }

  const showOrder = !filters.keyword && !category;
  const empty = filters.keyword
    ? <>{t('plazaNoMatches')}<button onClick={() => filter({ keyword: '' })}>{t('plazaClear')}</button></>
    : t(category ? 'plazaEmptyChannel' : 'plazaEmpty');
  return <section className="dly-plaza" aria-label={t('plazaTitle')}>
    <div className="dly-plaza-head">
      <h1><Mark />{t('plazaTitle')}</h1>
      {directory && directory.baseUrl !== DONGLEYA_SITES.production && <small>{directory.siteHost}</small>}
      {!mine && <form role="search" onSubmit={e => { e.preventDefault(); filter({ keyword: text.trim() }); }}>
        <input aria-label={t('plazaSearch')} maxLength={100} value={text} placeholder={t('plazaPlaceholder')}
          onChange={e => type(e.currentTarget.value)} />
        {(text || filters.keyword) && <button type="button" title={t('plazaClear')} aria-label={t('plazaClear')}
          onClick={() => filter({ keyword: '' })}><Glyph name="close" /></button>}
        <button type="submit" title={t('plazaSearch')} aria-label={t('plazaSearch')}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="10" cy="10" r="7"/><path d="m16 16 5 5"/>
          </svg>
        </button>
      </form>}
      <div className="dly-plaza-tools">
        {directory && <a {...external} href={directory.homeUrl}>{t('plazaHome')} <Glyph name="arrow" /></a>}
        <button title={t('plazaRefresh')} aria-label={t('plazaRefresh')} onClick={() => {
          refreshAccount(); reload(n => n + 1);
        }}><Glyph name="refresh" /></button>
        {settings && <button className="dly-plaza-account" onClick={open} title={accountLabel}><span>{accountLabel}</span></button>}
      </div>
    </div>
    <div className="dly-plaza-tabs">
      <button aria-pressed={!mine} onClick={() => tab(false)}>{t('plazaDiscover')}</button>
      <button aria-pressed={mine} onClick={() => tab(true)}>{t('plazaLibrary')}</button>
    </div>
    <div className="dly-plaza-body" hidden={mine} ref={pane}>
      <div className="dly-filters" aria-label={t('plazaChannels')} role="group">
        <div className="dly-shortcuts" data-language={chinese ? 'zh' : 'en'}>
          {shortcuts.map(item => <button key={item.label} aria-pressed={item === active}
            onClick={() => choose(item)}>{t(item.label)}</button>)}
          <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
            {t(expanded ? 'plazaCollapse' : 'plazaCategories')} <Glyph name="down" />
          </button>
        </div>
        {expanded && <div className="dly-extra">
          {groups.map(group => group.entries.length > 0 && <div key={group.label} role="group" aria-label={t(group.label)}>
            <strong>{t(group.label)}</strong>
            {group.entries.map(c => <button key={c.id} aria-pressed={c === selected}
              onClick={() => choose({ field: 'section', value: c.id })}>{channelName(c)}</button>)}
          </div>)}
          {directoryStatus === 'loading' && <span role="status">{t('plazaLoadingCategories')}</span>}
          {directoryStatus === 'error' && <span role="status">
            {t(directory ? 'plazaStaleCategories' : 'plazaError')}
            <button onClick={() => retryDirectory(n => n + 1)}>{t('plazaRetry')}</button>
          </span>}
        </div>}
        {category && <div className="dly-selection">
          {active ? t(active.label) : selected ? channelName(selected) : t('plazaChannels')}
          <button onClick={() => choose()}>{t('plazaViewAll')} <Glyph name="close" /></button>
        </div>}
        {showOrder && <div className="dly-sort">
          {(['recommended', 'latest'] as const).map(order => <button key={order} aria-pressed={filters.order === order}
            onClick={() => filter({ order })}>{t(order === 'latest' ? 'plazaLatest' : 'plazaRecommended')}</button>)}
        </div>}
      </div>
      <Feed key={JSON.stringify([revision, filters])} load={(signal, cursor) => discover(filters, signal, cursor)}
        onSectionMissing={dynamicSection(category) ? sectionMissing : undefined}
        t={t} empty={empty} render={item => <Card key={item.id} item={item} t={t} />} />
    </div>
    {mine && <div className="dly-plaza-body">
      {account?.status === 'unavailable' ?
        <div className="dly-feed-end" role="status">{t('plazaError')}
          <button onClick={() => refreshAccount()}>{t('plazaRetry')}</button>
        </div> :
        !account || !signedIn || !account.connection || !account.scopes?.includes('works:read')
        ? <div className="dly-feed-end" role="status">{!account ? t('accountChecking') : connect}</div>
        : <Feed key={account.connection} load={(signal, cursor) => library(account, signal, cursor)} t={t}
            onDenied={accessDenied} onLoaded={() => { rejectedConnection.current = undefined; }}
            empty={t('plazaEmpty')} render={work => <PrivateCard key={work.id} work={work} t={t} />} />}
    </div>}
  </section>;
}

export function registerPlaza(ctx: any, t: Translate, settings: {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => { status?: string; value?: { site?: string } };
}) {
  const id = 'dsh-dongleya';
  const memory: Memory = { filters: initial };
  const subscribe = (listener: () => void) => settings.subscribe(listener);
  const currentSite = () => {
    const state = settings.getSnapshot();
    return state.status === 'loading' ? undefined : state.value?.site ?? 'production';
  };
  const subscribeLanguage = (listener: () => void) => ctx.locale.subscribe?.(listener) ?? (() => {});
  const currentLanguage = () => ctx.locale.getSnapshot?.()?.active;
  function Main(props: { t?: Translate }) {
    const site = useSyncExternalStore(subscribe, currentSite);
    const language = useSyncExternalStore(subscribeLanguage, currentLanguage);
    const translate = props.t ?? t;
    if (!site) return <div className="dly-plaza">
      <div className="dly-feed-end" role="status">{translate('plazaLoading')}</div>
    </div>;
    return <PlazaPanel key={site} ctx={ctx} t={translate} site={site} language={language} memory={memory} />;
  }
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id, locale: localeNamespace }, Main));
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id, order: 6, label: () => t('plazaBrand'), locale: localeNamespace,
  }, SidebarMark));
}
