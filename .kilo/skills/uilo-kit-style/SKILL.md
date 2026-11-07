---
name: uilo-kit-style
description: 编写或修改 Uilo 前端样式时使用。强制 design tokens、组件复用、状态完整、可访问性与截图验证，避免硬编码与不一致 UI。
---

# Uilo 前端样式

## 何时使用

- 修改 Launcher、Hub Admin、`@uilo/kit` 的任何样式或布局
- 新增页面、弹窗、表单、表格、空态、加载态、错误态
- 调整颜色、间距、字号、圆角、阴影、动效

## 必读

1. `docs/uilo-rules/frontend/前端样式规范.md`
2. `packages/kit/packages/commons/tokens/src/styles/tokens.css`
3. `docs/uilo-rules/testing/测试环境与纪律.md`

## 工作流

1. **查 token**：先在 `tokens.css` 找语义 token；没有就新增，并补 light/dark 映射。
2. **找组件**：优先 `@uilo/kit` 的现成组件；缺组件在 `packages/kit/packages/<分类>/` 新建独立组件仓，禁止在页面复制一套。
3. **写状态**：hover、active、focus-visible、disabled、loading、error 全部覆盖。
4. **写三态**：空态、加载态、错误态。
5. **写响应式**：窄屏不横向滚动；触屏目标 ≥ 44px；浮层用 Teleport + fixed。
6. **自检**：按规范第 14 节清单逐项确认。
7. **截图**：入口 → 过程 → 结果，覆盖浅色/深色与关键状态。

## Token 速查

```css
/* 文本 */
var(--uilo-color-text-primary)
var(--uilo-color-text-secondary)
var(--uilo-color-text-muted)

/* 背景与边框 */
var(--uilo-color-bg-canvas)
var(--uilo-color-bg-surface)
var(--uilo-color-border-default)

/* 操作与状态 */
var(--uilo-color-action-primary)
var(--uilo-color-state-danger)

/* 间距 */
var(--uilo-space-2) /* 8px */
var(--uilo-space-4) /* 16px */
var(--uilo-space-6) /* 24px */

/* 圆角与阴影 */
var(--uilo-radius-md)
var(--uilo-shadow-sm)

/* 字号 */
var(--uilo-font-size-14)
var(--uilo-font-size-16)

/* 动效 */
var(--uilo-duration-fast)
var(--uilo-ease-out)
```

## 禁止

- 硬编码 `#hex`、`px` 间距、字号、圆角、阴影
- `!important`、深层选择器、全局标签选择器
- 系统原生弹窗、emoji 图标
- 只做正常态、只做浅色、只用颜色表达状态
- 在页面里重复实现按钮/弹窗/日志容器

## 验证

```bash
pnpm --filter @uilo/kit build
pnpm test
# UI 改动附截图
```
