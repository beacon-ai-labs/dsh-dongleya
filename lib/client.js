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

// src/sites.ts
var DONGLEYA_SITES = {
  production: "https://dongleya.qq.com"
};
function trimBaseUrl(raw) {
  return raw.trim().replace(/\/+$/u, "");
}
function normalizeSiteUrl(raw) {
  const cleaned = trimBaseUrl(raw);
  if (!cleaned || !URL.canParse(cleaned)) {
    throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u683C\u5F0F\u65E0\u6548\u3002");
  }
  const url = new URL(cleaned);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u4E0D\u80FD\u5305\u542B\u8D26\u53F7\u4FE1\u606F\u6216\u67E5\u8BE2\u53C2\u6570\u3002");
  }
  const isLoopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname.toLowerCase());
  if (url.protocol === "https:" || url.protocol === "http:" && isLoopback) {
    return url.origin;
  }
  throw new Error("\u61C2\u4E86\u9E2D\u670D\u52A1\u5730\u5740\u5FC5\u987B\u4F7F\u7528 HTTPS\uFF0C\u6216\u4EC5\u5728\u672C\u673A\u8C03\u8BD5\u65F6\u4F7F\u7528\u56DE\u73AF HTTP\u3002");
}

// locale/en.json
var en_default = {
  meta: {
    title: "Dongleya",
    description: "Browse Dongleya Plaza without signing in. Click a cover to play in your browser. The official AhaDuck plugin for DSH from the Dongleya team helps young learners create interactive lessons, experiments, 3D demos, games and picture books. Connect your account and confirm your idea to create in the cloud. Each work starts as a private draft. You can also build HTML5 projects locally without signing in to Dongleya.",
    detail: "docs/DETAIL.en.md"
  },
  messages: {
    plazaBrand: "Dongleya",
    plazaTitle: "Dongleya Plaza",
    plazaHome: "Open Dongleya",
    plazaConnect: "Connect account",
    plazaRefresh: "Refresh",
    plazaDiscover: "Discover",
    plazaLibrary: "My cloud works",
    plazaConnectHint: "Connect your Dongleya account and allow access to your works to view them here.",
    plazaSettings: "Connect in settings",
    plazaSearch: "Search",
    plazaPlaceholder: "Search lessons, 3D demos, experiments, books\u2026",
    plazaClear: "Clear search",
    plazaLoadingCategories: "Loading categories\u2026",
    plazaStaleCategories: "Some categories may be missing or out of date.",
    plazaCategories: "All categories",
    plazaCollections: "Featured collections",
    plazaMore: "More categories",
    plazaFeatured: "Featured",
    plazaPreschool: "Preschool",
    plazaBooks: "Picture books",
    plazaLessons: "Interactive lessons",
    plazaDemo: "3D demos",
    plazaGames: "Play",
    plazaLab: "Experiments",
    plazaAnimation: "Animation",
    plazaPractice: "Practice & quizzes",
    plazaChinese: "Chinese",
    plazaMath: "Mathematics",
    plazaLanguages: "Foreign languages",
    plazaScience: "Science",
    plazaPhysics: "Physics",
    plazaChemistry: "Chemistry",
    plazaBiology: "Biology",
    plazaTech: "Technology",
    plazaRecommended: "Recommended",
    plazaLatest: "Latest",
    plazaCollapse: "Show less",
    plazaOfficial: "Featured",
    plazaViews: "Plays",
    plazaLikes: "Likes",
    plazaEggs: "Eggs",
    plazaPlay: "Play on Dongleya",
    plazaLoading: "Loading works\u2026",
    plazaLoadMore: "Load more",
    plazaLimited: "Too many requests. Try again shortly.",
    plazaError: "Could not load. Check your connection and try again.",
    plazaRetry: "Retry",
    plazaNoMatches: "No matching works",
    plazaEmptyChannel: "No works in this category",
    plazaEmpty: "No works yet",
    plazaViewAll: "View all",
    plazaPrivate: "Private draft",
    plazaPreview: "View work",
    plazaNoLink: "Preview unavailable",
    plazaUnknown: "Anonymous",
    plazaChannels: "Categories",
    accountTitle: "Dongleya account",
    accountChecking: "Checking Dongleya connection\u2026",
    accountSignedIn: "Connected",
    accountSignedOut: "Not connected. Local creation needs no Dongleya login.",
    accountConnect: "Sign in with Dongleya",
    accountLogout: "Disconnect",
    accountLoggingOut: "Disconnecting\u2026",
    settingsSite: "Dongleya Environment",
    settingsHelp: "Switch between available sites",
    settingsStartupLocked: "Environment is locked by startup configuration.",
    settingsLoading: "Loading plugin configuration\u2026",
    settingsUnavailable: "Plugin configuration form is unavailable.",
    settingsSaving: "Saving\u2026",
    settingsFailed: "Failed to save configuration.",
    loginCardTitle: "Connect Your Dongleya Account",
    loginCardDesc: "Create locally without signing in. Connect to save private drafts. Uploads alone need no cloud creation access.",
    loginOpenPage: "Authorize in Dongleya",
    loginCheckStatus: "I have authorized, check now",
    loginGettingLink: "Preparing authorization link\u2026",
    loginChecking: "Checking authorization\u2026",
    loginSuccessNotice: "Connected to Dongleya. You can now save private drafts.",
    loginPendingNotice: "Confirm authorization in the opened browser tab, then return here.",
    loginExpired: "Authorization link expired. Please try again.",
    loginDenied: "Authorization was cancelled.",
    loginIncomplete: "Browser authorization did not complete. Please retry.",
    loginFailed: "Could not reach Dongleya authorization service.",
    fixedTokenRejected: "Configured static token is invalid. Update or clear it to use browser OAuth.",
    uploadCardTitle: "Dongleya Cloud Draft",
    uploadOpenPreview: "Open work",
    uploadVersion: "v{version}",
    toolFailed: "Dongleya Tool Failed",
    working: "Running Dongleya action\u2026",
    updateSectionTitle: "Plugin Updates",
    updateCurrentVersion: "Current v{version}",
    updateAutoLabel: "Auto-update",
    updateAutoHint: "Automatically check for and install updates",
    updateCheckBtn: "Check for updates",
    updateChecking: "Checking\u2026",
    updateUpToDate: "Up to date",
    updateAvailable: "v{version} available",
    updateNowBtn: "Update now",
    updateUpdating: "Updating\u2026",
    updateApplied: "Updated to v{version}. Reopen panel or start a new chat to apply",
    updateRestartRequired: "Installed v{version}. Restart DSH to apply",
    updateSourceNpm: "npm install",
    updateSourceGit: "Git install",
    updateSourceArchive: "Package archive",
    updateSourceLocal: "Local folder",
    updateSourceUnknown: "Source unknown",
    updateSourceManaged: "Managed by DSH",
    updateCheckNpmBtn: "Check npm version",
    updateNpmLatest: "Latest on npm v{version}",
    updateGitReturnHint: "DSH may return to the plugin list after updating. Reopen Dongleya to check the installed version.",
    updateGitHelp: "Open Dongleya in the original index under Plugins \u2192 Discover. Select Update if available, or check the original repository for a newer commit.",
    updateArchiveHelp: "Download the new archive from the original release page. Back up your settings and reinstall using its absolute path in DSH.",
    updateLocalHelp: "Update the original folder, back up your settings and reinstall using its absolute path in DSH.",
    updateReadOnly: "DSH manages this installation. Check for updates in DSH.",
    updateNpmHelp: "In-plugin updates are unavailable. Check the version information on the plugin page in DSH.",
    updateUnknownHelp: "Check the installation source in the DSH plugin details and update from that source.",
    updateTimeout: "The update check timed out. Check your connection and try again.",
    updateRecheck: "The version or installation source changed. Check for updates again.",
    updateInstallFailed: "Installation failed. Check your connection and installation permissions, then try again.",
    updateFailed: "Could not check or install updates. Try again later",
    cloud: "Dongleya cloud creation",
    cost: "This cloud task may use creation credits from your connected Dongleya account.",
    writeOnly: "This connection cannot track progress. Follow the task on the website.",
    startCloud: "Confirm and create",
    cancelAuthorization: "Cancel authorization",
    cancelCloud: "Cancel",
    answerCost: "Submitting answers may use creation credits from your connected Dongleya account.",
    submitAnswer: "Submit and continue",
    stopCloud: "Stop cloud generation",
    dockMore: "More",
    pauseCloud: "Pause tracking",
    resumeCloud: "Continue tracking",
    refreshCloud: "Check status",
    pausedCloud: "Tracking paused. Cloud generation may continue. Resume to check the latest round first.",
    retryCloud: "Check original request",
    openTask: "Open task",
    openWorks: "My works",
    openPanel: "Open creation panel",
    myTasks: "Session tasks",
    tokens: "Manage tokens and budget",
    sameAccount: "Sign in with the same account on the website.",
    history: "This card is unavailable. Check the site and connection or query again.",
    staleCloud: "Action unconfirmed. Refresh the status.",
    extraText: "Additional details",
    answerInvalid: "Check each answer and required field. Select at most one text option per question.",
    draftCloud: "Draft",
    publishedCloud: "Published",
    emptyCloud: "No works",
    answerSent: "Submitting your answer\u2026",
    confirmSent: "Confirmation received. Submitting\u2026",
    liveCreation: "Creating\u2026",
    waitTime: "Waiting {time}",
    historyUnavailable: "This round ended, but the work could not be retrieved on this connection.",
    historyText: "This round returned text only. Check the original task to read it.",
    historyMissing: "This round ended. Check the original task to retrieve its result.",
    workNotice: "Your work is ready below the original reply.",
    historyLoading: "Restoring results\u2026",
    noHistoryAccess: "This connection cannot read the original task.",
    DEVICE_RECHECK: "Access changed. Check the original task before submitting again.",
    reconnectDevice: "Sign out in the plugin settings, then reconnect this device.",
    deviceUnavailable: "Unable to check device access. Try again later.",
    privateDraft: "Private draft",
    missingWorks: "Results are unavailable. Check the task again later.",
    nextCloud: "Next page",
    searchCloud: "Search works",
    unnamedAccount: "Dongleya user",
    openWorkCloud: "Open work in browser",
    ROUND_REQUIRED: "Round unavailable. Check status before answering or stopping this task.",
    creditsCloud: "Available creation credits",
    unavailableCloud: "Unavailable",
    scopeRequired: "Permission needed: {permission}",
    "creation:write": "Create and revise (may use this account\u2019s creation credits)",
    "creation:read": "Track progress and results",
    "creation:stop": "Stop a round",
    "credits:read": "Check credits",
    "works:read": "Read works",
    identity_missing: "Could not verify the account. The previous connection is retained. Sign out in Settings before reconnecting.",
    identity_changed: "The website used another account. The previous connection is retained. Sign out in Settings before reconnecting.",
    scope_missing: "Permission was not granted. Your previous connection is retained.",
    active_tasks: "Finish or stop current tasks, or handle them on the website.",
    detachCloud: "I will manage existing tasks online and replace the connection",
    rotateCloud: "New credentials cannot control previous tasks. Finish, stop or manage them on the website first.",
    warningCloud: "An older token may still be active. Check your token settings.",
    fixedCloud: "Change the configured token or its permissions in plugin settings.",
    awaitingLogin: "Waiting for browser authorization",
    verifyLogin: "Verify connection again",
    verificationUnavailable: "Verification is temporarily unavailable. Your brief was kept. Please verify again shortly.",
    NETWORK: "Network unavailable. Check again later.",
    TIMEOUT: "The request timed out. Check again later.",
    loginVerificationFailed: "Could not verify this connection. Check your account in settings. No action was resumed.",
    linkedCloud: "Connected. No action was taken.",
    openSettingsCloud: "Open settings",
    paused: "Waiting paused",
    checking: "Checking",
    pending_confirmation: "Waiting for confirmation. Generation has not started.",
    submitting: "Submitting",
    submitted: "Submitted, check status",
    running: "Generating",
    completed: "Completed",
    completedAfterQuestion: "Latest status \xB7 Completed",
    answeredCompleted: "Answered \xB7 Task completed",
    needs_input: "Your input is needed",
    stopped: "Stopped",
    failed: "Generation failed",
    insufficient_credits: "Your connected Dongleya account has insufficient creation credits. Check your balance online.",
    superseded: "Superseded",
    stop_unconfirmed: "Stop unconfirmed. Check the task.",
    checkWebsite: "Check the original task and credit history on the Dongleya website before submitting again.",
    reviewWebsite: "Check on Dongleya",
    verifiedOutcome: "I have checked the original request and understand that submitting again may cost credits twice.",
    releaseHold: "Allow a new request",
    acknowledged: "Restriction removed. No new request was submitted.",
    draftClosed: "The 15-minute recovery period has ended. Start a new request to continue.",
    draftRetained: "Your brief and format are saved for 15 minutes. Review and confirm them again.",
    confirmSoon: "Time is almost up. Save your edits to review them.",
    connectedCheck: "Connected. Check the original request on the Dongleya website first.",
    reconcileLater: "You can remove the restriction 15 minutes after the last submission or retry.",
    outcome_unknown: "Submission uncertain. Check the original request before creating anything else.",
    login_required: "Connect your account",
    scope_required: "Additional permission needed",
    cancelled: "Cancelled before submission",
    works: "Loaded",
    account: "Checked",
    error: "Action incomplete",
    SERVICE_UNAVAILABLE: "Service currently unavailable",
    CREATION_DAILY_BUDGET_REACHED: "The app or account daily budget has been reached. Usage resets at midnight Beijing time.",
    GENERATION_IN_PROGRESS: "A generation or submission is already in progress.",
    NOT_FOUND: "Task unavailable, inaccessible or managed on the website.",
    CREATION_VERSION_CONFLICT: "The round changed. Check the latest status. The new round will not be stopped automatically.",
    QUESTION_CHANGED: "Questions changed. Answers were not submitted.",
    ASK_CALL_NOT_FOUND: "Question expired. Check the task again.",
    IDEMPOTENCY_KEY_REUSED: "Submission key mismatch. Check the original request.",
    IDEMPOTENCY_STORE_UNAVAILABLE: "Cannot verify the original submission yet. Try later.",
    RATE_LIMIT_EXCEEDED: "Too many requests. Try again later.",
    BUSY: "Another operation is in progress. Check again later.",
    ALREADY_ANSWERED: "Answer already submitted. Check again later.",
    FIXED_TOKEN: "The configured token is invalid. Update it in settings.",
    taskDetails: "Task details",
    moreCloud: "More options",
    taskId: "Task ID",
    roundId: "Round ID",
    taskNumber: "Task {number}",
    results: "Results",
    openShort: "Open work",
    addAccess: "Add permissions",
    chooseAccess: "Choose cloud creation, works or account and credits as needed. For uploads alone, leave optional permissions off.",
    cancelEdit: "Cancel",
    checkAuth: "Check authorization",
    reopenPanel: "Reopen the panel from the work card in this conversation.",
    connection_changed: "The connection changed. Reopen settings.",
    keepOriginal: "On the website, select your current permissions and at least one new permission.",
    goAuthorize: "Reopen authorization page",
    creditsHeading: "Dongleya creation credits",
    worksHeading: "Dongleya works",
    retrySeconds: "Retry in {seconds}s",
    questionEmpty: "Choose an option or enter a response.",
    questionRequired: "Fill in the required details for this option.",
    addNote: "Add a note",
    writeAnswer: "Write an answer",
    hideNote: "Hide and omit note",
    searchAction: "Search",
    recentTasks: "Switch task",
    noTasks: "No creation tasks in this session yet.",
    panelTitle: "Dongleya",
    linkMissing: "Link unavailable",
    worksFailed: "Unable to load works. Try again.",
    statusUnknown: "This action is unavailable. Try again later.",
    draftsTitle: "Dongleya drafts",
    draftSaved: "Saved to workspace",
    sourceRead: "Draft source retrieved",
    "kind-knowledge-game": "Learning game",
    "kind-animation": "Animation",
    "kind-picture-book": "Picture book",
    "kind-interactive-simulation": "Interactive Simulation",
    "kind-three-d-demo": "3D demo",
    "kind-ar-experience": "AR experience",
    "kind-knowledge-map": "Knowledge map",
    "kind-knowledge-poster": "Learning poster",
    "kind-knowledge-doc": "Learning document",
    "kind-data-viz": "Data visualization",
    "kind-study-cards": "Study cards",
    "kind-visual-reading": "Visual reading",
    "kind-quiz-practice": "Practice quiz",
    "kind-knowledge-video": "Educational video",
    "kind-audio-explainer": "Audio explanation",
    "kind-playground": "Interactive work",
    "kind-html": "HTML work",
    "kind-game": "Game",
    "kind-document": "Document",
    "kind-image": "Image",
    "kind-video": "Video",
    "kind-audio": "Audio",
    "kind-other": "Work",
    "kind-excalidraw": "Drawing",
    uploadNotice: "Saved as a cloud draft. Open the work to preview and publish it.",
    answeredCloud: "Answered",
    questionContext: "Task context",
    questionSource: "Files mentioned here are not available in this panel. Check them in Dongleya first.",
    previousQuestion: "Back",
    nextQuestion: "Next",
    foldQuestions: "Collapse questions",
    showQuestions: "Resume questions",
    workCover: "Work cover",
    closeCover: "Close cover",
    moreActions: "More actions",
    connectedAccount: "Connected as {name}",
    chooseCreationAccess: "Choose Cloud creation. If shown separately, select creation, tracking and stopping. Confirm each request, revision and reply.",
    accessMissing: "Connected without the permission needed for this action. Add it in plugin settings.",
    editBrief: "Edit brief and format",
    briefLabel: "Creative brief",
    modeLabel: "Format",
    autoMode: "Automatic",
    saveBrief: "Save for review",
    confirmTime: "{seconds}s left to confirm",
    confirmation_expired: "Confirmation expired. Nothing was submitted.",
    restoreBrief: "Review again",
    expiredHelp: "You can recover the saved brief for 15 minutes after expiry. Review and confirm it again.",
    UNSUPPORTED_MODE: "This format could not be verified. Nothing was sent. Check the format or keep the original brief and choose Automatic.",
    TOOL_UNAVAILABLE: "This feature is unavailable on this service. Use the original task ID to check progress.",
    CHECK_ORIGINAL: "Check the original request before submitting again.",
    INVALID_ARGUMENTS: "Check the brief, format or search criteria.",
    CONNECTION_CHANGED: "The connection changed. Check again with the current account.",
    tasksHeading: "My cloud tasks",
    tasks: "Loaded",
    emptyTasks: "No matching tasks on this page.",
    checkTask: "Check task",
    backList: "Back to list",
    canRevise: "Can revise in the original task",
    textOnly: "This round returned a text reply.",
    emptyResult: "No work or text was returned for this round. Check the task online.",
    remainingBudget: "Today\u2019s remaining budget for this connection is {amount} credits.",
    budgetHelp: "Balance and daily budgets are separate. Reaching the app or account limit pauses new tasks and revisions. Running tasks and replies can continue and may exceed the budget.",
    groupCreation: "Cloud creation",
    uploadOnly: "Basic access for uploading drafts",
    checkingSubmission: "Checking the original submission",
    REVISION_UNAVAILABLE: "No task is available for revision. Check the latest task and do not submit a work ID.",
    readOnlyQuestion: "This connection cannot submit replies. Open the task on the website.",
    creating: "Creating",
    preparing: "Preparing",
    making: "Building your work",
    checkingWork: "Checking your work",
    backgroundTracking: "Checking periodically in the background. Return to this chat for updates.",
    dismissNotice: "Dismiss notification",
    draftSettings: "Open Dongleya account settings",
    draftReady: "\u201C{title}\u201D is complete and saved as a draft.",
    workReady: "\u201C{title}\u201D is complete.",
    trackingUnknown: "Tracking paused. Check the current status.",
    failureHelp: "Creation failed. Open the original task for details."
  }
};

// locale/zh.json
var zh_default = {
  meta: {
    title: "\u61C2\u4E86\u9E2D\u4E92\u52A8\u521B\u4F5C",
    description: "\u514D\u767B\u5F55\u901B\u61C2\u4E86\u9E2D\u5E7F\u573A\uFF0C\u70B9\u5F00\u516C\u5F00\u4F5C\u54C1\u5C31\u80FD\u5728\u6D4F\u89C8\u5668\u91CC\u76F4\u63A5\u73A9\u3002\u8FD9\u662F\u61C2\u4E86\u9E2D\u56E2\u961F\u4E3A\u9752\u5C11\u5E74\u6253\u9020\u7684\u5B98\u65B9 DSH \u63D2\u4EF6\u3002\u7528\u81EA\u5DF1\u7684\u8BDD\u63CF\u8FF0\u60F3\u6CD5\uFF0C\u5C31\u80FD\u521B\u4F5C\u4E92\u52A8\u8BFE\u4EF6\u3001\u79D1\u5B66\u5B9E\u9A8C\u30013D \u6F14\u793A\u3001\u5C0F\u6E38\u620F\u548C\u7ED8\u672C\u3002\u8FDE\u63A5\u8D26\u53F7\u5E76\u786E\u8BA4\u9700\u6C42\u540E\u5373\u53EF\u4E91\u7AEF\u521B\u4F5C\uFF0C\u4F5C\u54C1\u9ED8\u8BA4\u4FDD\u5B58\u4E3A\u79C1\u6709\u8349\u7A3F\u3002\u672C\u5730\u5236\u4F5C HTML5 \u65E0\u9700\u767B\u5F55\u61C2\u4E86\u9E2D\u3002",
    detail: "docs/DETAIL.zh.md"
  },
  messages: {
    plazaBrand: "\u61C2\u4E86\u9E2D",
    plazaTitle: "\u61C2\u4E86\u9E2D\u5E7F\u573A",
    plazaHome: "\u6253\u5F00\u61C2\u4E86\u9E2D\u5B98\u7F51",
    plazaConnect: "\u8FDE\u63A5\u8D26\u53F7",
    plazaRefresh: "\u5237\u65B0",
    plazaDiscover: "\u53D1\u73B0\u5E7F\u573A",
    plazaLibrary: "\u6211\u7684\u4E91\u7AEF\u4F5C\u54C1",
    plazaConnectHint: "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\u5E76\u6388\u6743\u8BFB\u53D6\u4F5C\u54C1\uFF0C\u5373\u53EF\u5728\u8FD9\u91CC\u67E5\u770B\u4E91\u7AEF\u4F5C\u54C1\u3002",
    plazaSettings: "\u53BB\u8BBE\u7F6E\u8FDE\u63A5\u8D26\u53F7",
    plazaSearch: "\u641C\u7D22",
    plazaPlaceholder: "\u641C\u7D22\u4E92\u52A8\u8BFE\u4EF6\u30013D \u6F14\u793A\u3001\u79D1\u5B66\u5B9E\u9A8C\u3001\u7ED8\u672C\u2026",
    plazaClear: "\u6E05\u7A7A\u641C\u7D22",
    plazaLoadingCategories: "\u6B63\u5728\u52A0\u8F7D\u5206\u7C7B\u2026",
    plazaStaleCategories: "\u5206\u7C7B\u6682\u65F6\u65E0\u6CD5\u66F4\u65B0\uFF0C\u90E8\u5206\u5185\u5BB9\u53EF\u80FD\u4E0D\u5B8C\u6574\u3002",
    plazaCategories: "\u5168\u90E8\u5206\u7C7B",
    plazaCollections: "\u7279\u8272\u5408\u96C6",
    plazaMore: "\u66F4\u591A\u5206\u7C7B",
    plazaFeatured: "\u7CBE\u9009",
    plazaPreschool: "\u5B66\u524D\u542F\u8499",
    plazaBooks: "\u7ED8\u672C",
    plazaLessons: "\u52A8\u6001\u8BFE\u4EF6",
    plazaDemo: "3D \u6F14\u793A",
    plazaGames: "\u73A9\u4E00\u73A9",
    plazaLab: "\u505A\u5B9E\u9A8C",
    plazaAnimation: "\u52A8\u753B",
    plazaPractice: "\u7EC3\u4E60\u81EA\u6D4B",
    plazaChinese: "\u8BED\u6587",
    plazaMath: "\u6570\u5B66",
    plazaLanguages: "\u5916\u8BED",
    plazaScience: "\u79D1\u5B66",
    plazaPhysics: "\u7269\u7406",
    plazaChemistry: "\u5316\u5B66",
    plazaBiology: "\u751F\u7269",
    plazaTech: "\u79D1\u6280",
    plazaRecommended: "\u63A8\u8350",
    plazaLatest: "\u6700\u65B0",
    plazaCollapse: "\u6536\u8D77",
    plazaOfficial: "\u5B98\u65B9\u7CBE\u9009",
    plazaViews: "\u6E38\u73A9",
    plazaLikes: "\u70B9\u8D5E",
    plazaEggs: "\u9E2D\u86CB",
    plazaPlay: "\u53BB\u61C2\u4E86\u9E2D\u73A9",
    plazaLoading: "\u6B63\u5728\u52A0\u8F7D\u4F5C\u54C1\u2026",
    plazaLoadMore: "\u52A0\u8F7D\u66F4\u591A",
    plazaLimited: "\u8BF7\u6C42\u8F83\u591A\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
    plazaError: "\u6682\u65F6\u65E0\u6CD5\u52A0\u8F7D\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002",
    plazaRetry: "\u91CD\u8BD5",
    plazaNoMatches: "\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u4F5C\u54C1",
    plazaEmptyChannel: "\u5F53\u524D\u5206\u7C7B\u6682\u65E0\u4F5C\u54C1",
    plazaEmpty: "\u6682\u65E0\u4F5C\u54C1",
    plazaViewAll: "\u67E5\u770B\u5168\u90E8",
    plazaPrivate: "\u79C1\u6709\u8349\u7A3F",
    plazaPreview: "\u67E5\u770B\u4F5C\u54C1",
    plazaNoLink: "\u6682\u65E0\u9884\u89C8\u94FE\u63A5",
    plazaUnknown: "\u533F\u540D\u521B\u4F5C\u8005",
    plazaChannels: "\u4F5C\u54C1\u5206\u7C7B",
    accountTitle: "\u61C2\u4E86\u9E2D\u8D26\u53F7",
    accountChecking: "\u6B63\u5728\u68C0\u67E5\u61C2\u4E86\u9E2D\u767B\u5F55\u72B6\u6001\u2026",
    accountSignedIn: "\u5DF2\u8FDE\u63A5",
    accountSignedOut: "\u672A\u8FDE\u63A5\uFF08\u672C\u5730\u521B\u4F5C\u65E0\u9700\u767B\u5F55\u61C2\u4E86\u9E2D\uFF09",
    accountConnect: "\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743",
    accountLogout: "\u9000\u51FA",
    accountLoggingOut: "\u6B63\u5728\u9000\u51FA\u2026",
    settingsSite: "\u61C2\u4E86\u9E2D\u670D\u52A1\u7AD9\u70B9",
    settingsHelp: "\u5F53\u524D\u53EF\u5207\u6362\u670D\u52A1\u7AD9\u70B9",
    settingsStartupLocked: "\u5F53\u524D\u7AD9\u70B9\u7531\u542F\u52A8\u914D\u7F6E\u9501\u5B9A\u3002",
    settingsLoading: "\u6B63\u5728\u52A0\u8F7D\u63D2\u4EF6\u914D\u7F6E\u2026",
    settingsUnavailable: "\u5F53\u524D\u65E0\u6CD5\u8BFB\u53D6\u63D2\u4EF6\u914D\u7F6E\u8868\u5355\u3002",
    settingsSaving: "\u6B63\u5728\u4FDD\u5B58\u7AD9\u70B9\u8BBE\u7F6E\u2026",
    settingsFailed: "\u4FDD\u5B58\u7AD9\u70B9\u8BBE\u7F6E\u5931\u8D25\u3002",
    loginCardTitle: "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7",
    loginCardDesc: "\u672C\u5730\u5236\u4F5C\u65E0\u9700\u767B\u5F55\u3002\u8FDE\u63A5\u540E\u53EF\u4FDD\u5B58\u79C1\u6709\u8349\u7A3F\uFF0C\u4EC5\u4E0A\u4F20\u65E0\u9700\u5F00\u901A\u4E91\u7AEF\u521B\u4F5C\u3002",
    loginOpenPage: "\u53BB\u61C2\u4E86\u9E2D\u767B\u5F55\u5E76\u6388\u6743",
    loginCheckStatus: "\u6211\u5DF2\u5B8C\u6210\u6388\u6743\uFF0C\u7ACB\u5373\u68C0\u67E5",
    loginGettingLink: "\u6B63\u5728\u751F\u6210\u6388\u6743\u94FE\u63A5\u2026",
    loginChecking: "\u6B63\u5728\u7B49\u5F85\u6388\u6743\u7ED3\u679C\u2026",
    loginSuccessNotice: "\u5DF2\u8FDE\u63A5\u61C2\u4E86\u9E2D\u8D26\u53F7\uFF0C\u53EF\u6309\u9700\u4FDD\u5B58\u79C1\u6709\u8349\u7A3F\u3002",
    loginPendingNotice: "\u8BF7\u5728\u6253\u5F00\u7684\u61C2\u4E86\u9E2D\u9875\u9762\u70B9\u51FB\u300C\u786E\u8BA4\u6388\u6743\u300D\uFF0C\u5B8C\u6210\u540E\u56DE\u5230\u8FD9\u91CC\u3002",
    loginExpired: "\u6388\u6743\u94FE\u63A5\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u6388\u6743\u3002",
    loginDenied: "\u4F60\u5DF2\u53D6\u6D88\u672C\u6B21\u6388\u6743\uFF0C\u9700\u8981\u65F6\u53EF\u91CD\u65B0\u8FDE\u63A5\u3002",
    loginIncomplete: "\u6D4F\u89C8\u5668\u6388\u6743\u672A\u5B8C\u6210\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    loginFailed: "\u8FDE\u63A5\u61C2\u4E86\u9E2D\u6388\u6743\u670D\u52A1\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    fixedTokenRejected: "\u63D2\u4EF6\u914D\u7F6E\u4E2D\u7684\u56FA\u5B9A token \u5DF2\u5931\u6548\uFF0C\u8BF7\u66F4\u65B0\u6216\u6E05\u7A7A\u540E\u6539\u7528\u4E00\u952E\u767B\u5F55\u3002",
    uploadCardTitle: "\u61C2\u4E86\u9E2D\u4E91\u7AEF\u8349\u7A3F",
    uploadOpenPreview: "\u6253\u5F00\u4F5C\u54C1",
    uploadVersion: "\u7248\u672C {version}",
    toolFailed: "\u61C2\u4E86\u9E2D\u64CD\u4F5C\u5931\u8D25",
    working: "\u6B63\u5728\u5904\u7406\u61C2\u4E86\u9E2D\u4EFB\u52A1\u2026",
    updateSectionTitle: "\u63D2\u4EF6\u7248\u672C\u4E0E\u66F4\u65B0",
    updateCurrentVersion: "\u5F53\u524D\u7248\u672C v{version}",
    updateAutoLabel: "\u81EA\u52A8\u66F4\u65B0",
    updateAutoHint: "\u81EA\u52A8\u68C0\u67E5\u5E76\u5B89\u88C5\u65B0\u7248\u672C",
    updateCheckBtn: "\u68C0\u67E5\u66F4\u65B0",
    updateChecking: "\u6B63\u5728\u68C0\u67E5\u66F4\u65B0\u2026",
    updateUpToDate: "\u5DF2\u662F\u6700\u65B0\u7248\u672C",
    updateAvailable: "\u53D1\u73B0\u65B0\u7248\u672C v{version}",
    updateNowBtn: "\u7ACB\u5373\u66F4\u65B0",
    updateUpdating: "\u6B63\u5728\u66F4\u65B0\u2026",
    updateApplied: "\u5DF2\u5347\u7EA7\u81F3 v{version}\uFF0C\u65B0\u5BF9\u8BDD\u6216\u91CD\u5F00\u9762\u677F\u751F\u6548",
    updateRestartRequired: "\u5DF2\u5B89\u88C5 v{version}\uFF0C\u4E0B\u6B21\u542F\u52A8 DSH \u751F\u6548",
    updateSourceNpm: "npm \u5B89\u88C5",
    updateSourceGit: "Git \u5B89\u88C5",
    updateSourceArchive: "\u538B\u7F29\u5305\u5B89\u88C5",
    updateSourceLocal: "\u672C\u5730\u76EE\u5F55",
    updateSourceUnknown: "\u6765\u6E90\u672A\u786E\u8BA4",
    updateSourceManaged: "\u7531 DSH \u7BA1\u7406",
    updateCheckNpmBtn: "\u67E5\u770B npm \u7248\u672C",
    updateNpmLatest: "npm \u6700\u65B0\u7248 v{version}",
    updateGitReturnHint: "\u66F4\u65B0\u540E\uFF0CDSH \u53EF\u80FD\u4F1A\u8FD4\u56DE\u63D2\u4EF6\u5217\u8868\u3002\u91CD\u65B0\u70B9\u5F00\u61C2\u4E86\u9E2D\u5373\u53EF\u786E\u8BA4\u7248\u672C\u3002",
    updateGitHelp: "\u5728\u300C\u63D2\u4EF6 \u2192 \u53D1\u73B0\u300D\u4E2D\u6253\u5F00\u539F\u7D22\u5F15\u7684\u61C2\u4E86\u9E2D\u6761\u76EE\u3002\u6709\u300C\u66F4\u65B0\u300D\u65F6\u70B9\u51FB\u5E76\u786E\u8BA4\uFF0C\u5426\u5219\u8BF7\u5411\u539F\u4ED3\u5E93\u6838\u5BF9\u65B0\u63D0\u4EA4\u3002",
    updateArchiveHelp: "\u4ECE\u539F\u53D1\u5E03\u9875\u4E0B\u8F7D\u65B0\u7248\u538B\u7F29\u5305\uFF0C\u5907\u4EFD\u8BBE\u7F6E\u540E\u6309 DSH \u63D0\u793A\u7528\u65B0\u5305\u7684\u7EDD\u5BF9\u8DEF\u5F84\u91CD\u65B0\u5B89\u88C5\u3002",
    updateLocalHelp: "\u8BF7\u5148\u66F4\u65B0\u539F\u76EE\u5F55\uFF0C\u5907\u4EFD\u8BBE\u7F6E\u540E\u6309 DSH \u63D0\u793A\u7528\u8BE5\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u91CD\u65B0\u5B89\u88C5\u3002",
    updateReadOnly: "\u6B64\u5B89\u88C5\u7531\u5BBF\u4E3B\u7BA1\u7406\uFF0C\u8BF7\u901A\u8FC7 DSH \u68C0\u67E5\u66F4\u65B0\u3002",
    updateNpmHelp: "\u5F53\u524D\u65E0\u6CD5\u5728\u63D2\u4EF6\u5185\u5347\u7EA7\u3002\u8BF7\u5728 DSH \u63D2\u4EF6\u8BE6\u60C5\u7684\u300C\u7248\u672C\u4FE1\u606F\u300D\u4E2D\u68C0\u67E5\u66F4\u65B0\u3002",
    updateUnknownHelp: "\u8BF7\u5728 DSH \u63D2\u4EF6\u8BE6\u60C5\u4E2D\u6838\u5BF9\u5B89\u88C5\u6765\u6E90\uFF0C\u518D\u901A\u8FC7\u539F\u6765\u6E90\u66F4\u65B0\u3002",
    updateTimeout: "\u68C0\u67E5\u66F4\u65B0\u8D85\u65F6\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u8FDE\u63A5\u540E\u91CD\u8BD5\u3002",
    updateRecheck: "\u7248\u672C\u6216\u5B89\u88C5\u6765\u6E90\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u68C0\u67E5\u66F4\u65B0\u3002",
    updateInstallFailed: "\u5B89\u88C5\u672A\u5B8C\u6210\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u548C\u63D2\u4EF6\u5B89\u88C5\u6743\u9650\u540E\u91CD\u8BD5\u3002",
    updateFailed: "\u68C0\u67E5\u6216\u66F4\u65B0\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
    cloud: "\u61C2\u4E86\u9E2D\u4E91\u7AEF\u521B\u4F5C",
    cost: "\u672C\u6B21\u4E91\u7AEF\u521B\u4F5C\u53EF\u80FD\u4ECE\u5F53\u524D\u8FDE\u63A5\u7684\u61C2\u4E86\u9E2D\u8D26\u53F7\u6263\u9664\u521B\u4F5C\u79EF\u5206\u3002",
    writeOnly: "\u5F53\u524D\u8FDE\u63A5\u65E0\u6CD5\u8DDF\u8E2A\u8FDB\u5EA6\uFF0C\u63D0\u4EA4\u540E\u8BF7\u5230\u7F51\u9875\u67E5\u770B\u3002",
    startCloud: "\u786E\u8BA4\u5E76\u751F\u6210",
    cancelAuthorization: "\u53D6\u6D88\u672C\u6B21\u6388\u6743",
    cancelCloud: "\u53D6\u6D88\u63D0\u4EA4",
    answerCost: "\u63D0\u4EA4\u56DE\u7B54\u540E\uFF0C\u53EF\u80FD\u4ECE\u5F53\u524D\u8FDE\u63A5\u7684\u61C2\u4E86\u9E2D\u8D26\u53F7\u6263\u9664\u521B\u4F5C\u79EF\u5206\u3002",
    submitAnswer: "\u63D0\u4EA4\u5E76\u7EE7\u7EED",
    stopCloud: "\u505C\u6B62\u4E91\u7AEF\u751F\u6210",
    dockMore: "\u66F4\u591A",
    pauseCloud: "\u6682\u505C\u67E5\u8BE2",
    resumeCloud: "\u7EE7\u7EED\u67E5\u770B",
    refreshCloud: "\u67E5\u8BE2\u72B6\u6001",
    pausedCloud: "\u5DF2\u6682\u505C\u67E5\u8BE2\uFF0C\u4E91\u7AEF\u53EF\u80FD\u4ECD\u5728\u751F\u6210\u3002\u7EE7\u7EED\u67E5\u770B\u4F1A\u5148\u6838\u5BF9\u6700\u65B0\u8F6E\u6B21\u3002",
    retryCloud: "\u6838\u5BF9\u539F\u8BF7\u6C42",
    openTask: "\u7F51\u9875\u67E5\u770B\u4EFB\u52A1",
    openWorks: "\u6211\u7684\u4F5C\u54C1",
    openPanel: "\u6253\u5F00\u521B\u4F5C\u4FA7\u680F",
    myTasks: "\u672C\u6B21\u521B\u4F5C",
    tokens: "\u7BA1\u7406\u6388\u6743\u548C\u9884\u7B97",
    sameAccount: "\u8BF7\u5728\u7F51\u9875\u767B\u5F55\u540C\u4E00\u61C2\u4E86\u9E2D\u8D26\u53F7\u3002",
    history: "\u5F53\u524D\u5361\u7247\u4E0D\u53EF\u64CD\u4F5C\uFF0C\u8BF7\u6838\u5BF9\u7AD9\u70B9\u548C\u8FDE\u63A5\uFF0C\u6216\u91CD\u65B0\u67E5\u8BE2\u3002",
    staleCloud: "\u64CD\u4F5C\u672A\u5F97\u5230\u786E\u8BA4\uFF0C\u8BF7\u5237\u65B0\u72B6\u6001\u3002",
    extraText: "\u8865\u5145\u8BF4\u660E",
    answerInvalid: "\u8BF7\u68C0\u67E5\u6BCF\u9898\u7B54\u6848\u548C\u5FC5\u586B\u5185\u5BB9\u3002\u6BCF\u9898\u6700\u591A\u9009\u62E9\u4E00\u4E2A\u5E26\u8F93\u5165\u6846\u7684\u9009\u9879\u3002",
    draftCloud: "\u8349\u7A3F",
    publishedCloud: "\u5DF2\u53D1\u5E03",
    emptyCloud: "\u6682\u65E0\u4F5C\u54C1",
    answerSent: "\u6B63\u5728\u63D0\u4EA4\u56DE\u7B54\u2026",
    confirmSent: "\u5DF2\u6536\u5230\u786E\u8BA4\uFF0C\u6B63\u5728\u63D0\u4EA4\u2026",
    liveCreation: "\u6B63\u5728\u521B\u4F5C\u2026",
    waitTime: "\u5DF2\u7B49\u5F85 {time}",
    historyUnavailable: "\u672C\u8F6E\u5DF2\u7ED3\u675F\uFF0C\u5F53\u524D\u8FDE\u63A5\u672A\u80FD\u53D6\u56DE\u4F5C\u54C1\u3002",
    historyText: "\u672C\u8F6E\u53EA\u6709\u6587\u5B57\u7B54\u590D\u3002\u53EF\u67E5\u8BE2\u539F\u4EFB\u52A1\u67E5\u770B\u5185\u5BB9\u3002",
    historyMissing: "\u672C\u8F6E\u5DF2\u7ED3\u675F\u3002\u53EF\u67E5\u8BE2\u539F\u4EFB\u52A1\u627E\u56DE\u7ED3\u679C\u3002",
    workNotice: "\u521B\u4F5C\u5B8C\u6210\uFF0C\u8BF7\u5728\u539F\u56DE\u590D\u4E0B\u65B9\u67E5\u770B\u4F5C\u54C1\u3002",
    historyLoading: "\u6B63\u5728\u6062\u590D\u521B\u4F5C\u7ED3\u679C\u2026",
    noHistoryAccess: "\u5F53\u524D\u8FDE\u63A5\u6CA1\u6709\u67E5\u8BE2\u539F\u4EFB\u52A1\u7684\u6743\u9650\u3002",
    DEVICE_RECHECK: "\u6388\u6743\u5DF2\u53D8\u5316\uFF0C\u8BF7\u6838\u5BF9\u539F\u4EFB\u52A1\u7684\u7ED3\u679C\uFF0C\u52FF\u91CD\u590D\u63D0\u4EA4\u3002",
    reconnectDevice: "\u8BBE\u5907\u6388\u6743\u9700\u8981\u91CD\u65B0\u8FDE\u63A5\u3002\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u9000\u51FA\u767B\u5F55\u540E\u91CD\u65B0\u6388\u6743\u3002",
    deviceUnavailable: "\u6682\u65F6\u65E0\u6CD5\u6838\u5B9E\u8BBE\u5907\u6388\u6743\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    privateDraft: "\u79C1\u6709\u8349\u7A3F",
    missingWorks: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u672C\u8F6E\u4F5C\u54C1\uFF0C\u53EF\u7A0D\u540E\u67E5\u8BE2\u72B6\u6001\u3002",
    nextCloud: "\u4E0B\u4E00\u9875",
    searchCloud: "\u641C\u7D22\u4F5C\u54C1",
    unnamedAccount: "\u61C2\u4E86\u9E2D\u7528\u6237",
    openWorkCloud: "\u5728\u6D4F\u89C8\u5668\u6253\u5F00\u4F5C\u54C1",
    ROUND_REQUIRED: "\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\u4EFB\u52A1\u8F6E\u6B21\u3002\u8BF7\u5148\u67E5\u8BE2\u72B6\u6001\uFF0C\u786E\u8BA4\u8F6E\u6B21\u540E\u518D\u4F5C\u7B54\u6216\u505C\u6B62\u3002",
    creditsCloud: "\u53EF\u7528\u521B\u4F5C\u79EF\u5206",
    unavailableCloud: "\u6682\u4E0D\u53EF\u7528",
    scopeRequired: "\u672C\u6B21\u9700\u8981\u6388\u6743\uFF1A{permission}",
    "creation:write": "\u521B\u5EFA\u4E0E\u7EED\u6539\uFF08\u53EF\u80FD\u6D88\u8017\u8BE5\u8D26\u53F7\u7684\u521B\u4F5C\u79EF\u5206\uFF09",
    "creation:read": "\u67E5\u8BE2\u8FDB\u5EA6\u548C\u7ED3\u679C",
    "creation:stop": "\u505C\u6B62\u6307\u5B9A\u8F6E\u6B21",
    "credits:read": "\u67E5\u8BE2\u79EF\u5206",
    "works:read": "\u67E5\u8BE2\u4F5C\u54C1",
    identity_missing: "\u65E0\u6CD5\u786E\u8BA4\u662F\u540C\u4E00\u8D26\u53F7\u3002\u5DF2\u4FDD\u7559\u539F\u8FDE\u63A5\u3002\u5982\u9700\u6362\u53F7\u6216\u91CD\u8BD5\uFF0C\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u9000\u51FA\u767B\u5F55\uFF0C\u518D\u91CD\u65B0\u8FDE\u63A5\u3002",
    identity_changed: "\u7F51\u9875\u7AEF\u5DF2\u5207\u6362\u8D26\u53F7\u3002\u5DF2\u4FDD\u7559\u539F\u8FDE\u63A5\u3002\u5982\u9700\u6362\u53F7\u6216\u91CD\u8BD5\uFF0C\u8BF7\u5148\u5728\u8BBE\u7F6E\u4E2D\u9000\u51FA\u767B\u5F55\uFF0C\u518D\u91CD\u65B0\u8FDE\u63A5\u3002",
    scope_missing: "\u6CA1\u6709\u83B7\u5F97\u6240\u9700\u6743\u9650\uFF0C\u5DF2\u4FDD\u7559\u539F\u8FDE\u63A5\u3002",
    active_tasks: "\u8BF7\u5148\u5B8C\u6210\u6216\u505C\u6B62\u539F\u4EFB\u52A1\uFF0C\u6216\u5728\u7F51\u9875\u5904\u7406\u3002",
    detachCloud: "\u6211\u4F1A\u5230\u7F51\u9875\u5904\u7406\u539F\u4EFB\u52A1\uFF0C\u540C\u610F\u66F4\u6362\u8FDE\u63A5",
    rotateCloud: "\u65B0\u6388\u6743\u65E0\u6CD5\u63A5\u624B\u65E7\u4EFB\u52A1\u3002\u66F4\u6362\u524D\u8BF7\u5148\u5B8C\u6210\u3001\u505C\u6B62\u6216\u5230\u7F51\u9875\u5904\u7406\u3002",
    warningCloud: "\u65E7\u6388\u6743\u53EF\u80FD\u4ECD\u6709\u6548\uFF0C\u8BF7\u5230\u6388\u6743\u7BA1\u7406\u9875\u6838\u5B9E\u3002",
    fixedCloud: "\u4F7F\u7528\u56FA\u5B9A\u4EE4\u724C\uFF0C\u8BF7\u5728\u63D2\u4EF6\u914D\u7F6E\u4E2D\u8C03\u6574\u6743\u9650\u6216\u66F4\u6362\u4EE4\u724C\u3002",
    awaitingLogin: "\u7B49\u5F85\u7F51\u9875\u6388\u6743",
    verifyLogin: "\u91CD\u65B0\u6838\u9A8C\u6388\u6743",
    verificationUnavailable: "\u6682\u65F6\u65E0\u6CD5\u6838\u9A8C\u6388\u6743\u3002\u9700\u6C42\u5DF2\u4FDD\u7559\uFF0C\u8BF7\u7A0D\u540E\u91CD\u65B0\u6838\u9A8C\u3002",
    NETWORK: "\u7F51\u7EDC\u8FDE\u63A5\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u518D\u67E5\u3002",
    TIMEOUT: "\u67E5\u8BE2\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u518D\u67E5\u3002",
    loginVerificationFailed: "\u65E0\u6CD5\u6838\u5B9E\u6388\u6743\u6216\u8D26\u53F7\uFF0C\u672A\u63A5\u7EED\u64CD\u4F5C\u3002\u8BF7\u5728\u8BBE\u7F6E\u4E2D\u6838\u5BF9\u5F53\u524D\u8FDE\u63A5\u3002",
    linkedCloud: "\u8D26\u53F7\u5DF2\u8FDE\u63A5\u3002\u672C\u6B21\u64CD\u4F5C\u672A\u6267\u884C\u3002",
    openSettingsCloud: "\u6253\u5F00\u8BBE\u7F6E",
    paused: "\u7B49\u5F85\u5DF2\u6682\u505C",
    checking: "\u6B63\u5728\u67E5\u8BE2",
    pending_confirmation: "\u7B49\u5F85\u786E\u8BA4\uFF0C\u5C1A\u672A\u5F00\u59CB\u751F\u6210",
    submitting: "\u6B63\u5728\u63D0\u4EA4",
    submitted: "\u5DF2\u53D7\u7406\uFF0C\u7B49\u5F85\u6838\u5B9E",
    running: "\u751F\u6210\u4E2D",
    completed: "\u5DF2\u5B8C\u6210",
    completedAfterQuestion: "\u6700\u65B0\u72B6\u6001 \xB7 \u5DF2\u5B8C\u6210",
    answeredCompleted: "\u5DF2\u56DE\u7B54 \xB7 \u4EFB\u52A1\u5DF2\u5B8C\u6210",
    needs_input: "\u7B49\u5F85\u4F60\u56DE\u7B54",
    stopped: "\u5DF2\u505C\u6B62",
    failed: "\u751F\u6210\u5931\u8D25",
    insufficient_credits: "\u5F53\u524D\u61C2\u4E86\u9E2D\u8D26\u53F7\u7684\u521B\u4F5C\u79EF\u5206\u4E0D\u8DB3\uFF0C\u8BF7\u5230\u7F51\u9875\u67E5\u770B",
    superseded: "\u5DF2\u8FDB\u5165\u65B0\u8F6E\u6B21",
    stop_unconfirmed: "\u5C1A\u672A\u786E\u8BA4\u505C\u6B62\uFF0C\u8BF7\u67E5\u770B\u539F\u4EFB\u52A1",
    checkWebsite: "\u8BF7\u5230\u61C2\u4E86\u9E2D\u7F51\u7AD9\u6838\u5BF9\u539F\u4EFB\u52A1\u548C\u79EF\u5206\u8BB0\u5F55\u3002\u786E\u8BA4\u7ED3\u679C\u524D\uFF0C\u8BF7\u52FF\u91CD\u65B0\u63D0\u4EA4\u3002",
    reviewWebsite: "\u53BB\u61C2\u4E86\u9E2D\u6838\u5BF9",
    verifiedOutcome: "\u6211\u5DF2\u6838\u5BF9\u539F\u8BF7\u6C42\uFF0C\u4E86\u89E3\u518D\u6B21\u63D0\u4EA4\u53EF\u80FD\u91CD\u590D\u6263\u8D39\u3002",
    releaseHold: "\u89E3\u9664\u91CD\u590D\u63D0\u4EA4\u9650\u5236",
    acknowledged: "\u5DF2\u89E3\u9664\u9650\u5236\uFF0C\u672A\u63D0\u4EA4\u65B0\u8BF7\u6C42",
    draftClosed: "15 \u5206\u949F\u6062\u590D\u671F\u5DF2\u8FC7\u3002\u5982\u9700\u7EE7\u7EED\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u521B\u4F5C\u3002",
    draftRetained: "\u5DF2\u4FDD\u7559\u9700\u6C42\u548C\u5F62\u5F0F\uFF0C\u53EF\u5728 15 \u5206\u949F\u5185\u6062\u590D\u5E76\u91CD\u65B0\u786E\u8BA4\u3002",
    confirmSoon: "\u5373\u5C06\u8D85\u65F6\uFF0C\u53EF\u5148\u4FDD\u5B58\u5E76\u6838\u5BF9\u3002",
    connectedCheck: "\u5DF2\u8FDE\u63A5\u3002\u8BF7\u5148\u5230\u61C2\u4E86\u9E2D\u7F51\u7AD9\u6838\u5BF9\u539F\u8BF7\u6C42\u3002",
    reconcileLater: "\u6700\u540E\u4E00\u6B21\u63D0\u4EA4\u6216\u6838\u5BF9\u8BF7\u6C42\u6EE1 15 \u5206\u949F\u540E\uFF0C\u53EF\u624B\u52A8\u89E3\u9664\u9650\u5236\u3002",
    outcome_unknown: "\u63D0\u4EA4\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u5148\u6838\u5BF9\u539F\u8BF7\u6C42\uFF0C\u52FF\u91CD\u65B0\u521B\u5EFA\u3002",
    login_required: "\u8BF7\u5148\u8FDE\u63A5\u8D26\u53F7",
    scope_required: "\u9700\u8981\u8865\u5145\u6743\u9650",
    cancelled: "\u5DF2\u53D6\u6D88\uFF0C\u672A\u63D0\u4EA4",
    works: "\u5DF2\u52A0\u8F7D",
    account: "\u5DF2\u67E5\u8BE2",
    error: "\u64CD\u4F5C\u672A\u5B8C\u6210",
    SERVICE_UNAVAILABLE: "\u670D\u52A1\u6682\u672A\u5F00\u653E\u6216\u6682\u4E0D\u53EF\u7528",
    CREATION_DAILY_BUDGET_REACHED: "\u4ECA\u65E5\u5E94\u7528\u6216\u8D26\u53F7\u603B\u9884\u7B97\u5DF2\u7528\u5B8C\uFF0C\u5317\u4EAC\u65F6\u95F4\u96F6\u70B9\u91CD\u7F6E\u3002",
    GENERATION_IN_PROGRESS: "\u5DF2\u6709\u751F\u6210\u6216\u63D0\u4EA4\u6B63\u5728\u5904\u7406\u3002",
    NOT_FOUND: "\u4EFB\u52A1\u4E0D\u5B58\u5728\u3001\u65E0\u6743\u8BBF\u95EE\u6216\u5DF2\u7531\u7F51\u9875\u63A5\u624B\u3002",
    CREATION_VERSION_CONFLICT: "\u4EFB\u52A1\u8F6E\u6B21\u5DF2\u53D8\u5316\uFF0C\u8BF7\u6838\u5BF9\u6700\u65B0\u72B6\u6001\u3002\u4E0D\u4F1A\u81EA\u52A8\u505C\u6B62\u65B0\u4E00\u8F6E\u3002",
    QUESTION_CHANGED: "\u539F\u95EE\u9898\u5DF2\u53D8\u5316\uFF0C\u7B54\u6848\u672A\u63D0\u4EA4\u3002",
    ASK_CALL_NOT_FOUND: "\u539F\u95EE\u9898\u5DF2\u5931\u6548\uFF0C\u8BF7\u67E5\u8BE2\u72B6\u6001\u3002",
    IDEMPOTENCY_KEY_REUSED: "\u63D0\u4EA4\u952E\u4E0E\u539F\u8BF7\u6C42\u4E0D\u7B26\uFF0C\u8BF7\u6838\u5BF9\u539F\u64CD\u4F5C\u3002",
    IDEMPOTENCY_STORE_UNAVAILABLE: "\u6682\u65F6\u65E0\u6CD5\u6838\u5BF9\u539F\u8BF7\u6C42\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
    RATE_LIMIT_EXCEEDED: "\u64CD\u4F5C\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002",
    BUSY: "\u5176\u4ED6\u64CD\u4F5C\u6B63\u5728\u8FDB\u884C\uFF0C\u8BF7\u7A0D\u540E\u67E5\u8BE2\u3002",
    ALREADY_ANSWERED: "\u5DF2\u63D0\u4EA4\u539F\u7B54\u6848\uFF0C\u7A0D\u540E\u67E5\u8BE2\u3002",
    FIXED_TOKEN: "\u56FA\u5B9A\u4EE4\u724C\u5DF2\u5931\u6548\uFF0C\u8BF7\u66F4\u65B0\u914D\u7F6E\u3002",
    taskDetails: "\u4EFB\u52A1\u8BE6\u60C5",
    moreCloud: "\u66F4\u591A\u9009\u9879",
    taskId: "\u4EFB\u52A1\u7F16\u53F7",
    roundId: "\u8F6E\u6B21\u7F16\u53F7",
    taskNumber: "\u521B\u4F5C {number}",
    results: "\u521B\u4F5C\u7ED3\u679C",
    openShort: "\u6253\u5F00\u4F5C\u54C1",
    addAccess: "\u8865\u5145\u6743\u9650",
    chooseAccess: "\u6309\u9700\u9009\u62E9\u4E91\u7AEF\u521B\u4F5C\u3001\u4F5C\u54C1\u5E93\u6216\u8D26\u53F7\u4E0E\u79EF\u5206\u3002\u4EC5\u4E0A\u4F20\u65F6\u53EF\u4E0D\u9009\u9644\u52A0\u6743\u9650\u3002",
    cancelEdit: "\u53D6\u6D88",
    checkAuth: "\u68C0\u67E5\u6388\u6743\u7ED3\u679C",
    reopenPanel: "\u8BF7\u4ECE\u5F53\u524D\u4F1A\u8BDD\u7684\u4F5C\u54C1\u5361\u91CD\u65B0\u6253\u5F00\u4FA7\u680F\u3002",
    connection_changed: "\u5F53\u524D\u8FDE\u63A5\u5DF2\u66F4\u6362\uFF0C\u8BF7\u91CD\u65B0\u6253\u5F00\u8BBE\u7F6E\u3002",
    keepOriginal: "\u8BF7\u5728\u7F51\u9875\u52FE\u9009\u539F\u6709\u6743\u9650\u548C\u81F3\u5C11\u4E00\u9879\u65B0\u6743\u9650\uFF0C\u518D\u786E\u8BA4\u6388\u6743\u3002",
    goAuthorize: "\u91CD\u65B0\u6253\u5F00\u6388\u6743\u9875",
    creditsHeading: "\u61C2\u4E86\u9E2D\u8D26\u53F7\u7684\u521B\u4F5C\u79EF\u5206",
    worksHeading: "\u61C2\u4E86\u9E2D\u4F5C\u54C1",
    retrySeconds: "{seconds} \u79D2\u540E\u91CD\u8BD5",
    questionEmpty: "\u8BF7\u81F3\u5C11\u9009\u62E9\u4E00\u9879\u6216\u586B\u5199\u56DE\u7B54\u3002",
    questionRequired: "\u8BF7\u586B\u5199\u6240\u9009\u9879\u7684\u5FC5\u586B\u8BF4\u660E\u3002",
    addNote: "\u6DFB\u52A0\u8865\u5145\u8BF4\u660E",
    writeAnswer: "\u81EA\u7531\u56DE\u7B54",
    hideNote: "\u6536\u8D77\u5E76\u5FFD\u7565\u8865\u5145\u8BF4\u660E",
    searchAction: "\u641C\u7D22",
    recentTasks: "\u5207\u6362\u4EFB\u52A1",
    noTasks: "\u5F53\u524D\u4F1A\u8BDD\u8FD8\u6CA1\u6709\u521B\u4F5C\u4EFB\u52A1\u3002",
    panelTitle: "\u61C2\u4E86\u9E2D",
    linkMissing: "\u6682\u65E0\u53EF\u7528\u94FE\u63A5",
    worksFailed: "\u6682\u65F6\u65E0\u6CD5\u52A0\u8F7D\u4F5C\u54C1\uFF0C\u8BF7\u91CD\u8BD5\u3002",
    statusUnknown: "\u64CD\u4F5C\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
    draftsTitle: "\u61C2\u4E86\u9E2D\u8349\u7A3F",
    draftSaved: "\u5DF2\u4FDD\u5B58\u5230\u5DE5\u4F5C\u533A",
    sourceRead: "\u5DF2\u8BFB\u53D6\u8349\u7A3F\u6E90\u7801",
    "kind-knowledge-game": "\u77E5\u8BC6\u6E38\u620F",
    "kind-animation": "\u52A8\u753B",
    "kind-picture-book": "\u7ED8\u672C",
    "kind-interactive-simulation": "\u4EA4\u4E92\u6A21\u62DF",
    "kind-three-d-demo": "3D \u6F14\u793A",
    "kind-ar-experience": "AR \u4F53\u9A8C",
    "kind-knowledge-map": "\u77E5\u8BC6\u5730\u56FE",
    "kind-knowledge-poster": "\u77E5\u8BC6\u6D77\u62A5",
    "kind-knowledge-doc": "\u77E5\u8BC6\u6587\u6863",
    "kind-data-viz": "\u6570\u636E\u53EF\u89C6\u5316",
    "kind-study-cards": "\u5B66\u4E60\u5361\u7247",
    "kind-visual-reading": "\u56FE\u89E3\u9605\u8BFB",
    "kind-quiz-practice": "\u4E92\u52A8\u7EC3\u4E60",
    "kind-knowledge-video": "\u77E5\u8BC6\u89C6\u9891",
    "kind-audio-explainer": "\u97F3\u9891\u8BB2\u89E3",
    "kind-playground": "\u4E92\u52A8\u4F5C\u54C1",
    "kind-html": "HTML \u4F5C\u54C1",
    "kind-game": "\u6E38\u620F",
    "kind-document": "\u6587\u6863",
    "kind-image": "\u56FE\u7247",
    "kind-video": "\u89C6\u9891",
    "kind-audio": "\u97F3\u9891",
    "kind-other": "\u4F5C\u54C1",
    "kind-excalidraw": "\u624B\u7ED8\u56FE",
    uploadNotice: "\u5DF2\u4FDD\u5B58\u4E3A\u4E91\u7AEF\u8349\u7A3F\u3002\u6253\u5F00\u4F5C\u54C1\u540E\u53EF\u9884\u89C8\u5E76\u624B\u52A8\u53D1\u5E03\u3002",
    answeredCloud: "\u5DF2\u56DE\u7B54",
    questionContext: "\u672C\u8F6E\u8BF4\u660E",
    questionSource: "\u9898\u4E2D\u63D0\u5230\u7684\u6587\u4EF6\u65E0\u6CD5\u5728\u8FD9\u91CC\u6253\u5F00\uFF0C\u8BF7\u5148\u5728\u61C2\u4E86\u9E2D\u6838\u5BF9\u5185\u5BB9\u3002",
    previousQuestion: "\u4E0A\u4E00\u9898",
    nextQuestion: "\u4E0B\u4E00\u9898",
    foldQuestions: "\u6536\u8D77\u95EE\u9898",
    showQuestions: "\u7EE7\u7EED\u56DE\u7B54",
    workCover: "\u4F5C\u54C1\u5C01\u9762",
    closeCover: "\u5173\u95ED\u5C01\u9762",
    moreActions: "\u66F4\u591A\u64CD\u4F5C",
    connectedAccount: "\u5DF2\u8FDE\u63A5\uFF1A{name}",
    chooseCreationAccess: "\u8BF7\u9009\u62E9\u300C\u4E91\u7AEF\u521B\u4F5C\u300D\u3002\u82E5\u7F51\u9875\u5206\u9879\u5C55\u793A\uFF0C\u8BF7\u540C\u65F6\u9009\u62E9\u521B\u5EFA\u3001\u67E5\u8BE2\u548C\u505C\u6B62\u3002\u6BCF\u6B21\u751F\u6210\u3001\u7EED\u6539\u548C\u56DE\u7B54\u90FD\u9700\u786E\u8BA4\u3002",
    accessMissing: "\u8D26\u53F7\u5DF2\u8FDE\u63A5\uFF0C\u4F46\u672A\u83B7\u5F97\u672C\u6B21\u6240\u9700\u6743\u9650\u3002\u8BF7\u5230\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u8865\u5145\u6743\u9650\u3002",
    editBrief: "\u7F16\u8F91\u9700\u6C42\u548C\u5F62\u5F0F",
    briefLabel: "\u521B\u4F5C\u9700\u6C42",
    modeLabel: "\u4F5C\u54C1\u5F62\u5F0F",
    autoMode: "\u81EA\u52A8\u9009\u62E9",
    saveBrief: "\u4FDD\u5B58\u5E76\u6838\u5BF9",
    confirmTime: "\u5269\u4F59 {seconds} \u79D2",
    confirmation_expired: "\u786E\u8BA4\u5DF2\u8D85\u65F6\uFF0C\u5C1A\u672A\u63D0\u4EA4",
    restoreBrief: "\u6062\u590D\u786E\u8BA4",
    expiredHelp: "\u53EF\u5728\u8D85\u65F6\u540E 15 \u5206\u949F\u5185\u6062\u590D\u5DF2\u4FDD\u5B58\u7684\u5185\u5BB9\uFF0C\u6062\u590D\u540E\u8FD8\u9700\u786E\u8BA4\u3002",
    UNSUPPORTED_MODE: "\u65E0\u6CD5\u786E\u8BA4\u5F53\u524D\u670D\u52A1\u652F\u6301\u6B64\u5F62\u5F0F\uFF0C\u672A\u63D0\u4EA4\u3002\u8BF7\u6838\u5BF9\u5F62\u5F0F\uFF0C\u6216\u4FDD\u7559\u9700\u6C42\u539F\u6587\u5E76\u9009\u62E9\u81EA\u52A8\u9009\u62E9\u3002",
    TOOL_UNAVAILABLE: "\u5F53\u524D\u670D\u52A1\u672A\u63D0\u4F9B\u6B64\u529F\u80FD\u3002\u53EF\u7528\u539F\u4EFB\u52A1\u53F7\u67E5\u8BE2\u8FDB\u5EA6\u3002",
    CHECK_ORIGINAL: "\u8BF7\u6838\u5BF9\u539F\u8BF7\u6C42\uFF0C\u907F\u514D\u91CD\u590D\u63D0\u4EA4\u3002",
    INVALID_ARGUMENTS: "\u8BF7\u68C0\u67E5\u8BF7\u6C42\u5185\u5BB9\u3001\u4F5C\u54C1\u5F62\u5F0F\u6216\u67E5\u8BE2\u6761\u4EF6\u3002",
    CONNECTION_CHANGED: "\u8FDE\u63A5\u5DF2\u53D8\u5316\uFF0C\u8BF7\u7528\u5F53\u524D\u8D26\u53F7\u91CD\u65B0\u67E5\u8BE2\u3002",
    tasksHeading: "\u6211\u7684\u4E91\u7AEF\u4EFB\u52A1",
    tasks: "\u5DF2\u67E5\u8BE2",
    emptyTasks: "\u672C\u9875\u6CA1\u6709\u5339\u914D\u7684\u4EFB\u52A1\u3002",
    checkTask: "\u67E5\u770B\u4EFB\u52A1",
    backList: "\u8FD4\u56DE\u5217\u8868",
    canRevise: "\u53EF\u5728\u539F\u4EFB\u52A1\u7EED\u6539",
    textOnly: "\u672C\u8F6E\u53EA\u6709\u6587\u5B57\u7B54\u590D\u3002",
    emptyResult: "\u672C\u8F6E\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u4F5C\u54C1\u6216\u6587\u5B57\uFF0C\u8BF7\u5230\u7F51\u9875\u67E5\u770B\u3002",
    remainingBudget: "\u5F53\u524D\u8FDE\u63A5\u4ECA\u65E5\u5269\u4F59\u9884\u7B97\u4E3A {amount} \u79EF\u5206\u3002",
    budgetHelp: "\u8D26\u53F7\u4F59\u989D\u4E0E\u6BCF\u65E5\u9884\u7B97\u5206\u5F00\u8BA1\u7B97\u3002\u5E94\u7528\u6216\u8D26\u53F7\u603B\u9884\u7B97\u7528\u5B8C\u65F6\u6682\u505C\u65B0\u5EFA\u548C\u7EED\u6539\uFF0C\u5728\u9014\u4EFB\u52A1\u548C\u5F85\u56DE\u7B54\u4EFB\u52A1\u53EF\u7EE7\u7EED\uFF0C\u5B9E\u9645\u6D88\u8017\u53EF\u80FD\u8D85\u51FA\u9884\u7B97\u3002",
    groupCreation: "\u4E91\u7AEF\u521B\u4F5C",
    uploadOnly: "\u4EC5\u57FA\u7840\u6743\u9650\uFF0C\u53EF\u4E0A\u4F20\u8349\u7A3F",
    checkingSubmission: "\u6B63\u5728\u6838\u5BF9\u63D0\u4EA4\u7ED3\u679C",
    REVISION_UNAVAILABLE: "\u6CA1\u6709\u53EF\u7EED\u6539\u7684\u5173\u8054\u4EFB\u52A1\u3002\u8BF7\u67E5\u8BE2\u6700\u65B0\u4EFB\u52A1\uFF0C\u52FF\u4F7F\u7528\u4F5C\u54C1\u7F16\u53F7\u63D0\u4EA4\u3002",
    readOnlyQuestion: "\u5F53\u524D\u8FDE\u63A5\u65E0\u6CD5\u63D0\u4EA4\u56DE\u7B54\uFF0C\u8BF7\u5230\u7F51\u9875\u67E5\u770B\u4EFB\u52A1\u3002",
    creating: "\u521B\u4F5C\u4E2D",
    preparing: "\u51C6\u5907\u521B\u4F5C",
    making: "\u5236\u4F5C\u4F5C\u54C1",
    checkingWork: "\u68C0\u67E5\u4F5C\u54C1",
    backgroundTracking: "\u6B63\u5728\u540E\u53F0\u5B9A\u671F\u67E5\u8BE2\uFF0C\u79BB\u5F00\u672C\u5BF9\u8BDD\u540E\u53EF\u56DE\u6765\u67E5\u770B\u3002",
    dismissNotice: "\u6536\u8D77\u63D0\u9192",
    draftSettings: "\u6253\u5F00\u61C2\u4E86\u9E2D\u8D26\u53F7\u8BBE\u7F6E",
    draftReady: "\u300A{title}\u300B\u5DF2\u521B\u4F5C\u5B8C\u6210\uFF0C\u5DF2\u4FDD\u5B58\u4E3A\u8349\u7A3F\u3002",
    workReady: "\u300A{title}\u300B\u5DF2\u521B\u4F5C\u5B8C\u6210\u3002",
    trackingUnknown: "\u67E5\u8BE2\u5DF2\u6682\u505C\uFF0C\u5F53\u524D\u72B6\u6001\u5F85\u6838\u5B9E\u3002",
    failureHelp: "\u521B\u4F5C\u672A\u5B8C\u6210\uFF0C\u53EF\u5728\u539F\u4EFB\u52A1\u67E5\u770B\u539F\u56E0\u3002"
  }
};

// src/client/i18n.ts
var localeNamespace = "dongleya";
var dictionaries = {
  zh: zh_default.messages,
  en: en_default.messages
};

// src/scopes.ts
var toolScopes = {
  create_task: "creation:write",
  wait_task: "creation:read",
  stop_task: "creation:stop",
  list_works: "works:read",
  list_tasks: "creation:read",
  get_account: "credits:read"
};
var rpcScopes = { ...toolScopes, reply_task: "creation:write" };
var scopes = [...new Set(Object.values(rpcScopes))];

// src/cloud.ts
function object(x) {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}
function check(condition) {
  if (!condition) throw new Error("invalid");
}
function keys(data, allowed2) {
  check(Object.keys(data).every((k) => allowed2.includes(k)));
}
function str(value, max) {
  check(typeof value === "string" && value.trim() && value.length <= max);
  return value;
}
function optional(value, max = 2e3) {
  if (value == null || value === "") return;
  return str(value, max);
}
function id(value) {
  check(typeof value === "string" && /^[a-zA-Z0-9:_-]{1,192}$/u.test(value));
  return value;
}
function page(raw, base, target, kind) {
  try {
    const path = kind === "chat" ? "/chat/" + id(target) : "/creations/" + id(target) + "/" + kind;
    const url = new URL(String(raw));
    if (url.href === normalizeSiteUrl(base) + path || url.href === normalizeSiteUrl(base) + path.replaceAll(":", "%3A"))
      return url.href;
  } catch {
  }
}
function publicImageQuery(url) {
  for (const [key, value] of url.searchParams) {
    if (/^(?:w|h|width|height|q|quality)$/i.test(key) && /^\d{1,5}$/.test(value)) continue;
    if (/^(?:v|ver|version)$/i.test(key) && /^[\w.-]{1,64}$/.test(value)) continue;
    if (/^(?:format|fmt)$/i.test(key) && /^(?:webp|png|jpe?g|avif|gif)$/i.test(value)) continue;
    if (!value && /^(?:imageMogr2|imageView2)\/[\w./!%-]+$/.test(key)) continue;
    return false;
  }
  return true;
}
function cover(raw) {
  try {
    if (typeof raw !== "string") return;
    const src = raw.trim();
    if (src.length > 2048 || /[\s\\#]/u.test(src)) return;
    const u = new URL(src);
    if (u.protocol === "https:" && !u.port && !u.username && !u.password && publicImageQuery(u) && /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname) && !/\.(local|internal|localhost)$/i.test(u.hostname))
      return src;
  } catch {
  }
}
function answers(qs, raw) {
  check(Array.isArray(raw) && raw.length === qs.length && qs.length > 0 && qs.length <= 4);
  return qs.map((q, i) => {
    const a = raw[i];
    check(object(a) && a.ask_id === q.ask_id && a.question_id === q.id && Array.isArray(a.option_ids));
    keys(a, ["ask_id", "question_id", "option_ids", "text"]);
    const ids = a.option_ids;
    check(new Set(ids).size === ids.length && ids.length <= (q.multi_select ? 4 : 1));
    const selected = q.options.filter((o) => ids.includes(o.id));
    const inputs = selected.filter((o) => o.input);
    check(selected.length === ids.length && inputs.length <= 1);
    const input = inputs[0]?.input;
    const text = optional(a.text, input?.max_length ?? 2e3);
    check(text || selected.length && !input?.required);
    return { ask_id: q.ask_id, question_id: q.id, option_ids: ids, text };
  });
}
function allowed(raw, names) {
  return names.filter((name) => Array.isArray(raw) && raw.includes(name));
}
function works(value, base) {
  check(Array.isArray(value));
  const rows = value.map((w) => {
    check(object(w) && typeof w.published === "boolean");
    const key = id(w.id);
    let task_id;
    if (Array.isArray(w.available_actions) && w.available_actions.includes("continue_task")) {
      try {
        task_id = id(w.task_id);
      } catch {
      }
    }
    const url = page(w.url, base, key, "view");
    const actions = url ? ["preview"] : [];
    if (task_id) actions.push("continue_task");
    return {
      id: key,
      task_id,
      available_actions: allowed(w.available_actions, actions),
      title: str(w.title, 2e3),
      type: str(w.type, 128),
      display_content_type: optional(w.display_content_type, 128),
      published: w.published,
      updated_at: optional(w.updated_at, 64),
      url,
      cover_url: cover(w.cover_url)
    };
  });
  return [...new Map(rows.map((w) => [w.id, w])).values()];
}
function atComposer(v) {
  if (v.historyOnly || v.dockHidden) return false;
  if (v.notice) return true;
  if (v.status === "outcome_unknown" || v.unresolved || v.buttons?.verifyLogin || v.status === "error" && v.buttons?.restore) return true;
  if (v.paused) return false;
  if (v.tool === "create_task" && !v.unresolved) {
    if (["login_required", "scope_required"].includes(v.status)) return !v.fixed;
    if (v.status === "pending_confirmation") return !!(v.buttons?.confirmCreate || v.buttons?.edit);
    if (v.status === "confirmation_expired") return !!v.buttons?.restore;
    if (v.status === "submitting" || v.status === "submitted") return !!v.busy;
  }
  if (v.code || v.error_code) return false;
  return v.status === "needs_input" && !!v.buttons?.answer && !!v.questions?.length || v.status === "running" && !!v.buttons?.cancelWait;
}

// src/client/display.ts
function contentLabel(t, ...values) {
  for (const value of values) {
    if (!value) continue;
    const kind = value.toLowerCase().replaceAll("_", "-");
    const alias = { markdown: "document", "flashcard-deck": "study-cards" };
    const key = "kind-" + (Object.hasOwn(alias, kind) ? alias[kind] : kind);
    if (Object.hasOwn(dictionaries.zh, key)) return t(key);
  }
  return t("kind-other");
}
function submissionMessage(v) {
  return v.questions?.length ? "answerSent" : "confirmSent";
}
function textResultMessage(v) {
  return v.historyOnly && !v.text ? "historyText" : "textOnly";
}
function headingKey(tool) {
  return tool === "list_tasks" ? "tasksHeading" : tool === "list_works" ? "worksHeading" : tool === "get_account" ? "creditsHeading" : "cloud";
}
function siteBadge(base, status) {
  if (!["login_required", "scope_required", "pending_confirmation", "needs_input", "outcome_unknown"].includes(status))
    return;
  const url = new URL(base);
  return url.origin === DONGLEYA_SITES.production ? void 0 : url.host;
}
function retryMessage(t, seconds) {
  return typeof seconds === "number" && seconds > 0 ? t("retrySeconds", { seconds }) : "";
}
function questionHeading(header, index, total) {
  return [total > 1 ? index + 1 + " / " + total : "", header?.trim()].filter(Boolean).join(" \xB7 ");
}
function selection(q, d) {
  return q.options.find((o) => d.ids.includes(o.id) && o.input);
}
function answerFor(q, d) {
  const option = selection(q, d);
  const visible = option || d.expanded || !q.options.length;
  const text = visible ? d.text.get(option?.id ?? "") : void 0;
  return { ask_id: q.ask_id, question_id: q.id, option_ids: d.ids, text: text?.trim() ? text : void 0 };
}
function answerError(q, d) {
  if (answerFor(q, d).text) return "answerInvalid";
  if (selection(q, d)?.input?.required) return "questionRequired";
  return d.ids.length ? "answerInvalid" : "questionEmpty";
}
function panelStart(v) {
  if (v.tool === "list_works") return { tab: "library", library: v.task_ref, task: v.recent?.[0]?.ref };
  return { tab: "task", task: v.task_ref };
}
function showLibrary(state, ref) {
  return { ...state, library: ref };
}
function needsWebContext(qs) {
  return qs.some(
    (q) => [q.header, q.question, ...q.options.flatMap((o) => [o.label, o.description])].some(
      (line) => line && /(?:\.(?:md|pdf|docx?|pptx?|html?|xlsx?|txt|png|jpg|webp)\b|附件|工作区|创作台|attached file|workspace)/i.test(
        line
      )
    )
  );
}
function auditOffer(text) {
  const marker = "[dongleya-card]";
  const start = text.lastIndexOf(marker);
  if (start < 0 || start > 0 && text[start - 1] !== "\n") return;
  try {
    if (JSON.parse(text.slice(start + marker.length))?.status === "local_ready")
      return text.slice(0, start).trimEnd();
  } catch {
  }
}
function waitingTime(ms) {
  if (ms === void 0 || !Number.isFinite(ms) || ms < 0) return;
  const seconds = Math.floor(ms / 1e3);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function creationPhase(v) {
  const step = v.progress?.at(-1);
  if (!step || step.status === "failed") return "creating";
  switch (step.name.trim()) {
    case "\u52A0\u8F7D\u6280\u80FD":
    case "\u68C0\u7D22\u8BBE\u8BA1\u53C2\u8003":
    case "\u8BFB\u53D6\u8BBE\u8BA1\u53C2\u8003":
    case "\u641C\u7D22\u7D20\u6750":
    case "load-skill":
    case "read-design-reference":
      return "preparing";
    case "\u65B0\u5EFA\u6587\u4EF6":
    case "\u7F16\u8F91\u6587\u4EF6":
    case "create-file":
    case "edit-file":
      return "making";
    case "\u9884\u89C8\u68C0\u67E5":
    case "\u68C0\u67E5\u56FE\u7247":
    case "preview-check":
    case "play-check":
      return "checkingWork";
    default:
      return "creating";
  }
}

// src/client/presentation.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var icon = "data:image/png;base64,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";
function SidebarMark() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { width: 18, height: 18, src: icon, alt: "" });
}
function Mark() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { className: "dly-mark", width: "24", height: "24", src: icon, alt: "" });
}
var paths = {
  edit: "M13 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-7M10 11l8-8a2.12 2.12 0 0 1 3 3l-8 8-4 1z",
  activity: "M2 12h5l3-8 4 16 3-8h5",
  halt: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9h6v6H9z",
  folder: "M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18",
  coins: "M16 7a7 3 0 1 1-14 0 7 3 0 1 1 14 0M2 7v5c0 2 3 3 6 3M16 7v2M22 13a6 2.5 0 1 1-12 0 6 2.5 0 1 1 12 0M10 13v4c0 3.5 12 3.5 12 0v-4",
  panel: "M4 4h16v16H4z M14 4v16",
  arrow: "M6 18 18 6M7 6h11v11",
  down: "m6 9 6 6 6-6",
  check: "m5 12 4 4L19 6",
  info: "M12 11v5m0-9v.2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  stop: "M8 8h8v8H8z",
  close: "M6 6l12 12M6 18 18 6",
  refresh: "M20 5v6h-6M4 19v-6h6M5 9a7.5 7.5 0 0 1 14-1l1 3M4 13l1 3a7.5 7.5 0 0 0 14-1",
  book: "M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14",
  game: "M8 6h8c3 0 4 2 5 6l1 5c.3 3-2.4 4-4 2l-3-3H9l-3 3c-1.6 2-4.3 1-4-2l1-5c1-4 2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2.9-2h.1",
  interactive: "M5 16H3V4h18v8M9 9l3 12 3-4 4 4 2-2-4-4 4-2Z",
  file: "M6 2h8l5 5v15H5V2h1M14 2v6h5M8 12h8M8 16h5"
};
function Glyph({ name }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "svg",
    {
      "aria-hidden": "true",
      width: "16",
      height: "16",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.75",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: paths[name], fill: name === "stop" ? "currentColor" : "none" })
    }
  );
}
function Heading({
  t,
  status,
  open,
  v,
  compact
}) {
  const working = !v.paused && ["checking", "submitting", "running"].includes(v.status);
  const done = ["completed", "account", "works", "tasks"].includes(v.status);
  const warning = ["error", "failed", "outcome_unknown", "insufficient_credits", "stop_unconfirmed"].includes(
    v.status
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dly-head", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t(compact ? "panelTitle" : headingKey(v.tool)) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "span",
      {
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
        className: "dly-state",
        "data-tone": working ? "active" : done ? "done" : warning ? "warn" : "quiet",
        children: [
          working ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "dly-spin" }) : done ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "check" }) : warning ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "info" }) : null,
          status
        ]
      }
    ),
    open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        className: "dly-icon-btn",
        title: t("openPanel"),
        "aria-label": t("openPanel"),
        onClick: () => open(v.task_ref),
        children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "panel" })
      }
    )
  ] });
}
function Thumbnail({ src, kind, title, t }) {
  const [expanded, expand] = (0, import_react.useState)(false);
  const icon2 = ["picture_book", "picture-book"].includes(kind) ? "book" : ["game", "knowledge-game"].includes(kind) ? "game" : ["interactive-simulation", "playground", "html"].includes(kind) ? "interactive" : "file";
  const [failed, setFailed] = (0, import_react.useState)(false);
  if (!src || failed)
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dly-thumb", "data-art": icon2, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: icon2 }) });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "button",
    {
      type: "button",
      className: "dly-thumb dly-cover",
      "aria-expanded": expanded,
      "aria-label": t(expanded ? "closeCover" : "workCover") + " \xB7 " + title,
      onClick: () => expand(!expanded),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { alt: "", loading: "lazy", src, referrerPolicy: "no-referrer", onError: () => setFailed(true) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(expanded ? "closeCover" : "workCover") })
      ]
    }
  );
}
function Works({ v, t, onTask, busy }) {
  const items = v.works ?? [];
  const finished = v.status === "completed" && v.task_id && !v.works_unavailable;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    (v.works_unavailable || v.status === "completed" && !items.length) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dly-note", children: t(v.result_kind === "text" ? textResultMessage(v) : v.result_kind === "empty" ? "emptyResult" : v.historyOnly ? v.code || v.works_unavailable ? "historyUnavailable" : "historyMissing" : "missingWorks") }),
    v.status === "completed" && v.result_kind === "text" && v.text && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dly-text", children: v.text }),
    !items.length && !v.works_unavailable && v.status === "works" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("emptyCloud") }),
    items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dly-works", role: "list", "aria-label": t("results"), children: items.map((w) => {
      const url = page(w.url, v.base_url, w.id, "view");
      const src = v.historyOnly ? void 0 : cover(w.cover_url);
      const kind = contentLabel(t, w.display_content_type, w.type);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dly-work", role: "listitem", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          Thumbnail,
          {
            src,
            t,
            title: w.title,
            kind: w.display_content_type || w.type
          },
          src
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dly-work-copy", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { title: w.title, className: finished ? "dly-ready" : void 0, children: finished ? t(w.published ? "workReady" : "draftReady", { title: w.title }) : w.title }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
            kind,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "aria-hidden": "true", children: "\xB7" }),
            " ",
            w.published ? t("publishedCloud") : t("privateDraft")
          ] }),
          onTask && w.task_id && w.available_actions.includes("continue_task") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "dly-text-link", disabled: busy, onClick: () => onTask(w.task_id), children: [
            t("canRevise"),
            " \xB7 ",
            t("checkTask")
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dly-work-actions", children: url ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "a",
          {
            className: "dongleya-primary",
            href: url,
            target: "_blank",
            rel: "noopener noreferrer",
            title: t("sameAccount"),
            "aria-label": t("openWorkCloud") + " \xB7 " + w.title,
            children: [
              t("openShort"),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Glyph, { name: "arrow" })
            ]
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: t("linkMissing") }) })
      ] }, w.id);
    }) })
  ] });
}

// src/client/styles.ts
var cloudStyles = `
/* Let the installed detail's three cover columns fit narrow settings panes. */
@media (max-width: 480px) {
  section:has(~ * .dly-account) table :is(th, td):has(> a[href^="https://dongleya.qq.com/community/items/"] > img) {
    min-width: 0;
    padding-inline: 4px;
  }
}
.dly-turn-status,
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
.dly-turn-status, .dly-card.dly-finished {
  display: flex;
  align-items: center;
  gap: 6px 12px;
  flex-wrap: wrap;
  line-height: 1.6;
}
.dly-turn-status {
  margin: 10px 0;
  padding-inline-start: 10px;
  border-inline-start: 3px solid var(--dly-accent);
}
.dly-turn-status .dly-elapsed, .dly-card .dly-elapsed {
  color: var(--dly-sub);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dly-card.dly-finished > span { flex: 1 1 120px; }
.dly-card.dly-finished svg { color: var(--dly-good); }
.dly-card.dly-finished .dly-text-link { color: inherit; }
@media (prefers-color-scheme: dark) {
  .dly-turn-status, .dly-card {
    --dly-accent: #94adff;
    --dly-sub: var(--dsw-alias-label-secondary, #b1b6c2);
  }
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
.dly-card .dly-note {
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
  background: #435feb;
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
.dly-editor, .dly-editor label, .dly-task > div {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.dly-editor {
  gap: 12px;
}
.dly-editor :is(textarea, select) {
  font: inherit;
  color: inherit;
  background: var(--dly-soft);
  border: 1px solid var(--dly-line);
  border-radius: 9px;
  width: 100%;
  min-width: 0;
  padding: 8px;
  resize: vertical;
}
.dly-task {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 9px 4px;
}
.dly-task + .dly-task {
  border-top: 1px solid var(--dly-line);
}
.dly-task button {
  flex: none;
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
.dly-work-copy strong.dly-ready {
  display: block;
  overflow: visible;
  overflow-wrap: anywhere;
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
.dly-card fieldset {
  border: 0;
  min-width: 0;
  padding: 0;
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
.dly-connect > strong {
  text-wrap: balance;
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
@media (max-height: 690px) {
  .dly-dock:has([data-status='pending_confirmation'], [data-status='confirmation_expired'], .dly-connect, .dly-ask) {
    max-height: min(70vh, 330px);
  }
  .dly-dock .dly-card {
    padding: 7px 10px;
    gap: 4px;
  }
}
.dly-dock .dly-card[data-status='pending_confirmation'] .dly-request {
  max-height: clamp(52px, 11vh, 100px);
  padding: 6px 10px;
  overflow: auto;
}
.dly-card[data-status='pending_confirmation'] .dly-state {
  color: var(--dly-accent);
  font-weight: 600;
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
@container (max-width:360px) {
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
  content: '\u2212';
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
.dly-settings .dly-text-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.dly-update-divider {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.dly-update-hint,
.dly-update-error {
  margin: 0;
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
.dly-dock .dly-card:has(.dly-ask) > :not(.dly-ask),
.dly-ask > :not(.dly-ask-scroll) {
  flex-shrink: 0;
}
@media (max-height: 690px) {
  .dly-dock .dly-card:has(.dly-ask) {
    max-height: none;
    gap: 4px;
  }
  .dly-dock .dly-ask-scroll {
    max-height: 22vh;
  }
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

// src/client/plaza.tsx
var import_react2 = require("react");

// src/client/login.ts
var LoginRequestError = class extends Error {
  constructor(code, message, baseUrl) {
    super(message || code || "login_failed");
    this.code = code;
    this.baseUrl = baseUrl;
  }
};
var accountChanged = "dongleya:account-changed";
var loginCancelled = "dongleya:login-cancelled";
function clearVisibleResults() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(accountChanged));
}
async function requestLogin(action, site, signal, extra = {}) {
  const response = await fetch("/api/dongleya/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...extra, action, site }),
    signal
  });
  const result = await response.json().catch(() => null);
  if (result?.base_url) {
    try {
      const base = normalizeSiteUrl(result.base_url);
      result.base_url = (!site || base === site) && base === result.base_url ? base : void 0;
    } catch {
      result.base_url = void 0;
    }
  }
  if (!response.ok || !result) {
    throw new LoginRequestError(result?.code, result?.error, result?.base_url);
  }
  if (action === "cancel" && result.status === "cancelled" && typeof window !== "undefined")
    window.dispatchEvent(new Event(loginCancelled));
  if (action === "logout" || result.status === "signed_in" && (action === "start" || action === "check" && (extra.attempt_id || site)))
    clearVisibleResults();
  return result;
}
async function startSettingsLogin(site, profile, allowDetach = false) {
  if (!profile) return requestLogin("start", site, void 0, { scopes });
  if (profile.fixed || !profile.connection || scopes.every((s) => profile.scopes?.includes(s))) {
    throw new LoginRequestError("connection_changed");
  }
  return requestLogin("extend", site, void 0, {
    connection: profile.connection,
    scopes,
    ...allowDetach ? { allowDetach: true } : {}
  });
}
function safeAuthorizeUrl(payload) {
  if (!payload.authorize_url || !payload.base_url || !URL.canParse(payload.authorize_url) || !URL.canParse(payload.base_url)) {
    return void 0;
  }
  const target = new URL(payload.authorize_url);
  const base = new URL(payload.base_url);
  if (["https:", "http:"].includes(target.protocol) && !target.username && !target.password && (target.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)) && !target.hash && target.pathname === "/oauth/dsh/authorize" && !["access_token", "token", "code", "code_verifier", "refresh_token"].some((key) => target.searchParams.has(key)) && target.origin === base.origin) {
    return target.href;
  }
  return void 0;
}
function loginErrorKey(code) {
  switch (code) {
    case "reconnectDevice":
    case "deviceUnavailable":
    case "connection_changed":
    case "identity_missing":
    case "identity_changed":
    case "scope_missing":
    case "active_tasks":
      return code;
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

// src/plazaCategories.ts
var shortcuts = [
  { field: "listing", value: "featured", label: "plazaFeatured" },
  { field: "stage", value: "preschool", label: "plazaPreschool" },
  { field: "contentType", value: "picture-book", label: "plazaBooks" },
  { field: "contentType", value: "interactive-simulation", label: "plazaLessons" },
  { field: "contentType", value: "three-d-demo", label: "plazaDemo" },
  { field: "contentType", value: "knowledge-game", label: "plazaGames" },
  { field: "section", value: "lab", label: "plazaLab" },
  { field: "contentType", value: "animation", label: "plazaAnimation" },
  { field: "section", value: "practice", label: "plazaPractice" },
  { field: "topic", value: "chinese", label: "plazaChinese" },
  { field: "topic", value: "mathematics", label: "plazaMath" },
  { field: "topic", value: "foreign-language", label: "plazaLanguages" },
  { field: "topic", value: "science-introduction", label: "plazaScience" },
  { field: "topic", value: "physics", label: "plazaPhysics" },
  { field: "topic", value: "chemistry", label: "plazaChemistry" },
  { field: "topic", value: "biology", label: "plazaBiology" },
  { field: "section", value: "tech", label: "plazaTech" }
];
function shortcutFor(field, value) {
  return shortcuts.find((item) => item.field === field && item.value === value);
}

// src/client/plazaFeed.ts
function appendPage(previous, page2) {
  const seen = new Set(previous.map((row) => row.id));
  return {
    items: previous.concat(page2.items.filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    })),
    next: page2.next
  };
}
async function request(path, signal, body) {
  const response = await fetch("/api/dongleya/" + path, {
    signal,
    cache: "no-store",
    ...body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error("plazaLimited");
    if (response.status === 400 && path.startsWith("plaza/items?")) {
      const error = await response.json().catch(() => null);
      if (error?.code === "unknown_section") throw new Error("unknown_section");
    }
    if (body && [401, 403, 409].includes(response.status)) throw new Error("plazaConnectHint");
    throw new Error("plazaError");
  }
  return response.json();
}
async function discover(filters, signal, cursor) {
  const { keyword, category, order } = filters;
  const query = new URLSearchParams({ order: keyword || category ? "latest" : order });
  if (keyword) query.set("keyword", keyword);
  if (category) query.set(category.field, category.value);
  if (cursor) query.set("cursor", cursor);
  const data = await request("plaza/items?" + query, signal);
  return { items: data.items, next: data.hasMore ? data.nextCursor : void 0 };
}
async function library(account, signal, cursor) {
  const data = await request("works", signal, {
    surface: "plaza",
    site: account.base_url,
    fixed: account.fixed,
    connection: account.connection,
    limit: 18,
    cursor
  });
  return { items: data.works, next: data.next_cursor };
}

// src/client/plaza.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function CoverPlaceholder() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "svg",
    {
      "aria-hidden": "true",
      width: 48,
      height: 48,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M9 11a5 5 0 1 1 9-4l4 1.5-4 2a6 6 0 0 1-1.5 2A5 5 0 0 1 19 17c0 3-3.6 4-8 4-6 0-9-4-9-10 2.2 1.4 4.7 1.4 7 0Z" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M7 15c1 2 4 2.5 6 1" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "14.5", cy: "7", r: "1", fill: "currentColor", stroke: "none" })
      ]
    }
  );
}
var external = { target: "_blank", rel: "noopener noreferrer" };
function CardHeader({ src, badge, title }) {
  const [failed, fail] = (0, import_react2.useState)();
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-plaza-cover", children: src && failed !== src ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("img", { loading: "lazy", referrerPolicy: "no-referrer", src, alt: "", onError: () => fail(src) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CoverPlaceholder, {}) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-card-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "dly-card-badge", children: badge }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { title, children: title })
    ] })
  ] });
}
function Popularity({ item, t }) {
  const stats = [
    [item.viewCount, t("plazaViews"), "M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z"],
    [item.likeCount, t("plazaLikes"), "M12 21 4 13C-2 7 6 0 12 6 18 0 26 7 20 13Z"],
    [item.eggReceived, t("plazaEggs"), "M12 2C7 2 4 11 4 14a8 8 0 0 0 16 0C20 11 17 2 12 2Z"]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_jsx_runtime2.Fragment, { children: stats.map(([n, label2, path]) => n ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { title: label2 + " " + n, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { "aria-label": label2, width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: path }) }),
    n < 1e3 ? n : Math.round(n / 100) / 10 + "k"
  ] }, label2) : null) });
}
function Card({ item, t }) {
  const official = item.source === "preset";
  const badge = official ? t("plazaOfficial") : contentLabel(t, item.contentType);
  const category = contentLabel(t, item.category);
  const topic = item.tags[0] || (category === t("kind-other") ? item.category : category);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { href: item.playUrl, ...external, className: "dly-card-link", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardHeader, { src: item.coverUrl, badge, title: item.title }) }),
    item.description && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: item.description }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-byline", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { title: item.authorName, children: item.authorName || (official ? t("plazaBrand") : t("plazaUnknown")) }),
      topic && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: topic }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Popularity, { item, t })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-card-actions", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("a", { className: "dly-primary", ...external, href: item.playUrl, children: [
      t("plazaPlay"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "arrow" })
    ] }) })
  ] });
}
function PrivateCard({ work, t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("article", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CardHeader, { src: work.cover_url, badge: contentLabel(t, work.display_content_type, work.type), title: work.title }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-byline", children: t(work.published ? "publishedCloud" : "plazaPrivate") }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-card-actions", children: work.url && work.available_actions.includes("preview") ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("a", { ...external, className: "dly-primary", href: work.url, children: [
      t("plazaPreview"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "arrow" })
    ] }) : t("plazaNoLink") })
  ] });
}
function Feed({ load, t, render, empty, onDenied, onLoaded, onSectionMissing }) {
  const [page2, show] = (0, import_react2.useState)({ items: [] });
  const [error, fail] = (0, import_react2.useState)();
  const [busy, loading] = (0, import_react2.useState)(true);
  const active = (0, import_react2.useRef)();
  async function more() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    loading(true);
    fail(void 0);
    try {
      const next = await load(controller.signal, page2.next);
      if (!controller.signal.aborted) {
        show((previous) => appendPage(previous.items, next));
        onLoaded?.();
      }
    } catch (reason) {
      if (!controller.signal.aborted) {
        const code = reason instanceof Error ? reason.message : "";
        if (code === "plazaConnectHint" && onDenied) {
          show({ items: [] });
          onDenied();
        } else if (code === "unknown_section" && onSectionMissing) {
          onSectionMissing();
        } else fail(code === "plazaLimited" ? code : "plazaError");
      }
    } finally {
      if (active.current === controller) {
        active.current = void 0;
        loading(false);
      }
    }
  }
  (0, import_react2.useEffect)(() => {
    void more();
    return () => {
      active.current?.abort();
      active.current = void 0;
    };
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-grid", children: page2.items.map(render) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-feed-end", role: "status", children: [
      busy ? t("plazaLoading") : error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        t(error),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { onClick: more, children: t("plazaRetry") })
      ] }) : !page2.items.length && empty,
      page2.next && !error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { disabled: busy, onClick: more, children: t("plazaLoadMore") })
    ] })
  ] });
}
var extraSections = /* @__PURE__ */ new Set(["machines", "make", "room", "rank", "collab"]);
function dynamicSection(category) {
  return category?.field === "section" && !shortcutFor("section", category.value) ? category.value : void 0;
}
var initial = { keyword: "", order: "recommended" };
function PlazaPanel({ ctx, t, memory, site, language }) {
  const [filters, select] = (0, import_react2.useState)(memory.site === site ? memory.filters : initial);
  const [mine, tab] = (0, import_react2.useState)(memory.site === site && !!memory.mine);
  const [text, type] = (0, import_react2.useState)(filters.keyword);
  const [directory, setDirectory] = (0, import_react2.useState)();
  const [directoryStatus, setDirectoryStatus] = (0, import_react2.useState)("loading");
  const [directoryRetry, retryDirectory] = (0, import_react2.useState)(0);
  const [expanded, expand] = (0, import_react2.useState)(false);
  const [account, profile] = (0, import_react2.useState)();
  const [accountCheck, checkAccount] = (0, import_react2.useState)(0);
  const rejectedConnection = (0, import_react2.useRef)();
  const [revision, reload] = (0, import_react2.useState)(0);
  const pane = (0, import_react2.useRef)(null);
  const signedIn = account?.status === "signed_in";
  const settings = ctx.get?.("pluginNavigation");
  const chinese = language ? /^zh(?:-|$)/i.test(language) : t("plazaBrand") === dictionaries.zh.plazaBrand;
  const accountLabel = signedIn ? account?.account || t("accountSignedIn") : t("plazaConnect");
  const open = () => settings?.openBundle("dsh-dongleya");
  const connect = /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    t("plazaConnectHint"),
    settings && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { onClick: open, children: t("plazaSettings") })
  ] });
  (0, import_react2.useEffect)(() => {
    memory.filters = filters;
    memory.mine = mine;
    memory.site = site;
  }, [filters, mine, site]);
  function refreshAccount(rejected) {
    rejectedConnection.current = rejected;
    profile(void 0);
    checkAccount((n) => n + 1);
  }
  function accessDenied() {
    if (rejectedConnection.current) profile({ status: "login_required" });
    else refreshAccount(account?.connection);
  }
  (0, import_react2.useEffect)(() => {
    const reset = () => {
      refreshAccount();
      setDirectory(void 0);
      reload((n) => n + 1);
    };
    const recheck = () => refreshAccount();
    window.addEventListener(accountChanged, reset);
    window.addEventListener(loginCancelled, recheck);
    return () => {
      window.removeEventListener(accountChanged, reset);
      window.removeEventListener(loginCancelled, recheck);
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setDirectoryStatus("loading");
    void request("plaza/channels", signal).then((value) => {
      if (signal.aborted) return;
      if (value.stale) {
        setDirectory((current) => current ?? value);
        setDirectoryStatus("error");
        return;
      }
      setDirectory(value);
      setDirectoryStatus("ready");
      select((current) => {
        const section = dynamicSection(current.category);
        return section && !value.channels.some((c) => c.id === section) ? { ...current, category: void 0 } : current;
      });
    }).catch(() => {
      if (!signal.aborted) setDirectoryStatus("error");
    });
    return () => controller.abort();
  }, [revision, directoryRetry]);
  (0, import_react2.useEffect)(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const rejected = rejectedConnection.current;
    void request("account", signal, { action: "overview" }).then((value) => {
      if (signal.aborted) return;
      profile(rejected && value.connection === rejected ? { status: "login_required" } : value);
    }).catch((reason) => {
      if (!signal.aborted) profile({ status: reason instanceof Error && reason.message === "plazaConnectHint" ? "login_required" : "unavailable" });
    });
    return () => controller.abort();
  }, [accountCheck]);
  (0, import_react2.useEffect)(() => {
    if (pane.current) pane.current.scrollTop = 0;
  }, [filters.category]);
  function sectionMissing() {
    select((current) => current.category === filters.category ? { ...current, category: void 0 } : current);
    setDirectory((current) => current && { ...current, channels: current.channels.filter((c) => c.id !== filters.category?.value) });
  }
  function filter(patch) {
    const next = { ...filters, ...patch };
    select(next);
    type(next.keyword);
    if (pane.current) pane.current.scrollTop = 0;
  }
  const { category } = filters;
  const active = category && shortcutFor(category.field, category.value);
  const channels = directory?.channels.filter((c) => !shortcutFor("section", c.id)) ?? [];
  const selected = channels.find((c) => c.id === dynamicSection(category));
  const channelName = (channel) => chinese ? channel.zh : channel.en;
  const groups = [
    { label: "plazaCollections", entries: channels.filter((c) => !extraSections.has(c.id)) },
    { label: "plazaMore", entries: channels.filter((c) => extraSections.has(c.id)) }
  ];
  function choose(next) {
    expand(false);
    filter({ category: next && next.field === category?.field && next.value === category.value ? void 0 : next });
  }
  const showOrder = !filters.keyword && !category;
  const empty = filters.keyword ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    t("plazaNoMatches"),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { onClick: () => filter({ keyword: "" }), children: t("plazaClear") })
  ] }) : t(category ? "plazaEmptyChannel" : "plazaEmpty");
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "dly-plaza", "aria-label": t("plazaTitle"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-plaza-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("h1", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Mark, {}),
        t("plazaTitle")
      ] }),
      directory && directory.baseUrl !== DONGLEYA_SITES.production && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("small", { children: directory.siteHost }),
      !mine && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("form", { role: "search", onSubmit: (e) => {
        e.preventDefault();
        filter({ keyword: text.trim() });
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            "aria-label": t("plazaSearch"),
            maxLength: 100,
            value: text,
            placeholder: t("plazaPlaceholder"),
            onChange: (e) => type(e.currentTarget.value)
          }
        ),
        (text || filters.keyword) && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            title: t("plazaClear"),
            "aria-label": t("plazaClear"),
            onClick: () => filter({ keyword: "" }),
            children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "close" })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "submit", title: t("plazaSearch"), "aria-label": t("plazaSearch"), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { "aria-hidden": "true", width: "17", height: "17", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("circle", { cx: "10", cy: "10", r: "7" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "m16 16 5 5" })
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-plaza-tools", children: [
        directory && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("a", { ...external, href: directory.homeUrl, children: [
          t("plazaHome"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "arrow" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { title: t("plazaRefresh"), "aria-label": t("plazaRefresh"), onClick: () => {
          refreshAccount();
          reload((n) => n + 1);
        }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "refresh" }) }),
        settings && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "dly-plaza-account", onClick: open, title: accountLabel, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: accountLabel }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-plaza-tabs", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { "aria-pressed": !mine, onClick: () => tab(false), children: t("plazaDiscover") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { "aria-pressed": mine, onClick: () => tab(true), children: t("plazaLibrary") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-plaza-body", hidden: mine, ref: pane, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-filters", "aria-label": t("plazaChannels"), role: "group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-shortcuts", "data-language": chinese ? "zh" : "en", children: [
          shortcuts.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              "aria-pressed": item === active,
              onClick: () => choose(item),
              children: t(item.label)
            },
            item.label
          )),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { "aria-expanded": expanded, onClick: () => expand(!expanded), children: [
            t(expanded ? "plazaCollapse" : "plazaCategories"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "down" })
          ] })
        ] }),
        expanded && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-extra", children: [
          groups.map((group) => group.entries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { role: "group", "aria-label": t(group.label), children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: t(group.label) }),
            group.entries.map((c) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              "button",
              {
                "aria-pressed": c === selected,
                onClick: () => choose({ field: "section", value: c.id }),
                children: channelName(c)
              },
              c.id
            ))
          ] }, group.label)),
          directoryStatus === "loading" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { role: "status", children: t("plazaLoadingCategories") }),
          directoryStatus === "error" && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { role: "status", children: [
            t(directory ? "plazaStaleCategories" : "plazaError"),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { onClick: () => retryDirectory((n) => n + 1), children: t("plazaRetry") })
          ] })
        ] }),
        category && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-selection", children: [
          active ? t(active.label) : selected ? channelName(selected) : t("plazaChannels"),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { onClick: () => choose(), children: [
            t("plazaViewAll"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Glyph, { name: "close" })
          ] })
        ] }),
        showOrder && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-sort", children: ["recommended", "latest"].map((order) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            "aria-pressed": filters.order === order,
            onClick: () => filter({ order }),
            children: t(order === "latest" ? "plazaLatest" : "plazaRecommended")
          },
          order
        )) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        Feed,
        {
          load: (signal, cursor) => discover(filters, signal, cursor),
          onSectionMissing: dynamicSection(category) ? sectionMissing : void 0,
          t,
          empty,
          render: (item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Card, { item, t }, item.id)
        },
        JSON.stringify([revision, filters])
      )
    ] }),
    mine && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-plaza-body", children: account?.status === "unavailable" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dly-feed-end", role: "status", children: [
      t("plazaError"),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { onClick: () => refreshAccount(), children: t("plazaRetry") })
    ] }) : !account || !signedIn || !account.connection || !account.scopes?.includes("works:read") ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-feed-end", role: "status", children: !account ? t("accountChecking") : connect }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      Feed,
      {
        load: (signal, cursor) => library(account, signal, cursor),
        t,
        onDenied: accessDenied,
        onLoaded: () => {
          rejectedConnection.current = void 0;
        },
        empty: t("plazaEmpty"),
        render: (work) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PrivateCard, { work, t }, work.id)
      },
      account.connection
    ) })
  ] });
}
function registerPlaza(ctx, t, settings) {
  const id2 = "dsh-dongleya";
  const memory = { filters: initial };
  const subscribe2 = (listener) => settings.subscribe(listener);
  const currentSite = () => {
    const state = settings.getSnapshot();
    return state.status === "loading" ? void 0 : state.value?.site ?? "production";
  };
  const subscribeLanguage = (listener) => ctx.locale.subscribe?.(listener) ?? (() => {
  });
  const currentLanguage = () => ctx.locale.getSnapshot?.()?.active;
  function Main(props) {
    const site = (0, import_react2.useSyncExternalStore)(subscribe2, currentSite);
    const language = (0, import_react2.useSyncExternalStore)(subscribeLanguage, currentLanguage);
    const translate = props.t ?? t;
    if (!site) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-plaza", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "dly-feed-end", role: "status", children: translate("plazaLoading") }) });
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PlazaPanel, { ctx, t: translate, site, language, memory }, site);
  }
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: id2, locale: localeNamespace }, Main));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: id2,
    order: 6,
    label: () => t("plazaBrand"),
    locale: localeNamespace
  }, SidebarMark));
}

// src/client/plazaStyles.ts
var plazaStyles = `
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

// src/client/creation.tsx
var import_react3 = require("react");

// src/client/history.ts
function cloudResult(message, expected) {
  if (!object(message) || message.isError || !Array.isArray(message.content)) return;
  const marker = "\n[dongleya-card]";
  for (const part of message.content) {
    if (!object(part) || part.type !== "text" || typeof part.text !== "string") continue;
    const at = part.text.lastIndexOf(marker);
    if (at < 0) continue;
    try {
      const v = JSON.parse(part.text.slice(at + marker.length));
      if (v?.kind === "cloud" && v.schemaVersion === 2 && typeof v.task_ref === "string" && v.task_ref && typeof v.tool === "string" && Object.hasOwn(toolScopes, v.tool) && (!expected || v.tool === expected) && normalizeSiteUrl(v.base_url) === v.base_url)
        return v;
    } catch {
      return;
    }
  }
}
function receiptFor(v) {
  if (v.tool !== "wait_task" || v.status !== "completed" || !v.task_id || !v.round_id || !v.works?.length)
    return;
  try {
    return {
      task_ref: v.task_ref,
      task_id: v.task_id,
      round_id: v.round_id,
      base_url: v.base_url,
      works: works(v.works, v.base_url),
      web_url: page(v.web_url, v.base_url, v.task_id, "chat")
    };
  } catch {
    return;
  }
}
function withReceipt(current, saved) {
  if (!current.historyOnly || current.fixed || current.status !== "completed" || current.result_kind !== void 0 || current.works !== void 0 || current.works_unavailable || current.code || !saved || current.base_url !== saved.base_url || current.task_ref !== saved.task_ref || current.task_id !== saved.task_id || current.round_id !== saved.round_id)
    return current;
  return { ...current, works: saved.works, web_url: current.web_url ?? saved.web_url };
}
function answerSlot(group, origin, ref, questionRound, tail) {
  const key = JSON.stringify([group, origin.round, origin.ref]);
  if (questionRound === origin.round) return { key, priority: ref === origin.ref ? 5 : 4 };
  if (ref === origin.ref) return { key, priority: 3 };
  return { key, priority: questionRound ? 0 : tail ? 2 : 1 };
}
function displaySlots(session, v) {
  const task = v.task_id && [session, v.base_url, v.task_id];
  const completed = task && v.round_id && v.status === "completed" && !v.code;
  return {
    card: completed ? JSON.stringify(["result", ...task, v.round_id]) : v.task_ref,
    answers: task && v.answerHistory?.length ? JSON.stringify(["answers", ...task]) : void 0
  };
}
var wakeups = /* @__PURE__ */ new Map();
function scheduleView(session, ref, read) {
  const key = JSON.stringify([session, ref]);
  let group = wakeups.get(key);
  if (!group) {
    const readers = /* @__PURE__ */ new Set();
    const timer = setTimeout(() => {
      wakeups.delete(key);
      for (const reader of readers) reader();
    }, 1800);
    group = { timer, readers };
    wakeups.set(key, group);
  }
  group.readers.add(read);
  return () => {
    group.readers.delete(read);
    if (!group.readers.size && wakeups.get(key) === group) {
      clearTimeout(group.timer);
      wakeups.delete(key);
    }
  };
}
function activeWaits(calls = []) {
  const ids = /* @__PURE__ */ new Set();
  function visit(call) {
    if (call.phase !== "start") return;
    if (call.name === "dongleya_wait_task" && call.callId) ids.add(call.callId);
    call.subCalls?.forEach(visit);
  }
  calls.forEach(visit);
  return [...ids];
}

// src/client/creation.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var pending = /* @__PURE__ */ new Map();
async function post(path, params) {
  const body = JSON.stringify(params);
  if (path === "creation/view" && pending.has(body)) return pending.get(body);
  const request2 = fetch("/api/dongleya/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store"
  }).then(async (response) => {
    if (!response.ok) throw new Error("unavailable");
    return response.json();
  });
  if (path === "creation/view") pending.set(body, request2);
  try {
    return await request2;
  } finally {
    if (pending.get(body) === request2) pending.delete(body);
  }
}
function label(t, code) {
  return Object.hasOwn(dictionaries.zh, code) ? t(code) : t("statusUnknown");
}
function Link({
  url,
  children,
  className = "dongleya-secondary"
}) {
  return url ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("a", { className, href: url, target: "_blank", rel: "noopener noreferrer", children }) : null;
}
function QuestionForm({
  qs,
  children,
  t,
  send,
  busy
}) {
  const [draft, set] = (0, import_react3.useState)(() => qs.map(() => ({ ids: [], text: /* @__PURE__ */ new Map() })));
  const [bad, error] = (0, import_react3.useState)(-1);
  const [index, go] = (0, import_react3.useState)(0);
  const [folded, fold] = (0, import_react3.useState)(false);
  const costId = (0, import_react3.useId)();
  const lastQuestion = index === qs.length - 1;
  function move(i) {
    error(-1);
    go(i);
  }
  function submit(e) {
    e.preventDefault();
    const fields = e.currentTarget.querySelectorAll("fieldset");
    const raw = qs.map((q, i) => answerFor(q, draft[i]));
    for (let i = 0; i <= index; i++) {
      try {
        answers([qs[i]], [raw[i]]);
      } catch {
        error(i);
        go(i);
        requestAnimationFrame(() => (fields[i]?.querySelector("textarea") ?? fields[i])?.focus());
        return;
      }
    }
    error(-1);
    if (index < qs.length - 1) move(index + 1);
    else send(answers(qs, raw));
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("form", { className: "dly-ask", onSubmit: submit, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-ask-scroll", hidden: folded, children: [
      children,
      qs.map((q, i) => {
        const d = draft[i];
        const option = selection(q, d);
        const input = option?.input;
        const key = option?.id ?? "";
        const edit = (next) => {
          if (bad === i) error(-1);
          set((old) => old.map((v, index2) => i === index2 ? next : v));
        };
        const heading = questionHeading(q.header, i, qs.length);
        const textField = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "dly-note-input", children: [
          input?.label ?? t(input || d.ids.length ? "extraText" : "writeAnswer"),
          input?.required && " *",
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "textarea",
            {
              rows: 2,
              maxLength: input?.max_length ?? 2e3,
              placeholder: input?.placeholder,
              "aria-required": input?.required,
              "aria-invalid": bad === i,
              value: d.text.get(key) ?? "",
              onChange: (e) => edit({ ...d, text: new Map(d.text).set(key, e.target.value) })
            }
          )
        ] });
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("fieldset", { hidden: index !== i, disabled: busy || index !== i, tabIndex: -1, children: [
          heading && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("legend", { children: heading }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: q.question }),
          q.options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "dly-option", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "input",
                {
                  type: q.multi_select ? "checkbox" : "radio",
                  name: q.id,
                  checked: d.ids.includes(o.id),
                  disabled: q.multi_select && !d.ids.includes(o.id) && (d.ids.length >= 4 || Boolean(option && o.input)),
                  onChange: (e) => edit({
                    ...d,
                    ids: !q.multi_select ? [o.id] : e.target.checked ? [...d.ids, o.id] : d.ids.filter((id2) => id2 !== o.id)
                  })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                o.label,
                o.description && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: o.description })
              ] })
            ] }),
            option === o && textField
          ] }, o.id)),
          !option && q.options.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              className: "dly-text-link",
              "aria-expanded": !!d.expanded,
              onClick: () => edit({ ...d, expanded: !d.expanded }),
              children: t(d.expanded ? "hideNote" : d.ids.length ? "addNote" : "writeAnswer")
            }
          ),
          !option && (d.expanded || !q.options.length) && textField,
          bad === i && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "alert", children: t(answerError(q, d)) })
        ] }, q.id);
      })
    ] }, index),
    !folded && lastQuestion && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-cost dly-answer-cost", id: costId, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "info" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: t("answerCost") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row dly-question-nav", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "button",
        {
          type: "button",
          className: "dly-text-link dly-fold",
          "aria-expanded": !folded,
          onClick: () => fold(!folded),
          children: [
            t(folded ? "showQuestions" : "foldQuestions"),
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "down" })
          ]
        }
      ),
      !folded && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        index > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "button",
            disabled: busy,
            className: "dongleya-secondary",
            onClick: () => move(index - 1),
            children: t("previousQuestion")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "button",
          {
            type: "submit",
            disabled: busy,
            className: "dongleya-primary",
            "aria-describedby": lastQuestion ? costId : void 0,
            children: t(lastQuestion ? "submitAnswer" : "nextQuestion")
          }
        )
      ] })
    ] })
  ] });
}
function Connect({
  v,
  session,
  t,
  refresh
}) {
  const [detach, allow] = (0, import_react3.useState)(false);
  const [notice, show] = (0, import_react3.useState)();
  const attempt = v.loginAttempt;
  const [authorize, setAuthorize] = (0, import_react3.useState)();
  const [sending, lock] = (0, import_react3.useState)(false);
  const [consumed, consume] = (0, import_react3.useState)();
  const acting = (0, import_react3.useRef)(false);
  const busy = sending || consumed === v.revision || !!v.busy;
  (0, import_react3.useEffect)(() => {
    show(void 0);
  }, [attempt, v.loginIssue]);
  async function login(cancel = false) {
    if (busy || acting.current) return;
    acting.current = true;
    lock(true);
    let tab = null;
    try {
      if (cancel && attempt) {
        await requestLogin("cancel", v.base_url, void 0, { attempt_id: attempt });
        consume(v.revision);
      } else if (!attempt) {
        if (!("dshDesktop" in window)) tab = window.open("about:blank", "_blank");
        if (tab) tab.opener = null;
        const start = await requestLogin("start", v.base_url, void 0, {
          session,
          ref: v.task_ref,
          nonce: v.buttons?.authorize,
          revision: v.revision,
          scopes,
          allowDetach: detach
        });
        const href = safeAuthorizeUrl(start);
        if (!href || !start.attempt_id) throw new Error();
        consume(v.revision);
        setAuthorize(href);
        if (tab) tab.location.replace(href);
        else window.open(href, "_blank", "noopener,noreferrer");
        tab = null;
        show(void 0);
      }
      refresh();
    } catch (e) {
      tab?.close();
      show(e instanceof LoginRequestError ? loginErrorKey(e.code) : "loginFailed");
      refresh();
    } finally {
      acting.current = false;
      lock(false);
    }
  }
  if (v.fixed) return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("fixedCloud") });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-connect", children: [
    v.required && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: t("scopeRequired", { permission: t(v.required) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t(v.required?.startsWith("creation:") ? "chooseCreationAccess" : "chooseAccess") }),
    v.status === "scope_required" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("rotateCloud") }),
    notice === "active_tasks" && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { type: "checkbox", checked: detach, onChange: (e) => allow(e.target.checked) }),
      t("detachCloud")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dongleya-primary", disabled: busy, onClick: () => void login(), children: t(attempt ? "loginCheckStatus" : v.status === "scope_required" ? "addAccess" : "accountConnect") }),
      attempt && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-secondary",
          disabled: busy,
          onClick: () => void login(true),
          children: t("cancelAuthorization")
        }
      )
    ] }),
    attempt && authorize && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { url: authorize, className: "dly-text-link", children: t("goAuthorize") }),
    attempt && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "status", children: t("loginPendingNotice") }),
    notice && !v.loginIssue && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "status", children: t(notice) }),
    v.loginIssue && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "alert", children: t(loginErrorKey(v.loginIssue)) })
  ] });
}
var buttons = {
  confirmCreate: "startCloud",
  edit: "editBrief",
  restore: "restoreBrief",
  dismiss: "cancelCloud",
  stop: "stopCloud",
  cancelWait: "pauseCloud",
  dismissNotice: "dismissNotice",
  verifyLogin: "verifyLogin",
  retrySame: "retryCloud",
  resume: "resumeCloud",
  refresh: "refreshCloud"
};
var dockRefs = /* @__PURE__ */ new Map();
function useDockRef(session, ref) {
  const id2 = (0, import_react3.useId)();
  (0, import_react3.useEffect)(() => {
    if (!ref) return;
    dockRefs.set(id2, { session, ref });
    notify();
    return () => {
      dockRefs.delete(id2);
      notify();
    };
  }, [session, id2, ref]);
}
var mounts = /* @__PURE__ */ new Map();
var watchers = /* @__PURE__ */ new Set();
function notify() {
  watchers.forEach((f) => f());
}
function subscribe(f) {
  watchers.add(f);
  return () => {
    watchers.delete(f);
  };
}
function useOwner(ref, priority) {
  const id2 = (0, import_react3.useId)();
  (0, import_react3.useEffect)(() => {
    if (!ref) return;
    const group = mounts.get(ref) ?? /* @__PURE__ */ new Map();
    group.set(id2, priority);
    mounts.set(ref, group);
    notify();
    return () => {
      group.delete(id2);
      if (!group.size) mounts.delete(ref);
      notify();
    };
  }, [ref, priority, id2]);
  return (0, import_react3.useSyncExternalStore)(subscribe, () => {
    const group = ref && mounts.get(ref);
    if (!group) return false;
    return [...group.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] === id2;
  });
}
var auditKeys = /* @__PURE__ */ new WeakMap();
var auditSequence = 0;
function auditKey(message, call) {
  if (call) return call;
  if (!auditKeys.has(message)) auditKeys.set(message, "audit-" + ++auditSequence);
  return auditKeys.get(message);
}
function DraftSettings({ id: id2, session, open, t, tail }) {
  const key = JSON.stringify(["local", session, id2]);
  const owned = useOwner(key, tail ? 2 : 1);
  if (!owned) return null;
  const button = /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dongleya-secondary", onClick: open, children: t("draftSettings") });
  return tail ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-card", children: button }) : button;
}
function Panel({ refId, session, t, saved, settings }) {
  const [refs, change] = (0, import_react3.useState)();
  const [query, search] = (0, import_react3.useState)("");
  const [failed, fail] = (0, import_react3.useState)(false);
  const [busy, lock] = (0, import_react3.useState)(false);
  const [attempt, retry] = (0, import_react3.useState)(0);
  (0, import_react3.useEffect)(() => {
    function clear() {
      change(void 0);
      search("");
      retry((n) => n + 1);
    }
    window.addEventListener(accountChanged, clear);
    return () => window.removeEventListener(accountChanged, clear);
  }, []);
  (0, import_react3.useEffect)(() => {
    let live = true;
    post("creation/view", { ref: refId, session }).then((v) => {
      if (!live) return;
      change(panelStart(v));
      search(v.query ?? "");
    }).catch(() => {
      if (live) fail(true);
    });
    return () => {
      live = false;
    };
  }, [session, refId, attempt]);
  if (!refs)
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-empty", children: failed ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        className: "dongleya-secondary",
        onClick: () => {
          fail(false);
          retry((n) => n + 1);
        },
        children: t("refreshCloud")
      }
    ) : t("working") });
  const state = refs;
  const library2 = state.tab === "library";
  async function load(cursor) {
    if (busy) return;
    lock(true);
    fail(false);
    try {
      const next = await post("works", {
        session,
        ref: state.library ?? refId,
        query: query.trim() || void 0,
        cursor
      });
      change((old) => old && showLibrary(old, next.task_ref));
    } catch {
      fail(true);
    } finally {
      lock(false);
    }
  }
  const props = { settings, session, t, panel: true, saved };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "dly-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-tabs", role: "group", "aria-label": t("panelTitle"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { "aria-pressed": !library2, onClick: () => change({ ...state, tab: "task" }), children: t("myTasks") }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          "aria-pressed": library2,
          onClick: () => {
            change({ ...state, tab: "library" });
            if (!state.library && !busy) void load();
          },
          children: t("openWorks")
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { hidden: library2, children: state.task ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card2, { ...props, inactive: library2, refId: state.task }, state.task) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dly-empty", children: t("noTasks") }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { hidden: !library2, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "form",
        {
          className: "dly-search",
          onSubmit: (e) => {
            e.preventDefault();
            void load();
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                type: "search",
                maxLength: 100,
                value: query,
                disabled: busy,
                "aria-label": t("searchCloud"),
                placeholder: t("searchCloud"),
                onChange: (e) => search(e.target.value)
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { className: "dongleya-secondary", disabled: busy, children: t("searchAction") })
          ]
        }
      ),
      failed && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "alert", children: t("worksFailed") }),
      busy && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dly-empty", role: "status", children: t("checking") }),
      state.library && !busy && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Card2,
        {
          ...props,
          refId: state.library,
          inactive: !library2,
          query,
          nextPage: load,
          openInPanel: (task) => change((old) => old && { ...old, task, tab: "task" })
        },
        state.library
      )
    ] })
  ] });
}
function DockMenu({ label: label2, children }) {
  const [expanded, setExpanded] = (0, import_react3.useState)(false);
  const id2 = (0, import_react3.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        className: "dly-text-link dly-dock-toggle",
        "aria-controls": id2,
        "aria-expanded": expanded,
        onClick: () => setExpanded(!expanded),
        children: [
          label2,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "down" })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { id: id2, className: "dly-dock-details", hidden: !expanded, children })
  ] });
}
function AnswerSummary({
  slot,
  rows,
  title
}) {
  const owned = useOwner(slot.priority ? slot.key : void 0, slot.priority);
  if (!owned) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "dly-card dly-answered", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("strong", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "check" }),
      title
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dl", { children: rows.map((row, j) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: row.title }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: row.values.join(" \xB7 ") })
    ] }, j)) })
  ] });
}
function Countdown({ until, t, editing }) {
  const [, tick] = (0, import_react3.useState)(0);
  (0, import_react3.useEffect)(() => {
    const timer = setInterval(() => tick((n) => n + 1), 1e3);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((until - performance.now()) / 1e3));
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { role: "timer", children: t("confirmTime", { seconds }) }),
    editing && seconds <= 20 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { role: "status", children: t("confirmSoon") })
  ] });
}
function BriefEditor({
  v,
  t,
  busy,
  draft,
  change,
  save,
  cancel
}) {
  const { prompt, mode } = draft;
  const unsupported = !!mode && !v.modes?.includes(mode);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-editor", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      t("briefLabel"),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "textarea",
        {
          value: prompt,
          maxLength: 2e4,
          rows: 5,
          disabled: busy,
          onChange: (e) => change({ ...draft, prompt: e.target.value })
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
      t("modeLabel"),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("select", { value: mode, disabled: busy, onChange: (e) => change({ ...draft, mode: e.target.value }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: "", children: t("autoMode") }),
        unsupported && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: mode, disabled: true, children: contentLabel(t, mode) }),
        v.modes?.map((m) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: m, children: contentLabel(t, m) }, m))
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-primary",
          disabled: busy || !prompt.trim() || unsupported,
          onClick: () => save({ prompt, content_mode: mode || void 0 }),
          children: t("saveBrief")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dongleya-secondary", disabled: busy, onClick: cancel, children: t("cancelEdit") })
    ] })
  ] });
}
var confirmingCards = /* @__PURE__ */ new Set();
var refreshers = /* @__PURE__ */ new Set();
function completedRound(v) {
  if (v?.status === "completed" && v.task_id && v.round_id)
    return JSON.stringify([v.base_url, v.task_id, v.round_id]);
}
function Card2({
  settings,
  session,
  call,
  refId,
  t,
  open,
  panel,
  inactive,
  query,
  nextPage,
  openInPanel,
  tail,
  wasQuestion,
  questionRound,
  phase,
  resultRevision,
  saved,
  dock
}) {
  const [live, set] = (0, import_react3.useState)();
  const [sending, lock] = (0, import_react3.useState)(false);
  const [consumed, remember] = (0, import_react3.useState)();
  const confirmKey = JSON.stringify([session, live?.task_ref, live?.revision]);
  const confirming = (0, import_react3.useSyncExternalStore)(subscribe, () => confirmingCards.has(confirmKey));
  const busy = sending || !!(consumed && consumed.ref === live?.task_ref && consumed.revision === live.revision);
  const [error, show] = (0, import_react3.useState)();
  const [tick, rerender] = (0, import_react3.useState)(0);
  const [selected, select] = (0, import_react3.useState)();
  const focus = selected ?? refId;
  const loginAttempt = (0, import_react3.useRef)(void 0);
  const generation = (0, import_react3.useRef)(0);
  const [editor, edit] = (0, import_react3.useState)();
  const [parent, back] = (0, import_react3.useState)();
  const [verified, verify] = (0, import_react3.useState)();
  const acting = (0, import_react3.useRef)(false);
  const ref = live?.task_ref;
  (0, import_react3.useEffect)(() => {
    function clear() {
      pending.clear();
      generation.current++;
      loginAttempt.current = void 0;
      set(void 0);
      edit(void 0);
      select(void 0);
      back(void 0);
      verify(void 0);
      remember(void 0);
      rerender((n) => n + 1);
    }
    window.addEventListener(accountChanged, clear);
    return () => window.removeEventListener(accountChanged, clear);
  }, []);
  const round = completedRound(live);
  (0, import_react3.useEffect)(() => {
    const wake = (owner, id2, changedRound) => {
      if (owner === session && id2 === ref || changedRound && changedRound === round) rerender((n) => n + 1);
    };
    refreshers.add(wake);
    return () => {
      refreshers.delete(wake);
    };
  }, [session, ref, round]);
  const refresh = (changedRound) => {
    if (ref) {
      pending.delete(JSON.stringify({ session, ref }));
      if (call) pending.delete(JSON.stringify({ session, call }));
      refreshers.forEach((wake) => wake(session, ref, changedRound));
    } else rerender((n) => n + 1);
  };
  (0, import_react3.useEffect)(() => {
    if (inactive) return;
    if (phase === "result" && focus && live?.task_ref === focus && live.revision === resultRevision && tick === 0 && live.status === "completed" && !live.busy && !live.retry_after_sec) return;
    const owner = generation.current;
    let cancelled = false, failures = 0, ref2 = focus;
    let unsubscribe;
    async function load() {
      if (cancelled) return;
      if (!document.hidden) {
        try {
          let next = await post("creation/view", ref2 ? { session, ref: ref2 } : { session, call });
          if (cancelled || generation.current !== owner) return;
          if (tail && next.historyOnly && next.status === "completed" && next.round_id && !next.code && !next.result_kind && !next.works && !next.works_unavailable && !withReceipt(next, saved).works) {
            next = await post("creation/view", { session, ref: next.task_ref, recover: true });
          }
          if (cancelled || generation.current !== owner || next.schemaVersion !== 2 || next.kind !== "cloud") return;
          ref2 = next.task_ref;
          if (loginAttempt.current && !next.loginAttempt && !next.loginIssue) {
            clearVisibleResults();
            return;
          }
          loginAttempt.current = next.loginAttempt;
          const remaining = next.confirmRemainingMs ?? (next.confirmUntil && next.confirmUntil - Date.now());
          set(remaining === void 0 ? next : { ...next, confirmUntil: performance.now() + remaining });
          show((previous) => previous === "staleCloud" || previous === "history" ? void 0 : previous);
          failures = 0;
          const expiresIn = next.recoveryRemainingMs || next.reconcileRemainingMs;
          if (expiresIn && !next.busy && !next.retry_after_sec) {
            const timer = setTimeout(load, expiresIn + 50);
            unsubscribe = () => clearTimeout(timer);
            return;
          }
          if (!next.busy && !next.loginAttempt && !(next.status === "login_required" && !next.dockHidden && next.buttons?.authorize) && !next.retry_after_sec && (next.paused || !["checking", "pending_confirmation", "submitting", "needs_input", "running"].includes(
            next.status
          )))
            return;
        } catch {
          if (cancelled) return;
          if (++failures >= 4) {
            show("history");
            set(void 0);
            return;
          }
        }
      }
      if (ref2 && !failures) unsubscribe = scheduleView(session, ref2, load);
      else {
        const timer = setTimeout(load, failures ? 450 : 1800);
        unsubscribe = () => clearTimeout(timer);
      }
    }
    void load();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [session, call, focus, tick, phase, resultRevision, inactive, tail, saved]);
  const v = live && withReceipt(live, saved);
  const interactive = v && atComposer(v);
  useDockRef(session, !dock && !panel && interactive ? v.task_ref : void 0);
  const visible = !inactive && (!dock || interactive);
  const slots = v && displaySlots(session, v);
  const resultTurn = tail && saved && saved.round_id === v?.round_id && v?.status === "completed" && v.works?.length;
  const complete = v?.status === "completed" && !!v.works?.length && !v.works_unavailable;
  const priority = resultTurn ? 8 : tail && complete ? 7 : dock ? 6 : tail ? 4 : panel ? 2 : 1;
  const note = useOwner(
    visible && slots && (tail || dock && complete) ? "notice/" + slots.card : void 0,
    dock ? 6 : tail ? 4 : 0
  );
  const owned = useOwner(visible ? slots?.card : void 0, priority);
  const resolved = wasQuestion && v?.status === "completed";
  const group = visible && !dock && !panel ? slots?.answers : void 0;
  const summary = group && v?.answerHistory?.map((rows, i) => {
    const origin = v.answerOrigins?.[i];
    const slot = origin ? answerSlot(group, origin, refId, questionRound, !!tail) : { key: group + "/" + i, priority: wasQuestion ? 3 : tail ? 2 : 1 };
    if (!slot.priority) return null;
    const title2 = t(resolved && !owned ? "answeredCompleted" : "answeredCloud");
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AnswerSummary, { slot, rows, title: title2 }, slot.key);
  }).filter(Boolean);
  const submitting = confirming && v?.status === "pending_confirmation";
  const elapsed = waitingTime(v?.waitingMs);
  const clock = elapsed && v?.status === "running" && !v.paused && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { className: "dly-elapsed", role: "timer", children: t("waitTime", { time: elapsed }) });
  if (v && !owned && !panel) {
    if (dock && complete && note && v.buttons?.dismissNotice)
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-card dly-finished", "data-dock": true, "data-status": "completed", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "check" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { role: "status", children: t("workNotice") }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { className: "dly-text-link", type: "button", disabled: busy, onClick: () => void act("dismissNotice"), children: t("dismissNotice") })
      ] });
    if (tail && note && !complete) {
      const state = submitting ? "submitting" : v.status;
      const line = state === "submitting" && v.code !== "CHECKING_SUBMISSION" ? t(submissionMessage(v)) : state === "running" && !v.paused && !v.code ? t("liveCreation") : state === "running" && v.paused ? t("pausedCloud") : state === "completed" ? t(v.result_kind === "text" ? textResultMessage(v) : v.result_kind === "empty" ? "emptyResult" : "missingWorks") : [
        "submitted",
        "needs_input",
        "outcome_unknown",
        "failed",
        "error",
        "stopped",
        "insufficient_credits",
        "stop_unconfirmed"
      ].includes(state) ? label(t, state) : void 0;
      if (line) return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        summary,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-turn-status", "data-status": state, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { role: "status", children: line }),
          clock
        ] })
      ] });
    }
    if (visible && resolved && !summary?.length)
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-resolved", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "check" }),
        t("completedAfterQuestion")
      ] });
    return summary || null;
  }
  if (!v) return dock ? null : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-card", children: t(error ?? (tail && saved ? "historyLoading" : "working")) });
  const editing = editor?.ref === v.task_ref && editor.revision === v.revision && !!v.buttons?.edit;
  const selectedMode = editing ? editor.mode : v.content_mode;
  async function act(action, extra = {}) {
    if (busy || acting.current || !v) return;
    const view = v;
    acting.current = true;
    if (action === "confirmCreate") {
      confirmingCards.add(confirmKey);
      notify();
    }
    lock(true);
    show(void 0);
    try {
      const next = await post("creation/act", {
        session,
        ref: view.task_ref,
        revision: view.revision,
        nonce: view.buttons?.[action],
        action,
        ...extra
      });
      if (["confirmCreate", "answer", "retrySame", "restore", "dismiss"].includes(action))
        remember({ ref: view.task_ref, revision: view.revision });
      if (next.task_ref && action === "openTask" && openInPanel) {
        openInPanel(next.task_ref);
      } else if (next.task_ref) {
        if (action === "openTask") back(view.task_ref);
        set(void 0);
        select(next.task_ref);
      }
      if (action === "restore" && editor?.ref === view.task_ref && typeof next.revision === "number")
        edit({ ...editor, revision: next.revision });
      else {
        if (action === "edit" && editor)
          set({ ...view, prompt: editor.prompt, content_mode: editor.mode || void 0, buttons: {} });
        edit(void 0);
      }
    } catch {
      show("staleCloud");
    } finally {
      acting.current = false;
      if (action === "confirmCreate" && confirmingCards.delete(confirmKey)) notify();
      lock(false);
      refresh(action === "refresh" ? round : void 0);
    }
  }
  async function list(cursor) {
    if (!v) return;
    const view = v;
    lock(true);
    show(void 0);
    try {
      const next = await post("works", {
        session,
        ref: view.task_ref,
        query: view.query,
        cursor
      });
      set(void 0);
      select(next.task_ref);
    } catch {
      show("staleCloud");
    } finally {
      lock(false);
    }
  }
  const openTask = v.buttons?.openTask ? (task_id) => void act("openTask", { task_id }) : void 0;
  const title = submitting ? t("submitting") : v.loginAttempt ? t("awaitingLogin") : v.code === "CHECKING_SUBMISSION" ? t("checkingSubmission") : resolved ? t("completedAfterQuestion") : v.status === "running" ? t(v.paused ? v.code ? "trackingUnknown" : "paused" : creationPhase(v)) : label(t, v.status);
  const showSite = siteBadge(v.base_url, v.status);
  const taskUrl = v.task_id && page(v.web_url, v.base_url, v.task_id, "chat");
  const asking = owned && v.status === "needs_input" && !!v.questions && !!v.buttons?.answer;
  const compact = dock && v.status === "running" && !v.paused;
  const taskInDetails = complete || v.status === "running";
  const controls = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row", children: [
    Object.keys(buttons).filter(
      (a) => v.buttons?.[a] && !(a === "refresh" && complete) && !((tail || panel) && complete && a === "dismissNotice") && (!compact || a === "stop" || a === "cancelWait")
    ).map((a) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        disabled: busy || a === "confirmCreate" && !!v.confirmUntil && performance.now() >= v.confirmUntil,
        className: ["confirmCreate", "resume", "retrySame", "restore"].includes(a) ? "dongleya-primary" : "dongleya-secondary",
        onClick: (event) => a === "stop" && event.detail > 1 ? void 0 : a === "edit" ? edit({
          ref: v.task_ref,
          revision: v.revision,
          prompt: v.prompt ?? "",
          mode: v.content_mode ?? ""
        }) : void act(a),
        children: [
          a === "stop" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "stop" }),
          a === "refresh" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "refresh" }),
          t(buttons[a])
        ]
      },
      a
    )),
    v.buttons?.nextTasks && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        type: "button",
        className: "dongleya-secondary",
        disabled: busy,
        onClick: () => void act("nextTasks"),
        children: t("nextCloud")
      }
    ),
    v.tool === "list_works" && v.next_cursor && (!panel || query?.trim() === (v.query ?? "")) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        className: "dongleya-secondary",
        disabled: busy,
        onClick: () => nextPage ? nextPage(v.next_cursor) : void list(v.next_cursor),
        children: t("nextCloud")
      }
    ),
    !taskInDetails && !asking && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: taskUrl, children: t("openTask") })
  ] });
  const details = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-meta", children: [
    asking && controls,
    compact && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row dly-account-links", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: taskUrl, children: t("openTask") }),
      open && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dly-text-link", onClick: () => open(v.task_ref), children: t("openPanel") })
    ] }),
    !showSite && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: new URL(v.base_url).host }),
    v.task_id && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
      t("taskId"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: v.task_id })
    ] }),
    v.round_id && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
      t("roundId"),
      " ",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: v.round_id })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row dly-account-links", children: [
      complete && v.buttons?.refresh && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { disabled: busy, className: "dly-text-link", onClick: () => void act("refresh"), children: t("refreshCloud") }),
      taskInDetails && !compact && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: taskUrl, children: t("openTask") }),
      settings && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dly-text-link", onClick: settings, children: t("openSettingsCloud") }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: v.base_url + "/tokens", children: t("tokens") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("sameAccount") })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    summary,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "section",
      {
        className: "dly-card",
        "data-tool": "dongleya-cloud",
        "data-compact": compact || void 0,
        "data-status": v.status,
        "data-dock": dock || void 0,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Heading, { t, v, status: title, compact, open: compact ? void 0 : open }),
          clock,
          v.status === "failed" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("failureHelp") }),
          v.background && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("backgroundTracking") }),
          showSite && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { className: "dly-site", children: showSite }),
          panel && !nextPage && !!v.recent?.length && (v.recent.length > 1 || !v.task_id) && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "select",
            {
              className: "dongleya-secondary",
              "aria-label": t("recentTasks"),
              value: v.recent.find((r) => r.task === v.task_id)?.ref ?? "",
              onChange: (e) => {
                set(void 0);
                select(e.target.value);
                show(void 0);
              },
              children: [
                !v.task_id && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { disabled: true, value: "", children: t("recentTasks") }),
                v.recent.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("option", { value: r.ref, children: [
                  t("taskNumber", { number: v.recent.length - i }),
                  " \xB7 ",
                  label(t, r.status),
                  " \xB7",
                  " ",
                  new Date(r.updated).toLocaleTimeString()
                ] }, r.ref))
              ]
            }
          ),
          v.status === "outcome_unknown" && v.buttons?.retrySame && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: t("cost") }),
          (v.unresolved || v.status === "outcome_unknown" && !v.buttons?.retrySame) && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("checkWebsite") }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: taskUrl || v.base_url, children: t("reviewWebsite") }),
            !!v.reconcileRemainingMs && v.status === "outcome_unknown" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("reconcileLater") }),
            owned && v.buttons?.acknowledge && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-connect", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    type: "checkbox",
                    checked: verified === v.task_ref,
                    onChange: (e) => verify(e.target.checked ? v.task_ref : void 0)
                  }
                ),
                t("verifiedOutcome")
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "dongleya-secondary",
                  disabled: busy || verified !== v.task_ref,
                  onClick: () => void act("acknowledge", { verified: true }),
                  children: t("releaseHold")
                }
              )
            ] })
          ] }),
          parent && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              className: "dly-text-link",
              disabled: busy,
              onClick: () => {
                set(void 0);
                select(parent);
                back(void 0);
              },
              children: t("backList")
            }
          ),
          !submitting && v.confirmUntil && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Countdown, { until: v.confirmUntil, t, editing }),
          v.status === "confirmation_expired" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t(v.buttons?.restore ? "expiredHelp" : "draftClosed") }),
          v.status === "error" && v.buttons?.restore && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("draftRetained") }),
          editing && editor && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            BriefEditor,
            {
              draft: editor,
              change: edit,
              v,
              t,
              busy,
              cancel: () => edit(void 0),
              save: (data) => void act("edit", data)
            }
          ),
          v.status === "pending_confirmation" && selectedMode && v.modes && !v.modes.includes(selectedMode) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { role: "alert", children: t("UNSUPPORTED_MODE") }),
          v.status === "pending_confirmation" && !!v.retry_after_sec && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: retryMessage(t, v.retry_after_sec) }),
          v.prompt && !editing && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-request", tabIndex: 0, children: v.prompt }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-cost", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "info" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("b", { children: [
                  v.content_mode ? contentLabel(t, v.content_mode) : t("autoMode"),
                  " \xB7 "
                ] }),
                t("cost")
              ] })
            ] })
          ] }),
          v.tracking === false && v.tool === "create_task" && (v.prompt || v.task_id) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: t("writeOnly") }),
          v.tasks && (v.tasks.length ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-scroll", role: "list", "aria-label": t("tasksHeading"), children: v.tasks.map((row) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-task", role: "listitem", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: row.title || row.task_id }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("small", { children: [
                label(t, row.status),
                " \xB7 ",
                new Date(row.updated_at).toLocaleString()
              ] }),
              row.available_actions.includes("continue_task") && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("canRevise") })
            ] }),
            openTask && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                className: "dongleya-secondary",
                disabled: busy,
                onClick: () => openTask(row.task_id),
                children: t("checkTask")
              }
            )
          ] }, row.task_id)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("emptyTasks") })),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Works, { v, t, onTask: openTask, busy }),
          v.credits !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-balance", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: v.nickname?.trim() || t("unnamedAccount") }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("creditsCloud") })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: v.credits })
          ] }),
          v.connection_budget && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: t("remainingBudget", { amount: v.connection_budget.remaining }) }),
          (v.status === "account" || v.code === "CREATION_DAILY_BUDGET_REACHED") && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("budgetHelp") }),
          v.paused && ["running", "paused", "submitted"].includes(v.status) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("pausedCloud") }),
          (v.code || v.error_code) && v.code !== "CHECKING_SUBMISSION" && !(owned && v.status === "scope_required" && v.required && v.buttons?.authorize) && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { role: "alert", children: [
            v.status === "scope_required" && v.required ? t(v.required) : label(t, v.code || v.error_code),
            " ",
            retryMessage(t, v.retry_after_sec)
          ] }),
          !v.round_id && v.status === "needs_input" && v.code !== "ROUND_REQUIRED" && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: t("ROUND_REQUIRED") }),
          v.status === "needs_input" && v.questions && !v.busy && !v.buttons?.answer && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-request", children: [
            v.questions.map((q) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: q.question }, q.id)),
            v.round_id && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("readOnlyQuestion") })
          ] }),
          owned && v.round_id && v.questions && v.buttons?.answer && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            QuestionForm,
            {
              qs: v.questions,
              t,
              busy,
              send: (answers2) => void act("answer", { answers: answers2 }),
              children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-context", children: [
                v.text?.trim() && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dly-brief", "aria-label": t("questionContext"), children: v.text }),
                needsWebContext(v.questions) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: t("questionSource") }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { url: taskUrl, className: "dly-text-link", children: t("openTask") })
              ] })
            },
            v.round_id + JSON.stringify(v.questions)
          ),
          owned && (v.loginAttempt || v.buttons?.authorize || v.fixed && v.required) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Connect, { v, session, t, refresh }, v.task_ref),
          (v.fixed && v.required || v.status === "insufficient_credits" || v.code === "CREATION_DAILY_BUDGET_REACHED") && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-row", children: [
            settings && v.fixed && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { className: "dongleya-secondary", onClick: settings, children: t("openSettingsCloud") }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Link, { className: "dly-text-link", url: v.base_url + "/tokens", children: t("tokens") })
          ] }),
          error && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "alert", children: t(error) }),
          !asking && !editing && controls,
          compact ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DockMenu, { label: t("dockMore"), children: details }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { className: "dly-more", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("summary", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Glyph, { name: "down" }),
              t(asking ? "moreActions" : v.task_id ? "taskDetails" : "moreCloud")
            ] }),
            details
          ] })
        ]
      }
    )
  ] });
}
function registerCloud(ctx, t) {
  const kind = "dongleya-creation";
  const resource = "dsh-resource://dongleya-work/";
  let sequence = 0;
  const settings = () => ctx.get?.("pluginNavigation")?.openBundle("dsh-dongleya");
  const navigation = () => ctx.get?.("pluginNavigation") ? settings : void 0;
  const receipts = /* @__PURE__ */ new Map();
  function Tail({ saved, ...props }) {
    (0, import_react3.useEffect)(() => {
      if (!saved) return;
      receipts.set(saved.task_ref, saved);
      notify();
      return () => {
        if (receipts.get(saved.task_ref) === saved) {
          receipts.delete(saved.task_ref);
          notify();
        }
      };
    }, [saved]);
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card2, { ...props, saved, tail: true });
  }
  function openFor(sessionId) {
    const right = ctx.get?.("sidebarRight");
    if (!right) return;
    return (ref) => {
      if (right.mounted.getSnapshot() !== sessionId) return;
      const serial = String(++sequence);
      const params = { ref, session: sessionId, serial };
      if (right.openResource) right.openResource(resource + ref, { kind, params });
      else right.openTab(kind, { params });
    };
  }
  for (const name of Object.keys(toolScopes)) {
    ctx.slots.inject(
      "tool.call.toolview",
      () => ctx.slots.register(
        { name: "tool.call.toolview", key: "dongleya_" + name, locale: localeNamespace },
        (p) => {
          const open = openFor(p.sessionId);
          const result = p.phase === "result" ? cloudResult(p.block, name) : void 0;
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Card2,
            {
              settings: navigation(),
              refId: result?.task_ref,
              call: p.callId,
              session: p.sessionId,
              phase: p.phase,
              resultRevision: result?.revision,
              open,
              t: p.t ?? t
            },
            JSON.stringify([p.sessionId, p.callId])
          );
        }
      )
    );
  }
  ctx.inject?.(["uiConversation"], (c) => {
    function WaitDock(p) {
      const calls = p.useChat((snapshot) => snapshot.legacy?.runningCalls);
      const session = p.sessionId ?? p.session?.id;
      const refs = (0, import_react3.useSyncExternalStore)(
        subscribe,
        () => JSON.stringify([
          ...new Set([...dockRefs.values()].filter((r) => r.session === session).map((r) => r.ref))
        ])
      );
      const [found, setFound] = (0, import_react3.useState)();
      const account = (0, import_react3.useRef)(void 0);
      const running = calls?.length ?? 0;
      (0, import_react3.useEffect)(() => {
        if (!session) return;
        let closed = false;
        const params = { session: String(session), dock: true, watch: true };
        let reading;
        let timer;
        async function discover2() {
          if (closed || reading) return;
          if (!document.hidden) {
            const request2 = post("creation/view", params);
            reading = request2;
            try {
              const next = await request2;
              if (closed || reading !== request2) return;
              if (next.accountRevision) {
                const previous = account.current;
                if (previous && previous !== next.accountRevision) {
                  clearVisibleResults();
                  return;
                }
                account.current = next.accountRevision;
              }
              if (Array.isArray(next.refs)) {
                setFound({ session, mounted: refs, refs: next.refs });
                for (const ref of JSON.parse(refs))
                  if (!next.refs.includes(ref)) refreshers.forEach((wake) => wake(session, ref));
              }
            } catch {
              if (reading !== request2) return;
            } finally {
              if (reading === request2) reading = void 0;
            }
          }
          if (!closed) timer = setTimeout(discover2, 5e3);
        }
        function visible() {
          if (document.hidden) return;
          clearTimeout(timer);
          void discover2();
        }
        function reset() {
          account.current = void 0;
          reading = void 0;
          pending.delete(JSON.stringify(params));
          visible();
        }
        window.addEventListener(accountChanged, reset);
        document.addEventListener("visibilitychange", visible);
        void discover2();
        return () => {
          closed = true;
          clearTimeout(timer);
          window.removeEventListener(accountChanged, reset);
          document.removeEventListener("visibilitychange", visible);
        };
      }, [session, running, refs]);
      if (!session) return null;
      const waits = activeWaits(calls);
      const current = found && found.session === session ? found : void 0;
      const active = current?.mounted === refs ? current.refs : [.../* @__PURE__ */ new Set([...JSON.parse(refs), ...current?.refs ?? []])];
      if (!waits.length && !active.length) return null;
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dly-dock", children: [
        active.map((ref) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Card2,
          {
            dock: true,
            session,
            refId: ref,
            open: openFor(session),
            t: p.t ?? t
          },
          session + "/" + ref
        )),
        waits.map((call) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Card2, { dock: true, session, call, open: openFor(session), t: p.t ?? t }, call))
      ] });
    }
    c.slots.inject(
      "conversation.input.dock",
      () => c.slots.register(
        { name: "conversation.input.dock", id: "dongleya-progress", locale: localeNamespace },
        (p) => typeof p.useChat === "function" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(WaitDock, { ...p }) : null
      )
    );
    const kind2 = "dongleya-cloud-results";
    function extract(e) {
      if (e.type !== "tool/result") return;
      const message = e.data?.message;
      const name = message?.toolName ?? message?.name ?? e.data?.name;
      if (name && (typeof name !== "string" || !name.startsWith("dongleya_"))) return;
      return cloudResult(message, name?.slice("dongleya_".length));
    }
    function localOffer(e) {
      const message = e.data?.message;
      return e.type === "tool/result" && !message?.isError && (message?.toolName ?? message?.name ?? e.data?.name) === "dongleya_audit_html" && Array.isArray(message?.content) && message.content.some((part) => part?.type === "text" && typeof part.text === "string" && auditOffer(part.text) !== void 0);
    }
    function collect(cards, e) {
      if (localOffer(e)) {
        const message = e.data.message;
        const ref = auditKey(message, message.toolCallId ?? e.data.callId);
        cards.set("local", { ref, localOffer: true, wasQuestion: false });
      }
      const v = extract(e);
      if (v)
        cards.set(v.base_url + "/" + (v.task_id || v.task_ref), {
          ref: v.task_ref,
          receipt: receiptFor(v),
          wasQuestion: v.status === "needs_input",
          questionRound: v.status === "needs_input" ? v.round_id : void 0
        });
      return cards;
    }
    c.uiConversation.events.register({
      kind: kind2,
      match(e) {
        return extract(e) || localOffer(e) ? { id: String(e.data.turn), role: "start" } : null;
      },
      start(_, { event }) {
        return collect(/* @__PURE__ */ new Map(), event);
      },
      update({ state }, { event }) {
        return collect(new Map(state), event);
      },
      buildLocationData({ id: id2, state }, scope) {
        return scope === "turn" && state?.size ? { kind: "turn", turn: Number(id2), key: kind2, value: state } : null;
      }
    });
    c.slots.inject(
      "conversation.chat.turnTail",
      () => c.slots.register(
        { name: "conversation.chat.turnTail", id: kind2, locale: localeNamespace },
        (p) => {
          const cards = p.turn?.data?.get(kind2);
          if (!cards || !p.sessionId) return null;
          return [...cards.values()].map(({ ref, localOffer: localOffer2, receipt, wasQuestion, questionRound }) => localOffer2 ? navigation() && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DraftSettings, { id: ref, session: p.sessionId, tail: true, open: settings, t: p.t ?? t }, "local") : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Tail,
            {
              settings: navigation(),
              session: p.sessionId,
              refId: ref,
              saved: receipt,
              wasQuestion,
              questionRound,
              t: p.t ?? t,
              open: openFor(p.sessionId)
            },
            p.sessionId + ref
          ));
        }
      )
    );
  });
  ctx.inject?.(["sidebarRightTabs", "sidebarRight"], (c) => {
    c.sidebarRightTabs.register({
      id: kind,
      kind,
      patterns: [resource + "**"],
      title: () => t("panelTitle")
    });
    c.slots.inject(
      "sidebar.right.pane.tab",
      () => c.slots.register({ name: "sidebar.right.pane.tab", key: kind, locale: localeNamespace }, (p) => {
        const nav = p.useTabInfo()?.tab?.navigation;
        const params = nav?.params;
        const address = nav?.address;
        const restored = typeof address === "string" && address.startsWith(resource) ? address.slice(resource.length) : "";
        const ref = params?.ref ?? (/^[a-f0-9-]{36}$/.test(restored) ? restored : void 0);
        const saved = (0, import_react3.useSyncExternalStore)(subscribe, () => receipts.get(ref));
        const mounted = c.sidebarRight.mounted;
        const current = (0, import_react3.useSyncExternalStore)(
          (fn) => mounted.subscribe(fn),
          () => mounted.getSnapshot()
        );
        if (!ref || typeof current !== "string" || !current || params?.session && current !== params.session)
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dly-empty", children: (p.t ?? t)("reopenPanel") });
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Panel,
          {
            settings: navigation(),
            refId: ref,
            saved,
            session: current,
            t: p.t ?? t
          },
          JSON.stringify([current, ref, params?.serial])
        );
      })
    );
  });
}

// src/client/index.tsx
var import_react6 = require("react");

// src/client/account.tsx
var import_react4 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
function DongleyaAccountStatus({
  t,
  disabled,
  headingId,
  siteControl
}) {
  const [phase, setPhase] = (0, import_react4.useState)("checking");
  const [baseUrl, setBaseUrl] = (0, import_react4.useState)();
  const [challenge, setChallenge] = (0, import_react4.useState)();
  const [busy, setBusy] = (0, import_react4.useState)(false);
  const [error, setError] = (0, import_react4.useState)();
  const [profile, save] = (0, import_react4.useState)();
  const [detach, allow] = (0, import_react4.useState)(false);
  const granted = profile?.scopes ?? [];
  const grouped = ["creation:read", "creation:write", "creation:stop"].every((scope) => granted.some((s) => s === scope));
  const permissions = grouped ? [t("groupCreation"), ...granted.filter((s) => !s.startsWith("creation:")).map((scope) => t(scope))] : granted.map((scope) => t(scope));
  const canExtend = profile?.connection && !profile.fixed && scopes.some((s) => !granted.includes(s));
  function connected(value) {
    allow(false);
    setChallenge(void 0);
    save(value);
    setPhase("signed_in");
  }
  const generation = (0, import_react4.useRef)(0);
  const [check2, recheck] = (0, import_react4.useState)(0);
  (0, import_react4.useEffect)(() => {
    function reset() {
      if (busy || !profile) return;
      save(void 0);
      setError(void 0);
      setPhase("checking");
      recheck((n) => n + 1);
    }
    window.addEventListener(accountChanged, reset);
    return () => window.removeEventListener(accountChanged, reset);
  }, [busy, profile]);
  (0, import_react4.useEffect)(() => {
    const controller = new AbortController();
    const id2 = ++generation.current;
    void requestLogin("check", void 0, controller.signal).then((result) => {
      if (controller.signal.aborted || id2 !== generation.current) return;
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === "signed_in") {
        connected(result);
      } else {
        setPhase("signed_out");
      }
    }).catch((reason) => {
      if (controller.signal.aborted || id2 !== generation.current) return;
      if (reason instanceof LoginRequestError && reason.baseUrl) setBaseUrl(reason.baseUrl);
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed";
      setPhase(key === "fixedTokenRejected" ? "unavailable" : "signed_out");
      if (key === "fixedTokenRejected" || key === "reconnectDevice" || key === "deviceUnavailable") setError(key);
    });
    return () => controller.abort();
  }, [check2]);
  async function connect() {
    const desktop = "dshDesktop" in window;
    const tab = desktop || challenge ? null : window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    setBusy(true);
    setError(void 0);
    const id2 = ++generation.current;
    try {
      const result = challenge ?? await startSettingsLogin(baseUrl, profile, detach);
      allow(false);
      if (id2 !== generation.current) {
        tab?.close();
        return;
      }
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.status === "signed_in") {
        connected(result);
        tab?.close();
        return;
      }
      const href = safeAuthorizeUrl(result);
      if (!href) {
        tab?.close();
        setPhase(profile ? "signed_in" : "signed_out");
        setError("loginFailed");
        return;
      }
      setChallenge(result);
      setPhase("pending");
      if (desktop && !challenge) {
        window.open(href, "_blank", "noopener,noreferrer");
      } else if (tab && !tab.closed) {
        tab.location.replace(href);
      }
      for (let round = 0; round < 18; round += 1) {
        const checked = await requestLogin("check", result.base_url, void 0, {
          attempt_id: result.attempt_id
        });
        if (id2 !== generation.current) return;
        if (checked.status === "signed_in") {
          connected(checked);
          return;
        }
        if (checked.status === "login_required") {
          setChallenge(void 0);
          save(void 0);
          allow(false);
          setPhase("signed_out");
          return;
        }
      }
    } catch (reason) {
      tab?.close();
      if (id2 !== generation.current) return;
      if (reason instanceof LoginRequestError && reason.baseUrl) setBaseUrl(reason.baseUrl);
      const key = reason instanceof LoginRequestError ? loginErrorKey(reason.code) : "loginFailed";
      setChallenge(void 0);
      allow(false);
      setPhase(profile ? "signed_in" : key === "fixedTokenRejected" ? "unavailable" : "signed_out");
      setError(key);
    } finally {
      if (id2 === generation.current) setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true);
    setError(void 0);
    try {
      const result = await requestLogin("logout", baseUrl);
      if (result.base_url) setBaseUrl(result.base_url);
      if (result.revoked === false) setError("warningCloud");
      save(void 0);
      allow(false);
      setChallenge(void 0);
      setPhase("signed_out");
    } catch {
      setError("loginFailed");
    } finally {
      setBusy(false);
    }
  }
  async function cancel() {
    const id2 = ++generation.current;
    setBusy(true);
    setChallenge(void 0);
    allow(false);
    setError(void 0);
    setPhase(profile ? "signed_in" : "signed_out");
    try {
      if (challenge?.attempt_id) {
        await requestLogin("cancel", baseUrl, void 0, { attempt_id: challenge.attempt_id });
      }
    } catch {
      if (id2 === generation.current) setError("loginFailed");
    } finally {
      if (id2 === generation.current) setBusy(false);
    }
  }
  const challengeUrl = challenge && safeAuthorizeUrl(challenge);
  const pending2 = phase === "pending";
  const locked = disabled || busy;
  const deviceIssue = error === "reconnectDevice" || error === "deviceUnavailable";
  const status = pending2 ? "loginPendingNotice" : phase === "checking" ? "accountChecking" : deviceIssue ? error : profile ? "accountSignedIn" : phase === "unavailable" ? "fixedTokenRejected" : "accountSignedOut";
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "dly-account", "aria-labelledby": headingId, children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { className: "dly-account-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("strong", { id: headingId, children: t("accountTitle") }),
      siteControl
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dly-account-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dly-identity", role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-connected": !!profile && !pending2, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: !pending2 && !deviceIssue && profile?.account ? t("connectedAccount", { name: profile.account }) : t(status) }) }),
        profile?.fixed ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: t("fixedCloud") }) : pending2 && profile ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: t("keepOriginal") }) : profile && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: permissions.length ? permissions.join(" \xB7 ") : t("uploadOnly") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "dly-account-actions", children: [
        pending2 && challengeUrl && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("a", { href: challengeUrl, target: "_blank", rel: "noopener noreferrer", className: "dly-text-link", children: [
          t("goAuthorize"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Glyph, { name: "arrow" })
        ] }),
        !pending2 && !deviceIssue && canExtend && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "button",
          {
            type: "button",
            className: "dly-text-link",
            disabled: locked || error === "active_tasks" && !detach,
            onClick: () => void connect(),
            children: t("addAccess")
          }
        ),
        !pending2 && baseUrl && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("a", { className: "dly-text-link", target: "_blank", rel: "noopener noreferrer", href: baseUrl + "/tokens", children: [
          t("tokens"),
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Glyph, { name: "arrow" })
        ] }),
        error === "deviceUnavailable" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dongleya-secondary", disabled: locked, onClick: () => {
          setPhase("checking");
          save(void 0);
          setError(void 0);
          recheck((n) => n + 1);
        }, children: t("checkAuth") }),
        phase === "signed_out" && !deviceIssue && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dongleya-primary", disabled: locked, onClick: () => void connect(), children: t(busy ? "loginGettingLink" : "accountConnect") }),
        pending2 && !busy && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dly-text-link", disabled, onClick: () => void connect(), children: t("checkAuth") }),
        pending2 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dongleya-secondary", disabled, onClick: () => void cancel(), children: t("cancelEdit") }) : (profile && !profile.fixed || deviceIssue) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", className: "dongleya-secondary", disabled: locked, onClick: () => void disconnect(), children: t("accountLogout") })
      ] })
    ] }),
    profile?.warning && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { role: "alert", children: t("warningCloud") }),
    error && !deviceIssue && phase !== "unavailable" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { role: "alert", children: t(error) }),
    error === "active_tasks" && canExtend && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("label", { className: "dly-account-consent", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("input", { type: "checkbox", disabled: locked, checked: detach, onChange: (e) => allow(e.target.checked) }),
      t("detachCloud")
    ] })
  ] });
}

// src/client/updates.tsx
var import_react5 = require("react");
var import_jsx_runtime5 = require("react/jsx-runtime");
var sources = {
  npm: ["updateSourceNpm", "updateNpmHelp"],
  git: ["updateSourceGit", "updateGitHelp"],
  archive: ["updateSourceArchive", "updateArchiveHelp"],
  local: ["updateSourceLocal", "updateLocalHelp"],
  unknown: ["updateSourceUnknown", "updateUnknownHelp"]
};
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
function inProgress(status) {
  return status?.state === "checking" || status?.state === "updating";
}
function updateChannel() {
  try {
    return new BroadcastChannel("dsh-dongleya-updates");
  } catch {
    return void 0;
  }
}
function DongleyaUpdateSection({ t }) {
  const [status, setStatus] = (0, import_react5.useState)(null);
  const [busy, setBusy] = (0, import_react5.useState)();
  const [localError, setLocalError] = (0, import_react5.useState)(false);
  (0, import_react5.useEffect)(() => {
    const channel = updateChannel();
    if (busy) {
      channel?.postMessage("refresh");
      return () => {
        channel?.postMessage("refresh");
        channel?.close();
      };
    }
    let timer;
    let request2;
    function schedule(delay) {
      clearTimeout(timer);
      timer = setTimeout(refresh, delay);
    }
    async function refresh() {
      clearTimeout(timer);
      request2?.abort();
      const controller = request2 = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8e3);
      try {
        const next = await fetchUpdateStatus(controller.signal);
        if (!next) throw new Error("Update status unavailable");
        if (request2 !== controller) return;
        setStatus(next);
        setLocalError(false);
        if (inProgress(next)) schedule(1e3);
      } catch {
        if (request2 === controller) {
          setStatus((previous) => previous && inProgress(previous) ? { ...previous, state: "error", hasUpdate: false, availableVersion: void 0, errorCode: void 0 } : previous);
        }
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!status || inProgress(status)) void refresh();
    if (channel) channel.onmessage = () => schedule(150);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      channel?.close();
      clearTimeout(timer);
      request2?.abort();
      request2 = void 0;
    };
  }, [busy]);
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
      const next = await postUpdateAction({
        action: "update",
        ...status?.installSource === "git" ? { gitVersion: status.availableVersion } : {}
      });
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
  const [sourceLabel, sourceHelp] = sources[status.installSource] ?? sources.unknown;
  const canUpdate = (status.installSource === "npm" || status.installSource === "git") && status.canSelfUpdate;
  const showUpdate = canUpdate && status.hasUpdate && status.state !== "applied" && status.state !== "restart_required";
  const readOnly = status.unsupportedReason === "readonly_install";
  const managedSource = readOnly && sourceLabel === "updateSourceUnknown";
  const stateBadge = (() => {
    if (busy === "check" || status.state === "checking") return t("updateChecking");
    if (busy === "update" || status.state === "updating") return t("updateUpdating");
    if (status.state === "applied" && status.availableVersion) {
      return t("updateApplied", { version: status.availableVersion });
    }
    if (status.state === "restart_required" && status.availableVersion) {
      return t("updateRestartRequired", { version: status.restartVersion ?? status.availableVersion });
    }
    if (status.state === "error" || localError) return void 0;
    if (!canUpdate && status.availableVersion) {
      return t("updateNpmLatest", { version: status.availableVersion });
    }
    if (status.hasUpdate && status.availableVersion) {
      return t("updateAvailable", { version: status.availableVersion });
    }
    if (status.state === "up_to_date") return t("updateUpToDate");
    return void 0;
  })();
  const disabled = busy !== void 0 || inProgress(status);
  const isError = !disabled && (localError || status.state === "error");
  const errorKey = localError ? "updateFailed" : status.errorCode === "timeout" ? "updateTimeout" : status.errorCode === "recheck" ? "updateRecheck" : status.errorCode === "install" ? "updateInstallFailed" : "updateFailed";
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dly-update-divider", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dly-update-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dly-update-meta", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "dly-update-title", children: t("updateSectionTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "dly-update-caption", role: "status", children: [
          t("updateCurrentVersion", { version: status.installedVersion }),
          " \xB7 ",
          t(managedSource ? "updateSourceManaged" : sourceLabel),
          stateBadge ? ` \xB7 ${stateBadge}` : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "dly-update-actions", children: [
        canUpdate && status.installSource === "npm" && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "dly-update-toggle", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "input",
            {
              type: "checkbox",
              checked: status.autoUpdate,
              disabled,
              onChange: (event) => void toggleAuto(event.currentTarget.checked)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { title: t("updateAutoHint"), children: t("updateAutoLabel") })
        ] }),
        showUpdate ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            className: "dongleya-primary",
            disabled,
            onClick: () => void runUpdate(),
            children: busy === "update" || status.state === "updating" ? t("updateUpdating") : t("updateNowBtn")
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "button",
          {
            type: "button",
            className: "dongleya-secondary",
            disabled: disabled || status.state === "applied" || status.state === "restart_required",
            onClick: () => void runCheck(),
            children: busy === "check" || status.state === "checking" ? t("updateChecking") : t(canUpdate ? "updateCheckBtn" : "updateCheckNpmBtn")
          }
        )
      ] })
    ] }),
    showUpdate && status.installSource === "git" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dly-update-hint", children: t("updateGitReturnHint") }),
    !canUpdate && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "dly-update-hint", children: t(readOnly ? "updateReadOnly" : sourceHelp) }),
    isError ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { role: "alert", className: "dly-update-error", children: t(errorKey) }) : null
  ] });
}

// src/client/index.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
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
async function loadSiteOptions(signal) {
  const response = await fetch("/api/dongleya/site-options", { signal });
  return response.ok ? response.json() : null;
}
function DongleyaSettings({ form, t }) {
  const subscribe2 = (0, import_react6.useCallback)((listener) => form.subscribe(listener), [form]);
  const getSnapshot = (0, import_react6.useCallback)(() => form.getSnapshot(), [form]);
  const state = (0, import_react6.useSyncExternalStore)(subscribe2, getSnapshot);
  const headingId = (0, import_react6.useId)();
  const [options, setOptions] = (0, import_react6.useState)();
  const [saving, setSaving] = (0, import_react6.useState)(false);
  const [failed, setFailed] = (0, import_react6.useState)(false);
  (0, import_react6.useEffect)(() => {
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
      if (accepted) clearVisibleResults();
      setFailed(!accepted);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  const siteControl = showSiteSelect ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "select",
    {
      "aria-label": t("settingsSite"),
      className: "dongleya-secondary",
      value: site,
      title: t(options?.lockedByStartupConfig ? "settingsStartupLocked" : "settingsHelp"),
      disabled: saving || !state.writable || options?.lockedByStartupConfig,
      onChange: (e) => void changeSite(e.currentTarget.value),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "production", children: productionHost }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("option", { value: "configured", children: configuredHost })
      ]
    }
  ) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-settings", children: [
    !ready && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { role: "status", children: t(state.status === "loading" ? "settingsLoading" : "settingsUnavailable") }),
    saving && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { role: "status", children: t("settingsSaving") }),
    failed && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { role: "alert", children: t("settingsFailed") }),
    state.status !== "loading" && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      DongleyaAccountStatus,
      {
        headingId,
        t,
        disabled: saving,
        siteControl
      },
      site
    ),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DongleyaUpdateSection, { t })
  ] });
}
function LoginCard({ payload, t }) {
  const [freshHref, setFreshHref] = (0, import_react6.useState)();
  const [busy, setBusy] = (0, import_react6.useState)();
  const [signedInAccount, setSignedInAccount] = (0, import_react6.useState)();
  (0, import_react6.useEffect)(() => {
    function reset() {
      setSignedInAccount(void 0);
      setNotice(void 0);
      setFreshHref(void 0);
    }
    window.addEventListener(accountChanged, reset);
    return () => window.removeEventListener(accountChanged, reset);
  }, []);
  const [notice, setNotice] = (0, import_react6.useState)();
  const [error, setError] = (0, import_react6.useState)();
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
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-card", "data-tool": "dongleya-login", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-title", children: t("loginCardTitle") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "dly-note", children: t("loginCardDesc") }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-row", children: !signedInAccount ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      href ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "a",
        {
          href,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "dongleya-primary",
          onClick: () => setNotice("loginPendingNotice"),
          children: t("loginOpenPage")
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          className: "dongleya-primary",
          disabled: busy !== void 0,
          onClick: () => void refreshAndOpen(),
          children: busy === "start" ? t("loginGettingLink") : t("loginOpenPage")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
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
    notice ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { role: "status", className: "dly-note", children: [
      t(notice),
      signedInAccount ? `\uFF08${signedInAccount}\uFF09` : ""
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { role: "alert", children: t(error) }) : null
  ] });
}
function ToolCard(props) {
  const { phase, block } = props;
  const t = props.t;
  if (phase !== "result") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-card", "data-tool": "dongleya", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-title", children: t("panelTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-state", children: t("working") })
    ] }) });
  }
  if (block?.isError) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-card", "data-tool": "dongleya", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-title", children: t("toolFailed") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { role: "alert", children: t("statusUnknown") })
    ] });
  }
  const payload = parseCard(block);
  if (!payload) return null;
  if (payload.status === "login_required" || payload.status === "login_pending") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(LoginCard, { payload, t });
  }
  if (payload.status === "signed_in") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-card", "data-tool": "dongleya", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "dly-title", children: [
        t("accountSignedIn"),
        payload.account ? `\uFF1A${payload.account}` : ""
      ] })
    ] }) });
  }
  if (payload.status === "ok" && Array.isArray(payload.drafts)) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "dly-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: t("draftsTitle") })
      ] }),
      !payload.drafts.length && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: t("emptyCloud") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-works", children: payload.drafts.map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-work", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Glyph, { name: "file" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { className: "dly-work-copy", children: d.title }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: t("uploadVersion", { version: d.version }) })
      ] }, i)) })
    ] });
  }
  if (payload.status === "ok" && payload.creation_id) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("section", { className: "dly-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("strong", { children: payload.title || t("uploadCardTitle") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("small", { children: [
        t(payload.saved_path ? "draftSaved" : "sourceRead"),
        " ",
        payload.saved_path
      ] })
    ] });
  }
  if (payload.status === "uploaded") {
    const target = page(payload.preview_url, payload.base_url ?? "", payload.creation_id ?? "", "preview");
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-card", "data-tool": "dongleya-upload", children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Mark, {}),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-title", children: payload.title || t("uploadCardTitle") }),
        payload.version ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "dly-state", children: t("uploadVersion", { version: payload.version }) }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "dly-note", children: t("uploadNotice") }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-row", children: target ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("a", { href: target, target: "_blank", rel: "noopener noreferrer", className: "dongleya-primary", children: [
        t("uploadOpenPreview"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Glyph, { name: "arrow" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("small", { children: t("linkMissing") }) })
    ] });
  }
  return null;
}
function ensureStyles() {
  const id2 = "dsh-dongleya-style";
  if (document.getElementById(id2)) return () => {
  };
  const style = document.createElement("style");
  style.id = id2;
  style.textContent = cloudStyles + plazaStyles;
  document.head.appendChild(style);
  return () => style.remove();
}
function apply(ctx) {
  const t = ctx.locale.bind(localeNamespace);
  registerCloud(ctx, t);
  const settings = ctx.configForms.get("dongleya");
  registerPlaza(ctx, t, settings);
  ctx.effect(() => ctx.locale.register(localeNamespace, dictionaries), "dongleya: dictionaries");
  ctx.effect(() => ensureStyles(), "dongleya: styles");
  ctx.slots.inject(
    "plugins.bundle.config",
    () => ctx.slots.register(
      { name: "plugins.bundle.config", key: "dsh-dongleya", locale: localeNamespace },
      (props) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DongleyaSettings, { ...props, form: settings })
    )
  );
  ctx.slots.inject(
    "tool.call.toolview",
    () => ctx.slots.register(
      { name: "tool.call.toolview", key: "dongleya_audit_html", locale: localeNamespace },
      (props) => {
        if (props.phase !== "result") return null;
        const parts = props.block?.content;
        if (!Array.isArray(parts)) return null;
        const text = parts.filter((part) => part?.type === "text").map((part) => part.text).join("\n");
        const body = props.block.isError ? void 0 : auditOffer(text);
        const navigation = body !== void 0 && ctx.get?.("pluginNavigation");
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "dly-card", "data-tool": "dongleya-audit", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "dly-text", children: body ?? text }),
          navigation && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            DraftSettings,
            {
              id: auditKey(props.block, props.callId ?? props.block.toolCallId),
              session: props.sessionId,
              open: () => navigation.openBundle("dsh-dongleya"),
              t: props.t ?? t
            }
          )
        ] });
      }
    )
  );
  for (const tool of CARD_TOOLS) {
    ctx.slots.inject(
      "tool.call.toolview",
      () => ctx.slots.register({ name: "tool.call.toolview", key: tool, locale: localeNamespace }, (props) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(ToolCard, { ...props }))
    );
  }
}
    return module.exports;
  }
});
//# sourceMappingURL=client.js.map
