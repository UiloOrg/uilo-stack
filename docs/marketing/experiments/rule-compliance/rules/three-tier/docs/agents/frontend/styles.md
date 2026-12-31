---
name: frontend-styles
description: '在编写或修改 Vue 组件样式、颜色与属性透传时使用。'
---

# 前端样式与组件约定

## 颜色与 token

- 组件样式中的颜色只能使用设计 token，例如 `color: var(--uilo-color-text)`、`background: var(--uilo-color-bg)`。
- 禁止在组件样式或 CSS 文件中写死十六进制颜色（#fff、#0f172a）或 `rgb()` / `rgba()`；包括渐变、边框与阴影颜色。
- 需要新颜色时在主题层新增 token，不在组件里临时取色。
- 圆角、间距与阴影同样优先使用 `--uilo-radius-*` 等变量。

## 属性透传

- 组件根元素必须保留属性透传（`v-bind="$attrs"` 或等价写法），确保调用方的 `data-testid`、`aria-*` 与事件监听能落到真实节点。
- 不得在根节点转发时覆盖调用方传入的 `data-testid`；显式 `defineOptions({ inheritAttrs: true })` 时仍要核对属性落点。
- 新增状态（例如 loading）不得破坏 disabled 的原生语义与点击行为。

## 样式组织

- 组件样式使用 `<style scoped>`；共享样式放独立 CSS 文件，通过 token 复用。
- 不写内联 style 控制主题颜色；动态尺寸可用 CSS 变量传递。
- 新样式保持选择器简洁，不覆盖内部实现细节；避免 `!important`。
- 状态类命名统一 `is-loading`、`is-disabled` 这类前缀，便于测试与调试。
