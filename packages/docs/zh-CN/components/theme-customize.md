---
title: 定制主题
outline: [2, 3]
---

# 定制主题

实时调整设计变量，导出为 JSON 后可在应用中复用。

## 设计变量（Tokens）

Uilo 的视觉由 CSS 变量 `--uilo-*` 驱动，分为 Primitive、Semantic、Component 三层。组件只消费 Semantic 与 Component，Primitive 不直接出现在组件样式中；新增变量必须在 `tokens.css` 声明，并同时补浅色与深色映射。

```css
--uilo-color-action-primary: var(--uilo-color-brand-700);
--uilo-color-action-subtle-fg: var(--uilo-color-brand-800);
```

命名统一为 `--uilo-类别-角色`；颜色使用 OKLCH，语义层只引用 primitive。

## 引入与使用

在应用入口引入一次 `@uilo/kit-tokens/style.css`；组件与页面只消费变量，不硬编码颜色、间距、字号。

```css
.panel {
  padding: var(--uilo-space-4);
  color: var(--uilo-color-text-primary);
  background: var(--uilo-color-bg-surface);
  border-radius: var(--uilo-radius-lg);
}
```

## 深浅色

通过 `uiloConfig.set({ theme })` 切换系统、浅色或深色；创建实例时传 `persistThemeKey` 可记住用户选择，`system` 模式会监听系统变化。

```ts
import { uiloConfig } from '@uilo/kit-config';

uiloConfig.set({ theme: 'system' });
uiloConfig.set({ theme: 'dark' });
```

首屏防闪烁：在应用脚本前根据 `localStorage` 与 `prefers-color-scheme` 写入 `data-theme`。

## 品牌主题

品牌只覆盖 semantic token，不改 primitive，也不写组件选择器。

```css
[data-brand='acme'] {
  --uilo-color-action-primary: oklch(0.55 0.21 262);
}
```

```ts
import { uiloConfig } from '@uilo/kit-config';

uiloConfig.set({ brand: 'acme' });
```

## 品牌与操作色的关联

品牌色是源，下游只有操作色。浅色操作色 `action-primary` / `hover` / `pressed` 取 `brand-700` / `800` / `900`，`action-subtle-fg` 取 `brand-800`；深色取 `brand-400` / `300` / `200`。信息色属于状态语义，默认独立（`brandInfo: none`），不随品牌变化；产品明确要求跟随时才改为 `down`，并保持色相与品牌至少相差 10°。成功 / 警告 / 危险状态色不跟随品牌。

联动关系由项目配置文件 `docs/.vitepress/components/theme-customizer/relations.ts` 决定，面板只按配置提示与填充，不向用户开放配置。改品牌后操作色控件显示有效值；已有显式覆盖时先确认，再清除或更新该覆盖。

## 局部覆盖

只影响某个容器时，直接在该容器上覆盖变量，子树内的组件自动生效。

```css
.sidebar-accent {
  --uilo-color-action-primary: var(--uilo-color-blue-700);
}
```

## 完整变量列表

右侧面板就是完整的 token 列表，可直接可视化调整并导出；逐键说明、浅色默认值、深色覆盖与 JSON Schema 见 `@uilo/kit-tokens` 的 [`docs/tokens.md`](https://github.com/UiloOrg/kit-tokens/blob/main/docs/tokens.md)。

导入配置使用导出的 JSON，或先 `uiloConfig.reset()` 再 `uiloConfig.set({ tokens: payload.tokens })`。

## 如何定制主题

点击页面右侧的「定制主题」浮动按钮展开面板，逐项修改设计变量；所有改动会立即写入文档站根元素，组件与页面同步更新。联动关系由项目配置文件决定，面板按配置提示与填充；代码中使用 `uiloConfig.set({ tokens })` 统一覆盖：

```ts
import { uiloConfig } from '@uilo/kit-config';

uiloConfig.set({
  tokens: {
    'color-action-primary': '#7c3aed',
    'radius-md': '10px',
  },
});
```

键名可省略 `--uilo-` 前缀；需要成对恢复的临时覆盖用 `createUiloConfig({ tokens: ... })` 并在结束时 `dispose()`；深浅色切换用 `uiloConfig.set({ theme })`。

## 如何导入主题配置

在面板中点击「导入配置」选择导出的 JSON，即可恢复整套变量；也可以读取文件后重置并写入 tokens：

```ts
import theme from './uilo-theme.json';

uiloConfig.reset();
uiloConfig.set({ tokens: theme.tokens });
```

导出文件结构为 `{ "version": 1, "tokens": { "--uilo-color-brand-600": "#7c3aed" } }`，导入同时接受扁平的变量映射。

## 组件总览

<ThemeCustomizerPage>



</ThemeCustomizerPage>

<script setup>
import ExtrasPreview from '../../.vitepress/components/ExtrasPreview.vue'
import GalleryPreview from '../../.vitepress/components/GalleryPreview.vue'
import ThemeCustomizerPage from '../../.vitepress/components/ThemeCustomizerPage.vue'
</script>
