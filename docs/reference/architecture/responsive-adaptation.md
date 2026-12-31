---
name: architecture-responsive-adaptation
description: 参考：核对响应式布局、字号与组件适配规范时使用（非规则）。
metadata:
  relatedRules: 'engineering/architecture, frontend/style'
---

# 响应式适配方案（2026-12-08 定稿）

> 状态：P0 底座已完成（2026-12-08）；组件结构层与文档站全量待办见第 8 节
> 关联：`docs/records/mobile-touch-adaptation.md`、`docs/reference/architecture/kit-migration.md`、`docs/agents/frontend/style.md`
> 目标：接入 tokens 后，组件、文档站、示例在桌面/平板/手机上有一致且可预测的响应式行为；桌面默认视觉不变，移动端不依赖宿主根字号做布局缩放。

## 1. 结论

采用分层响应式，不做整页 rem/vw 等比缩放：

| 层     | 机制                                         | 负责                             |
| ------ | -------------------------------------------- | -------------------------------- |
| 页面层 | `@media`，移动优先                           | 页面结构、导航、侧栏、页面级间距 |
| 组件层 | `@container` + `container-type: inline-size` | 组件按自身宽度变形               |
| 流式层 | `clamp(min, preferred, max)`                 | 页面级间距、展示型字号           |
| 能力层 | `pointer/hover`、`any-pointer`               | 触屏热区、hover 门控、交互表面   |
| 高度层 | `dvh/svh` + `env(safe-area-inset-*)`         | 全屏层、移动浮层                 |

统一口径：

- 页面断点：`640 / 768 / 1024 / 1280 / 1536`。
- 容器断点：`320 / 480 / 640 / 768`。
- 触控目标：独立控件 ≥44×44；行内链接按 WCAG 24×24 + 间距例外。
- 可输入控件字号 ≥16px。
- `hover` 只包进 `@media (hover: hover) and (pointer: fine)`。
- 断点不能写成 CSS 变量用于 `@media/@container`，由 Stylelint 白名单约束。
- `UGridCol` 的 `xs/sm/md/lg/xl` 是公开 API，保留 `768/992/1200/1920` 断点；属于显式例外，新增组件不得再引入自定义断点。

## 2. 单位与令牌契约

| 分组                          | 桌面        | 触屏/移动                               | 规则                                    |
| ----------------------------- | ----------- | --------------------------------------- | --------------------------------------- |
| `--uilo-unit`                 | `1px`       | `1px`                                   | 只做布局设计单位，不再转 rem            |
| `--uilo-font-unit`            | `0.0625rem` | `0.0625rem`                             | 字号专用；默认 16px 根字号下为 1px      |
| `--uilo-font-size-12`         | 12px        | 13px                                    | 触屏升一档                              |
| `--uilo-font-size-13`         | 13px        | 14px                                    | 触屏升一档                              |
| `--uilo-font-size-14`         | 14px        | 16px                                    | 触屏升一档                              |
| `--uilo-font-size-16+`        | rem         | 同尺寸                                  | 走 font-unit，尊重用户字体设置          |
| 输入字号                      | 桌面档位    | `max(16px, 1rem)`                       | 根字号小于 16 也不低于 16               |
| `--uilo-control-height-touch` | 44px        | 44px                                    | 布局不随根字号变化；组件用 `min-height` |
| space / size / radius / icon  | px token    | px token                                | 宽度用 `min(100%, token)`；不全局缩放   |
| 浮层/抽屉/弹窗                | token       | `min(90vw, token)` + `dvh/svh` + 安全区 | 禁止固定 `100vw/100vh`                  |

字号策略：

- 所有字号 token 用 `var(--uilo-font-unit)`，字体随 `html` 根字号/浏览器默认字号变化。
- 不写死 `html { font-size: 16px }`；接入侧使用 `html { font-size: 100% }`。
- 系统字号由应用壳接入：
  - Chrome/Android：`<meta name="text-scale" content="scale" />`。
  - iOS Safari/WKWebView：`html { font: -apple-system-body; }`，再用 `font-family` 覆盖字体。
  - Android WebView：宿主 `setTextZoom` 或透传系统缩放。
- 可选逃生口：`--uilo-font-scale`，宿主把系统缩放写入，只影响字号。
- 不使用 `env(preferred-text-scale)` 与 `text-scale` 同时生效，避免二次放大。

## 3. 组件契约

容器查询白名单：独立布局块（Card、Toolbar、Grid、Table 外层 wrapper、Form、Descriptions、Timeline、Transfer、DatePicker 等）。必须使用命名容器，避免嵌套错配。

容器查询黑名单：Popup/Tooltip/Dropdown 内部、Sticky、Splitter 滚动区、Tabs 滚动容器、Carousel、Table 内部单元格。浮层用视口/锚点测量，表格用 wrapper，避免 containment 的包含块、层叠上下文与 fixed 错位。

组件分级：

- A 类（交互表面变化）：ButtonGroup、AppShell、Splitter、Sticky、Tabs、Select、InputNumber、Rate、Slider、ColorPicker、Toast、Menu、Pagination、Segmented、Skeleton、Dropdown、Popover、Descriptions、Table、Timeline、Tree、TreeSelect。
- B 类（触屏尺寸与 hover 隔离）：Button、Link、Tag、Card、Collapse、Alert、Result、Breadcrumb、Steps、Dialog、Drawer、Popconfirm、ImageViewer、Carousel、List、Input、Textarea、Upload 等。
- C 类（展示型）：Avatar、Badge、Icon、Typography、Divider、Grid、Stack、Progress、Spinner、Image、Statistic、Countdown 等；要求尺寸契约与无溢出，不强行加容器查询。

关键行为：

- 输入能力：热区用 `any-pointer: coarse`；移动交互表面用主指针/最后输入类型；`data-uilo-touch` 统一按“属性存在”判断。
- `data-uilo-mobile="off"` 同时关闭触屏 token、媒体规则与 JS 行为。
- 浮层：`dvh` + 安全区 + `max-height` + 内部滚动 + `visualViewport` + 焦点进入/陷阱/返回 + 背景 `inert`。
- Table：容器查询 + 列优先级/卡片化；thead 视觉隐藏但保留语义；768 触屏也生效。
- Tabs/Toolbar：滚动吸附、换行/溢出菜单、方向键与焦点滚入。
- Form：单列；label 不遮挡；输入字号 ≥16px。
- 组件不监听 resize 做像素布局；JS 只做行为。

## 4. 文档站与示例

- 设备预览统一 controller：4 预设 + 横竖屏 + 安全区 + DPR，缩放只由容器/视口尺寸决定；`1279px` 以下用抽屉/弹层打开。
- 文档壳层断点统一到 `640/768/1024/1280/1536`；VitePress 默认断点作为显式例外登记。
- 文档页：移动导航、API 表、代码块、报告页、主题定制器、演练场逐项接入；Monaco 与触屏转发补齐。
- 示例生成 `examples manifest`，不再运行时 glob 解析；修复单示例无标题、`demo__hint` 不渲染。
- 示例标题/hint、ExampleBlock、Gallery、runner 统一字号与触屏 token；每种组件至少有一个窄屏示例。
- 中英文示例与指南同步；示例代码展示 `min()/clamp()/@container` 正确写法。

## 5. 测试与验收

| 层级   | 覆盖                                                                            |
| ------ | ------------------------------------------------------------------------------- |
| tokens | 单位语义、字体档位、`mobile=off`、根字号 16/20/24、schema/生成器快照            |
| 组件 A | 320/390/768/1024/1440 视口；容器 320/480/640/768（边界 ±1）                     |
| 组件 B | 320/390/768/1440 关键路径                                                       |
| 组件 C | 320/390 冒烟 + 无溢出                                                           |
| 无障碍 | 200% 文本缩放、400% reflow、44/24 热区、焦点返回、forced-colors、reduced-motion |
| 文档站 | 预览 4 预设 + 横屏/安全区/DPR；文档页 320/390/768；报告/定制器/演练场           |
| 证据   | 入口→过程→结果截图、HTML 报告；缺截图/报告 fail-closed                          |

成本控制：PR 只跑变更子仓 + 390/1440；A 类全矩阵，B/C 抽样；容器边界只测布局组件；发布前全量。

## 6. 规则与文档同步

必须同步：

- `docs/reference/architecture/overview.md` §25.5、本文件、`docs/records/mobile-touch-adaptation.md`。
- `docs/reference/architecture/kit-migration.md` §12：统一 640 断点，rem 只给字号，布局 px/clamp，禁止整体缩放。
- `docs/agents/frontend/style.md` §9；`mobile-touch.md`；`component.md` §12；`page-split.md` §8；`component-docs.md`。
- `docs/agents/testing/framework.md`、`discipline.md`、`pre-release.md`。
- 根 `AGENTS.project.md`、`packages/kit/AGENTS.project.md`、tokens 子仓 `AGENTS.project.md`；改后重新生成 `AGENTS.md`。
- `packages/kit/docs/guide/tokens.md` 与 zh-CN；tokens `docs/tokens.md`、`token-meta.ts`、`schema` 由生成器重跑。
- 若新增专题，登记 `docs/agents/README.md` 与主题 README。

## 7. 发布与迁移

- 按 0.x 语义使用 **0.2.0** 作为 breaking release，所有依赖子仓显式 bump。
- 顺序：tokens → style/unit → 组件子仓（拓扑排序）→ kit 聚合 → docs。
- 提供 codemod：`--uilo-unit` 布局 rem、固定宽度、`px()` 调用点。
- 子仓独立 CI；父仓只聚合；回滚以 tokens 版本为锚点。
- `@uilo/kit-unit` 的 `px()` 输出 `calc(n * var(--uilo-unit))`、`toFontUnit()` 输出 `calc(n * var(--uilo-font-unit))`；`isMobileUnitMode` 保留检测但不再用于布局单位；迁移指南说明。

## 8. 实施阶段

1. P0：本文件 + 规则同步 + tokens/unit 契约 + 文档站 tokens 指南。
2. P1：A 类组件容器/浮层/表格/导航 + 对应 E2E。
3. P2：B/C 类补齐与全量视口/字号矩阵。
4. P3：文档站全量（预览/报告/定制器/演练场）、示例 manifest、发布门禁。

### 8.1 P0 实施记录（2026-12-08）

- `--uilo-unit` 在触屏保持 `1px`；新增 `--uilo-font-unit: 0.0625rem`，所有字号 token 改用 font-unit。
- 触屏字号 12/13/14→13/14/16；`--uilo-control-height-touch: 44px`；输入字号 `max(16px, 1rem)`；`data-uilo-mobile="off"` 回退字号与控件高度。
- `@uilo/kit-unit`：`px()`/`toUnit()` 输出 `calc(n * var(--uilo-unit))`，`toFontUnit()` 默认输出 `calc(n * var(--uilo-font-unit))`；`isMobileUnitMode()` 只做行为判断。
- 规则/架构/迁移/指南/AGENTS 红线已同步；文档站加入 `<meta name="text-scale" content="scale">`，代码字号改 rem。
- 验证：token 触屏测试 5/5、unit 8/8、tokens/unit 构建、kit typecheck 通过；按根字号 20 验证“字号放大、布局 px 不变”。
- 已知阻塞（非本方案引入）：tokens 对比度测试仍因工作区焦点环改动失败；`test:rules` 因 9 个表单子仓未登记失败；文档站 auto-complete 页引用了不存在的 `FeaturesDemo.vue`。

### 8.2 P1 实施记录（进行中）

- Descriptions 接入命名容器 `u-descriptions`，窄容器单列；保留媒体查询兜底。
- Card/Transfer/DatePicker 补命名容器（`u-card`/`u-transfer`/`u-date-picker-months`），容器阈值统一为 480/640。
- Progress 条纹尺寸从 `1rem` 改为 `--uilo-size-16`，去掉硬编码。
- Popup/Drawer/Select/Dropdown/Popover 收紧视口宽度与高度：`100dvh`、`max-width: 100%`、`calc(100vw - space)`，避免横向溢出。
- 验证：Card/Transfer/DatePicker/Descriptions/Progress/Drawer/Popup 单测与 E2E 通过；Select 单测通过，移动抽屉 E2E 仍失败于工作区已有的 Select 抽屉重构，非本方案引入。

## 9. 评审采纳

- 不做全局缩放；布局不随根字号，字号 root-aware。
- 输入 `max(16px, 1rem)`。
- 容器查询白/黑名单与 wrapper，不覆盖 76 包。
- `any-pointer` 管热区，主指针/最后输入类型管交互表面。
- 断点统一 640 起；VitePress 例外登记。
- 测试分层，避免 76×5×2 爆炸。
- 0.2.0 breaking + codemod，不做 1.0 大爆炸。
