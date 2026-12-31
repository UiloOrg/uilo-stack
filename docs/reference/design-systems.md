---
name: reference-design-systems
description: 参考：制定前端样式与组件规范时核对主流设计系统来源与取舍（非规则）。
metadata:
  relatedRules: 'frontend/style'
---

# 主流设计系统与组件规范参考

> 用途：制定 Uilo 前端样式与组件规范时的外部来源、对照与取舍。
> 性质：架构规划参考，不是规则文件，不参与 `docs/agents/README.md` 登记与 `test:rules` 校验。
> 结论：Uilo 采用「三层 token + 语义色 + 统一状态 + WAI-ARIA APG 可访问性」；参考其架构，不照搬视觉。
> 最后更新：2026-11-05

## 主流系统对照

| 系统                            | 类型               | Token 模型                                      | 值得借鉴                                                | 不适合直接照搬                           |
| ------------------------------- | ------------------ | ----------------------------------------------- | ------------------------------------------------------- | ---------------------------------------- |
| Material Design 3               | 完整规范 + 组件    | Reference / System / Component 三层；HCT 动态色 | 三层 token、语义色角色、motion 与 adaptive 布局         | 视觉强绑定 Android，直接用会失去品牌辨识 |
| Apple HIG                       | 原则与平台约定     | 系统语义色（OS 管理）                           | 层级、留白、克制、 modality 选择                        | 无组件库，不能作为实现依赖               |
| Microsoft Fluent 2              | 跨平台设计语言     | Global + Alias tokens                           | 同一设计语言覆盖 Web/桌面/移动；别名 token              | 视觉偏 Microsoft，组件体量大             |
| GitHub Primer                   | 开发者工具设计系统 | Functional tokens（CSS variables）              | 语义 token、40+ 组件、无障碍与内容规范                  | 视觉偏 GitHub，数据密度中等              |
| IBM Carbon                      | 企业级数据产品     | Core / Component / AI tokens；四主题            | 数据密集布局、表格与图表规范、WCAG/Section 508 检查清单 | 组件体系重，初学成本高                   |
| Shopify Polaris                 | 电商后台           | 组件内 token                                    | 文档中的「何时用 / 何时不用」、内容规范                 | 绑定 Shopify Admin，CSS 不可覆盖         |
| Atlassian Design System         | 协作工具           | 语义 token + 多主题                             | 语义命名、token 迁移、light/dark/high-contrast          | 组件与 Atlassian 产品耦合                |
| Adobe Spectrum                  | 设计数据 + 组件    | Token data + component schemas 独立仓库         | token 与实现解耦；React Aria 的无样式可访问性           | 完整视觉偏 Adobe                         |
| GOV.UK Design System            | 公共服务           | 简单 token                                      | 研究驱动、可用性优先、社区贡献门槛                      | 视觉极简，不适合品牌产品                 |
| Ant Design                      | 中后台             | Seed / Map / Alias tokens                       | 4/8 网格、表单与表格规范、中文场景成熟                  | 视觉同质化，定制成本                     |
| shadcn/ui                       | 可复制组件         | CSS variables + Tailwind                        | 「拥有代码」的模型、原语可改                            | 不是完整设计系统，需自建规范             |
| shadcn/ui Luma（2026-03）       | 风格层             | 语义 token + 几何/间距变体                      | 同一 token 架构下切换视觉风格（圆角、柔和、宽松）       | 大圆角/宽松不适合高密度桌面默认          |
| Linear                          | 产品系统           | 近黑表面 + 单一强调色 + 13px/4px                | 紧凑密度、键盘优先、低阴影、层级靠亮度差                | 审美强绑定，不适合直接作为通用规范       |
| Vercel                          | 产品系统           | 近单色                                          | 极简 token 纪律、少量强调色                             | 品牌表达弱                               |
| Reka UI / Park UI               | Vue 无头原语       | Ark UI + design tokens                          | Vue 生态的可访问性原语与 token 接入方式                 | 不直接引入，参考交互与 a11y 契约         |
| Vercel Web Interface Guidelines | 交互细则           | 无                                              | 焦点、表单、加载、i18n、移动端细节                      | 只是清单，不是视觉系统                   |

## 共识结论

1. **Token 分三层，但多数项目两层够用**：Primitive（原始值）→ Semantic（语义角色）→ Component（组件级）。只有多品牌、白标或组件需要精细覆盖时才引入第三层。
2. **语义 token 换主题**：primitive 保持不变，light/dark 只重映射 semantic；组件不感知主题。
3. **DTCG 标准**：W3C Design Tokens Format Module 使用 `$value` / `$type` / `$description`；Style Dictionary v4+ 可转换为 CSS 变量、Swift、Android 等。
4. **组件 API 不只是 props**：数据输入、事件输出、状态归属、DOM 透传、样式钩子、可访问性契约、版本演进。
5. **状态必须完整**：default / hover / active / focus-visible / disabled / loading / error / selected / empty / read-only。
6. **可访问性是 API 的一部分**：语义 HTML 优先，复合组件按 WAI-ARIA APG 模式实现，焦点管理与键盘行为由组件负责。
7. **组件文档要回答「何时用 / 何时不用」**：anatomy、props/events/slots、状态、a11y、do/don't、代码示例。
8. **token 变更走代码评审**：高风险 token（品牌色、间距基准）走 PR + 预览，不自动发布。
9. **2026 颜色基线是 OKLCH + 语义映射**：Tailwind v4、shadcn/ui、Radix Colors 都已转向 OKLCH；深色是并行系统，用更亮表面表达层级，不靠反转或重阴影。
10. **视觉趋同点是中性表面 + 单一强调色**：2026 对 150 个 shadcn 项目的抽样显示，75% 的 primary 是中性近黑/灰，蓝色约 13%；差异主要来自字体与强调色选择。
11. **密度是产品决策**：Linear 的 13px 正文 + 4px 网格 + 32–36px 控件适合长时间使用的工具；营销页/首次使用场景应更宽松。

## Uilo 的取舍

- 视觉：**Quiet Desktop** —— 中性表面、紧凑密度、清晰边界、单一品牌蓝；不照搬 Material / Fluent / Ant，也不采用 Luma 的宽松大圆角作为默认。
- Token：Primitive 用 OKLCH + neutral 灰阶；Semantic 两层为主；只有重复覆盖时再加 Component token。
- 组件：Vue3 + `@uilo/kit` 自研；交互与可访问性参考 React Aria / WAI-ARIA APG / Reka UI 契约，不直接引入其运行时。
- 表格与后台：参考 Carbon / Ant Design 的数据密度与表单规范；默认 36/40 行高。
- 文档：参考 Polaris 的「何时用 / 何时不用」与 Primer 的变更日志。
- 交互细节：参考 Vercel Web Interface Guidelines 的焦点、表单、加载、i18n 清单。
- 明确不用：玻璃拟态、渐变主视觉、拟物/新拟态、重阴影、纯黑/纯白大面积、多强调色。

## 来源

- Material Design 3：https://m3.material.io/
- Apple Human Interface Guidelines：https://developer.apple.com/design/human-interface-guidelines/
- Microsoft Fluent 2：https://fluent2.microsoft.design/
- GitHub Primer：https://primer.style/
- IBM Carbon：https://carbondesignsystem.com/
- Shopify Polaris：https://polaris.shopify.com/
- Atlassian Design System：https://atlassian.design/
- Adobe Spectrum：https://spectrum.adobe.com/
- React Aria：https://react-spectrum.adobe.com/react-aria/
- GOV.UK Design System：https://design-system.service.gov.uk/
- Ant Design：https://ant.design/
- shadcn/ui：https://ui.shadcn.com/
- shadcn/ui Luma（2026-03）：https://ui.shadcn.com/docs/changelog/2026-03-luma
- shadcn/ui Theming：https://ui.shadcn.com/docs/theming
- Reka UI：https://reka-ui.com/
- Park UI：https://park-ui.com/
- Tailwind CSS v4（OKLCH）：https://tailwindcss.com/blog/tailwindcss-v4
- Radix Colors：https://www.radix-ui.com/colors
- Linear 设计系统拆解（2026）：https://www.buildmvpfast.com/blog/linear-aesthetic-tokens-density-keyboard-first-ux-2026
- WAI-ARIA Authoring Practices：https://www.w3.org/WAI/ARIA/apg/patterns/
- WCAG 2.2：https://www.w3.org/TR/WCAG22/
- DTCG Format：https://tr.designtokens.org/format/
- Style Dictionary：https://styledictionary.com/
- Vercel Web Interface Guidelines：https://vercel.com/design/guidelines
- Martin Fowler：Design Token-Based UI Architecture：https://www.martinfowler.com/articles/design-token-based-ui-architecture.html
