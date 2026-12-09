---
title: Theme customization
outline: [2, 3]
---

# Theme customization

Adjust design tokens live, then export a JSON config to reuse in your app.

## Design tokens

Visuals are driven by CSS variables (`--uilo-*`) in three layers: Primitive, Semantic and Component. Components consume Semantic and Component tokens only; Primitive tokens never appear in component styles. New tokens must be declared in `tokens.css` with both light and dark mappings.

```css
--uilo-color-action-primary: var(--uilo-color-brand-700);
--uilo-color-action-subtle-fg: var(--uilo-color-brand-800);
```

Names follow `--uilo-category-role`. Colors use OKLCH and semantic tokens only reference primitives.

## Install and use

Import `@uilo/kit-tokens/style.css` once at the app entry; components and pages consume variables only, never hard-coded colors, spacing or font sizes.

```css
.panel {
  padding: var(--uilo-space-4);
  color: var(--uilo-color-text-primary);
  background: var(--uilo-color-bg-surface);
  border-radius: var(--uilo-radius-lg);
}
```

## Light and dark

Use `setTheme` to follow the system, force light or dark, and persist the choice with `persistKey`; `system` mode listens for system changes.

```ts
import { setTheme } from '@uilo/kit-tokens';

const dispose = setTheme('system', { persistKey: 'uilo-theme' });
setTheme('dark');
dispose();
```

Avoid the first-paint flash by writing `data-theme` before the app script using `localStorage` and `prefers-color-scheme`.

## Brand themes

Brands override semantic tokens only; never touch primitives or component selectors.

```css
[data-brand='acme'] {
  --uilo-color-action-primary: oklch(0.55 0.21 262);
}
```

```ts
import { setBrand } from '@uilo/kit-tokens';

setBrand('acme');
```

## Brand and action colors

The brand scale is the source and has one downstream target: action colors. Light action colors `action-primary` / `hover` / `pressed` use `brand-700` / `800` / `900`, and `action-subtle-fg` uses `brand-800`; dark mode uses `brand-400` / `300` / `200`. Info colors are independent state colors (`brandInfo: none`) and do not follow the brand; enable `down` only when a product requires it, keeping at least a 10° hue offset. Success / warning / danger states never follow the brand.

Relations live in the project-level configuration at `docs/.vitepress/components/theme-customizer/relations.ts`; the panel follows them and does not expose user configuration. After a brand edit, action controls show the effective value; confirm before clearing or updating an explicit override.

## Scoped overrides

Override variables on a container to affect only that subtree; components inside pick the values up automatically.

```css
.sidebar-accent {
  --uilo-color-action-primary: var(--uilo-color-blue-700);
}
```

## Full token list

The right-side panel is the full token list and can be adjusted visually and exported. Per-key descriptions, light defaults, dark overrides and the JSON Schema live in [`docs/tokens.md`](https://github.com/UiloOrg/kit-tokens/blob/main/docs/tokens.md) in `@uilo/kit-tokens`.

Import a config from the exported JSON, or call `setTokens(payload.tokens, { reset: true })` in code.

## How to customize

Open the panel with the “Customize theme” floating button on the right, then edit tokens one by one. Every change is written to the docs root element, so components and pages update instantly. Relations come from project configuration and the panel follows them. Override tokens in code with `setTokens`:

```ts
import { setTokens } from '@uilo/kit-tokens';

setTokens({
  'color-action-primary': '#7c3aed',
  'radius-md': '10px',
});
```

Keys may omit the `--uilo-` prefix. Use `applyTokens` for paired temporary overrides and `setTheme` for light or dark mode.

## How to import a theme

Click “Import” in the panel and choose an exported JSON file to restore every token; you can also read the file and pass it to `setTokens`:

```ts
import theme from './uilo-theme.json';

setTokens(theme.tokens, { reset: true });
```

The export shape is `{ "version": 1, "tokens": { "--uilo-color-brand-600": "#7c3aed" } }`. A flat token map is accepted on import too.

## All components

<ThemeCustomizerPage>



</ThemeCustomizerPage>

<script setup>
import ExtrasPreview from '../.vitepress/components/ExtrasPreview.vue'
import GalleryPreview from '../.vitepress/components/GalleryPreview.vue'
import ThemeCustomizerPage from '../.vitepress/components/ThemeCustomizerPage.vue'
</script>
