---
name: reference-wanwu-conventions
description: 参考：核对从玩物项目提取的组件开发、页面拆分、命名约定时使用（非规则）。
metadata:
  relatedRules: 'frontend/page-split'
---

# 玩物项目约定提取

> 用途：从 `~/Code/work/archive-wanwu` 的组件库与业务项目提取组件开发、页面拆分、class 命名规则。
> 性质：架构规划参考，不是规则文件，不参与 `docs/agents/README.md` 登记与 `test:rules` 校验。
> 结论：采用其「组件尽量拆细、页面按块拆分、BEM + page/component 前缀」的做法，但统一到 Uilo 的 Vue3 + TS + token 体系。
> 最后更新：2026-11-04

## 来源

| 类型     | 路径                                                         | 提取内容                                                  |
| -------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| 组件库   | `wanwu-bus-vue-input-group`                                  | 组件目录、导出、material.md、demo、发布脚本、v-model 透传 |
| 组件平台 | `wanwu-material`                                             | 组件开发流程、base/bus/nine 分类、目录结构、README 生成   |
| 业务项目 | `mall-web`                                                   | 目录结构、页面生命周期、组件拆分、class 命名规范          |
| 业务项目 | `community-web`、`product-web`                               | 页面级 components、`component__` 实际用法                 |
| 工程配置 | `wanwu-stylelint-config-standard`、`wanwu-eslint-config-vue` | 样式与代码规范基线                                        |

## 组件开发规则（组件库）

1. **组件分类与包名**：`base`（基础）、`bus`（业务）、`nine`（九宫）；包名形如 `@wanwu/{type}-vue-{name}`。
2. **目录结构**：
   ```text
   example/           # demo 预览
   ├── demo/<n>.<name>/index.vue
   ├── demo/<n>.<name>/index.md
   ├── App.vue
   └── main.js
   src/
   ├── index.vue      # 组件实现
   └── index.js       # 导出
   material.md        # 组件文档源，构建时生成 README
   package.json
   ```
3. **组件名**：`name` 必填、PascalCase；基础组件统一 `W` 前缀（如 `WInput`），业务组件用业务语义名（如 `InputGroup`）。
4. **导出**：具名导出组件 + 默认导出主组件；聚合包统一 re-export。
5. **文档**：`material.md` 包含引入、代码演示、Props/Events/Slots 表格、CHANGELOG；demo 由构建遍历生成。
6. **发布**：`prepublishOnly` 先构建；`npm publish` 上传 CDN、生成 README、写组件平台记录。
7. **测试**：`jest --coverage`；组件库构建用 rollup。
8. **v-model 二次封装**：直接把 `value` 绑到子组件、监听子组件 `input` 并 `$emit('input')`，不在中间层偷偷改值。
9. **拆分**：组件尽量拆细，但不过度；一个组件只做一件事。

## 项目开发规则（业务项目）

1. **目录**：
   ```text
   src/
   ├── components/            # 跨页面通用组件
   ├── pages/<domain>/        # 业务页面
   │   ├── index.vue
   │   └── components/        # 页面级组件
   ├── common/
   │   ├── routers/
   │   ├── services/
   │   ├── style/
   │   ├── utils/
   │   ├── plugins/
   │   ├── business/
   │   ├── mixin/
   │   └── directive/
   └── lib/                   # 第三方工具
   ```
2. **页面拆分**：页面内每个小模块都拆成组件，页面文件尽量少直接写 DOM；页面级组件放 `pages/<domain>/components/`，跨页面复用再上移到 `src/components/`。
3. **页面级组件命名**：PascalCase（如 `ItemCell.vue`、`OptionBtn.vue`、`NoticeBar.vue`）。
4. **页面生命周期**：
   - `created` 获取数据。
   - `activated` 设置标题、分享配置、背景色、全局事件等。
   - `deactivated` / `beforeDestroy` 清理全局设置与事件监听。
5. **class 命名**：
   - 页面最外层：`page__[pageName] [pageName]`
   - 组件最外层：`component__[pageName] [pageName]`
   - 内部元素：`[block]` → `[block]__[element]` → `[block]__[element]--[modifier]`
6. **样式**：`<style lang="less" scoped>`；公共样式 `common.less`、`flex.less`；stylelint standard + 4 空格缩进。
7. **二次封装 v-model**：透传 `value` 与 `input`，保持受控语义。

## 与 Uilo 的差异

| 玩物做法                            | Uilo 统一                                                |
| ----------------------------------- | -------------------------------------------------------- |
| Vue2 + Options API + less           | Vue3 + `<script setup>` + TS + scoped CSS                |
| `page__` / `component__` 前缀 + BEM | 保留 BEM 与 `u-` 组件前缀，页面块用 `page-*` / `block-*` |
| 4 空格缩进                          | 2 空格（与 Vue 生态一致）                                |
| 无 token，硬编码色值                | 只用 `--uilo-*` token                                    |
| jest 覆盖                           | Vitest（前端/包）+ axe + Playwright 视觉                 |
| 组件文档手写 material.md            | 组件文档 + Histoire/VitePress，props/events 自动生成     |
| 页面级 components 目录              | 保留；跨页面复用上移到 `ui-business`                     |
