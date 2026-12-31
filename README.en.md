# AhaDuck Interactive Creation (dsh-dongleya)

[中文](README.zh.md) | English

**Browse Dongleya Plaza without signing in. Click a cover to play right in your browser.**

Open **Dongleya** in the **DeepSeek Harness (DSH)** sidebar to try a game, run a science experiment or read an interactive picture book. Curious about how a lever works? Search for `杠杆原理` (the lever principle) and drag the weights to balance the beam.

[AhaDuck (Dongleya)](https://dongleya.qq.com) is an AI companion for young learners. With this official plugin from the Dongleya team, you can also describe an idea in your own words to create an interactive lesson, simulation or 3D demo.

[Installation](#installation) · [Quick start](#quick-start) · [Featured creations](#featured-creations) · [Cloud creation](#cloud-creation) · [Tools](#tools)

## Quick start

### Find something to play

1. In DSH versions with sidebar panels, select **Dongleya** to open **Discover**. You don’t need a Dongleya account.
2. Browse **Recommended** or **Latest**, search by keyword, or pick a category such as **Picture books**, **Mathematics** or **Experiments**. Open **All categories** to find **Featured collections** such as **Poetry Scroll** and **Career Park**.
3. Click a cover, a title or **Play on Dongleya** to open the work in your browser. Switch back to DSH to continue where you left off. Choose **View all** to clear the category filter.

![Dongleya Plaza with category shortcuts, public works and a Play on Dongleya button on each card](https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/assets/screenshot-plaza-en.png)

Public browsing sends no Dongleya account credentials. Outbound links identify the plugin as the source. **My cloud works** requires a connected account with permission to read your works. You can switch back to **Discover** at any time.

### Create your own work

In DSH, tell AhaDuck what you want to create, who it is for and how you want people to interact with it. Replace `[topic]` with a question you want to explore.

> Use Dongleya to create an interactive science activity about [topic] for third graders. Let children make a prediction, experiment and discover whether their prediction was right.

When you ask Dongleya to create a new work, the plugin offers cloud creation first. Cloud creation requires a connected account and your confirmation. Your work is saved as a private draft by default. You decide whether to publish it. You can also build editable HTML5 projects locally without signing in to Dongleya.

1. **Describe your idea.** Share the topic, audience and interactions, or let Dongleya choose a suitable format.
2. **Confirm your request.** The first time you use cloud creation, connect your account and grant access. Review the brief and credit notice on the card, then select **Confirm and create**.
3. **Explore your creation.** Follow progress on the chat card. Once your work is ready, select **Open work** to explore, edit or publish it in your browser.

### More ways to create

| Goal | Example prompt | Access |
| --- | --- | --- |
| Cloud creation | Use Dongleya to turn this concept into a hands-on interactive experience. | Cloud creation permission |
| Local creation | Create an editable HTML5 project that runs offline. | No Dongleya sign-in required |
| Save existing work | Check `index.html` in the current folder and upload it to Dongleya as a private draft. | Connected Dongleya account |

Cloud creation sends only your text brief. It does not automatically upload local files. **Generating, revising and submitting answers may use creation credits from your connected Dongleya account.** DSH model charges are separate.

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

**Compatibility** Dongleya supports the DSH 0.2 series from 0.2.1-rc.1, the 0.3 series, and the 0.4 series from `0.4.0-rc.1`. The manifest declares the minimum version in `engines.dsh` and includes that 0.4 release candidate in all five DSH `peerDependencies`.

### DSH desktop and web

1. Select **Plugins** in the sidebar, then **+ Add plugin**.
2. Enter `dsh-dongleya` and select **Install**.
3. Select **Enable now**. If you already closed the dialog, enable Dongleya under **Plugins → My plugins** (or **Installed** in older versions).

**Cloud creation requires plugin v0.2.0 or later.** If DSH installs an earlier release during its waiting period for new packages, you can specify a version already available on npm.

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

### Updating the plugin

Open Dongleya settings under **Plugins → My plugins** (or **Installed** in older versions) to check the installed version and source.

- **npm** Select **Check for updates**. If DSH supports in-place updates, select **Update now** or enable **Auto-update**. Restart DSH if prompted and check the version again.
- **Git** If DSH supports Git updates and you installed via GitHub shorthand or HTTPS with a full commit pinned at the root of the official repository, select **Check for updates**, then **Update now**. DSH installs the commit recorded in the official npm release and keeps the Git source. Git updates are manual. Restart DSH if prompted.
  If you only see **Check npm version**, open Dongleya in the original index under **Plugins → Discover** and select **Update** if available. For SSH, other repositories or branches, update through the original source.
- **Package archive or local folder** Get the new archive from the original release page or update the local folder. Back up your settings and follow the DSH prompts to reinstall using the absolute path to the archive or folder.

If an installation fails and the previous version is still listed but disabled, select **Enable plugin**. Check your connection and write permissions for the installation directory before checking for updates again.

**Check npm version** only looks up the release on npm. Git indexes, archives and local folders can have different versions. Checking leaves the installation source unchanged.

## Cloud creation

### Connect your account

Select **Sign in with Dongleya** on a chat card or in plugin settings. Check the account and budget on the website, select all the permissions you need in one visit, then confirm and return to DSH.

- For uploads alone, leave all optional permissions unchecked.
- Choose **Cloud creation** to create, track and stop tasks. If your site lists them separately, select the actions you need. Existing grants stay unchanged. With write-only access, follow progress on the website.
- Access to your works and account balance is optional. Checking credits does not authorize spending.

On sites with grouped permissions, the initial daily budget for cloud creation is 50 credits. Existing settings are preserved. Check the amount shown on the website and adjust it under **Personal tokens**. Reaching the app or shared account limit pauses new tasks and revisions. Running tasks and replies can continue and may exceed the budget. Usage resets at midnight Beijing time.

To **Add permissions** later, use plugin settings. Keep the existing permissions selected and add at least one more. Finish or stop active tasks before changing credentials. A new grant cannot control tasks from the old one. If you use a configured token, update it in plugin settings. You can [manage tokens and budgets](https://dongleya.qq.com/tokens) on the website.

### Review the brief and open the result

When you connect from a new creation card, return to the original chat. After verification, an eligible brief automatically returns for approval. You do not need to send a message. Older tasks and uncertain submissions are never replayed on sign-in. If verification is temporarily unavailable, choose **Verify connection again** on the card before the brief expires. Signing in from settings or a different card does not authorize the original request.

1. **Review the brief.** “Use Dongleya Cloud” selects the tool. For interactive courseware, choose **Interactive Simulation**. If the format is unclear, the card shows **Automatic**. Use **Edit brief and format**, then **Save for review**. Check the wording, format, site and credit notice before choosing **Confirm and create**. Confirmation expires after two minutes without submitting. For the next 15 minutes, choose **Review again** to recover the saved brief while the plugin and connection remain active.
2. **Follow progress.** Generation starts only after you confirm. Supported clients show the card near the input or at the end of the turn even with tool details collapsed. Confirm once to submit and track the task where permitted. Follow submission and progress below the original reply. Elapsed time starts when the current tracking session begins. If Dongleya asks a question, answer on the card and choose **Submit and continue**. During generation, select **More** to open the task online or open the creation panel in supported DSH clients.
3. **Open your work.** The live card shows the confirmed title and result. An earlier chat message can predate the result. Select **Open work** on the result card. Sign in to the same account in your browser to view, edit or publish. In the panel, switch between **Session tasks** and **My works** to find a work. Opening the panel does not download draft source.

**What happens when I reopen a chat?** On the same connection, the plugin first restores the title, draft status and Open action from saved results. They reflect the work when the result arrived. For older records with only a completion status, supported clients can check the original task and round once without resubmitting. If the connection changed or the work is unavailable, check Dongleya with the original account.

**How do long tasks work?** If your creation is still in progress after the initial wait, the plugin checks periodically in the background. Return to the original chat for questions or results. Tracking ends when the plugin exits, the connection changes or the limit is reached. Checking a completed task can finish saving your work.

<details>
<summary>View polling intervals, time limits and concurrent task limits</summary>

- After confirmation or **Continue tracking**, the plugin waits for up to five long polls or 260 seconds in the foreground.
- If the same round is still running, the plugin checks in the background after 30 seconds, then 60 seconds, then every 120 seconds, for up to 15 checks or 30 minutes. Rate limits can extend these intervals.
- The plugin can track up to two tasks in the foreground and eight in the background at a time.
- If a task is complete but the work is unavailable, the plugin can check twice more within the tracking limits, waiting two seconds and then four seconds.

</details>

**Where are notifications?** In hosts that support cards above the chat input, return to the same chat for pending confirmations, submission issues and results. **Dismiss notification** hides the reminder. It keeps the work and does not cancel or resubmit a task.

**What if tracking pauses?** Choosing **Pause tracking** keeps tracking off until you resume. Cloud generation may continue. **Continue tracking** checks the latest round first. **Stop cloud generation** targets only the specified round. If a submission is uncertain, choose **Check original request** on the original card. This retries with the same submission key and may use credits. Avoid starting a duplicate task.

After a rejection, a saved brief can be reviewed and confirmed again for 15 minutes if the card offers that option. If the outcome is unknown and the original request cannot be retried, check the task and credit history on the website. Only then select **Allow a new request** if available. This does not submit or cancel anything. A new request may cost credits again.

**How do I find a task in a new chat?** On supported sites, ask for a previous task by topic or status. Only tasks under your current grant are visible. Choose **Check task** for the latest state. Works marked for revision can be continued in their original task. On older sites, use the original task ID or reopen the original chat.

## Local creation and drafts

The bundled `dly-html` skill guides DSH in building a self-contained `index.html` for phones first. With a browser, check interactions and feedback at 390×844 and then 1440×810 by default. Add sizes for specific requests or layout risks. Keep core controls reachable even at 352×447. Static scans do not run the page. Browser checks and real-device tests are separate. Before uploading, the plugin checks viewport declarations, references to local files and file size. You can also request a standalone static check.

To save a local file, connect in plugin settings and tell DSH which file to upload. This saves a private draft without regenerating or publishing it. Local-only creation requires no login. You can update an existing draft or ask DSH to retrieve the available HTML source of an unpublished work you uploaded.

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

Browser sign-in uses OAuth 2.0 with PKCE. New device grants last up to 30 days. The plugin refreshes short-lived access tokens as needed. Existing grants keep their original expiry after an upgrade. You manage manually configured tokens. Signing out clears the local connection and requests device revocation. If revocation is unconfirmed, disconnect the device on the Dongleya personal tokens page.

The DSH credential store keeps credentials and a limited task index per site. On each index write, the plugin keeps up to 50 finished entries from the last seven days, including titles, types, publication status and verified site paths when available. It briefly keeps the original request in memory for retries. DSH may retain chat history and tool arguments.

## Development

```sh
npm install
npm run typecheck
npm test
```

## License

MIT

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
