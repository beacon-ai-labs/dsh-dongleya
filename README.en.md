# dsh-dongleya

[中文](README.zh.md) | English

Official [Dongleya](https://dongleya.qq.com) plugin for **DeepSeek Harness (DSH)**.

Create self-contained interactive courseware, 3D demos, educational games, picture books, and HTML5 works locally using the bundled `dly-html` skill, audit multi-device responsiveness without logging in, and connect your Dongleya account via one-click OAuth2 PKCE browser authorization to upload cloud drafts and manage works.

## Features

- **Offline Creation & Static Audit (No Login Required)**
  - Registers the `dly-html` skill (`skills/dly-html/SKILL.md`) covering responsive layout rules across desktop (`1440×810`, `1024×768`), tablet (`768×1024`), and mobile (`352×447`, `390×753`) viewports.
  - `dongleya_audit_html`: validates self-contained `index.html` structure, viewport meta declarations, inline asset constraints, and file size limits.
- **One-Click OAuth2 PKCE Browser Sign-In**
  - `dongleya_login` & `dongleya_login_wait`: opens Dongleya authorization in your browser and exchanges a single-use code + PKCE verifier for an isolated `dlya_at_` personal agent token stored in DSH `ctx.credentials`.
  - Settings panel account card + inline chat authorization card.
- **Cloud Draft Upload & Source Sync**
  - `dongleya_upload_work`: runs static audit and uploads self-contained `index.html` to Dongleya as an unpublished draft (or updates an existing draft via `target_creation_id`), returning the online multi-device preview URL.
  - `dongleya_list_drafts` & `dongleya_get_draft_source`: lists unpublished cloud drafts and downloads draft HTML into your workspace for further editing.
  - `dongleya_whoami` & `dongleya_logout`: inspects the connected account and revokes the issued token on sign-out.

## Installation

### DeepSeek Harness Desktop
1. Open **Plugins → Add Plugin**.
2. Enter `dsh-dongleya` (or `github:beacon-ai-labs/dsh-dongleya`, or search `dsh-dongleya` in the plugin market).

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
