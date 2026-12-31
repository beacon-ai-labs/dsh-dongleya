# 懂了鸭互动创作（dsh-dongleya）

中文 | [English](README.en.md)

**免登录逛懂了鸭广场，点开作品直接玩。**

在 **DeepSeek Harness（DSH）** 左栏打开「懂了鸭」，就能挑选公开作品，在浏览器里玩小游戏、做科学实验或读互动绘本。想试试杠杆怎么省力？搜「杠杆原理」，拖动砝码，看看怎样让两边平衡。

[懂了鸭](https://dongleya.qq.com)（AhaDuck）是面向青少年的 AI 伙伴。这款官方插件由懂了鸭团队开发。你也可以用自己的话描述想法，创作互动课件、交互模拟或 3D 演示。

[安装插件](#安装方式) · [快速上手](#快速上手) · [作品效果精选](#作品效果精选) · [云端创作指南](#云端创作指南) · [工具列表](#工具列表)

## 快速上手

### 逛广场，挑一个作品玩

1. 在支持左栏面板的 DSH 中，点击「懂了鸭」进入「发现广场」，无需登录懂了鸭。
2. 浏览「推荐」或「最新」，也可以按关键词搜索。想找一类作品？直接选「绘本」「数学」「做实验」等分类，或展开「全部分类」，在「特色合集」里找「古诗长卷」「职业乐园」等专题。
3. 点击封面、标题或「去懂了鸭玩」，浏览器会直接打开作品。玩完切回 DSH，继续从刚才的位置逛。点击「查看全部」即可取消分类筛选。

![懂了鸭广场的分类入口、公开作品和「去懂了鸭玩」按钮](https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/assets/screenshot-plaza.png)

公开浏览不携带懂了鸭账号凭据，外跳链接带有插件来源标记。查看「我的云端作品」需要连接账号并授予读取作品权限，随时可以切回「发现广场」。

### 创作自己的作品

在 DSH 对话中，告诉懂了鸭你想做什么、给谁使用，以及希望怎样互动。把下面的「主题」换成你感兴趣的问题。

> 用懂了鸭围绕「主题」做一个适合小学三年级孩子的互动科普作品。让孩子先猜一猜，再动手探索，看看自己的想法是否正确。

请懂了鸭创作新作品时，插件会优先推荐云端创作。云端生成需要连接账号并确认需求。作品默认保存为私有草稿，由你决定是否发布。也可以在本地制作可编辑的 HTML5 作品，无需登录懂了鸭。

1. **描述想法。** 说出主题、使用场景和互动方式，也可以让懂了鸭自动选择作品形式。
2. **确认需求。** 首次使用云端创作时，连接账号并授权。在卡片中核对需求和积分提示，点击「确认并生成」。
3. **体验作品。** 在对话卡片中查看创作进度。完成后点击「打开作品」，在浏览器中体验、编辑或发布。

### 更多创作方式

| 你想做什么 | 可以这样说 | 所需权限 |
| --- | --- | --- |
| 云端创作 | 用懂了鸭把这个知识点做成可以动手探索的互动作品。 | 云端创作权限 |
| 本地制作 | 在本地制作一个可以离线运行、自由修改的 HTML5 互动作品。 | 无需登录懂了鸭 |
| 保存已有作品 | 检查当前目录的 `index.html`，上传到懂了鸭保存为私有草稿。 | 连接懂了鸭账号 |

云端创作只发送文字需求，不会自动上传本地文件。**云端生成、续改和提交追问答案都可能从当前连接的懂了鸭账号扣除创作积分。** DSH 模型使用费用另计。

## 作品效果精选

点击封面，在浏览器里体验懂了鸭互动作品。

<p align="center">
  <a href="https://dongleya.qq.com/community/items/plaza_mxn30j0r_y4dj" title="飞鲸小镇 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-whale-town.webp" width="48.2%" alt="飞鲸小镇 · 3D 演示"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxn5vrm3_6l9v" title="机械山谷 · 物理观察 · 3D 演示"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/3d-mechanical-valley.webp" width="48.2%" alt="机械山谷 · 物理观察 · 3D 演示"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxidid4y_kd3i" title="一只猫的自然史 · 观察站 · 交互模拟"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-cat-science.webp" width="48.2%" alt="一只猫的自然史 · 观察站 · 交互模拟"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhleo63_gq6t" title="酸碱滴定实验台 · 一元强弱酸滴定三组对照 AR · 科学实验"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/courseware-acid-base-ar.webp" width="48.2%" alt="酸碱滴定实验台 · 科学实验"></a><br>
  <a href="https://dongleya.qq.com/community/items/plaza_mxhetx1b_11vf" title="信我，桥能过 · 知识小游戏"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/game-bridge-challenge.webp" width="48.2%" alt="信我，桥能过 · 知识小游戏"></a>
  <a href="https://dongleya.qq.com/community/items/plaza_mxg4r75v_sz3n" title="我自己 · 互动绘本"><img src="https://raw.githubusercontent.com/beacon-ai-labs/dsh-dongleya/main/.github/screenshots/works/book-myself.webp" width="48.2%" alt="我自己 · 互动绘本"></a>
</p>

## 安装方式

**兼容性**　支持 DSH 0.2.1-rc.1 起的 0.2 和 0.3 系列。DSH 0.4 从 `0.4.0-rc.1` 起纳入兼容范围。插件清单的 `engines.dsh` 声明最低版本，5 个 DSH 组件的 `peerDependencies` 包含该候选版本。

### DSH 桌面端和网页版

1. 在左侧栏点「插件」，再点右上角「＋ 添加插件」。
2. 在「包名或地址」中输入 `dsh-dongleya`，点击「安装」。
3. 安装完成后点「立即启用」。如果已经关闭弹窗，可在「插件 → 我的」（旧版为「已安装」）里打开「懂了鸭互动创作」右侧的开关。

**云端创作需要插件 v0.2.0 或更高版本。** DSH 在新版本观察期内可能安装上一版，也可以在安装时指定 npm 上已有的完整版本号。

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

### 更新插件

在「插件 → 我的 → 懂了鸭互动创作 → 设置」查看当前版本和安装来源。旧版 DSH 中「我的」可能显示为「已安装」。

- **npm 安装**　点击「检查更新」。宿主允许时，可点击「立即更新」或开启「自动更新」。若提示需要重启，重启 DSH 后再核对版本。
- **Git 安装**　如果通过 GitHub 简写或 HTTPS 安装并固定了官方仓库根目录的完整提交，且 DSH 支持 Git 更新，点击「检查更新」，发现新版后点击「立即更新」。DSH 会从原 Git 仓库安装 npm 正式版对应的提交，保留 Git 来源。Git 仅支持手动更新，提示重启时请重启 DSH。
  如果页面只显示「查看 npm 版本」，请到「插件 → 发现」打开原索引中的懂了鸭条目，有「更新」时点击并确认。使用 SSH、其他仓库或分支时，请通过原安装来源更新。
- **压缩包或本地目录**　从原发布页获取新包，或更新原目录。备份设置后，按 DSH 提示用新版压缩包或目录的绝对路径重新安装。

如果安装失败后旧版仍在列表中但已停用，请点击「启用插件」。检查网络连接和安装目录的写入权限后，再重新检查更新。

「查看 npm 版本」仅查询 npm 上发布的版本。Git 索引、压缩包和本地目录可能与 npm 不同步，查询不会切换安装来源。

## 云端创作指南

### 连接账号与选择权限

首次使用时，点击对话卡片或插件设置中的「去懂了鸭登录并授权」。在网页上核对账号和预算，**一次勾选所需权限**，确认后回到 DSH。

- 只上传本地作品时，可以不勾选任何附加权限。
- 选择「云端创作」可发起任务、查看进度和停止生成。若网页分项展示，按需勾选创建、查询和停止。旧授权不会自动增加权限，仅有创建权限时请到网页跟踪任务。
- 「作品库」和「账号与积分」可单独选择。查余额不会授权消费。

采用分组授权的站点首次启用云端创作时，每日预算默认为 50 积分，已有设置沿用原值。请以网页显示为准，在「个人令牌」中调整。应用或账号共享预算用完会暂停新建和续改，在途任务和待回答任务可继续，实际消耗可能超出预算。用量每天北京时间零点重置。

以后需要更多权限时，在插件设置点「补充权限」，保留已有勾选并至少新增一项。更换授权后无法接管旧授权的任务，请先处理进行中的任务。使用固定令牌时，请在插件配置中更新令牌。你可以随时[管理授权和预算](https://dongleya.qq.com/tokens)。

### 从确认需求到打开作品

从新建卡片发起授权后，回到原对话。账号、权限和本次授权核验通过后，仍有效的新建需求会自动进入确认。无需再发“已授权”或“继续”。旧任务和结果未知的请求不会随授权自动提交。若核验服务暂时不可用，可在需求有效期内点「重新核验授权」。从设置页或另一张卡登录不会接续这张卡的需求。

1. **核对需求。** 「请用懂了鸭云端」用于选择工具。「交互模拟」也可称为互动课件或动态课件。未指定形式时，确认卡显示「自动选择」。点「编辑需求和形式」修改后，选择「保存并核对」，检查正文、形式、站点和积分提示，再点「确认并生成」。确认倒计时为两分钟。超时不会提交，在原连接和插件仍运行时可在 15 分钟内点「恢复确认」找回已保存内容。
2. **查看进度。** 等待确认时尚未开始生成。支持的界面会在输入框旁或回合末尾显示卡片，不用展开工具过程。确认一次后，插件提交需求并按权限跟踪。原回复下方会提示提交状态和创作进度。等待时长从本次开始跟踪算起。如果云端需要补充信息，在卡片上选择或填写答案，点「提交并继续」。生成期间点「更多」可以到网页查看任务，或在支持侧栏的 DSH 中打开创作侧栏。
3. **打开作品。** 收到作品回执后，卡片会写明作品名和完成状态。聊天正文保留发出时的消息，最新结果看卡片。点作品卡片上的「打开作品」，在浏览器中使用同一账号查看、编辑或发布。侧栏可切换「本次创作」和「我的作品」并搜索作品。打开侧栏不会下载草稿源码。

**重新打开对话时能看到什么？** 使用原连接时，插件优先恢复已保存的作品标题、草稿状态和打开入口。这些信息反映收到回执时的状态。旧记录只保存了完成状态时，支持的界面会按原任务和轮次尝试查询一次，不会重新提交。若连接已更换、作品已删除或无法读取，请用原账号到懂了鸭核对。

**长任务如何跟进？** 如果等待一段时间后仍在创作，插件会转到后台定期查询。回到原对话即可查看结果或追问。关闭插件、切换连接或达到查询上限会中断跟踪。查询已完成的任务时，站点可能补存作品。

<details>
<summary>查看查询间隔、跟踪时限和并发上限</summary>

- 确认提交或点击「继续查看」后，每段前台等待最多 5 次长轮询或 260 秒。
- 如果同一轮创作仍在进行，插件在当前进程中转为后台查询。间隔从 30 秒、60 秒增加到 120 秒，最多查询 15 次或跟踪 30 分钟。限流可能延长间隔。
- 插件同时支持 2 个前台长查询和 8 个后台跟踪任务。
- 如果任务已完成但作品暂未取回，插件可在跟踪限额内再查两次，分别等待 2 秒和 4 秒。

</details>

**在哪里看提醒？** 如果客户端支持在输入框上方显示卡片，回到原对话即可查看待确认需求、提交异常和完成结果。「收起提醒」会保留作品，不会取消或重新提交任务。

**等待暂停了怎么办？** 点击「暂停查询」后不会自动恢复，云端可能仍在生成。「继续查看」先核对最新轮次，再跟踪原任务。「停止云端生成」只针对指定轮次。如果提交结果未知，请在原卡点「核对原请求」。这会用原提交键重试，可能产生积分消耗，请勿另建相同任务。

如果服务明确拒绝了请求，卡片提示已保留需求时，可在 15 分钟内恢复并重新确认。若提交结果未知且无法核对原请求，请到网站查看原任务和积分记录。核实后，卡片如有「解除重复提交限制」选项，可勾选确认后解除。解除本身不会提交或取消任务，重新生成可能再次扣费。

**换了对话怎么找回任务？** 支持任务查询的站点可以直接问「帮我找昨天还在等我回答的创作任务」。只有当前授权下的任务可见。点「查看任务」核对最新状态。作品标明可续改时，可在原任务继续。旧站点请用原任务号查询，或回到原对话查看卡片。

## 本地制作与草稿

插件内置 `dly-html` 创作规范，指导 DSH 生成自包含的 `index.html`，先设计手机 390×844，再适配电脑 1440×810。有浏览器时默认检查这两档的操作与反馈。用户指定或有风险时加测，例如 352×447，核心任务仍要能操作。静态扫描不会运行网页，浏览器检查也不能代替真机验证。上传前，插件会静态检查视口声明、未内联的本地资源和文件大小。你也可以单独要求检查。

交付本地成品后，可在插件设置连接账号，再告诉 DSH 要保存哪份文件。仅上传不会重新生成或公开发布。只要本地文件时无需登录。已有草稿可以按需更新。对于本人上传且尚未发布的 HTML 草稿，还可以请求取回可用的源码到本地工作区。

## 工具列表

| 工具 | 用途 |
| --- | --- |
| `dongleya_create_task` | 展示待确认的需求，确认后新建或续改云端任务 |
| `dongleya_list_tasks` | 按关键词、状态和分页游标查找当前授权下的任务（需站点支持） |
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

浏览器登录使用 OAuth 2.0 PKCE。新设备授权最长 30 天，插件会按需刷新短期访问凭据。升级后，已有长期授权按原期限使用，手动配置的个人令牌由你管理。退出登录会清除本地连接并请求撤销该设备授权。若未确认撤销，请到懂了鸭「个人令牌」页断开设备。

插件在 DSH 凭据库按站点保存授权和有限的任务索引。已结束的记录在写入索引时按最近 7 天、最多 50 条保留，可包含作品标题、类型、发布状态和已校验的站内路径。为支持重试，插件只在当前进程中短时保留原请求。DSH 本身可能保存对话与工具参数。

## 开发

```sh
npm install
npm run typecheck
npm test
```

## 开源协议

MIT

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库并展示插件信息。
