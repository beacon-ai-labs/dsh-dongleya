---
name: dly-html
description: 懂了鸭互动创作规范：制作自包含的单文件 index.html 互动课件、3D 演示、知识小游戏与绘本，覆盖电脑/平板/手机五档视口自适应、性能与安全约束。无需登录即可在本地创作并使用 dongleya_audit_html 自检；需要云端预览链接或保存草稿时再调用 dongleya_upload_work。
---

# 懂了鸭互动 HTML 作品创作规范

本规范用于指导你在本地制作适合「懂了鸭（Dongleya）」平台及多端阅读的自包含 HTML5 互动作品（动态课件、3D 演示、知识小游戏、情景绘本、交互图解）。

## 1. 交付结构与自包含要求

- **唯一入口**：固定为工作目录下的 `index.html`（或用户指定路径的 `.html` 文件）。
- **单文件自包含**：CSS、JavaScript 与小型数据直接内嵌在 `index.html` 中，不要引用同目录未内联的本地 `./*.js`、`./*.css`、`./*.png` 文件；较大外部媒体使用可公开访问的 HTTPS 链接。
- **禁止路径穿越**：不要出现 `../` 或本机绝对路径，不要依赖本地开发服务器或 `srcDoc` 特性才能运行。
- **最低 HTML 骨架**：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="eureka:viewport" content='{"mode":"responsive"}'>
    <title>作品标题</title>
  </head>
  <body>
    <main id="app"></main>
  </body>
</html>
```

## 2. 多端自适应布局（核心硬性要求）

懂了鸭作品会在电脑、平板和手机五种代表性内容区视口中展示，**禁止使用固定 `1440×810` 根画布加整页缩放**：

- **PC 宽屏舞台**：`1440×810`
- **PC 紧凑舞台**：`1024×768`
- **平板竖屏**：`768×1024`（触屏优先，控件间距足够大）
- **手机卡片最窄窗口**：`352×447`
- **手机全屏内容区**：`390×753`

设计准则：
1. 默认使用 `<meta name="eureka:viewport" content='{"mode":"responsive"}'>`；长文章/长绘本可用 `{"mode":"scroll"}`。
2. 首屏核心教学主体（如太阳系模型、实验装置、几何图形、小游戏舞台）在五档视口下都必须完整可见，不得被顶部标题栏、控制条或说明浮层遮挡。
3. 使用弹性/网格布局与动态视口单位（`100dvh` 配合溢出兜底，避免移动端浏览器地址栏遮挡），处理 `env(safe-area-inset-*)`。
4. 移动端触控目标（按钮、滑块、热区）至少 `40px × 40px`，避免细小密集排布和横向溢出。

## 3. Canvas / WebGL 与交互体验

- 画布必须监听容器尺寸变化（`ResizeObserver` + `devicePixelRatio` 上限控制如 `Math.min(window.devicePixelRatio || 1, 2)`），并在标签页不可见时降低或暂停动画帧率以省电。
- 避免依赖外网不可控 CDN 才能初始化核心逻辑；原生 Canvas 2D / SVG / 内联轻量脚本优先，确保弱网或离线也能瞬间打开。
- 互动课件与小游戏需具备清晰的即时反馈（操作提示、状态重置按钮、参数调节滑块或步骤引导），兼顾课堂大屏演示与手机单指触控。

## 4. 自检与上传交接

1. 制作或修改完成后，调用 `dongleya_audit_html` 检查本地 `index.html` 是否符合自包含、视口声明、路径安全与体积要求（免登录可用）。
2. 当用户希望**在线预览、分享到微信/班级群、保存到懂了鸭云端草稿**时，调用 `dongleya_upload_work`；若当前未连接懂了鸭账号，插件会自动引导完成一键登录并继续。
