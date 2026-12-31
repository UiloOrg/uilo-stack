---
name: archive-kit-docs-theme-review
description: 参考：追溯 kit 文档站主题抽取评审的历史问题与结论时使用（历史归档，非现行依据）。
metadata:
  relatedRules: 'frontend/component-docs'
---

# Kit 文档站通用配置与 `@uilo/docs-theme` 抽取复查报告

> 日期：2026-12-18
> 范围：`packages/kit/docs/.vitepress`、`packages/kit/scripts`、`packages/kit/package.json`、相关测试与规则文档；`packages/cli/packages/docs-theme`；`packages/cli/packages/config/src/docs-site`；cli / runtime / platform / root 文档站配置。
> 方法：配置接入专家、主题组件与样式专家、构建测试与工程治理专家三路独立只读审查，再按代码事实交叉核对。审查期间未修改实现代码，仅新增本报告。结论分 P0/P1/P2；每条均给出 `file:line` 证据。
> 状态说明：本报告为 2026-12-18 的审查基线记录；文中问题已按后续抽取/收口改动处理，现行约束与实现以 `docs/reference/architecture/overview.md`、`docs/reference/architecture/docs-site-matrix.md` 及对应包文档为准。

## 1. 总结论

**部分抽取已经完成，但尚未收口为单一实现。**

已经进入共享层的能力：

- `@uilo/config/docs-site` 已有 `defineDocsSiteConfig`、`docsCodeTheme`、`docsLocaleThemeConfig`、`docsSearchConfig`、`docsSiteSwitcher`、`docsSiteLink`；cli / runtime / platform / root 四站已改用工厂。
- `@uilo/docs-theme` 已提供 `DocLink`、`TypeText`、`DocTable` / `ContentTable` / `FunctionTable` / `ValueTable` / `TypesTable` / `ClassTable`、`markdown-table` 插件和基础样式；cli / runtime / platform 使用共享主题入口。
- 基础视觉 token 与 `@uilo/kit-tokens` 已通过 docs-theme 提供。

仍有遗漏且已产生实际违约/行为漂移的点：

1. **kit 站点完全没有接入 `defineDocsSiteConfig`**，仍使用 `defineConfig` 与手写 `base`、`locales`、`themeConfig`；同时 `srcExclude` 不完整，内部规则页已经进入 `dist`。
2. **kit 与 docs-theme 存在两套表格/组件/插件实现**：kit 仍有本地 `markdown-table.mjs` 与 `ContentTable`、`DocLink`、`TypeText`、`FunctionTable`、`ValueTable`、`TypesTable`、`ClassTable`，且生成页显式 import 本地副本，共享主题注册被覆盖或绕过。
3. **构建工具链存在实际失效/不等价问题**：`docs:dev` 的 chokidar 目录过滤使文件变更事件为 0；`docs:package --only` 只处理 UI 组件分类，跳过 functions/hooks/commons 包页面。
4. **共享样式与 kit 的“仅默认主题外观”声明冲突**，且 docs-theme 基础样式仍含旧版 VitePress 全局外观覆盖，存在视觉回归与双源维护风险。
5. **通用能力仍留在 kit 或缺失**：通用 `PropsTable`、规则/架构文档声称共享的 `DocCode`、可配置的 locale/外链 `markdown-links` 与 `locale-path`，以及重复的 `shiki` 代码主题常量。
6. **独立 clone / 发布复用链路不完整**：kit 配置与测试硬编码父仓相对路径；docs-theme 版本、锁文件、构建/类型检查、子仓注册与当前未跟踪文件尚未形成可交付闭环。
7. **门禁覆盖不足**：kit `test:scripts` 未进入 CI，`verify-docs` 只校验组件卡片数量，docs-theme 只有少量工具函数测试，缺少真实站点/配置/脚本集成测试。

严重度判断：无已证实的线上数据/安全阻断，故不列 P0；`agents.project` 进入公开构建产物若站点已对外发布，应直接升级为 P0 处理。

## 2. 已抽取 / 已复用能力盘点

| 能力                          | 共享位置                                                                                                         | 接入情况                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| VitePress 站点工厂            | `@uilo/config/docs-site` 的 `defineDocsSiteConfig`（`packages/cli/packages/config/src/docs-site/index.mjs:125`） | cli / runtime / platform / root 已使用；**kit 未使用**                 |
| 代码高亮主题常量              | `docsCodeTheme`（`packages/cli/packages/config/src/docs-site/index.mjs:13`）                                     | kit `/config.mts` 与 kit 专用 `shiki.ts:1` 并存，存在重复              |
| 搜索、locale 文案、站点切换器 | `docsSearchConfig`、`docsLocaleThemeConfig`、`docsSiteSwitcher`（`docs-site/index.mjs:26,72,106`）               | kit 局部复用；其余站点由工厂注入                                       |
| 文档主题入口与组件注册        | `@uilo/docs-theme/theme`（`packages/cli/packages/docs-theme/theme/index.ts:29-35`）                              | cli/runtime/platform 使用；kit 注册共享组件后又本地覆盖 `ContentTable` |
| 表格组件基座                  | `DocTable.vue` + `ContentTable` / API 表格（`packages/cli/packages/docs-theme/theme/components`）                | kit 仍用本地 UTable 版本，且生成页显式 import 本地组件                 |
| Markdown 表格插件             | `@uilo/docs-theme/markdown-table`                                                                                | cli/runtime/platform/root 使用；**kit 使用本地旧副本**                 |
| 类型链接工具                  | `theme/type-links.ts`                                                                                            | 仅 docs-theme 内部使用；kit 保留旧 `TypeText` 正则实现                 |
| 基础主题样式                  | `@uilo/docs-theme/theme/style.css`                                                                               | kit 通过主题入口间接加载，同时自己也有 brand/组件样式重复              |

## 3. 问题清单与证据

### P1-1 kit 绕过 `defineDocsSiteConfig`，内部规则文档进入构建产物

**证据**

- kit 仍直接使用 VitePress `defineConfig`：`packages/kit/docs/.vitepress/config.mts:9,439`。
- 手工复制站点 base：`packages/kit/docs/.vitepress/config.mts:26`（`const base = '/kit/'`），而站点矩阵唯一源在 `@uilo/config/docs` 的 `docsSites`；规则要求统一走工厂：`docs/agents/engineering/config-system.md:66`。
- 手写 `locales`、`themeConfig`、`editLink`、`footer`：`packages/kit/docs/.vitepress/config.mts:439-525` 区间（重点是 `:473` 起的 `locales` 与 `themeConfig` 手工展开）。
- kit `srcExclude` 仅有 `['agents/**', 'agents.local/**']`：`packages/kit/docs/.vitepress/config.mts:455`；共享工厂默认排除 `['agents/**', 'agents.project/**', '.uilo-docs/**']`（`packages/cli/packages/config/src/docs-site/index.mjs:184`），但两处都互相漏项：kit 漏 `agents.project/**`、`.uilo-docs/**`，共享工厂漏 `agents.local/**`。
- 实际产物已泄漏：`packages/kit/docs/.vitepress/dist/agents.project/README.html`、`packages/kit/docs/.vitepress/dist/agents.project/文档站差量.html` 及对应 assets 存在。
- kit 的 Markdown 配置只写 `theme: docsCodeTheme` 并挂本地插件：`packages/kit/docs/.vitepress/config.mts:458-461`，未复用 `docsMarkdownConfig` 的 `lineNumbers`、`languageAlias` 等默认项（`docs-site/index.mjs:10-18`）。

**影响**

- 内部规则文档一旦随公开站点发布，直接泄漏项目内部规范；按当前构建结果已经进入 `dist`，属于需要立即修复的高风险项。
- base / locale / footer / 站点切换器存在多份事实来源，kit 配置跟随矩阵变更会漂移。
- 与 `docs/agents/frontend/component-docs.md:14`、`docs/agents/engineering/architecture.md` 的共享架构目标不一致。

**建议**

- kit 改为 `defineDocsSiteConfig({ siteId: 'kit', title, description, nav, sidebar, themeConfig, markdown, ... })`，删除手写 `base`/`locale` 公共部分。
- 共享工厂 `srcExclude` 合并完整默认排除项：`agents/**`、`agents.project/**`、`agents.local/**`、`.uilo-docs/**`；kit 不再仅手写两份。
- 增加 `docs:build` 后断言：`dist/agents.project`、`dist/agents.local`、`dist/.uilo-docs` 不存在。
- 将 kit 的 Markdown 配置改为 `docsMarkdownConfig`（通过工厂传入），保留站点特有 `markdown.config` 组合点。

### P1-2 kit 与 docs-theme 表格/组件/插件双实现未收口

**证据**

- kit 主题主动覆盖共享 `ContentTable`：`packages/kit/docs/.vitepress/theme/index.ts:7,30-31`。
- kit 使用本地 `markdown-table.mjs`：`packages/kit/docs/.vitepress/config.mts:19,460`；本地插件输出没有 type-links 属性（`packages/kit/docs/.vitepress/markdown-table.mjs:53-56`），而共享插件已输出 `:type-links`（`packages/cli/packages/docs-theme/markdown-table.mjs:53-56`）。
- kit 生成页仍显式 import 本地组件，例如：
  - `packages/kit/docs/components/divider.md:48,51`
  - `packages/kit/docs/components/loading-overlay.md:66,69,70`
  - `packages/kit/docs/zh-CN/components/divider.md:48-51`
- kit 站点配置没有 `components: 'theme'`（`packages/kit/uilo.config.ts:211` 起的 `docs.site`）；生成器只有在 `siteConfig.components === 'theme'` 时才省略本地 import（`packages/cli/packages/press/src/generate.mjs:1348,3089-3096`）。因此 kit 生成页实际从本地副本加载组件，全局注册与页面 import 形成双源。
- 两套表格行为已分歧：
  - 共享 `DocTable` 直接手写 `<table>`（`packages/cli/packages/docs-theme/theme/components/DocTable.vue:37`），kit `ContentTable` 使用 `@uilo/kit-table` 的 `UTable`（`packages/kit/docs/.vitepress/components/ContentTable.vue:2,23`）。规则明确写 `ContentTable` 内部使用 `UTable`：`docs/agents/frontend/component-docs.md:33`；架构方案允许 docs-theme 依赖具体 kit 子包（`docs/reference/architecture/docs-site-matrix.md:49`），但 docs-theme 当前 `package.json` 只依赖 `@uilo/kit-tokens`。
  - kit `TypesTable` 支持 enum、`value` 列、kind 标签与锚点（`packages/kit/docs/.vitepress/components/TypesTable.vue:8-16,61-85,90-148`）；共享 `TypesTable` 成员模型没有 `value` 字段与 enum 分支（`packages/cli/packages/docs-theme/theme/components/TypesTable.vue:17-27,33-45,50-65`），共享站点出现 enum 类型时会缺列/丢值。
  - required 展示方式不统一：kit 在参数名后追加 `?`（`packages/kit/docs/.vitepress/components/FunctionTable.vue:71` 等），共享 `FunctionTable` 增加 Required 列并输出是/否（`packages/cli/packages/docs-theme/theme/components/FunctionTable.vue:47-58`）；`ClassTable`、`TypesTable` 又各有不同。
  - 反引号处理不一致：kit 表格统一 `plain()` 去掉描述中的反引号（如 `packages/kit/docs/.vitepress/components/FunctionTable.vue:23`、`TypesTable.vue:32`）；共享表格描述直接输出原始文本（共享 `DocTable.vue:67`、`FunctionTable.vue:54` 等），共享站点文档中实际存在带反引号的描述。
  - 返回值空值兜底不同：kit `FunctionTable.vue:84` 使用 `returns.type || 'void'`，共享 `FunctionTable.vue:69` 直接输出 `returns.type`。

**影响**

- kit 页面无法获得 docs-theme 的新修复（类型自动链接、DocTable 统一适配）；同时共享站点无法获得 kit 已经实现的 enum/required/反引号处理。
- 同名组件被本地实现覆盖，后续任何表格抽象都继续需要两处适配，违背“统一全部适配”的目标。

**建议**

- 明确唯一表格基座：按规则优先让共享 `ContentTable`/`DocTable` 使用 `UTable`（docs-theme 增加 `@uilo/kit-table` 依赖/peer 或按矩阵方案声明依赖）；如果决定保留原生 `DocTable`，必须先修订 `component-docs.md:33` 与架构方案，不能一处分叉。
- 将 kit 的 enum/interface/type 分支、`value` 列、required 展示策略、描述 `plain()`、英文回退规则合并进 docs-theme 组件并补测试；统一后删除 kit 本地 `DocLink`、`TypeText`、`ContentTable`、`FunctionTable`、`ValueTable`、`TypesTable`、`ClassTable`、`markdown-table.mjs` 副本。
- kit 站点启用 `components: 'theme'`（或把剩余本地组件做成显式注册的 kit 专属组件），不再在生成页逐页 import 与共享组件同名的本地文件。

### P1-3 `docs:dev` 增量监听实际不会触发任何包更新

**证据**

- `packages/kit/scripts/docs-dev.mjs:85-86`：
  `ignored: (file) => IGNORE.test(file) || GENERATED.test(file) || (!SOURCE.test(file) && !file.endsWith(sep))`
- chokidar 遍历目录时传入的目录路径不以分隔符结尾，目录的 `SOURCE.test(file)` 为 `false`，于是目录及其子文件都被判定为 ignored。
- 按同一过滤逻辑在临时目录复现：修改 `packages/basic/button/src/index.ts` 后事件数为 `0`；规则要求运行中监听并串行触发增量重建：`packages/kit/docs/agents.project/文档站差量.md:38-39`。

**影响**

- `docs:dev` 启动后组件/示例/README/报告等生成内容永远不会更新，只能靠重启或手跑命令；文档所述增量开发流程失效。

**建议**

- 在 `ignored` 中放行目录（例如检查 `stats?.isDirectory()` 或在回调中区分目录与文件），只对文件应用 `IGNORE/GENERATED/SOURCE` 过滤；事件回调仍保留 `SOURCE` 判断。
- 为 `docs-dev` 抽取可测试的路径判断纯函数，增加监听触发测试；外部命令补 timeout、退出时清理进程组。
- 当前启动参数使用 `--host 0.0.0.0`（`docs-dev.mjs:56`），建议本地默认 `127.0.0.1`，外网访问显式开关。

### P1-4 `docs:package --only` 跳过非组件包，差量不等于全量

**证据**

- `packages/kit/scripts/docs-package.mjs:9,26-30` 只取 `KIT_COMPONENT_CATEGORY_IDS` 作为 `UI_GROUPS`，仅当 `uiTargets.length > 0` 才调用 `uilo-press --only`。
- 生成器支持任意 `category/name` 的 `--only`：`packages/cli/packages/press/src/generate.mjs:1869,3195-3198,3407,3573-3575`。
- 差量文档声明覆盖与全量等价：`packages/kit/docs/agents.project/文档站差量.md:14,25-27`。实际对 `functions/*`、`hooks/*`、`commons/*` 目标只更新 README/报告/更新日志，不更新对应文档页、侧边栏及总览。
- `verify-docs.mjs` 又只检查组件卡片与侧边栏组件条目（`packages/kit/scripts/verify-docs.mjs:8-18`），无法发现非组件页漏生成。

**影响**

- 非组件包修改后站点页面与 README 脱节，且增量流程被文档误导为等价全量。

**建议**

- 移除 `UI_GROUPS` 过滤，所有 `category/name` 目标都传给 `uilo-press --only`；调用前校验目标目录存在。
- 为 `docs-package` 增加参数构造/调用顺序测试，覆盖组件、functions、hooks、commons 目标。
- 若 `commons/tokens` 等确实不生成独立页，建立显式例外清单并在脚本校验中说明，而不是按分类过滤。

### P1-5 docs-theme 样式与 kit “默认主题外观”策略冲突，且样式双源

**证据**

- kit `custom.css:1-7` 声明：除品牌色外不再定制主题外观，header、侧栏、正文、代码、表格一律使用 VitePress 默认主题。
- 但 kit 主题加载 docs-theme 主题，且 docs-theme 主题入口自身也导入全局样式：`packages/kit/docs/.vitepress/theme/index.ts:1,6`、`packages/cli/packages/docs-theme/theme/index.ts:16`。
- docs-theme `theme/style.css:91-372` 含大量 VitePress 结构覆盖：`VPNavBar`、`VPSidebar`、`.vp-doc` 字号/标题/代码块/custom-block 等；这与 kit 的默认主题声明直接矛盾。
- 重复定义：kit `custom.css:11-14` 与 docs-theme `style.css:2-18` 重复品牌变量；kit `custom.css:25-44,60-62` 与 docs-theme `style.css:76-89` 重复 `.component-meta` / `.component-source`。
- 共享样式引用不存在的 `--uilo-font-size-sm`：`packages/cli/packages/docs-theme/theme/style.css:35`；tokens 定义的是 `--uilo-font-size-13/14/16` 等数值档位，当前仅靠 fallback 掩盖。

**影响**

- kit 站点实际上被共享样式重新套上旧外观，与自身声明和验收预期冲突；不同站点无法选择“共享基础样式”与“站点外观皮肤”的边界。
- token 改名或统一字号时 `font-size-sm` 不会跟随，产生隐性样式 bug。

**建议**

- 拆分 `@uilo/docs-theme` 样式为两层：基础 token / 通用组件必需样式（默认加载）与可选的 VitePress 外观 preset（显式 opt-in）；kit 若坚持默认主题，不应隐式加载外观 preset。
- 清理 kit `custom.css` 与 docs-theme 重复的品牌变量和 `.component-meta/.component-source`，保留 kit 自有 playground/example/card/device-preview/report 等业务样式。
- 将 `--uilo-font-size-sm` 改为实际 token（如 `--uilo-font-size-14`），并补样式检查/截图对比。

### P1-6 `@uilo/config/docs-site` 工厂契约与站点默认值仍有缺口

**证据**

- 类型声明未覆盖实际解构字段：实现解构 `editLink`、`footer`、`logo`、`markdown`（`packages/cli/packages/config/src/docs-site/index.mjs:134-137`），但 `DocsSiteConfigOptions` 未声明这些字段（`index.d.mts:14-31`），调用方只能依赖 `[key: string]: unknown`。
- `sidebar` 类型写成 `Record<string, unknown[]>`（`index.d.mts:24`），实际 cli `sidebar.json` 是 locale 到路径映射对象，类型与实现不符。
- `defineDocsSiteConfig` 默认 `srcExclude` 未包含 `agents.local/**`：`docs-site/index.mjs:184`；与 kit 本地配置的排除名单不一致。
- 默认 `head` 只有 favicon（`docs-site/index.mjs:181-183`），不含移动端 viewport/`format-detection`；kit 手工补了 viewport 等（`packages/kit/docs/.vitepress/config.mts:441-454`），其他站点未统一获得。
- `description` 仅顶层字符串（`index.mjs:129,178`），locales 的 root/zh-CN 未生成 per-locale description；kit 只能手写中英文 `description`（`config.mts:473-525` 区域）。
- `options.locales` 用 `...locales` 直接覆盖后（`index.mjs:187-195`），调用方若传 `locales` 会替换默认 root/zh-CN 配置，丢失工厂注入的 `themeConfig`/切换器；**且 root `site/.vitepress` 下没有 `theme/index.ts` 入口**（`find site/.vitepress` 只有 `config.mts`），根矩阵站页面若出现 Markdown 表格无法解析共享 `ContentTable`。
- 规则/方案仍有错误路径 `@uilo/config/docs-sites`：`docs/agents/frontend/component-docs.md:35,37`、`docs/reference/architecture/docs-site-matrix.md:274,326`，实际导出是 `@uilo/config/docs-site`（`packages/cli/packages/config/package.json`）。

**建议**

- 补全 `DocsSiteConfigOptions`：`editLink`、`footer`、`logo`、`head`、`markdown`、`description` 的本地化形式、`sidebar` 的数组/映射联合类型、`ignoreDeadLinks` 等；写对应类型测试。
- 默认 `srcExclude` 合并 `agents.local/**`；`head` 默认注入移动端禁缩放 viewport 与 `format-detection`，提供 `favicon`/`headExtra` 而不是整段覆盖。
- `locales` 改为按 locale 合并，避免整体替换工厂默认主题开关/导航；`site/.vitepress/theme/index.ts` 补共享主题入口。
- 修正规则与架构文档中的 `/docs-sites` 引用为 `/docs-site`，补配置字段与 dev 切换测试。

### P1-7 独立 clone、包交付与发布链路不完整

**证据**

- kit 配置从父仓层级解析根与依赖：`const repoRoot = fileURLToPath(new URL('../../../..', import.meta.url))`（`packages/kit/docs/.vitepress/config.mts:28`），并使用该 `repoRoot` 创建 require（`:29`）解析 `typescript`（`:214`）与 `server.fs.allow: [repoRoot]`（`:543-544`）。在 kit 独立 clone 时层级不成立。
- kit 测试硬编码兄弟仓库路径：`packages/kit/tests/scripts/docs-extras.test.mjs:9` 使用 `resolve(kitRoot, '../cli/packages/docs/src/generate.mjs')`，独立 clone 无 `../cli`。
- docs-theme 当前工作区新增文件未被 git 跟踪：`git -C packages/cli status --short -- packages/docs-theme` 显示 `?? packages/docs-theme/tests/`、`?? packages/docs-theme/theme/components/DocTable.vue`、`?? packages/docs-theme/theme/type-links.ts`；干净 clone 会缺失 `theme/index.ts` 引用的 `DocTable.vue` 与 `TypeText.vue` 引用的 `type-links.ts`。
- docs-theme `package.json`：版本仍 `0.1.10`，只有 `test/lint/format/format:check`，缺 `build`/`typecheck`/`ci`；`exports` 直接指向 `theme/index.ts`，无构建产物/类型检查；`package.json` 未声明 `@uilo/kit-table` 但主题表格与 kit 的 UTable 关系待定。
- 消费方锁文件仍指向旧 tarball：`packages/cli/pnpm-lock.yaml:1178-1179`、`packages/kit/pnpm-lock.yaml:9598-9599`；docs-theme 未注册为 cli 仓 submodule（`packages/cli/.gitmodules` 无 `docs-theme`，与根仓库“一库一仓一包”规则存在差异，需明确纳入或在规则中登记例外）。

**建议**

- kit 配置一律以 kit 自身根/`import.meta.resolve('typescript')` 解析依赖与 `fs.allow`；docs-extras 测试改用已安装的 `@uilo/cli-press` 包入口或 `UILO_DOCS_BIN`，不得写 `../cli`。
- 先补交/docs-theme 新文件并确定子仓/锁文件/版本策略，补 `build`/`typecheck`/`ci` 与 `exports` 类型；发布后升级 kit/cli/runtime/platform 锁文件并跑独立 clone 冒烟。
- 按架构方案风险项执行发布顺序：先发布主题依赖的 kit 子包 → 发布 docs-theme → 更新站点依赖与锁文件 → 重新生成站点。

## 4. 可抽取但仍遗漏的通用能力（P2）

| 能力                                    | 当前状态 / 证据                                                                                                                                                                                                                 | 归属建议                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `markdown-links` 外链与 locale 自动前缀 | 仅 kit 有：`packages/kit/docs/.vitepress/markdown-links.mjs:1-57`；硬编码 `/zh-CN` 与 `/guide,/components,/playground`；其他站点未启用，导致外链 `target/rel` 与站内 locale 链接策略不统一                                      | 抽到 docs-theme 做可配置插件（`localePrefix`、`siteRoots`、外链策略）；kit 传自己的路由参数       |
| `locale-path` helpers                   | `packages/kit/docs/.vitepress/locale-path.ts:7-14` 独立实现 `withLocale/useLocalePath`，与 `markdown-links` 的路径前缀逻辑重复                                                                                                  | 与 markdown-links 共享同一 locale 工具或放 docs-theme 导出                                        |
| `PropsTable` 通用 API 表                | 仅在 kit：`packages/kit/docs/.vitepress/components/PropsTable.vue:16-22`；共享主题没有对应组件；kit 若切 `components:'theme'` 会出现缺口                                                                                        | 迁入 docs-theme（基于统一表格基座）；或明确只在 kit 本地注册并让生成器走主题模式时排除            |
| `DocCode` 通用代码块                    | 架构/规则称 docs-theme 提供（`docs/agents/engineering/architecture.md:75`、`docs/reference/architecture/docs-site-matrix.md:43`），实际仅在 kit：`packages/kit/docs/.vitepress/components/DocCode.vue`，依赖 kit-clipboard/icon | 按规划迁 docs-theme 并作为可选 peer 依赖；若决定不迁，必须修订规则/架构，避免“声称共享但实际本地” |
| `shiki.ts` 代码主题                     | `packages/kit/docs/.vitepress/shiki.ts:1` 复制 `github-dark` 配置，与 `docs-site/index.mjs:13` 的 `docsCodeTheme` 重复                                                                                                          | 删除副本，统一读 `docsCodeTheme`（或随 DocCode 迁到 theme 后由 theme 导出）                       |
| 外部链接安全属性                        | docs-theme `DocLink.vue` 外链当前只设 `rel="noreferrer"`（`packages/cli/packages/docs-theme/theme/components/DocLink.vue:10-12`），kit `markdown-links` 设 `noopener noreferrer`（`markdown-links.mjs:24-32`）                  | 统一外链判定 helper，输出一致的 `target="_blank"` 与 `rel="noopener noreferrer"`                  |
| Markdown 表格内嵌链接保护               | `linkInlineCodeTypes` 会把 `<code>` 内已知类型替换成 `<a>`（`packages/cli/packages/docs-theme/theme/components/DocTable.vue:31-32`、`theme/type-links.ts:20-32`）；若原单元格已是 `<a><code>...` 可能生成嵌套 `<a>`             | 在类型链接替换前检测祖先链接或仅处理非链接 code 节点，并加测试                                    |

补充契约问题：

- docs-theme `README` 的使用示例只演示 `defineConfig` + `tableComponentPlugin`，没有展示 `theme` 入口的 `registerDocsComponents`/`enhanceApp` 接入，按示例接入会导致 `ContentTable` 未注册或 `typeLinks` 全局属性缺失；应补完整示例。
- 生成器 `TypesTable` 等组件的成员数据与 docs-theme 契约要统一（enum/value/required/description/typeLinks），否则未来 cli/runtime/platform 出现 enum 会回归。

## 5. 不应抽取到 docs-theme 的 kit 特有项

| kit 自有能力                          | 证据                                                                                                                                                       | 保留原因                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 演练场与类型收集                      | `packages/kit/docs/.vitepress/config.mts:78-353,555-566`（alias、scan、monaco、`@vue/repl`）                                                               | 强绑定 kit 组件源码扫描与演练场运行时          |
| Monaco NLS 补丁                       | `packages/kit/docs/.vitepress/playground/monaco-nls-transform.mjs`、`config.mts:103-120`                                                                   | 依赖 `@vue/repl` 内部 monaco 资源结构          |
| 自定义 Layout / 设备预览 / 主题定制器 | `theme/UiloLayout.vue`、`components/DevicePreview*.vue`、`components/ThemeCustomizer*.vue`、`components/device-preview/*`、`components/theme-customizer/*` | kit 文档站业务交互与预览协议                   |
| 测试报告页面与数据                    | `theme/components/Report*.vue`、`theme/components/report-*.ts`、`config.mts:30-76`                                                                         | kit 报告数据模型与站点导航专属                 |
| 首页/画廊/示例块                      | `HomePage.vue`、`home/*`、`components/ExampleBlock.vue`、`ExampleRunner.vue`、`ExtrasPreview.vue`、`GalleryPreview.vue`、`KitPlayground.vue`               | kit 营销/示例运营页面，且依赖 kit 组件示例数据 |
| 移动触控媒体插件                      | `packages/kit/docs/.vitepress/mobile-touch-media.mjs:1-31`                                                                                                 | 依赖 `data-uilo-touch` 与设备预览 iframe 机制  |
| kit 业务 CSS                          | `theme/custom.css:64-458` 的 playground/example/component-card/device-preview/responsive outline 等                                                        | kit 自有组件视觉，不应进入共享主题             |
| kit 站点导航/侧栏数据                 | `config.mts:374-457` 的 `guideSidebar`、`sidebar.json`、`changelog-sidebar.json`、报告侧栏                                                                 | 站点内容数据，留在 kit                         |

## 6. 测试、门禁与文档漂移问题

- kit `test` 是 `vitest run --passWithNoTests`，Vitest include 只匹配 `packages/*/*/tests/**/*.test.ts` 与 `tests/**/*.test.ts`（`packages/kit/vitest.config.ts:10`），不包含 `tests/scripts/*.test.mjs`；`test:scripts` 独立存在但未进入 kit `ci` 固定步骤（`packages/kit/package.json` 中 `ci: "uilo-ci"`；`cli-ci` 不执行 `test:scripts`）。因此 `docs-dev`、`docs-package`、`verify-docs` 的脚本测试存在也不会在门禁跑。
- `verify-docs.mjs:6-25` 只数英文 `component-card` 数量并以 `Math.max(en, zh)` 比较 sidebar 组件条目；中文总览、非组件页、表格渲染、外链属性、排除目录均无断言；失败提示仍写 `@uilo/cli-press >= 0.1.1`，实际依赖为 `^0.4.8`。
- docs-theme 只有 `tests/table.test.mjs` 的 3 个工具/插件测试，没有真实 VitePress 构建/主题注册/组件 props/SSR 测试；本次表格基座改动需要补组件契约测试。
- `packages/kit/tests/scripts/guide.test.mjs:8-27` 通过字符串切片读取 `config.mts`，kit 迁移 `defineDocsSiteConfig` 后会直接失效；应改为导入配置数据或纯函数。
- 规则/文档与实现漂移：
  - `docs/agents/frontend/component-docs.md:33` 仍写 `docs/.vitepress/markdown-table.mjs` 与 `UTable`；
  - 同文件 `:35,37` 与 `docs/reference/architecture/docs-site-matrix.md:274,326` 写 `@uilo/config/docs-sites`，实际为 `/docs-site`；
  - `docs/agents/engineering/architecture.md:75`、`docs/reference/architecture/docs-site-matrix.md:43` 将 `DocCode` 列为 docs-theme 共享；
  - `docs/reference/architecture/docs-site-matrix.md:395` 声称 kit 已注册共享组件（本地覆盖），但未反映 kit 仍使用本地插件/本地组件 import 的事实；
  - `packages/kit/docs/agents.project/文档站差量.md:14,25-39` 宣称差量等价全量与 dev 监听，与 P1-3/P1-4 实际行为不符。

## 7. 建议整改顺序

1. **止血配置与安全**：kit 切换到 `defineDocsSiteConfig`；统一补全 `srcExclude`（含 `agents.local`）并加 `dist` 产物断言；补 root `site` 主题入口。
2. **统一表格实现**：定案 UTable vs 原生 DocTable；把 enum/value、required、plain、typeLinks 契约合并进共享组件；删除 kit 本地表格/TypeText/DocLink/markdown-table 副本并启用 `components: 'theme'`。
3. **修增量工具链**：修 `docs-dev` 目录 ignored 与 timeout/进程清理；修 `docs-package` 非组件目标过滤与参数校验；补脚本回归测试并纳入 CI。
4. **收口样式与通用能力**：拆分 docs-theme 基础样式与外观 preset，清理重复 CSS 与 `--uilo-font-size-sm`；按优先级迁移 `markdown-links`/`locale-path`、`PropsTable`、`DocCode`、统一 `shikiTheme` 到主题或修正文档。
5. **交付闭环**：提交/docs-theme 新文件与子仓/锁文件策略，补 build/typecheck/ci 与包版本发布；kit 去除父仓相对路径，完成独立 clone 冒烟与消费方锁文件刷新。
6. **同步文档与门禁**：更新 `docs/agents/frontend/component-docs.md`、`docs/agents/engineering/architecture.md`、`docs/agents/engineering/config-system.md`、`docs-site-matrix-plan.md`、kit `文档站差量.md` 与 `verify-docs`/规则检查；执行两次 `docs:gen` diff 校验、`docs:build` 产物断言、截图对比。

## 8. 复查验收清单

- [ ] kit 配置使用 `defineDocsSiteConfig`，`base`/`locales`/`themeConfig` 默认值无手写副本；`dist` 不含 `agents.project`、`agents.local`、`.uilo-docs`。
- [ ] kit 的 `markdown` 使用共享 `docsMarkdownConfig`/共享表格插件；生成页不再 import 本地同名组件。
- [ ] 全仓库仅一份表格基座实现；`TypesTable` enum/value、反引号清理、required、typeLinks、空值兜底行为有跨站点测试。
- [ ] `docs:dev` 修改组件源文件能够触发 `docs-package`；`docs-package` 对组件、functions、hooks、commons 目标均调用 `uilo-press --only`。
- [ ] docs-theme 样式分层明确，kit 默认主题无共享旧外观回归；无失效 token；无重复 `.component-meta/.component-source`。
- [ ] docs-theme `DocTable.vue`、`type-links.ts`、tests 已纳入仓库；`package.json` 版本/依赖/构建/类型检查/锁文件同步，独立 clone 与 `npm pack --dry-run` 通过。
- [ ] 规则/架构文档与实现一致（`/docs-site` 路径、UTable/DocTable 决策、DocCode/PropsTable 归属、差量覆盖说明）。
