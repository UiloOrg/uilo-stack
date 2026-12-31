---
name: reference-frontend-standards
description: 参考：核对前端采用的业内规范体系与映射时使用（非规则）。
metadata:
  relatedRules: 'engineering/code-style'
---

# 前端规范体系采用

> 用途：说明 Uilo 采用哪些业内成体系规范，以及如何映射到本仓库。
> 性质：架构规划参考，不是规则文件，不参与 `docs/agents/README.md` 登记与 `test:rules` 校验。
> 结论：Vue 官方风格指南 + typescript-eslint strict + Prettier + Stylelint + FSD/Bulletproof 边界 + Atomic Design + WAI-ARIA APG + DTCG。
> 命名说明：文中的 `ui-core` / `ui-business` 为历史名称，现行对应 `packages/kit/packages/**` 下的独立组件仓。
> 最后更新：2026-11-07

## 采用的体系

| 领域       | 体系                                                                     | 来源                                                                                         | Uilo 落地                                                                             |
| ---------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Vue 代码   | Vue 官方风格指南（Priority A/B 强制，C 统一）                            | https://vuejs.org/style-guide/                                                               | `eslint-plugin-vue` flat/recommended；组件多单词、props 类型、keyed v-for、scoped/BEM |
| TypeScript | typescript-eslint `strict` + `stylistic`                                 | https://typescript-eslint.io/                                                                | `@uilo/config/lint/eslint`                                                            |
| 格式化     | Prettier（与 ESLint 分工）                                               | https://prettier.io/                                                                         | `prettier --check` / `--write`，`eslint-config-prettier` 关闭冲突                     |
| 样式       | Stylelint standard + order + strict-value                                | https://stylelint.io/                                                                        | `@uilo/config/lint/stylelint`；BEM、禁止 `!important`、必须用 token                   |
| 提交       | Conventional Commits + Changesets                                        | https://www.conventionalcommits.org/                                                         | 提交信息、版本与变更日志                                                              |
| 项目结构   | Feature-Sliced Design（分层/切片/段）+ Bulletproof React（feature 边界） | https://feature-sliced.design/ 、https://github.com/alan2207/bulletproof-react               | 应用内 `app/pages/widgets/features/entities/shared`；单向依赖                         |
| 组件层级   | Atomic Design                                                            | https://atomicdesign.bradfrost.com/                                                          | atoms/molecules → `ui-core`；organisms → `ui-business`；templates/pages → 应用页面    |
| 组件开发   | Component-Driven Development + Storybook/Histoire                        | https://storybook.js.org/ 、https://histoire.dev/                                            | 组件先写用例与文档，再接页面                                                          |
| 可访问性   | WAI-ARIA Authoring Practices + WCAG 2.2                                  | https://www.w3.org/WAI/ARIA/apg/                                                             | 组件规范与 axe 检查                                                                   |
| 设计 token | DTCG + Style Dictionary                                                  | https://tr.designtokens.org/format/                                                          | `tokens.css`；后续 JSON → CSS                                                         |
| 设计参考   | Material 3 / Apple HIG / Fluent 2 / Primer / Carbon / Polaris / Spectrum | 见 `docs/reference/design-systems.md`                                                        | 借架构与规则，不照搬视觉                                                              |
| 函数粒度   | Clean Code（One Thing / SLAP / Step-down）、Sonar 认知复杂度             | https://www.sonarsource.com/blog/cognitive-complexity-because-testability-understandability/ | `docs/agents/engineering/function-split.md`；ESLint 阈值                              |

## 不采用

| 体系                               | 原因                                                     |
| ---------------------------------- | -------------------------------------------------------- |
| Airbnb JavaScript Style Guide 全量 | React/Babel 偏重，规则与 Vue + TS 生态冲突多，维护成本高 |
| StandardJS                         | 无配置很省事，但与 TS、Prettier、Vue 生态的取舍冲突      |
| Google TypeScript Style（gts）     | 可参考其「无争议默认值」思路，但不强制替换现有工具链     |

## 项目结构映射

应用（Launcher 渲染端、Hub Admin）内部采用 FSD 简化版：

```text
apps/<app>/src/
├── app/          # 入口、路由、providers、全局样式
├── pages/        # 路由页面（薄，只做编排）
├── widgets/      # 页面内大块（可选）
├── features/     # 用户动作（安装、更新、登录、筛选）
├── entities/     # 领域实体（app、release、user）→ api/model/ui
└── shared/       # 无业务依赖 → ui/lib/config
```

依赖方向：

```text
app → pages → widgets → features → entities → shared
```

- 低层不得导入高层；`shared` 不知道任何业务实体。
- Slice 之间不互相导入；通过 `index.ts` 公共 API 暴露。
- Electron 主进程、Hub Server 不套用 FSD，保持 controller/service/repository 分层。

## 组件层级映射（Atomic Design）

| 层级      | 示例                         | 位置                             |
| --------- | ---------------------------- | -------------------------------- |
| Atoms     | Button、Input、Badge、Icon   | `packages/kit/packages/core`     |
| Molecules | 搜索框、表单字段组、分页器   | `ui-core` 或 `ui-business`       |
| Organisms | 应用卡片、订单表格、设置分组 | `packages/kit/packages/business` |
| Templates | 页面布局骨架                 | 应用 `pages/` 内布局组件         |
| Pages     | 真实页面                     | 应用 `pages/<domain>/index.vue`  |

页面拆分规则见 `docs/agents/frontend/page-split.md`。

## 边界强制

- Pre-commit：`lint-staged` 对改动文件跑 ESLint + Stylelint。
- CI：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm test:rules`。
- 架构边界（后续）：用 `import-x/no-restricted-paths` 或 `eslint-plugin-boundaries` 禁止 `shared → entities`、`entities → features` 等反向导入。
- 规则冲突处理：ESLint 管正确性与边界，Prettier 管格式，Stylelint 管样式；三者职责不重叠。

## 参考链接

- Vue Style Guide：https://vuejs.org/style-guide/
- typescript-eslint：https://typescript-eslint.io/
- Prettier：https://prettier.io/
- Stylelint：https://stylelint.io/
- Feature-Sliced Design：https://feature-sliced.design/
- Bulletproof React：https://github.com/alan2207/bulletproof-react
- Atomic Design：https://atomicdesign.bradfrost.com/
- WAI-ARIA APG：https://www.w3.org/WAI/ARIA/apg/
- WCAG 2.2：https://www.w3.org/TR/WCAG22/
- DTCG：https://tr.designtokens.org/format/
- Conventional Commits：https://www.conventionalcommits.org/
- Storybook：https://storybook.js.org/
- Histoire：https://histoire.dev/
