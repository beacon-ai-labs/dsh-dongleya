# 懂了鸭互动创作（dsh-dongleya）

中文 | [English](README.en.md)

[懂了鸭](https://dongleya.qq.com) 官方 **DeepSeek Harness（DSH）** 插件。在对话里制作互动课件、3D 演示、知识小游戏和绘本。默认在本地生成 HTML，也可以把现有作品上传预览，或直接交给懂了鸭云端创作。

[安装插件](#安装方式) · [云端创作指南](#云端创作指南) · [作品效果精选](#作品效果精选) · [工具列表](#工具列表)

## 快速上手

安装并启用插件后，选一句发给 DSH。

| 你想做什么 | 可以这样说 | 需要的权限 |
| --- | --- | --- |
| 本地制作 | 帮我按懂了鸭规范做一个分数互动课件。拖动滑块改变分母，观察圆形如何等分。 | 无需登录懂了鸭 |
| 上传已有 HTML | 检查当前目录的 `index.html`，上传到懂了鸭保存为草稿，给我预览链接。 | 连接账号即可 |
| 云端生成（v0.2.0 起） | 请用懂了鸭云端制作一份分数互动课件。点击扇形给它上色，实时显示涂色部分占几分之几。 | 创建与续改。建议同时勾选查询进度和结果 |

**云端生成、续改和提交追问答案都可能从当前连接的懂了鸭账号扣除创作积分。** 连接账号后仍需确认生成。作品保存为私有草稿，由你在懂了鸭网站决定是否发布。

## 作品效果精选

点击封面，在浏览器里体验互动作品。

<p align="center">
  <a href="https://dongleya.qq.com/community/items/plaza_mxn30j0r_y4dj" title="飞鲸小镇 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-whale-town.webp" width="48.2%" alt="飞鲸小镇 · 3D 演示"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxn5vrm3_6l9v" title="机械山谷 · 物理观察 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-mechanical-valley.webp" width="48.2%" alt="机械山谷 · 物理观察 · 3D 演示"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxidid4y_kd3i" title="一只猫的自然史 · 观察站 · 动态课件"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-cat-science.webp" width="48.2%" alt="一只猫的自然史 · 观察站 · 动态课件"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhleo63_gq6t" title="酸碱滴定实验台 · 一元强弱酸滴定三组对照 AR · 科学实验"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-acid-base-ar.webp" width="48.2%" alt="酸碱滴定实验台 · 科学实验"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhetx1b_11vf" title="信我，桥能过 · 知识小游戏"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/game-bridge-challenge.webp" width="48.2%" alt="信我，桥能过 · 知识小游戏"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxg4r75v_sz3n" title="我自己 · 互动绘本"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/book-myself.webp" width="48.2%" alt="我自己 · 互动绘本"></a>
</p>

## 安装方式

### DSH 桌面端和网页版

1. 在左侧栏点「插件」，再点右上角「＋ 添加插件」。
2. 在「包名或地址」中输入 `dsh-dongleya`，点击「安装」。
3. 安装完成后点「立即启用」。如果已经关闭弹窗，可在「已安装插件」里打开「懂了鸭互动创作」右侧的开关。

**云端创作需要插件 v0.2.0 或更高版本。** 在「插件 → 已安装插件 → 懂了鸭互动创作」中查看当前版本、检查更新或开启后台自动更新。DSH 在新版本观察期内可能安装上一版，也可以在安装时指定 npm 上已有的完整版本号。

<details>
<summary>查看安装截图</summary>

![第 1、2 步：在左侧栏点「插件」，再点右上角「＋ 添加插件」](https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png)

<p align="center">
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png" width="48%" alt="第 3 步：输入 dsh-dongleya 后点击安装"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png" width="48%" alt="第 4 步：安装完成后点击立即启用"></a>
</p>

</details>

### 命令行

```sh
# 网页端
dsh plugin --profile web add dsh-dongleya
# 桌面端
dsh plugin --profile desktop add dsh-dongleya
# 从 GitHub 安装到网页端
dsh plugin --profile web add github:beacon-ai-labs/dsh-dongleya
```

也可以在 DSH「插件 → 发现 → 添加索引源」中填入以下地址。

```text
https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/index.json
```

## 云端创作指南

### 连接账号与选择权限

首次使用时，点击对话卡片或插件设置中的「去懂了鸭登录并授权」。在网页上核对账号和预算，**一次勾选所需权限**，确认后回到 DSH。

- 只上传本地作品时，可以不勾选任何附加权限。
- 想在 DSH 里生成并收到作品卡片，勾选「创建与续改」和「查询进度和结果」。只授权创建时，需到网页跟踪任务。
- 还可以按需勾选「停止指定轮次」「查询作品」「查询积分」。例如，授权后可以问「帮我查一下懂了鸭还剩多少创作积分」。

以后需要更多权限时，在插件设置点「补充权限」，保留已有勾选并至少新增一项。更换授权后无法接管旧授权的任务，请先处理进行中的任务。使用固定令牌时，请在插件配置中更新令牌。你可以随时[管理授权和预算](https://dongleya.qq.com/tokens)。

### 从确认需求到打开作品

1. **核对需求。** 「请用懂了鸭云端」用于选择工具。确认卡会展示准备发送的创作需求。检查内容、作品形式和自定义站点，确认无误后点「确认并生成」。在 DSH 对话中，等待确认超过 2 分钟会自动取消，需求尚未提交。
2. **查看进度。** 如果云端需要补充信息，在卡片上选择或填写答案，点「提交并继续」。生成期间点「更多」可以到网页查看任务，或在支持侧栏的 DSH 中打开创作侧栏。
3. **打开作品。** 生成完成后，点作品卡片上的「打开作品」，在浏览器中使用同一账号查看、编辑或发布。侧栏可切换「本次创作」和「我的作品」并搜索作品。打开侧栏不会下载草稿源码。

**等待暂停了怎么办？** 每次最多等待 5 次长轮询或 260 秒。等待超时或点击「取消等待」只会暂停本地查询，云端可能仍在生成。点「继续等待」即可跟踪原任务。要结束本轮，请点「停止云端生成」。如果提交结果不明，先在网页核实，避免重复创建。

## 本地制作与草稿

插件内置 `dly-html` 创作规范，指导 DSH 生成自包含的 `index.html`，适配电脑、平板和手机。上传前，插件会静态检查视口声明、未内联的本地资源和文件大小。你也可以单独要求检查。

已有草稿可以按需更新。对于本人上传且尚未发布的 HTML 草稿，还可以请求取回可用的源码到本地工作区。

## 工具列表

| 工具 | 用途 |
| --- | --- |
| `dongleya_create_task` | 展示待确认的需求，确认后新建或续改云端任务 |
| `dongleya_wait_task` | 查询进度、追问和本轮作品。有写权限时可能补存作品 |
| `dongleya_stop_task` | 停止指定任务的当前轮次 |
| `dongleya_list_works` | 搜索账号作品，按需翻页 |
| `dongleya_get_account` | 查询昵称和可用创作积分 |
| `dongleya_audit_html` | 静态检查本地单文件 HTML |
| `dongleya_upload_work` | 上传草稿并返回预览链接，传入 `target_creation_id` 可更新已有草稿 |
| `dongleya_list_drafts` | 列出本人上传且尚未发布的草稿 |
| `dongleya_get_draft_source` | 按需取回符合条件的 HTML 草稿源码 |
| `dongleya_login` / `dongleya_login_wait` | 发起浏览器授权并等待授权结果 |
| `dongleya_whoami` / `dongleya_logout` | 查看当前账号，或退出并请求撤销令牌 |

浏览器授权使用 OAuth 2.0 PKCE。插件在 DSH 凭据库保存授权和有限的任务索引。为支持重试，插件只在当前进程中短时保留原请求。DSH 本身可能保存对话与工具参数。

## 开源协议

MIT

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库并展示插件信息。
