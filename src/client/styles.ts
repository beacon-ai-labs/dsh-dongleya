// Keep the host's typography, background and theme. No global overrides.
export const cloudStyles = `
/* Let the installed detail's three cover columns fit narrow settings panes. */
@media (max-width: 480px) {
  section:has(~ * .dly-account) table :is(th, td):has(> a[href^="https://dongleya.qq.com/community/items/"] > img) {
    min-width: 0;
    padding-inline: 4px;
  }
}
.dly-card,
.dly-panel,
.dly-settings {
  --dly-line: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  --dly-sub: var(--dsw-alias-label-secondary, #767a84);
  --dly-soft: rgba(125, 132, 148, 0.075);
  --dly-accent: #435feb;
  --dly-good: var(--dsw-alias-state-success-primary, #16875b);
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 13px;
  line-height: 1.55;
  min-width: 0;
  overflow-wrap: anywhere;
  accent-color: var(--dly-accent);
}
:is(.dly-card, .dly-panel, .dly-settings),
:is(.dly-card, .dly-panel, .dly-settings) * {
  box-sizing: border-box;
}
.dly-card {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  border: 1px solid var(--dly-line);
  border-radius: 16px;
  margin: 10px 0;
  padding: 14px 16px;
}
.dly-card :is(p, fieldset, legend) {
  margin: 0;
}
.dly-card :is(strong, b) {
  font-weight: 600;
}
:is(.dly-card, .dly-panel, .dly-settings) :focus-visible {
  outline: 2px solid var(--dly-accent);
  outline-offset: 3px;
}
.dly-card small,
.dly-card .dly-note,
.dly-grant small {
  font-size: 12px;
  color: var(--dly-sub);
}
.dly-card svg {
  display: block;
  flex: none;
}

:is(.dly-card, .dly-settings, .dly-panel)
  :is(.dongleya-primary, .dongleya-secondary, .dly-icon-btn, .dly-text-link) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: inherit;
  font-size: 13px;
  line-height: 1.4;
  font-weight: 500;
  min-height: 32px;
  height: auto;
  max-width: 100%;
  padding: 6px 12px;
  text-decoration: none;
  white-space: normal;
  cursor: pointer;
  color: inherit;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  transition: background 0.15s;
}
:is(.dly-card, .dly-settings, .dly-panel) .dongleya-primary {
  background: var(--dly-accent);
  color: white;
}
:is(.dly-card, .dly-settings, .dly-panel) .dongleya-primary:hover:not(:disabled) {
  background: #354fda;
}
:is(.dly-card, .dly-settings, .dly-panel) .dongleya-secondary {
  border-color: var(--dly-line);
}
:is(.dly-card, .dly-settings, .dly-panel) .dongleya-secondary:hover:not(:disabled) {
  background: var(--dly-soft);
}
:is(.dly-card, .dly-settings, .dly-panel) :is(.dly-icon-btn, .dly-text-link) {
  border: 0;
  color: var(--dly-sub);
  padding: 0;
  font-size: 12px;
}
:is(.dly-card, .dly-settings, .dly-panel) button:disabled {
  cursor: default;
  opacity: 0.56;
}
.dly-card .dly-icon-btn {
  flex: none;
  width: 28px;
  min-height: 28px;
  border-radius: 7px;
  margin-left: 3px;
}
.dly-card .dly-icon-btn:hover,
.dly-card .dly-option:hover {
  background: var(--dly-soft);
}
.dly-card .dly-text-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dly-card .dly-account-links {
  gap: 4px 16px;
}
.dly-card .dly-account-links > * {
  min-height: 22px;
}
.dly-settings .dly-row,
.dly-card .dly-row,
.dly-head,
.dly-work {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.dly-card .dly-row:empty {
  display: none;
}
.dly-head {
  gap: 6px;
  min-height: 28px;
}
.dly-head .dly-title,
.dly-head strong {
  font-weight: 600;
  font-size: 14px;
  letter-spacing: 0.01em;
  margin-right: auto;
}
.dly-mark {
  width: 24px;
  height: 24px;
  display: block;
  margin-right: 3px;
  border-radius: 7px;
}
.dly-head .dly-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--dly-sub);
  font-size: 12px;
  font-weight: 500;
}
.dly-state[data-tone='active'] {
  color: var(--dly-accent);
}
.dly-state[data-tone='done'] svg {
  color: var(--dly-good);
}
.dly-state[data-tone='warn'],
.dly-card [role='alert'],
.dly-step[data-step='failed'] svg {
  color: var(--dsw-alias-state-error-primary, #c94848);
}
.dly-state svg {
  width: 15px;
  height: 15px;
  stroke-width: 2.5;
}
.dly-spin {
  box-sizing: border-box;
  display: inline-block;
  flex: none;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  color: var(--dly-accent);
  animation: dly-spin 0.9s linear infinite;
}
@keyframes dly-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .dly-spin {
    animation: none;
  }
}
.dly-card .dly-site {
  margin-top: -7px;
}
.dly-card details > summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  font-size: 12px;
  color: var(--dly-sub);
}
.dly-card summary::-webkit-details-marker {
  display: none;
}
.dly-card details:not([open]) > summary > svg {
  transform: rotate(-90deg);
}
.dly-card details > summary:hover {
  color: inherit;
}
.dly-card .dly-log > summary > span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 13px;
}
.dly-log small,
.dly-step small {
  flex: none;
  margin-left: auto;
}
.dly-card .dly-log,
.dly-request {
  padding: 9px 11px;
  background: var(--dly-soft);
  border-radius: 10px;
}
.dly-card .dly-log[open] > summary {
  padding-bottom: 7px;
  border-bottom: 1px solid var(--dly-line);
}
.dly-scroll,
.dly-works,
.dly-request {
  overflow: auto;
  overscroll-behavior: contain;
  max-height: 240px;
}
.dly-step {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  margin-top: 8px;
}
.dly-step svg {
  width: 14px;
  height: 14px;
  color: var(--dly-good);
}
.dly-card .dly-text {
  white-space: pre-wrap;
  font-size: 12px;
  margin-top: 10px;
}
.dly-card .dly-request {
  white-space: pre-wrap;
  max-height: 170px;
  padding: 12px;
}
.dly-cost {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
}
.dly-answer-cost {
  flex-shrink: 0;
  padding-block: 4px 8px;
}
.dly-cost svg {
  margin-top: 1px;
  color: var(--dly-sub);
}
.dly-meta {
  display: grid;
  gap: 5px;
  padding: 8px 2px 0;
  font-size: 12px;
  color: var(--dly-sub);
}
.dly-meta code {
  white-space: normal;
  font: inherit;
  font-variant-numeric: tabular-nums;
}
.dly-work {
  gap: 12px;
  padding: 11px 0;
  border-top: 1px solid var(--dly-line);
}
.dly-work:last-child {
  padding-bottom: 0;
}
.dly-thumb {
  display: grid;
  place-items: center;
  flex: none;
  width: 62px;
  height: 46px;
  border-radius: 9px;
  background: rgba(77, 107, 254, 0.09);
  color: var(--dly-accent);
  overflow: hidden;
}
.dly-thumb[data-art='book'] {
  background: rgba(227, 148, 29, 0.12);
  color: #c07a0d;
}
.dly-thumb[data-art='game'] {
  background: rgba(24, 164, 130, 0.1);
  color: #179878;
}
.dly-card .dly-thumb img {
  height: 100%;
  width: 100%;
  object-fit: cover;
  min-height: 0;
}
.dly-thumb svg {
  width: 23px;
  height: 23px;
  stroke-width: 1.55;
}
.dly-work-copy {
  display: grid;
  gap: 3px;
  flex: 1 1 96px;
  min-width: 0;
}
.dly-work-copy strong {
  font-size: 14px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.dly-work-copy small {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}
.dly-work-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.dly-empty {
  padding: 16px;
  color: var(--dsw-alias-label-secondary, inherit);
  font-size: 13px;
}
.dly-card .dly-work a svg {
  width: 14px;
  height: 14px;
}
.dly-card .dly-more {
  justify-self: start;
  min-width: 0;
  max-width: 100%;
}
.dly-card .dly-more[open] {
  justify-self: stretch;
}
.dly-card .dly-more[open] > .dly-meta {
  border-top: 1px solid var(--dly-line);
  margin-top: 6px;
}
.dly-card fieldset,
.dly-grant {
  border: 0;
  min-width: 0;
  padding: 0;
}
.dly-card fieldset {
  margin-bottom: 12px;
}
.dly-card legend {
  padding: 0;
  font-size: 12px;
  color: var(--dly-sub);
}
.dly-card fieldset strong {
  display: block;
  margin: 4px 0 10px;
  font-size: 14px;
}
.dly-card .dly-option {
  display: flex;
  gap: 8px;
  align-items: baseline;
  cursor: pointer;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--dly-line);
  border-radius: 9px;
  margin-bottom: 6px;
}
.dly-card .dly-option:has(:checked) {
  background: rgba(77, 107, 254, 0.055);
  border-color: rgba(77, 107, 254, 0.45);
}
.dly-card .dly-option input {
  flex: none;
  appearance: auto;
  width: 14px;
  height: 14px;
  margin: 0;
  align-self: flex-start;
  margin-top: 3px;
}
.dly-card .dly-option small {
  display: block;
}
.dly-card textarea {
  min-width: 0;
  border: 1px solid var(--dly-line);
  padding: 8px 10px;
  background: transparent;
  color: inherit;
  border-radius: 9px;
  font: inherit;
}
.dly-card textarea {
  display: block;
  width: 100%;
  margin-top: 5px;
  resize: vertical;
}
.dly-connect {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.dly-grant {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.dly-dock {
  box-sizing: border-box;
  width: 100%;
  padding-inline: var(--dsh-composer-side-clearance, 16px);
  max-height: 48vh;
  overflow: auto;
  min-width: 0;
}
.dly-dock .dly-card {
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 100%);
  margin: 0 auto;
  padding: 10px 14px;
  gap: 8px;
  background: var(--dsw-specific-menu, Canvas);
}
.dly-dock .dly-card + .dly-card {
  margin-top: var(--dsh-composer-stack-gap, 6px);
}
@container (max-width:340px) {
  .dly-work {
    gap: 9px;
  }
  .dly-thumb {
    width: 40px;
    height: 40px;
  }
  .dly-head strong {
    font-size: 13px;
  }
  .dly-head {
    gap: 4px;
  }
  .dly-card .dly-mark {
    width: 21px;
    height: 21px;
  }
}
@container (max-width:420px) {
  .dly-card:has(.dly-connect) .dly-head .dly-state {
    order: 4;
    width: 100%;
  }
}
@container (max-width:300px) {
  .dly-head .dly-state {
    order: 4;
    width: 100%;
  }
  .dly-work-actions,
  .dly-work-actions .dongleya-primary {
    width: 100%;
  }
}
.dly-card fieldset button[aria-expanded]:before {
  content: '+';
  font-size: 16px;
}
.dly-card fieldset button[aria-expanded='true']:before {
  content: '−';
}
.dly-card .dly-note-input {
  display: block;
  margin: 8px 0 12px;
  font-size: 12px;
}
.dly-card fieldset .dly-text-link {
  min-height: 24px;
}
.dly-card .dly-balance {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid var(--dly-line);
  padding-top: 12px;
}
.dly-balance small {
  display: block;
}
.dly-balance b {
  font-size: 24px;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}
:is(.dly-card, .dly-panel, .dly-settings) [role='alert'] {
  font-size: 13px;
  border-radius: 8px;
  padding: 9px 12px;
  border-inline-start: 3px solid var(--dsw-alias-state-error-primary, #c94848);
  color: inherit;
  background: rgba(221, 70, 70, 0.08);
}
.dly-panel {
  padding: 0 16px 16px;
}
.dly-panel [hidden] {
  display: none;
}
.dly-panel .dly-card {
  border: none;
  border-radius: 0;
  margin: 0;
  padding: 16px 0;
}
.dly-panel .dly-works {
  max-height: none;
}
.dly-panel .dly-search {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}
.dly-panel .dly-search input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--dly-line);
  padding: 6px 10px;
  background: transparent;
  color: inherit;
  border-radius: 8px;
  font: inherit;
}
.dly-tabs {
  display: flex;
  gap: 20px;
  border-bottom: 1px solid var(--dly-line);
}
.dly-tabs button {
  background: transparent;
  font: inherit;
  font-weight: 500;
  padding: 12px 0 10px;
  color: var(--dly-sub);
  border: 0;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}
.dly-tabs button[aria-pressed='true'] {
  color: inherit;
  border-bottom-color: var(--dly-accent);
}
.dly-settings {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: 100%;
  align-self: stretch;
  gap: 18px;
  padding-block: 8px;
}
.dly-settings small,
.dly-update-caption,
.dly-update-hint {
  font-size: 12px;
  line-height: 1.5;
  color: var(--dly-sub);
}
.dly-settings strong,
.dly-update-title {
  font-size: 14px;
  font-weight: 600;
}
.dly-account {
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
}
.dly-account-head,
.dly-account-row,
.dly-account-actions,
.dly-account-consent,
.dly-update-row,
.dly-update-actions,
.dly-update-toggle {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.dly-account-head,
.dly-account-row {
  justify-content: space-between;
}
.dly-account-head select {
  min-width: 0;
}
.dly-account-consent {
  cursor: pointer;
  gap: 6px;
}
.dly-identity {
  flex: 1 1 220px;
  min-width: 0;
}
.dly-identity > span {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dly-identity > span::before {
  content: '';
  flex: 0 0 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dly-line);
}
.dly-identity > span[data-connected='true']::before {
  background: var(--dly-good);
}
.dly-identity small {
  display: block;
  margin-inline-start: 16px;
  margin-top: 3px;
}
.dly-scope-row > span {
  font-size: 12px;
  color: var(--dly-sub);
}
.dly-scope-grid {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 10px;
}
.dly-grant .dly-scope {
  --scope-color: var(--dly-accent);
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 0;
  padding: 12px 30px 12px 12px;
  min-width: 0;
  border: 1px solid var(--dly-line);
  border-radius: 12px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  transition: background-color 0.15s, border-color 0.15s;
}
.dly-grant .dly-scope input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: inherit;
}
.dly-scope > svg {
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  color: var(--dly-sub);
}
.dly-scope > span {
  min-width: 0;
}
.dly-scope small {
  display: block;
  margin-top: 3px;
  line-height: 18px;
  font-weight: 400;
}
.dly-scope i {
  position: absolute;
  top: 12px;
  right: 10px;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  color: white;
  background: var(--scope-color);
}
.dly-scope i svg {
  width: 13px;
  height: 13px;
  stroke-width: 2.6;
}
.dly-scope:has(:enabled):hover {
  background-color: var(--dly-soft);
  border-color: color-mix(in srgb, var(--scope-color) 48%, var(--dly-line));
}
.dly-grant .dly-scope[data-granted='true'] {
  --scope-color: var(--dly-good);
}
.dly-grant .dly-scope:has(:checked) {
  border-color: color-mix(in srgb, var(--scope-color) 70%, var(--dly-line));
  background-color: color-mix(in srgb, var(--scope-color) 8%, transparent);
}
.dly-scope:has(:checked) > svg {
  color: var(--scope-color);
}
.dly-grant .dly-scope:has(:disabled) {
  cursor: default;
}
.dly-scope:has(:focus-visible) {
  outline: 2px solid var(--scope-color);
  outline-offset: 3px;
}
@media (forced-colors: active) {
  .dly-scope i {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
.dly-settings .dly-text-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dly-update-row {
  justify-content: space-between;
}
.dly-update-meta {
  display: grid;
  gap: 2px;
}
.dly-update-actions {
  gap: 16px;
}
.dly-update-toggle {
  font-size: 13px;
  cursor: pointer;
  gap: 6px;
}
.dly-update-toggle input {
  appearance: auto;
  width: 14px;
  height: 14px;
  margin: 0;
}
@container (max-width:580px) {
  .dly-scope-grid {
    grid-auto-flow: row;
    gap: 8px;
  }
  .dly-grant .dly-scope {
    padding-block: 9px;
  }
  .dly-account-actions {
    width: 100%;
    gap: 6px 14px;
  }
  .dly-account-actions .dongleya-primary {
    margin-inline-start: auto;
  }
}
.dly-card[data-compact] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 14px;
  padding-block: 8px;
  border-radius: 14px;
}
.dly-card[data-compact] .dly-head {
  flex: 1 1 auto;
}
.dly-card[data-compact] .dly-head strong {
  margin-right: 6px;
}
.dly-card[data-compact] .dly-state {
  width: auto;
}
.dly-card[data-compact] .dly-dock-toggle {
  min-height: 28px;
  gap: 3px;
  border-radius: 5px;
}
.dly-dock-toggle[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.dly-dock-details {
  flex-basis: 100%;
  min-width: 0;
  border-top: 1px solid var(--dly-line);
  margin-top: 2px;
}
.dly-dock-details[hidden] {
  display: none;
}
.dly-card[data-compact] .dly-row .dongleya-secondary {
  font-size: 12px;
  padding: 4px 9px;
  min-height: 28px;
}
.dly-card.dly-answered {
  gap: 8px;
  padding-block: 12px;
}
.dly-resolved {
  font-size: 13px;
  color: var(--dsw-alias-label-secondary, #646973);
  margin-block: 10px;
}
.dly-resolved,
.dly-answered strong {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dly-resolved svg {
  color: var(--dsw-alias-state-success-primary, #16875b);
}
.dly-answered strong svg {
  color: var(--dly-good);
}
.dly-answered dl,
.dly-answered dd {
  margin: 0;
}
.dly-answered dl > div {
  display: grid;
  grid-template-columns: min(9em, 30%) minmax(0, 1fr);
  gap: 10px;
  margin-block: 3px;
}
.dly-answered dt {
  color: var(--dly-sub);
}
.dly-answered dd,
.dly-brief {
  white-space: pre-wrap;
  max-height: 9em;
  overflow: auto;
}
.dly-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin-bottom: 8px;
}
.dly-dock .dly-card:has(.dly-ask) {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: calc(48vh - 8px);
}
.dly-ask {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.dly-ask-scroll {
  min-height: 72px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 4px;
}
.dly-ask-scroll fieldset {
  margin-bottom: 0;
}
.dly-ask-scroll .dly-option {
  padding-block: 5px;
}
.dly-ask .dly-question-nav {
  padding-top: 8px;
  border-top: 1px solid var(--dly-line);
}
.dly-dock .dly-more[open] {
  overflow: auto;
  max-height: 16vh;
  min-height: 48px;
}
.dly-dock .dly-card:has(.dly-ask) .dly-more:not([open]) {
  align-self: flex-start;
}
.dly-context:empty {
  display: none;
}
.dly-card .dly-context .dly-text-link,
.dly-card .dly-ask .dly-fold {
  min-height: 22px;
}
.dly-brief {
  background: var(--dly-soft);
  padding: 10px 12px;
  width: 100%;
  border-radius: 10px;
}
.dly-ask .dly-fold {
  margin-right: auto;
}
.dly-ask .dly-fold[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.dly-ask .dly-question-nav {
  justify-content: flex-end;
  flex-shrink: 0;
}
.dly-ask fieldset[hidden] {
  display: none;
}
.dly-card .dly-cover {
  position: relative;
  padding: 0;
  border: 0;
  width: 120px;
  height: auto;
  aspect-ratio: 16 / 9;
  cursor: zoom-in;
  background: var(--dly-soft);
}
.dly-cover > span {
  position: absolute;
  bottom: 4px;
  right: 4px;
  color: #fff;
  background: rgba(0, 0, 0, 0.64);
  line-height: 18px;
  padding: 0 5px;
  border-radius: 5px;
  font-size: 11px;
}
.dly-card .dly-cover[aria-expanded='true'] {
  width: 100%;
  cursor: zoom-out;
  max-height: 300px;
}
.dly-card .dly-cover[aria-expanded='true'] img {
  object-fit: contain;
}
.dly-card .dly-works:has(.dly-cover[aria-expanded='true']) {
  max-height: 420px;
}
@container (max-width:400px) {
  .dly-card .dly-cover:not([aria-expanded='true']) {
    width: 84px;
  }
  .dly-card[data-compact] .dly-head {
    gap: 4px;
  }
  .dly-card[data-compact] .dly-head strong {
    margin-right: 2px;
  }
  .dly-card[data-compact] .dongleya-secondary svg {
    display: none;
  }
}
`;
