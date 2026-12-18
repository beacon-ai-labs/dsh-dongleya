# 懂了鸭互动创作（dsh-dongleya）

中文 | [English](README.en.md)

面向 **DeepSeek Harness（DSH）** 的 [懂了鸭](https://dongleya.qq.com) 官方互动创作插件。

内置懂了鸭互动创作规范 `dly-html` Skill 与本地静态检查工具，**免登录**即可制作适合电脑、平板与手机多端适配的自包含 `index.html` 互动课件、3D 演示、知识小游戏与绘本；需要在线多端预览、生成分享链接或保存云端草稿时，支持通过**一键浏览器授权**自动连接懂了鸭账号。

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

| 工具名称 | 说明 |
| --- | --- |
| `dongleya_audit_html` | 免登录本地检查 `index.html` 自包含与多端适配规范 |
| `dongleya_upload_work` | 上传本地作品到懂了鸭云端草稿并生成多端预览链接 |
| `dongleya_list_drafts` | 列出当前账号未发布的云端草稿 |
| `dongleya_get_draft_source` | 拉取指定草稿源码到本地继续编辑 |
| `dongleya_login` / `dongleya_login_wait` | 发起并等待懂了鸭浏览器一键授权 |
| `dongleya_whoami` / `dongleya_logout` | 查看已连接账号信息或退出并撤销令牌 |

## 安装方式

### DeepSeek Harness 桌面端
1. 打开 **插件 → 添加插件**；
2. 输入 `dsh-dongleya`（或 `github:beacon-ai-labs/dsh-dongleya`，也可在插件市场搜索 `dsh-dongleya` 或「懂了鸭」）。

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
