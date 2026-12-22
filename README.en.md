# dsh-dongleya

[中文](README.zh.md) | English

Official [Dongleya](https://dongleya.qq.com) plugin for **DeepSeek Harness (DSH)**.

Create self-contained interactive courseware, 3D demos, educational games, picture books, and HTML5 works locally using the bundled `dly-html` skill, audit multi-device responsiveness without logging in, connect your Dongleya account via one-click OAuth2 PKCE browser authorization to upload cloud drafts, and stay up to date with built-in update checks and background auto-updates.

## Featured Creations

Click any cover to try the live interactive work on Dongleya. Once installed, ask DSH to build responsive courseware, 3D scenes, educational games, or picture books following the same specification:

<p align="center">
  <a href="https://dongleya.qq.com/community/items/plaza_mxn30j0r_y4dj" title="Flying Whale Town · 3D Demo"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-whale-town.webp" width="48.2%" alt="Flying Whale Town · 3D Demo"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxn5vrm3_6l9v" title="Mechanical Valley · Physics Lab · 3D Demo"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-mechanical-valley.webp" width="48.2%" alt="Mechanical Valley · Physics Lab · 3D Demo"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxidid4y_kd3i" title="Natural History of a Cat · Interactive Courseware"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-cat-science.webp" width="48.2%" alt="Natural History of a Cat · Interactive Courseware"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhleo63_gq6t" title="Acid-Base Titration Lab · Science Experiment"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-acid-base-ar.webp" width="48.2%" alt="Acid-Base Titration Lab · Science Experiment"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhetx1b_11vf" title="Trust Me, The Bridge Holds · Educational Game"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/game-bridge-challenge.webp" width="48.2%" alt="Trust Me, The Bridge Holds · Educational Game"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxg4r75v_sz3n" title="Myself · Interactive Picture Book"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/book-myself.webp" width="48.2%" alt="Myself · Interactive Picture Book"></a>
</p>

## Features

- **Offline Creation & Static Audit (No Login Required)**
  - Registers the `dly-html` skill (`skills/dly-html/SKILL.md`) covering responsive layout rules across desktop (`1440×810`, `1024×768`), tablet (`768×1024`), and mobile (`352×447`, `390×753`) viewports.
  - `dongleya_audit_html`: validates self-contained `index.html` structure, viewport meta declarations, inline asset constraints, and file size limits.
- **One-Click OAuth2 PKCE Browser Sign-In**
  - `dongleya_login` & `dongleya_login_wait`: opens Dongleya authorization in your browser and exchanges a single-use code + PKCE verifier for an isolated `dlya_at_` personal agent token stored in DSH `ctx.credentials`.
  - Settings panel account card + inline chat authorization card.
- **Cloud Draft Upload & Source Sync**
  - `dongleya_upload_work`: runs static audit and uploads self-contained `index.html` to Dongleya as an unpublished draft (or updates an existing draft via `target_creation_id`), returning the online multi-device preview URL.
  - `dongleya_list_drafts` & `dongleya_get_draft_source`: list your unpublished uploads and retrieve eligible HTML draft source on request.
  - `dongleya_whoami` & `dongleya_logout`: inspects the connected account and revokes the issued token on sign-out.
- **Built-In Update Check & Auto-Update**
  - Check npm for new releases and toggle background auto-updates directly from **Plugins → Installed → Dongleya**.

## Cloud creation

Local HTML creation remains the default. Upload existing HTML as a draft for online preview and publish manually on the website.

1. Explicitly ask Dongleya to create or revise a work in the cloud. Choose optional permissions for creation, progress, stopping, works or credits when connecting. The browser grants determine what you can do.
2. Review the creative brief and any custom site shown on the card. For example, “Use Dongleya Cloud to create a fractions lesson” becomes “create a fractions lesson”. Confirm the details before running `dongleya_create_task`. **Generating, revising and submitting answers may use creation credits from your connected Dongleya account.** Signing in does not submit the request.
3. Follow `dongleya_wait_task` in the task card and submit answers there. Waiting pauses after five long polls or 260 seconds. Choose **More** to open the task, open the creation panel, or cancel the local wait. Cancelling the wait leaves generation running. Choose **Stop cloud generation** to stop the current round.
4. Open the creation panel to browse session tasks and search account works with `dongleya_list_works`. Use `dongleya_get_account` for available credits. Sign in with the same account to open works online.

Select **Open work** to open the work in your browser. Edit and publish on the Dongleya website. Opening the sidebar does not download draft source.

When you first connect from settings, a conversation card or an upload, the authorization page lists the available optional permissions. Select the ones you need or leave them all unchecked for basic access. To grant more later, select **Add permissions**, keep your existing permissions and select at least one new permission on the website. Once all permissions are granted, use the link to manage access and budgets. Handle active tasks before changing credentials. A new grant cannot control previous tasks. For a configured token, update the plugin configuration. Check [tokens and budgets](https://dongleya.qq.com/tokens) if a submission is unconfirmed. Browser credentials and a limited task index are saved in DSH credentials. The plugin retains request bodies briefly in memory for retries. DSH may keep conversation and tool history.

## Installation

### 4-Step Visual Guide (DSH Desktop / Web)
1. Click **Plugins** in the left sidebar;
2. Click **+ Add plugin** in the top-right;
3. Enter `dsh-dongleya` and click **Install**;
4. Click **Enable now** once installed.

<p align="center">
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png" width="32%" alt="Steps 1-2: Open Plugins and click Add plugin"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png" width="32%" alt="Step 3: Enter dsh-dongleya and click Install"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png" width="32%" alt="Step 4: Click Enable now"></a>
</p>

### DSH CLI (`dsh web` / Desktop CLI)
```sh
dsh plugin --profile web add dsh-dongleya
# For Desktop CLI profile:
# dsh plugin --profile desktop add dsh-dongleya
# or from GitHub:
# dsh plugin --profile web add github:beacon-ai-labs/dsh-dongleya
```

> You can also add this repository's index URL directly in DSH **Plugins → Discover → Add Index Source**:
> `https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/index.json`

## Development

```sh
npm install
npm run typecheck
npm test
```

## License

MIT

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
