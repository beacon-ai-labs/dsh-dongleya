export const plazaStyles = `
.dly-plaza {
  --line: var(--dsw-alias-border-l2, #80889638);
  --muted: var(--dsw-alias-label-secondary, #777d88);
  --soft: #8794b516;
  --accent: #3856d8;
  container: plaza / inline-size;
  width: 100%; height: 100%; min-height: 0; min-width: 0;
  display: flex; flex-direction: column; overflow: hidden;
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 14px; line-height: 1.5; overflow-wrap: anywhere;
}
.dly-plaza, .dly-plaza * { box-sizing: border-box; }
.dly-plaza :where(a, button) {
  display: inline-flex; gap: 4px; align-items: center; justify-content: center;
  border: 0; background: transparent; color: inherit; text-decoration: none;
  cursor: pointer; font: inherit; text-align: center; min-width: 0;
  border-radius: 9px; padding: 7px 11px; transition: background .15s;
}
.dly-plaza svg { flex: none; }
.dly-plaza :where(a, button):hover { background: var(--soft); }
.dly-plaza :where(a, button, input):focus-visible { outline: 2px solid #718dfc; outline-offset: 2px; }
.dly-plaza button:disabled { opacity: .55; cursor: wait; }
.dly-plaza .dly-primary { background: var(--accent); color: white; }
.dly-plaza .dly-primary:hover { background: #2945bb; }
.dly-plaza-head, .dly-plaza-tools, .dly-plaza-tabs, .dly-plaza-head h1, .dly-plaza-head form,
.dly-plaza .dly-filters, .dly-plaza .dly-sort, .dly-plaza .dly-byline, .dly-plaza .dly-card-actions,
.dly-plaza .dly-feed-end, .dly-plaza .dly-selection, .dly-plaza .dly-extra [role=group] {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
}
.dly-plaza-head { padding: 20px 24px 10px; gap: 12px; }
.dly-plaza-head h1 { font-size: 19px; font-weight: 650; margin: 0; }
.dly-plaza-head .dly-mark { width: 29px; height: 29px; border-radius: 9px; }
.dly-plaza-head small { max-width: 165px; color: var(--muted); }
.dly-plaza-head form {
  flex: 1 1 240px; min-width: 0; max-width: 520px; gap: 2px; padding: 2px 5px 2px 14px;
  flex-wrap: nowrap; background: var(--soft); border: 1px solid var(--line); border-radius: 12px;
}
.dly-plaza-head form:focus-within { border-color: #718dfc; }
.dly-plaza-head input {
  font: inherit; flex: 1; min-width: 0; background: transparent; border: 0; color: inherit; outline: none;
}
.dly-plaza-head form button { padding: 7px; }
.dly-plaza-tools { margin-left: auto; gap: 4px; font-size: 13px; }
.dly-plaza-tools .dly-plaza-account { max-width: 154px; background: var(--soft); }
.dly-plaza-tools button span { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dly-plaza-tabs { padding: 0 24px; gap: 22px; border-bottom: 1px solid var(--line); }
.dly-plaza-tabs button {
  padding: 10px 0; border-bottom: 2px solid transparent; color: var(--muted); border-radius: 0;
}
.dly-plaza-tabs button[aria-pressed=true] { color: inherit; font-weight: 600; border-color: #617eef; }
.dly-plaza-body { overflow: auto; min-height: 0; flex: 1; padding: 18px 24px; overscroll-behavior: contain; }
.dly-plaza-body[hidden] { display: none; }
.dly-plaza .dly-filters { margin-bottom: 14px; font-size: 13px; gap: 12px; }
.dly-plaza .dly-shortcuts {
  display: grid; width: 100%; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 7px;
}
.dly-plaza .dly-filters button { padding: 6px 10px; background: var(--soft); }
.dly-plaza .dly-shortcuts button { padding: 7px 4px; line-height: 1.4; text-wrap: balance; }
.dly-plaza .dly-filters button:hover { box-shadow: inset 0 0 0 1px var(--line); }
.dly-plaza .dly-filters button:is([aria-pressed=true], [aria-expanded=true]) {
  background: #657ff32e; box-shadow: inset 0 0 0 1px #6580ef70; font-weight: 600;
}
.dly-plaza .dly-filters button[aria-expanded=true] svg { transform: rotate(180deg); }
.dly-plaza .dly-extra {
  width: 100%; border: 1px solid var(--line); border-radius: 12px; padding: 14px; display: grid; gap: 14px;
}
.dly-plaza .dly-extra [role=status] { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--muted); }
.dly-plaza .dly-extra strong { width: 100%; font-weight: 600; }
.dly-plaza .dly-selection { font-weight: 600; }
.dly-plaza .dly-selection button { font-weight: 400; }
.dly-plaza .dly-sort { gap: 4px; }
.dly-plaza .dly-sort button { background: transparent; padding: 5px 14px; border-radius: 20px; }
.dly-plaza .dly-sort button[aria-pressed=true] { color: white; background: var(--accent); }
.dly-plaza .dly-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,240px),1fr)); gap: 18px; }
.dly-plaza article {
  min-width: 0; display: flex; flex-direction: column; border: 1px solid var(--line);
  border-radius: 16px; padding: 0 0 13px; box-shadow: 0 2px 8px #19294b06;
}
.dly-plaza article:hover { border-color: #8a9ce480; box-shadow: 0 5px 18px #19294b0d; }
.dly-plaza .dly-card-link { display: block; text-align: left; padding: 0; background: none; }
.dly-plaza .dly-plaza-cover {
  display: grid; place-items: center; aspect-ratio: 16/9; position: relative; border-radius: 15px 15px 0 0;
  overflow: hidden; color: #8593c1; background: var(--soft);
}
.dly-plaza .dly-plaza-cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.dly-plaza .dly-card-heading, .dly-plaza article p {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.dly-plaza .dly-card-heading { margin: 12px 14px 0; font-size: 15px; font-weight: 600; }
.dly-plaza .dly-card-heading strong { font: inherit; }
.dly-plaza .dly-card-badge {
  display: inline-block; vertical-align: 1px; margin-right: 7px; padding: 1px 6px;
  border-radius: 5px; font-size: 12px; line-height: 18px; font-weight: 500;
  color: color-mix(in srgb, currentColor 60%, #6481f6); background: #657ff31a;
}
.dly-plaza article p { margin: 5px 14px 0; color: var(--muted); font-size: 13px; font-weight: 400; }
.dly-plaza .dly-byline { margin: auto 14px 12px; padding-top: 13px; color: var(--muted); font-size: 12px; }
.dly-plaza .dly-byline span { display: inline-flex; align-items: center; gap: 3px; }
.dly-plaza .dly-byline span:first-child {
  flex: 1; min-width: 48px; white-space: nowrap; display: block; text-overflow: ellipsis; overflow: hidden;
}
.dly-plaza .dly-byline small { font-size: inherit; }
.dly-plaza .dly-card-actions { margin: 0 12px; align-items: stretch; font-size: 13px; font-weight: 500; }
.dly-plaza .dly-card-actions a { width: 100%; padding: 8px 6px; }
.dly-plaza .dly-feed-end button { border: 1px solid var(--line); }
.dly-plaza .dly-feed-end { justify-content: center; padding: 24px 0; }
@container plaza (max-width: 1120px) {
  .dly-plaza .dly-shortcuts[data-language=en] { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
@container plaza (max-width: 850px) {
  .dly-plaza .dly-shortcuts { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}
@container plaza (max-width: 660px) {
  .dly-plaza .dly-shortcuts[data-language=en] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container plaza (max-width: 540px) {
  .dly-plaza .dly-shortcuts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .dly-plaza .dly-shortcuts button { padding: 6px 3px; }
}
@container plaza (max-width: 760px) {
  .dly-plaza-head { padding: 12px 14px 4px; gap: 8px; }
  .dly-plaza-head form { order: 3; flex: 1 0 100%; max-width: none; }
  .dly-plaza-tools { margin-left: 0; gap: 2px; }
  .dly-plaza-tools :is(button, a) { padding: 6px; }
  .dly-plaza-tabs { padding: 0 14px; }
  .dly-plaza-body { padding: 14px; }
  .dly-plaza .dly-filters { gap: 10px; margin-bottom: 12px; }
}
`;
