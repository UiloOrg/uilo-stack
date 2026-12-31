---
name: design-brand-identity
description: 参考：核对 Uilo 品牌标识、视觉识别与设计规范时使用（非规则）。
metadata:
  relatedRules: 'frontend/style'
---

# Uilo 品牌标识规范

> 状态：2026-12 定稿
> 适用范围：Uilo 项目（Launcher、Hub、`@uilo/kit` 及其子库）的标识、图标与品牌资产
> 唯一资产目录：`packages/kit/docs/public/brand/`
> 关联：视觉基线见 `docs/agents/frontend/style.md` 的 Quiet Desktop

## 1. 品牌与命名

- 主品牌名：**Uilo**，固定首字母大写，不写成 `UILO`、`uilo` 或 `UiLo`。
- 组件库品牌名：**Uilo Kit**，由主品牌加产品名构成，中间保留一个空格。
- 标识分三级：
  1. **主符号**（`uilo-mark`）：只含 U 形轮廓，代表 Uilo 平台。
  2. **组件库符号**（`uilo-kit-mark`）：主符号加一个模块方块，代表 Uilo Kit。
  3. **横向锁定**（`uilo-kit-lockup`）：符号加字标，仅用于 README、文档页头等横向空间充足的场景。

## 2. 设计原则

1. **可拼装**：U 形由底部弧线连接左右两侧，语义是「容器」；组件库在开口处放入一个独立方块，语义是「组件装入套件」。
2. **几何优先**：只用直线、圆弧与圆角矩形，不用装饰性切角、渐变与阴影。
3. **单一强调色**：符号只用品牌紫；组件库的模块方块用中性色，避免第二个强调色。
4. **小尺寸可辨**：16px 下仍能看出 U 形开口与方块，不依赖细节纹理。
5. **深浅同源**：浅色与深色只替换颜色，不改变路径、比例与留白。

## 3. 符号构造

符号在 32 × 32 网格上绘制，所有变体共用同一条路径：

| 项目          | 值                                              |
| ------------- | ----------------------------------------------- |
| 画布          | 32 × 32，无内边距裁切                           |
| U 形中心线    | 起点 `(7.5, 5)`，底弧半径 `7`，终点 `(24.5, 5)` |
| 线宽          | `5`，圆头圆角（`stroke-linecap: round`）        |
| 开口内宽      | `12`                                            |
| 模块方块      | `6 × 6`，圆角 `1.75`，中心 `(16, 11.5)`         |
| 方块与 U 间距 | 左右各 `3`，顶部圆头到方块 `6`                  |

- 主符号不含模块方块；组件库符号在 `x=13, y=8.5` 放置方块。
- 禁止改动 U 形开口方向、线宽与方块位置；需要新尺寸时整体缩放，不重绘坐标。
- 符号是独立品牌资产，不消费 UI 圆角与间距 token；其颜色数值与 token 保持同源。

## 4. 色彩

| 用途         | Token                      | 近似十六进制 | 说明                     |
| ------------ | -------------------------- | ------------ | ------------------------ |
| 浅色主符号   | `--uilo-color-brand-700`   | `#5763C4`    | 与 `action-primary` 同源 |
| 深色主符号   | `--uilo-color-brand-400`   | `#90A0F9`    | 深色背景提亮             |
| 浅色模块方块 | `--uilo-color-neutral-900` | `#18181B`    | 中性色，不引入第二强调色 |
| 深色模块方块 | `--uilo-color-neutral-100` | `#F4F4F5`    | 深色背景反相             |
| 单色印刷     | 中性墨色                   | `#18181B`    | 可整体换为白色           |
| favicon 背景 | `--uilo-color-brand-700`   | `#5763C4`    | 白色符号置于品牌底色上   |

- 品牌色调整时，先改 `packages/kit/packages/commons/tokens/src/styles/tokens.css` 的 brand 段，再同步本目录资产；两处数值必须一致。
- 不在符号上叠加渐变、透明度或阴影；深色背景不用纯黑，浅色背景不用纯白。

## 5. 字标与横向锁定

- 字标固定为 `Uilo Kit`，使用系统无衬线栈 `system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif`，字重 600，字距 `-0.02em`。
- 横向锁定中，符号宽 32、字标起点距符号右缘 12、字标基线对齐符号视觉中线；整体高度以符号高度为准。
- 字标不参与符号构造，不把文字嵌入 `uilo-kit-mark`；空间不足时只使用符号。
- 正式印刷或需要字体一致的环境，将字标转曲后另行出片，不直接依赖 SVG 文本节点。

## 6. 尺寸与安全区

- 推荐尺寸：16（favicon / 紧凑导航）、24（文档站导航）、32（首页与 README）、48、64、128（应用图标底）。
- 最小尺寸：16px；低于 16px 时只允许使用主符号，且不再保留模块方块的独立可辨要求。
- 安全区：符号四周留白不小于符号边长的 25%；安全区内不放文字、边框、图标或其他标识。
- 横向锁定的最小高度为 24px；低于该高度改用符号。

## 7. 使用规则

允许：

- 文档站导航、页头、favicon 使用组件库符号；首页与 README 使用横向锁定或符号。
- 单色场景使用 `mono` 资产，整体替换前景色，不保留双色。
- 深色背景使用 `-dark` 资产；浅色背景使用默认资产。

禁止：

- 拉伸、旋转、倾斜、镜像、改变长宽比。
- 改变 U 形线宽、开口宽度、方块尺寸或相对位置。
- 给符号加描边、投影、发光、渐变、玻璃拟态或纹理。
- 在低对比背景上直接放置，或把符号当作平铺图案、按钮图标、加载指示器。
- 用组件库符号代表非 Uilo Kit 的产品；非组件库产品使用主符号。
- 在符号内部再嵌入文字、数字或第二个图形。

## 8. 资产清单

| 文件                       | 用途                     |
| -------------------------- | ------------------------ |
| `uilo-mark.svg`            | 主符号，浅色背景         |
| `uilo-mark-dark.svg`       | 主符号，深色背景         |
| `uilo-mark-mono.svg`       | 主符号，单色             |
| `uilo-kit-mark.svg`        | 组件库符号，浅色背景     |
| `uilo-kit-mark-dark.svg`   | 组件库符号，深色背景     |
| `uilo-kit-mark-mono.svg`   | 组件库符号，单色         |
| `uilo-kit-lockup.svg`      | 组件库横向锁定，浅色背景 |
| `uilo-kit-lockup-dark.svg` | 组件库横向锁定，深色背景 |
| `uilo-kit-favicon.svg`     | 文档站 favicon           |

- 资产只放在 `packages/kit/docs/public/brand/`，文档站通过 `/brand/<文件名>` 引用。
- 组件子库的 `assets/` 是 README 分发副本，由 `scripts/sync-readmes.mjs` 从本目录同步；改主资产后跑 `pnpm docs:readmes`，不逐个手改子仓。
- README 使用相对路径 `./docs/public/brand/<文件名>`（聚合仓）或 `./assets/<文件名>`（子库），保证 GitHub 首页可渲染。
- 新增变体（如应用图标、合作方联合标识）先补本节与本规范，再产出资产；不私自在业务目录复制 logo。

## 9. 接入位置

- 文档站：`packages/kit/docs/.vitepress/config.mts` 的 `themeConfig.logo`（浅色 / 深色）与 `head` 的 favicon。
- 文档站首页：`packages/kit/docs/.vitepress/components/home/HomeHero.vue` 的标识位。
- 仓库首页：`packages/kit/README.md` 顶部横向锁定。
- 组件子库 README：由包 `package.json` 的 `uilo.readmeBanner` 统一配置，使用相对路径 `./assets/uilo-kit-lockup*.svg`；`pnpm docs:readmes` 生成时由 `scripts/sync-readmes.mjs` 从本目录同步资产到各包 `assets/`。私有仓库依赖相对路径渲染，不使用外部绝对 URL。
- 其他产品（Launcher、Hub Admin）使用 `uilo-mark` 系列，不擅自派生新符号。

## 10. 验收

- 16px、24px、32px 下开口与方块均可辨，无裁切。
- 浅色、深色、单色三种场景均可读，对比度满足非文本 3:1。
- 安全区内无其他元素，横向锁定字标不换行。
- 文档站 `pnpm docs:build` 通过，导航与 favicon 正确加载；README 图片在 GitHub 正常显示。
- 修改颜色或路径后，符号、favicon、README 与文档站四处保持一致。
