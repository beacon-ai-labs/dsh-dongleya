window.__ModuleLoader__.load({
  id: "dsh-dongleya",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react3 = require("react");

// src/sites.ts
var DONGLEYA_SITES = {
  production: "https://dongleya.qq.com"
};

// src/client/account.tsx
var import_react = require("react");

// src/client/login.ts
var LoginRequestError = class extends Error {
  constructor(code, message) {
    super(message || code || "login_failed");
    this.code = code;
  }
};
async function requestLogin(action, site, signal) {
  const response = await fetch("/api/dongleya/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, site }),
    signal
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new LoginRequestError(result?.code, result?.error);
  }
  return result;
}
function safeAuthorizeUrl(payload) {
  if (!payload.authorize_url || !payload.base_url || !URL.canParse(payload.authorize_url) || !URL.canParse(payload.base_url)) {
    return void 0;
  }
  const target = new URL(payload.authorize_url);
  const base = new URL(payload.base_url);
  if (["https:", "http:"].includes(target.protocol) && !target.username && !target.password && target.origin === base.origin) {
    return target.href;
  }
  return void 0;
}
function loginErrorKey(code) {
  switch (code) {
    case "login_expired":
      return "loginExpired";
    case "login_denied":
      return "loginDenied";
    case "login_incomplete":
      return "loginIncomplete";
    case "fixed_token_rejected":
      return "fixedTokenRejected";
    default:
      return "loginFailed";
  }
}

// src/client/account.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function siteHost(url) {
  if (!url || !URL.canParse(url)) return void 0;
  return new URL(url).host;
}
function DongleyaAccountStatus({
  t,
  disabled,
  showSite
}) {
  const [phase, setPhase] = (0, import_react.useState)("checking");
  const [account, setAccount] = (0, import_react.useState)();
  const [baseUrl, setBaseUrl] = (0, import_react.useState)();
  const [challenge, setChallenge] = (0, import_react.useState)();
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)();
  const generation = (0, import_react.useRef)(0);
  (0, import_react.useEffect)(() => {
    const controller = new AbortController();
    const id = ++generation.current;
    void requestLogin("check", void 0, controller.signal).then((result) => {
      if (controller.signal.aborted || id !== generation.current) return;
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === "signed_in") {
        setAccount(result.account);
        setPhase("signed_in");
      } else {
        setPhase("signed_out");
      }
    }).catch((reason) => {
      if (controller.signal.aborted || id !== generation.current) return;
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed";
      setPhase(key === "fixedTokenRejected" ? "unavailable" : "signed_out");
      if (key === "fixedTokenRejected") setError(key);
    });
    return () => controller.abort();
  }, []);
  async function connect() {
    const desktop = "dshDesktop" in window;
    const tab = desktop ? null : window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    setBusy(true);
    setError(void 0);
    const id = ++generation.current;
    try {
      const result = await requestLogin("start");
      if (id !== generation.current) {
        tab?.close();
        return;
      }
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === "signed_in") {
        setAccount(result.account);
        setPhase("signed_in");
        tab?.close();
        return;
      }
      const href = safeAuthorizeUrl(result);
      if (!href) {
        tab?.close();
        setPhase("signed_out");
        setError("loginFailed");
        return;
      }
      setChallenge(result);
      setPhase("pending");
      if (desktop) {
        window.open(href, "_blank", "noopener,noreferrer");
      } else if (tab && !tab.closed) {
        tab.location.replace(href);
      }
      for (let round = 0; round < 18; round += 1) {
        const checked = await requestLogin("check", result.base_url);
        if (id !== generation.current) return;
        if (checked.status === "signed_in") {
          setAccount(checked.account);
          setChallenge(void 0);
          setPhase("signed_in");
          return;
        }
        if (checked.status === "login_required") {
          setPhase("signed_out");
          return;
        }
      }
    } catch (reason) {
      tab?.close();
      if (id !== generation.current) return;
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed";
      setPhase(key === "fixedTokenRejected" ? "unavailable" : "signed_out");
      setError(key);
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true);
    setError(void 0);
    try {
      await requestLogin("logout", baseUrl);
      setAccount(void 0);
      setChallenge(void 0);
      setPhase("signed_out");
    } catch {
      setError("loginFailed");
    } finally {
      setBusy(false);
    }
  }
  const host = showSite ? siteHost(baseUrl) : void 0;
  const statusColor = phase === "signed_in" ? "var(--dsw-alias-state-success-primary, #16a34a)" : phase === "unavailable" ? "var(--dsw-alias-state-error-primary, #dc2626)" : "var(--dsw-alias-state-idle-primary, #9ca3af)";
  const statusText = phase === "checking" ? t("accountChecking") : phase === "signed_in" ? `${t("accountSignedIn")}${account ? `\uFF1A${account}` : ""}` : t("accountSignedOut");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: styles.wrap, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: styles.row, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: styles.status, role: "status", "aria-live": "polite", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { ...styles.dot, background: statusColor } }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          statusText,
          host ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: styles.caption, children: [
            " ",
            t("accountSite", { host })
          ] }) : null
        ] })
      ] }),
      phase === "signed_in" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-secondary",
          disabled: disabled || busy,
          onClick: () => void disconnect(),
          children: busy ? t("accountLoggingOut") : t("accountLogout")
        }
      ) : phase !== "checking" && error !== "fixedTokenRejected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-primary",
          style: styles.primary,
          disabled: disabled || busy,
          onClick: () => void connect(),
          children: busy ? t("loginGettingLink") : t("accountConnect")
        }
      ) : null
    ] }),
    phase === "pending" && challenge?.authorize_url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: styles.hint, children: t("loginPendingNotice") }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "alert", style: styles.error, children: t(error) }) : null
  ] });
}
var styles = {
  wrap: { display: "grid", gap: 8 },
  row: { display: "flex", alignItems: "center", gap: 8, minHeight: 28, flexWrap: "wrap" },
  dot: { width: 8, height: 8, borderRadius: "50%", flex: "none" },
  status: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flex: "1 1 auto",
    minWidth: 0,
    fontSize: 13,
    lineHeight: "20px"
  },
  caption: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #888)" },
  hint: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #888)" },
  error: { fontSize: 12, color: "var(--dsw-alias-state-error-primary, #dc2626)" },
  primary: {
    height: 28,
    padding: "0 12px",
    border: "none",
    borderRadius: "var(--dsw-radius-sm, 8px)",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer"
  }
};

// locale/en.json
var en_default = {
  meta: {
    title: "Dongleya",
    description: "Official Dongleya plugin for DeepSeek Harness: create interactive courseware, 3D demos, educational games, picture books, and self-contained HTML5 works with one-click login and cloud draft upload.",
    detail: "README.en.md"
  },
  messages: {
    accountTitle: "Dongleya Account",
    accountChecking: "Checking Dongleya connection\u2026",
    accountSignedIn: "Connected to Dongleya",
    accountSignedOut: "Not connected",
    accountSite: "({host})",
    accountConnect: "Sign in with Dongleya",
    accountLogout: "Disconnect",
    accountLoggingOut: "Disconnecting\u2026",
    settingsSite: "Dongleya Environment",
    settingsHelp: "Switch between production and the configured environment.",
    settingsStartupLocked: "Environment is locked by startup configuration.",
    settingsLoading: "Loading plugin configuration\u2026",
    settingsUnavailable: "Plugin configuration form is unavailable.",
    settingsSaving: "Saving\u2026",
    settingsFailed: "Failed to save configuration.",
    loginCardTitle: "Connect Your Dongleya Account",
    loginCardDesc: "Local HTML creation and auditing work offline. Connect your account to upload cloud drafts and generate multi-device preview links.",
    loginOpenPage: "Authorize in Dongleya",
    loginCheckStatus: "I have authorized, check now",
    loginGettingLink: "Preparing authorization link\u2026",
    loginChecking: "Checking authorization\u2026",
    loginSuccessNotice: "Dongleya account connected! You can now continue uploading your work.",
    loginPendingNotice: "Confirm authorization in the opened browser tab, then return here.",
    loginExpired: "Authorization link expired. Please try again.",
    loginDenied: "Authorization was cancelled.",
    loginIncomplete: "Browser authorization did not complete. Please retry.",
    loginFailed: "Could not reach Dongleya authorization service.",
    fixedTokenRejected: "Configured static token is invalid. Update or clear it to use browser OAuth.",
    uploadCardTitle: "Dongleya Cloud Draft",
    uploadOpenPreview: "Open Multi-Device Preview & Publish",
    uploadVersion: "v{version}",
    toolFailed: "Dongleya Tool Failed",
    working: "Running Dongleya action\u2026",
    updateSectionTitle: "Plugin Updates",
    updateCurrentVersion: "Current v{version}",
    updateAutoLabel: "Auto-update",
    updateAutoHint: "Check npm for new releases and upgrade automatically in the background",
    updateCheckBtn: "Check for updates",
    updateChecking: "Checking\u2026",
    updateUpToDate: "Up to date",
    updateAvailable: "v{version} available",
    updateNowBtn: "Update now",
    updateUpdating: "Updating\u2026",
    updateApplied: "Updated to v{version}. Reopen panel or start a new chat to apply",
    updateRestartRequired: "Installed v{version}. Restart DSH to apply",
    updateCannotSelf: "Update this installation via CLI or your plugin market",
    updateFailed: "Could not check or install updates. Try again later"
  }
};

// locale/zh.json
var zh_default = {
  meta: {
    title: "\u61C2\u4E86\u9E2D\u4E92\u52A8\u521B\u4F5C",
    description: "\u61C2\u4E86\u9E2D DeepSeek Harness \u5B98\u65B9\u63D2\u4EF6\uFF1A\u514D\u767B\u5F55\u5373\u53EF\u521B\u4F5C\u52A8\u6001\u8BFE\u4EF6\u30013D \u6F14\u793A\u3001\u77E5\u8BC6\u5C0F\u6E38\u620F\u4E0E\u4E92\u52A8\u7ED8\u672C\uFF0C\u652F\u6301\u591A\u7AEF\u81EA\u9002\u5E94\u68C0\u67E5\u4E0E\u4E00\u952E\u6D4F\u89C8\u5668\u6388\u6743\u4E0A\u4F20\u8349\u7A3F\u3002",
    detail: "README.zh.md"
  },
  messages: {
    accountTitle: "\u61C2\u4E86\u9E2D\u8D26\u53F7\u8FDE\u63A5",
    accountChecking: "\u6B63\u5728\u68C0\u67E5\u61C2\u4E86\u9E2D\u767B\u5F55\u72B6\u6001\u2026",
    accountSignedIn: "\u5DF2\u8FDE\u63A5\u61C2\u4E86\u9E2D",
    accountSignedOut: "\u672A\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7",
    accountSite: "({host})",
    accountConnect: "\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743",
    accountLogout: "\u9000\u51FA\u8FDE\u63A5",
    accountLoggingOut: "\u6B63\u5728\u9000\u51FA\u2026",
    settingsSite: "\u61C2\u4E86\u9E2D\u670D\u52A1\u7AD9\u70B9",
    settingsHelp: "\u53EF\u5728\u6B63\u5F0F\u7AD9\u4E0E\u5DF2\u914D\u7F6E\u7684\u6D4B\u8BD5/\u81EA\u5B9A\u4E49\u73AF\u5883\u95F4\u5207\u6362\u3002",
    settingsStartupLocked: "\u5F53\u524D\u7AD9\u70B9\u7531\u542F\u52A8\u914D\u7F6E\u9501\u5B9A\u3002",
    settingsLoading: "\u6B63\u5728\u52A0\u8F7D\u63D2\u4EF6\u914D\u7F6E\u2026",
    settingsUnavailable: "\u5F53\u524D\u65E0\u6CD5\u8BFB\u53D6\u63D2\u4EF6\u914D\u7F6E\u8868\u5355\u3002",
    settingsSaving: "\u6B63\u5728\u4FDD\u5B58\u7AD9\u70B9\u8BBE\u7F6E\u2026",
    settingsFailed: "\u4FDD\u5B58\u7AD9\u70B9\u8BBE\u7F6E\u5931\u8D25\u3002",
    loginCardTitle: "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7",
    loginCardDesc: "\u672C\u5730\u521B\u4F5C\u4E0E\u9759\u6001\u68C0\u67E5\u514D\u767B\u5F55\u53EF\u7528\uFF1B\u8FDE\u63A5\u8D26\u53F7\u540E\u5373\u53EF\u4E00\u952E\u4E0A\u4F20\u4E91\u7AEF\u8349\u7A3F\u5E76\u751F\u6210\u591A\u7AEF\u9884\u89C8\u5206\u4EAB\u94FE\u63A5\u3002",
    loginOpenPage: "\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743",
    loginCheckStatus: "\u6211\u5DF2\u5B8C\u6210\u6388\u6743\uFF0C\u7ACB\u5373\u68C0\u67E5",
    loginGettingLink: "\u6B63\u5728\u751F\u6210\u6388\u6743\u94FE\u63A5\u2026",
    loginChecking: "\u6B63\u5728\u7B49\u5F85\u6388\u6743\u7ED3\u679C\u2026",
    loginSuccessNotice: "\u5DF2\u6210\u529F\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\uFF01\u73B0\u5728\u53EF\u4EE5\u7EE7\u7EED\u4E0A\u4F20\u4F5C\u54C1\u4E86\u3002",
    loginPendingNotice: "\u8BF7\u5728\u6253\u5F00\u7684\u61C2\u4E86\u9E2D\u9875\u9762\u70B9\u51FB\u300C\u786E\u8BA4\u6388\u6743\u300D\uFF0C\u5B8C\u6210\u540E\u56DE\u5230\u8FD9\u91CC\u3002",
    loginExpired: "\u6388\u6743\u94FE\u63A5\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u6388\u6743\u3002",
    loginDenied: "\u4F60\u53D6\u6D88\u4E86\u6388\u6743\u8BF7\u6C42\uFF0C\u5982\u9700\u4E0A\u4F20\u53EF\u91CD\u65B0\u8FDE\u63A5\u3002",
    loginIncomplete: "\u6D4F\u89C8\u5668\u6388\u6743\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    loginFailed: "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u6388\u6743\u670D\u52A1\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    fixedTokenRejected: "\u63D2\u4EF6\u914D\u7F6E\u4E2D\u7684\u56FA\u5B9A token \u5DF2\u5931\u6548\uFF0C\u8BF7\u66F4\u65B0\u6216\u6E05\u7A7A\u540E\u6539\u7528\u4E00\u952E\u767B\u5F55\u3002",
    uploadCardTitle: "\u61C2\u4E86\u9E2D\u4E91\u7AEF\u8349\u7A3F",
    uploadOpenPreview: "\u5728\u61C2\u4E86\u9E2D\u6253\u5F00\u591A\u7AEF\u9884\u89C8\u4E0E\u53D1\u5E03",
    uploadVersion: "\u7248\u672C {version}",
    toolFailed: "\u61C2\u4E86\u9E2D\u64CD\u4F5C\u5931\u8D25",
    working: "\u6B63\u5728\u5904\u7406\u61C2\u4E86\u9E2D\u4EFB\u52A1\u2026",
    updateSectionTitle: "\u63D2\u4EF6\u7248\u672C\u4E0E\u66F4\u65B0",
    updateCurrentVersion: "\u5F53\u524D\u7248\u672C v{version}",
    updateAutoLabel: "\u81EA\u52A8\u66F4\u65B0",
    updateAutoHint: "\u5F00\u542F\u540E\u5C06\u5728\u540E\u53F0\u68C0\u67E5 npm \u65B0\u7248\u672C\u5E76\u81EA\u52A8\u5347\u7EA7",
    updateCheckBtn: "\u68C0\u67E5\u66F4\u65B0",
    updateChecking: "\u6B63\u5728\u68C0\u67E5\u66F4\u65B0\u2026",
    updateUpToDate: "\u5DF2\u662F\u6700\u65B0\u7248\u672C",
    updateAvailable: "\u53D1\u73B0\u65B0\u7248\u672C v{version}",
    updateNowBtn: "\u7ACB\u5373\u66F4\u65B0",
    updateUpdating: "\u6B63\u5728\u66F4\u65B0\u2026",
    updateApplied: "\u5DF2\u5347\u7EA7\u81F3 v{version}\uFF0C\u65B0\u5BF9\u8BDD\u6216\u91CD\u5F00\u9762\u677F\u751F\u6548",
    updateRestartRequired: "\u5DF2\u5B89\u88C5 v{version}\uFF0C\u4E0B\u6B21\u542F\u52A8 DSH \u751F\u6548",
    updateCannotSelf: "\u5F53\u524D\u5B89\u88C5\u65B9\u5F0F\u9700\u901A\u8FC7\u547D\u4EE4\u884C\u6216\u63D2\u4EF6\u5E02\u573A\u66F4\u65B0",
    updateFailed: "\u68C0\u67E5\u6216\u66F4\u65B0\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5"
  }
};

// src/client/i18n.ts
var localeNamespace = "dongleya";
var dictionaries = {
  zh: zh_default.messages,
  en: en_default.messages
};

// src/client/updates.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
async function fetchUpdateStatus(signal) {
  const res = await fetch("/api/dongleya/updates", { signal });
  return res.ok ? await res.json() : null;
}
async function postUpdateAction(body, signal) {
  const res = await fetch("/api/dongleya/updates", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal
  });
  return res.ok ? await res.json() : null;
}
function DongleyaUpdateSection({ t }) {
  const [status, setStatus] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)();
  const [localError, setLocalError] = (0, import_react2.useState)(false);
  (0, import_react2.useEffect)(() => {
    const controller = new AbortController();
    void fetchUpdateStatus(controller.signal).then((next) => {
      if (!controller.signal.aborted && next) setStatus(next);
    }).catch(() => {
    });
    return () => controller.abort();
  }, []);
  if (!status) return null;
  async function runCheck() {
    setBusy("check");
    setLocalError(false);
    try {
      const next = await postUpdateAction({ action: "check" });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(void 0);
    }
  }
  async function runUpdate() {
    setBusy("update");
    setLocalError(false);
    try {
      const next = await postUpdateAction({ action: "update" });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(void 0);
    }
  }
  async function toggleAuto(enabled) {
    setBusy("toggle");
    setLocalError(false);
    try {
      const next = await postUpdateAction({ action: "set_auto", enabled });
      if (next) setStatus(next);
      else setLocalError(true);
    } catch {
      setLocalError(true);
    } finally {
      setBusy(void 0);
    }
  }
  const stateBadge = (() => {
    if (busy === "check" || status.state === "checking") return t("updateChecking");
    if (busy === "update" || status.state === "updating") return t("updateUpdating");
    if (status.state === "applied" && status.availableVersion) {
      return t("updateApplied", { version: status.availableVersion });
    }
    if (status.state === "restart_required" && status.availableVersion) {
      return t("updateRestartRequired", { version: status.availableVersion });
    }
    if (status.hasUpdate && status.availableVersion) {
      return t("updateAvailable", { version: status.availableVersion });
    }
    if (status.state === "up_to_date") return t("updateUpToDate");
    return void 0;
  })();
  const isError = localError || status.state === "error";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles2.divider, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles2.row, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles2.meta, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: styles2.title, children: t("updateSectionTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: styles2.caption, children: [
          t("updateCurrentVersion", { version: status.installedVersion }),
          stateBadge ? ` \xB7 ${stateBadge}` : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: styles2.actions, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { style: styles2.toggle, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              type: "checkbox",
              checked: status.autoUpdate,
              disabled: busy !== void 0,
              onChange: (event) => void toggleAuto(event.currentTarget.checked)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: t("updateAutoLabel") })
        ] }),
        status.hasUpdate && status.canSelfUpdate && status.state !== "applied" && status.state !== "restart_required" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: "dongleya-primary",
            disabled: busy !== void 0,
            onClick: () => void runUpdate(),
            children: busy === "update" ? t("updateUpdating") : t("updateNowBtn")
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: "dongleya-secondary",
            disabled: busy !== void 0 || status.state === "applied" || status.state === "restart_required",
            onClick: () => void runCheck(),
            children: busy === "check" ? t("updateChecking") : t("updateCheckBtn")
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles2.hint, children: t("updateAutoHint") }),
    status.hasUpdate && !status.canSelfUpdate ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { style: styles2.hint, children: t("updateCannotSelf") }) : null,
    isError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { role: "alert", style: styles2.error, children: status.errorMessage || t("updateFailed") }) : null
  ] });
}
var styles2 = {
  divider: {
    borderTop: ".5px solid var(--dsw-alias-border-l2, rgba(127,127,127,.2))",
    paddingTop: 10,
    display: "grid",
    gap: 6
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8
  },
  meta: {
    display: "flex",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 8,
    minWidth: 0
  },
  title: { fontSize: 13, fontWeight: 500 },
  caption: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #888)" },
  actions: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10
  },
  toggle: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    fontSize: 12,
    color: "var(--dsw-alias-label-secondary, #888)",
    cursor: "pointer",
    userSelect: "none"
  },
  hint: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #888)", margin: 0 },
  error: { fontSize: 12, color: "var(--dsw-alias-state-error-primary, #dc2626)", margin: 0 }
};

// src/client/index.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var inject = ["slots", "locale", "configForms"];
var CARD_MARKER = "[dongleya-card]";
var CARD_TOOLS = [
  "dongleya_upload_work",
  "dongleya_list_drafts",
  "dongleya_get_draft_source",
  "dongleya_login",
  "dongleya_login_wait"
];
function parseCard(block) {
  const content = Array.isArray(block?.content) ? block.content : [];
  for (const part of content) {
    if (part?.type !== "text" || typeof part.text !== "string") continue;
    const markerLine = part.text.lastIndexOf(`
${CARD_MARKER}`);
    const index = markerLine >= 0 ? markerLine + 1 : part.text.startsWith(CARD_MARKER) ? 0 : -1;
    if (index < 0) continue;
    try {
      const parsed = JSON.parse(part.text.slice(index + CARD_MARKER.length).trim());
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      return null;
    }
  }
  return null;
}
function errorText(block) {
  if (typeof block?.error?.message === "string") return block.error.message;
  const content = Array.isArray(block?.content) ? block.content : [];
  return content.filter((part) => part?.type === "text" && typeof part.text === "string").map((part) => part.text).join("\n").trim();
}
async function loadSiteOptions(signal) {
  const response = await fetch("/api/dongleya/site-options", { signal });
  return response.ok ? response.json() : null;
}
function DongleyaSettings({ form, t }) {
  const subscribe = (0, import_react3.useCallback)((listener) => form.subscribe(listener), [form]);
  const getSnapshot = (0, import_react3.useCallback)(() => form.getSnapshot(), [form]);
  const state = (0, import_react3.useSyncExternalStore)(subscribe, getSnapshot);
  const headingId = (0, import_react3.useId)();
  const [options, setOptions] = (0, import_react3.useState)();
  const [saving, setSaving] = (0, import_react3.useState)(false);
  const [failed, setFailed] = (0, import_react3.useState)(false);
  (0, import_react3.useEffect)(() => {
    const controller = new AbortController();
    void loadSiteOptions(controller.signal).then((result) => {
      if (!controller.signal.aborted) setOptions(result);
    }).catch(() => {
      if (!controller.signal.aborted) setOptions(null);
    });
    return () => controller.abort();
  }, []);
  const site = state.value?.site ?? "production";
  const ready = state.status === "ready";
  const configuredHost = options?.configuredHost;
  const productionHost = new URL(DONGLEYA_SITES.production).host;
  const showSiteSelect = ready && configuredHost && configuredHost !== productionHost;
  async function changeSite(nextSite) {
    setSaving(true);
    setFailed(false);
    try {
      const accepted = await form.mutate([{ op: "set", path: ["site"], value: nextSite }], state.revision);
      setFailed(!accepted);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { "aria-labelledby": headingId, style: styles3.section, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.header, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h4", { id: headingId, style: styles3.sectionTitle, children: t("accountTitle") }),
      showSiteSelect ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "select",
        {
          "aria-label": t("settingsSite"),
          className: "dongleya-secondary",
          value: site,
          disabled: saving || !state.writable || options?.lockedByStartupConfig,
          onChange: (event) => void changeSite(event.currentTarget.value),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "production", children: productionHost }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "configured", children: configuredHost })
          ]
        }
      ) : null
    ] }),
    showSiteSelect ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { style: styles3.hint, children: t(options?.lockedByStartupConfig ? "settingsStartupLocked" : "settingsHelp") }) : null,
    !ready ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "status", style: styles3.hint, children: t(state.status === "loading" ? "settingsLoading" : "settingsUnavailable") }) : null,
    saving ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "status", style: styles3.hint, children: t("settingsSaving") }) : null,
    failed ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "alert", style: styles3.hint, children: t("settingsFailed") }) : null,
    state.status !== "loading" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DongleyaAccountStatus, { t, disabled: saving, showSite: Boolean(showSiteSelect) }, site) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DongleyaUpdateSection, { t })
  ] });
}
function LoginCard({ payload, t }) {
  const [freshHref, setFreshHref] = (0, import_react3.useState)();
  const [busy, setBusy] = (0, import_react3.useState)();
  const [signedInAccount, setSignedInAccount] = (0, import_react3.useState)();
  const [notice, setNotice] = (0, import_react3.useState)();
  const [error, setError] = (0, import_react3.useState)();
  const href = freshHref ?? safeAuthorizeUrl(payload);
  async function refreshAndOpen() {
    const desktop = "dshDesktop" in window;
    const tab = desktop ? null : window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    setBusy("start");
    setError(void 0);
    setNotice(void 0);
    try {
      const started = await requestLogin("start", payload.base_url);
      if (started.status === "signed_in") {
        tab?.close();
        setSignedInAccount(started.account);
        setNotice("loginSuccessNotice");
        return;
      }
      const nextHref = safeAuthorizeUrl(started);
      if (!nextHref) {
        tab?.close();
        setError("loginFailed");
        return;
      }
      setFreshHref(nextHref);
      setNotice("loginPendingNotice");
      if (desktop) {
        window.open(nextHref, "_blank", "noopener,noreferrer");
      } else if (tab && !tab.closed) {
        tab.location.replace(nextHref);
      }
    } catch (reason) {
      tab?.close();
      setError(reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed");
    } finally {
      setBusy(void 0);
    }
  }
  async function checkNow() {
    setBusy("check");
    setError(void 0);
    try {
      const result = await requestLogin("check", payload.base_url);
      if (result.status === "signed_in") {
        setSignedInAccount(result.account);
        setNotice("loginSuccessNotice");
      } else {
        setNotice("loginPendingNotice");
      }
    } catch (reason) {
      setError(reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed");
    } finally {
      setBusy(void 0);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.card, "data-tool": "dongleya-login", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.head, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { ...styles3.dot, background: signedInAccount ? "#16a34a" : "#4D6BFE" } }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.title, children: t("loginCardTitle") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { style: styles3.desc, children: t("loginCardDesc") }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: styles3.actions, children: !signedInAccount ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      href ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "a",
        {
          href,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "dongleya-primary",
          style: styles3.buttonLink,
          onClick: () => setNotice("loginPendingNotice"),
          children: t("loginOpenPage")
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-primary",
          style: styles3.button,
          disabled: busy !== void 0,
          onClick: () => void refreshAndOpen(),
          children: busy === "start" ? t("loginGettingLink") : t("loginOpenPage")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-secondary",
          disabled: busy !== void 0,
          onClick: () => void checkNow(),
          children: busy === "check" ? t("loginChecking") : t("loginCheckStatus")
        }
      )
    ] }) : null }),
    notice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { role: "status", style: signedInAccount ? styles3.success : styles3.hint, children: [
      t(notice),
      signedInAccount ? `\uFF08${signedInAccount}\uFF09` : ""
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "alert", style: styles3.error, children: t(error) }) : null
  ] });
}
function ToolCard(props) {
  const { phase, block } = props;
  const t = props.t;
  if (phase !== "result") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: styles3.card, "data-tool": "dongleya", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.head, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.dot }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.title, children: "\u61C2\u4E86\u9E2D" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.status, children: t("working") })
    ] }) });
  }
  if (block?.isError) {
    const detail = errorText(block);
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.card, "data-tool": "dongleya", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.head, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { ...styles3.dot, background: "#dc2626" } }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.title, children: t("toolFailed") })
      ] }),
      detail ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: styles3.error, children: detail }) : null
    ] });
  }
  const payload = parseCard(block);
  if (!payload) return null;
  if (payload.status === "login_required" || payload.status === "login_pending") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(LoginCard, { payload, t });
  }
  if (payload.status === "signed_in") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: styles3.card, "data-tool": "dongleya", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.head, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { ...styles3.dot, background: "#16a34a" } }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { style: styles3.title, children: [
        t("accountSignedIn"),
        payload.account ? `\uFF1A${payload.account}` : ""
      ] })
    ] }) });
  }
  if (payload.status === "uploaded" && payload.preview_url) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.card, "data-tool": "dongleya-upload", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: styles3.head, children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { ...styles3.dot, background: "#16a34a" } }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.title, children: payload.title || t("uploadCardTitle") }),
        payload.version ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: styles3.status, children: t("uploadVersion", { version: payload.version }) }) : null
      ] }),
      payload.message ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { style: styles3.desc, children: payload.message }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: styles3.actions, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "a",
        {
          href: payload.preview_url,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "dongleya-primary",
          style: styles3.buttonLink,
          children: t("uploadOpenPreview")
        }
      ) })
    ] });
  }
  return null;
}
function ensureStyles() {
  const id = "dsh-dongleya-style";
  if (document.getElementById(id)) return () => {
  };
  const style = document.createElement("style");
  style.id = id;
  style.textContent = [
    ".dongleya-primary{background:#4D6BFE;color:#fff;border:none;border-radius:8px;height:30px;padding:0 12px;font-size:12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}",
    ".dongleya-primary:hover:not(:disabled){background:#3b58e8}",
    ".dongleya-primary:disabled{opacity:.6;cursor:default}",
    ".dongleya-secondary{box-sizing:border-box;height:30px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,inherit);font-size:12px;cursor:pointer}",
    ".dongleya-secondary:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}",
    ".dongleya-secondary:disabled{opacity:.6;cursor:default}"
  ].join("");
  document.head.appendChild(style);
  return () => style.remove();
}
function apply(ctx) {
  const t = ctx.locale.bind(localeNamespace);
  const settings = ctx.configForms.get("dongleya");
  ctx.effect(() => ctx.locale.register(localeNamespace, dictionaries), "dongleya: dictionaries");
  ctx.effect(() => ensureStyles(), "dongleya: styles");
  ctx.slots.inject(
    "plugins.bundle.config",
    () => ctx.slots.register({ name: "plugins.bundle.config", key: "dsh-dongleya", locale: localeNamespace }, (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DongleyaSettings, { ...props, form: settings }))
  );
  for (const tool of CARD_TOOLS) {
    ctx.slots.inject(
      "tool.call.toolview",
      () => ctx.slots.register({ name: "tool.call.toolview", key: tool, locale: localeNamespace }, (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ToolCard, { ...props }))
    );
  }
}
var styles3 = {
  section: { display: "grid", gap: 10, minWidth: 0 },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  sectionTitle: { margin: 0, fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  card: {
    border: "1px solid var(--dsh-border, rgba(127,127,127,.25))",
    borderRadius: 12,
    padding: "12px 14px",
    margin: "8px 0",
    background: "var(--dsh-surface, transparent)",
    fontSize: 13,
    lineHeight: 1.5,
    display: "grid",
    gap: 8
  },
  head: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: "50%", background: "#4D6BFE", flex: "none" },
  title: { fontWeight: 600, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
  status: { fontSize: 12, color: "var(--dsh-text-secondary, #888)" },
  desc: { margin: 0, fontSize: 12, color: "var(--dsh-text-secondary, #888)" },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" },
  buttonLink: { textDecoration: "none" },
  button: {},
  hint: { fontSize: 12, color: "var(--dsw-alias-label-secondary, #888)", margin: 0 },
  success: { fontSize: 12, color: "var(--dsw-alias-state-success-primary, #16a34a)", margin: 0 },
  error: { fontSize: 12, color: "var(--dsw-alias-state-error-primary, #dc2626)", whiteSpace: "pre-wrap" }
};
    return module.exports;
  }
});
//# sourceMappingURL=client.js.map
