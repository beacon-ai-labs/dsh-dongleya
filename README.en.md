# dsh-dongleya

[中文](README.zh.md) | English

A **DeepSeek Harness (DSH)** plugin by the [Dongleya](https://dongleya.qq.com) team. Build interactive courseware, 3D demos, educational games and picture books locally without a Dongleya login. Connect your account for optional HTML draft uploads, browser previews and cloud creation. DSH model charges may still apply.

[Installation](#installation) · [Cloud creation](#cloud-creation) · [Featured creations](#featured-creations) · [Tools](#tools)

## Quick start

Install and enable the plugin, then send one of these prompts to DSH.

| Goal | Try this prompt | Access |
| --- | --- | --- |
| Create locally | Follow the Dongleya guidelines to build a fractions lesson. Let me drag a slider to change the denominator and see a circle split into equal parts. | No Dongleya sign-in required |
| Upload existing HTML | Check `index.html` in the current folder, upload it to Dongleya as a draft and give me a preview link. | Connect your account |
| Create in the cloud (v0.2.0+) | Use Dongleya Cloud to create an interactive fractions lesson. Let me click slices of a circle to color them and show the fraction I’ve colored as I go. | Cloud creation |

**Generating, revising and submitting answers may use creation credits from your connected Dongleya account.** After signing in, you still confirm each creation request. Your work stays private until you publish it on the Dongleya website.

## Featured creations

Click a cover to try the work in your browser.

<p align="center">
  <a href="https://dongleya.qq.com/community/items/plaza_mxn30j0r_y4dj" title="Flying Whale Town · 3D Demo"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-whale-town.webp" width="48.2%" alt="Flying Whale Town · 3D Demo"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxn5vrm3_6l9v" title="Mechanical Valley · Physics Lab · 3D Demo"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-mechanical-valley.webp" width="48.2%" alt="Mechanical Valley · Physics Lab · 3D Demo"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxidid4y_kd3i" title="Natural History of a Cat · Interactive Simulation"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-cat-science.webp" width="48.2%" alt="Natural History of a Cat · Interactive Simulation"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhleo63_gq6t" title="Acid-Base Titration Lab · Science Experiment"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-acid-base-ar.webp" width="48.2%" alt="Acid-Base Titration Lab · Science Experiment"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhetx1b_11vf" title="Trust Me, The Bridge Holds · Educational Game"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/game-bridge-challenge.webp" width="48.2%" alt="Trust Me, The Bridge Holds · Educational Game"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxg4r75v_sz3n" title="Myself · Interactive Picture Book"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/book-myself.webp" width="48.2%" alt="Myself · Interactive Picture Book"></a>
</p>

## Installation

### DSH desktop and web

1. Select **Plugins** in the sidebar, then **+ Add plugin**.
2. Enter `dsh-dongleya` and select **Install**.
3. Select **Enable now**. If you already closed the dialog, enable Dongleya under **Installed plugins**.

**Cloud creation requires plugin v0.2.0 or later.** Go to **Plugins → Installed → Dongleya** to check your version, check for updates or enable background updates. If DSH installs an earlier release during its waiting period for new packages, you can specify a version already available on npm.

<details>
<summary>View installation screenshots</summary>

<p align="center">
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png" width="32%" alt="Steps 1-2: Open Plugins and click Add plugin"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png" width="32%" alt="Step 3: Enter dsh-dongleya and click Install"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png" width="32%" alt="Step 4: Click Enable now"></a>
</p>

</details>

### Command line

```sh
# Web
dsh plugin --profile web add dsh-dongleya
# Desktop
dsh plugin --profile desktop add dsh-dongleya
# Install from GitHub for the web profile
dsh plugin --profile web add github:beacon-ai-labs/dsh-dongleya
```

You can also enter the following URL in **Plugins → Discover → Add Index Source**.

```text
https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/index.json
```

## Cloud creation

### Connect your account

Select **Sign in with Dongleya** on a chat card or in plugin settings. Check the account and budget on the website, select all the permissions you need in one visit, then confirm and return to DSH.

- For uploads alone, leave all optional permissions unchecked.
- Choose **Cloud creation** to create, track and stop tasks. If your site lists them separately, select the actions you need. Existing grants stay unchanged. With write-only access, follow progress on the website.
- Access to your works and account balance is optional. Checking credits does not authorize spending.

On sites with grouped permissions, the initial daily budget for cloud creation is 50 credits. Existing settings are preserved. Check the amount shown on the website and adjust it under **Personal tokens**. Reaching the app or shared account limit pauses new tasks and revisions. Running tasks and replies can continue and may exceed the budget. Usage resets at midnight Beijing time.

To **Add permissions** later, use plugin settings. Keep the existing permissions selected and add at least one more. Finish or stop active tasks before changing credentials. A new grant cannot control tasks from the old one. If you use a configured token, update it in plugin settings. You can [manage tokens and budgets](https://dongleya.qq.com/tokens) on the website.

### Review the brief and open the result

1. **Review the brief.** “Use Dongleya Cloud” selects the tool. For interactive courseware, choose **Interactive Simulation**. If the format is unclear, the card shows **Automatic**. Use **Edit brief and format**, then **Save for review**. Check the wording, format, site and credit notice before choosing **Confirm and create**. Confirmation expires after two minutes without submitting. For the next 15 minutes, choose **Review again** to recover the saved brief while the plugin and connection remain active.
2. **Follow progress.** If Dongleya asks a question, answer on the card and choose **Submit and continue**. During generation, select **More** to open the task online or open the creation panel in supported DSH clients.
3. **Open your work.** Select **Open work** on the result card. Sign in to the same account in your browser to view, edit or publish. In the panel, switch between **Session tasks** and **My works** to find a work. Opening the panel does not download draft source.

**What if tracking pauses?** DSH waits for up to five long polls or 260 seconds at a time. When that limit is reached or you choose **Pause tracking**, cloud generation may continue. **Continue tracking** checks the latest round first. **Stop cloud generation** targets only the specified round. If a submission is uncertain, choose **Check original request** on the original card. This retries with the same submission key and may use credits. Avoid starting a duplicate task.

After a rejection, a saved brief can be reviewed and confirmed again for 15 minutes if the card offers that option. If the outcome is unknown and the original request cannot be retried, check the task and credit history on the website. Only then select **Allow a new request** if available. This does not submit or cancel anything. A new request may cost credits again.

**How do I find a task in a new chat?** On supported sites, ask for a previous task by topic or status. Only tasks under your current grant are visible. Choose **Check task** for the latest state. Works marked for revision can be continued in their original task. On older sites, use the original task ID or reopen the original chat.

## Local creation and drafts

The bundled `dly-html` skill guides DSH in building a self-contained `index.html` for desktop, tablet and mobile. Before uploading, the plugin checks viewport declarations, references to local files and file size. You can also request a standalone static check.

You can update an existing draft or ask DSH to retrieve the available HTML source of an unpublished work you uploaded.

## Tools

| Tool | Purpose |
| --- | --- |
| `dongleya_create_task` | Show the brief for confirmation, then start or revise a cloud task |
| `dongleya_list_tasks` | Find tasks by keyword, status and cursor under the current grant on supported sites |
| `dongleya_wait_task` | Check progress, questions and results. With write access, it may also save pending results |
| `dongleya_stop_task` | Stop the specified round of a task |
| `dongleya_list_works` | Search and page through works in your account |
| `dongleya_get_account` | Check your display name and available creation credits |
| `dongleya_audit_html` | Run static checks on a local HTML file |
| `dongleya_upload_work` | Upload a draft and get a preview link, or pass `target_creation_id` to update a draft |
| `dongleya_list_drafts` | List your unpublished uploads |
| `dongleya_get_draft_source` | Retrieve the source of an eligible HTML draft |
| `dongleya_login` / `dongleya_login_wait` | Start browser authorization and wait for the result |
| `dongleya_whoami` / `dongleya_logout` | Check the connected account or sign out and request token revocation |

Browser authorization uses OAuth 2.0 with PKCE. The plugin stores credentials and a limited task index in the DSH credential store. It briefly keeps the original request in memory for retries. DSH may retain chat history and tool arguments.

## Development

```sh
npm install
npm run typecheck
npm test
```

## License

MIT

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
