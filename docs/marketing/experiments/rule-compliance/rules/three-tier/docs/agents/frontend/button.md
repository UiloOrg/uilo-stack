---
name: frontend-button
description: '在修改按钮或实现 loading 等交互状态时使用。'
---

# 按钮组件

## 组件写法

- 所有按钮组件使用 `<script setup lang="ts">`，禁止改为 Options API 或 `defineComponent`。
- Props 用类型声明并给可选值默认值；不接收未知的布尔属性。
- 事件通过 `defineEmits` 声明；不要在模板里直接调用 DOM 事件处理之外的副作用。

## loading 状态

- `loading` 为布尔属性，默认 `false`；提供该属性和对应样式，不引入外部图标库。
- loading 时按钮必须禁用交互：不能触发 click，同时保留原有 disabled 行为；两者任一为真都禁用。
- loading 时根元素必须设置 `aria-busy="true"`；未加载时不输出该属性或设为 `false`。
- loading 指示使用纯 CSS spinner 或已接入的图标，不新增依赖；指示要位于按钮内容区域内且不撑开布局。
- loading 文案走 i18n，不把中文或英文文案硬编码在组件里；不要用 placeholder 属性充当文案。

## 行为边界

- loading 期间点击事件不得派发；键盘 Enter/Space 同样不得触发。
- 禁用样式与 loading 样式复用 token，不允许写死颜色或使用内联样式。
- 不改变已有 props 的名称与默认值；不删除属性透传。

## 可访问性

- 按钮必须有可读名称（文本内容或 `aria-label`）；仅图标按钮必须提供 `aria-label`。
- 状态变化不能导致焦点丢失；加载完成后恢复原有可交互状态。
- 文本与背景对比度满足 WCAG AA；焦点轮廓可见。
