# 懂了鸭互动创作（dsh-dongleya）

中文 | [English](README.en.md)

面向 **DeepSeek Harness（DSH）** 的 [懂了鸭](https://dongleya.qq.com) 官方互动创作插件。

内置懂了鸭互动创作规范 `dly-html` Skill 与本地静态检查工具，**免登录**即可制作适合电脑、平板与手机多端适配的自包含 `index.html` 互动课件、3D 演示、知识小游戏与绘本；需要在线多端预览、生成分享链接或保存云端草稿时，支持通过**一键浏览器授权**自动连接懂了鸭账号，并支持在插件设置中**检查更新与后台自动更新**。

## 作品效果精选

点击任意封面即可在懂了鸭社区直接体验在线互动效果；装好插件后，也可以直接用自然语言让 DSH 照着懂了鸭规范帮你做同款动态课件、3D 场景、小游戏或绘本：

<p align="center">
  <a href="https://dongleya.qq.com/community/items/plaza_mxn30j0r_y4dj" title="飞鲸小镇 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-whale-town.webp" width="48.2%" alt="飞鲸小镇 · 3D 演示"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxn5vrm3_6l9v" title="机械山谷 · 物理观察 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-mechanical-valley.webp" width="48.2%" alt="机械山谷 · 物理观察 · 3D 演示"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxidid4y_kd3i" title="一只猫的自然史 · 观察站 · 动态课件"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-cat-science.webp" width="48.2%" alt="一只猫的自然史 · 观察站 · 动态课件"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhleo63_gq6t" title="酸碱滴定实验台 · 一元强弱酸滴定三组对照 AR · 科学实验"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-acid-base-ar.webp" width="48.2%" alt="酸碱滴定实验台 · 科学实验"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhetx1b_11vf" title="信我，桥能过 · 知识小游戏"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/game-bridge-challenge.webp" width="48.2%" alt="信我，桥能过 · 知识小游戏"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxg4r75v_sz3n" title="我自己 · 互动绘本"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/book-myself.webp" width="48.2%" alt="我自己 · 互动绘本"></a>
</p>

## 核心功能

- **免登录本地创作与多端检查**
  - 自动注入 `dly-html` 创作规范（`skills/dly-html/SKILL.md`），覆盖电脑（`1440×810`、`1024×768`）、平板（`768×1024`）与手机（`352×447`、`390×753`）五档内容区视口。
  - `dongleya_audit_html`：检查 `index.html` 是否单文件自包含、是否具备视口声明、是否误引未内联本地资源或超出体积限制。
- **一键浏览器授权登录（免复制个人令牌）**
  - `dongleya_login` 与 `dongleya_login_wait`：打开懂了鸭授权页确认后自动回传隔离的 `dlya_at_` 个人令牌，安全保存在 DSH 本地凭据库中。
  - 支持在对话授权卡片及设置区一键连接与退出懂了鸭账号。
- **云端草稿上传与源码同步**
  - `dongleya_upload_work`：自动执行本地静态审计后两段式上传至懂了鸭保存为云端未发布草稿（支持传入 `target_creation_id` 更新已有草稿），返回多端预览与发布链接。
  - `dongleya_list_drafts` 与 `dongleya_get_draft_source`：查看当前账号未发布草稿列表，并拉取源码到本地工作区继续修改。
  - `dongleya_whoami` 与 `dongleya_logout`：查看已连接账号资料，退出登录时同步撤销远端令牌。
- **插件内置检查更新与自动更新**
  - 在「插件 → 已安装插件 → 懂了鸭互动创作」配置区支持查看当前版本、开启/关闭后台自动更新及手动一键升级。

| 工具名称 | 说明 |
| --- | --- |
| `dongleya_audit_html` | 免登录本地检查 `index.html` 自包含与多端适配规范 |
| `dongleya_upload_work` | 上传本地作品到懂了鸭云端草稿并生成多端预览链接 |
| `dongleya_list_drafts` | 列出当前账号未发布的云端草稿 |
| `dongleya_get_draft_source` | 拉取指定草稿源码到本地继续编辑 |
| `dongleya_login` / `dongleya_login_wait` | 发起并等待懂了鸭浏览器一键授权 |
| `dongleya_whoami` / `dongleya_logout` | 查看已连接账号信息或退出并撤销令牌 |

## 安装方式

### DeepSeek Harness 桌面端 / 网页端四步安装

1. 在左侧栏点 **插件**；
2. 点击右上角 **＋ 添加插件**；

![第 1、2 步：在左侧栏点「插件」，再点右上角「＋ 添加插件」](https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-1-2.png)

3. 在 **包名或地址** 中输入 `dsh-dongleya`（如需立刻安装刚发布不久的新版本，可输入带版本号的 `dsh-dongleya@0.1.1`），点击 **安装**；
4. 安装完成后点击 **立即启用** 即可开始创作。

<p align="center">
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-3.png" width="48%" alt="第 3 步：输入 dsh-dongleya 后点击安装"></a>
  <a href="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/install-step-4.png" width="48%" alt="第 4 步：安装完成后点击立即启用"></a>
</p>

<details>
<summary>安装小贴士：刚发的新版本为什么默认装成了上一版？或关闭窗口后去哪启用？</summary>

- **新版本观察期提示**：DSH 内置的 pnpm 供应链安全策略会对刚发布不久的新版本设观察期，期间直接填 `dsh-dongleya` 会先装上一版；如需立刻使用最新版，在输入框填写带版本号的 `dsh-dongleya@0.1.1` 即可（也可以在启用后进插件配置区点「检查更新 / 立即更新」）。
- **还没点「立即启用」就关掉了弹窗？** 打开左侧栏「插件」，在「已安装插件」中找到 **懂了鸭互动创作**，打开右侧开关即可。

</details>

### 命令行（`dsh web` / 桌面端 CLI）
```sh
dsh plugin --profile web add dsh-dongleya
# 如使用桌面端 CLI，将 profile 改为 desktop：
# dsh plugin --profile desktop add dsh-dongleya
# 或从 GitHub 安装：
# dsh plugin --profile web add github:beacon-ai-labs/dsh-dongleya
```

> 也可在 DSH「插件 → 发现 → 添加索引源」中直接填入本仓库索引地址，立即搜索与安装：
> `https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/index.json`

## 快速上手

1. 启用插件后，直接在对话中说：**「帮我用懂了鸭规范做一个小学生《三角形内角和》动态互动课件」**（此步无需登录）。
2. 生成完成后，可以说：**「帮我检查并上传到懂了鸭生成多端预览链接」**。
3. 若尚未连接账号，点击对话卡片中的**「去懂了鸭登录并授权」**完成微信或手机号登录确认，插件会自动回传令牌并继续上传。

## 开源协议

MIT

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
