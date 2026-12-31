---
name: architecture-docs-site-matrix
description: 参考：核对文档站矩阵、站点路由和生成链路设计时使用（非规则）。
metadata:
  relatedRules: 'engineering/config-system, frontend/component-docs'
---

# Uilo 文档站点矩阵与 uilo-press 设计

> 状态：方案与实施记录（2026-12-14）；阶段一工具层已完成，runtime/platform 聚合仓与旧配置清理待做
> 目标：`@uilo/cli-press` 升级为通用 `uilo-press` 工具，kit / cli / runtime / platform 四域站 + 根矩阵首页；README 与站点页面全部由生成器产出
> 关联：`docs/reference/architecture/overview.md` §3.4/§3.5/§27/§28、`docs/archive/plans/rules-publication-plan.md`、`docs/agents/engineering/architecture.md`、`docs/agents/frontend/component-docs.md`

## 目标

1. 把 `@uilo/cli-press` 从 kit 专用生成器升级为通用文档工具，支持组件、函数/库、CLI、纯指南四种文档。
2. 建立 kit / cli / runtime / platform 四个域站 + 根矩阵首页，站点独立构建、互相链接，未来可换域名。

## 已确认决策

- 配置在子仓：每个仓根一个 `uilo.config.ts`；叶子包声明自身文档配置。
- 五站独立：kit、cli、runtime、platform 各自 GitHub Pages；根仓只建矩阵首页。
- runtime / platform 新建 `UiloOrg/runtime`、`UiloOrg/platform` 聚合仓。
- 跨站矩阵单一源放 `@uilo/config`，随包发布。
- 抽 `@uilo/docs-theme` 共享 VitePress 主题与通用文档组件。
- CLI 文档用 `uilo.config.ts` 的 `docs.commands` 声明。
- 叶子仓元数据全量从 `package.json.uilo` 迁到 `uilo.config.ts`。
- **所有 README 必须由 `uilo-press readme` 生成，禁止手写**：仓库根与每个包（组件、函数库、CLI、runtime/platform、工具包）一致；无文档源先补 `uilo.config.ts` 与 `content/*.md`，生成后提交。
- 生成器支持配置级 EJS 模板（README/页面/总览）：未配置时使用内置渲染，配置后按模板渲染，仍属于生成物，禁止手改。
- `@uilo/cli-press` 包名与 `uilo-press` bin 保留。
- 站点专属能力用插件：核心不感知 kit；官方插件放 cli 仓的独立包 `@uilo/cli-docs-plugins`；站点配置直接 `import` 插件函数并传 options。
- 分四阶段交付。

## 现状与约束

- `generate.mjs` 2829 行单文件，组件/非组件/页面/README/sidebar/i18n 全耦合；翻译脚本 84 行。
- 判定靠目录与文件存在推断（`generate.mjs:1578`、`:348`、`:2726`）。
- kit 的站点专属逻辑散落在 10+ 脚本，重复分类/语言/分组常量与 `--only` 编排（`gen-report-pages.mjs:8`、`gen-changelog-pages.mjs:14/15/22`、`gen-playground-meta.mjs:7`、`sync-readmes.mjs:5/6/10`、`docs-package.mjs:28-50`）。
- kit 站点与 kit 根、包别名、演练场、差量构建深度耦合（`packages/kit/docs/.vitepress/config.mts:19-20`、`packages/kit/docs/agents.project/文档站差量.md`）。
- 红线：子仓独立 clone、安装、构建、测试；父仓只编排；配置单一源，不长期双源。

## 一、uilo-press 工具设计

### 1. 包与边界

| 包                       | 位置                                 | 职责                                                                                                            |
| ------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `@uilo/cli-press`        | `packages/cli/packages/press`        | 核心引擎、CLI、插件协议、公开 API                                                                               |
| `@uilo/cli-docs-plugins` | `packages/cli/packages/docs-plugins` | 官方插件：changelog、reports、playground                                                                        |
| `@uilo/docs-theme`       | `packages/cli/packages/docs-theme`   | VitePress 主题、DocCode/DocLink/DocTable/ContentTable/API 表格、PropsTable、站点切换器、locale 与 markdown 插件 |
| `@uilo/config`           | `packages/cli/packages/config`       | `uilo.config.ts` 加载、类型、站点矩阵                                                                           |

- 核心保持 `.mjs`，不引入构建步骤；公开 API 用 `src/index.mjs` + 手写 `src/index.d.ts`。`bin` 仍指向 `src/cli.mjs`，现有子仓通过 `node_modules/@uilo/cli-press/src/cli.mjs` 调用的方式不变。`exports` 改为 `"."` 指向 `src/index.mjs`（API），bin 单独指向 `src/cli.mjs`。
- 插件包 `peerDependencies` 依赖核心同 minor，避免协议漂移。
- 测试/覆盖率/截图采集、组件覆盖矩阵、发布与监听脚本属于测试或发布工具，留在 kit，不算文档插件。
- 核心不得依赖 `@uilo/kit`、`@uilo/shared` 或任何运行时包；`@uilo/docs-theme` 只依赖具体 kit 子包（如 `@uilo/kit-tokens`、`@uilo/kit-table`、`@uilo/kit-icon`、`@uilo/kit-clipboard`），不依赖聚合 `@uilo/kit`，避免 kit 的 devDependency 与主题形成环。

### 2. 配置模型

`@uilo/config` 新增：

```ts
export type DocKind = 'component' | 'library' | 'cli' | 'guide';
export type LocalizedText = string | { 'zh-CN': string; 'en-US'?: string };

export interface DocsPackageConfig {
  kind: DocKind;
  name?: string; // 展示名，如 UButton / uilo-create
  slug?: string; // 页面路径，默认由 name/包名派生
  siteId?: 'kit' | 'cli' | 'runtime' | 'platform'; // README 链接归属站
  sitePath?: string; // README 指向的站点路径，如 components/kit-style、cli/create
  since?: string;
  examplesOrder?: string[];
  flushExamples?: boolean;
  readmeBanner?: ReadmeBanner;
  commands?: CliCommandDoc[]; // kind: 'cli'
  input?: DocsPackageInput; // 按角色配置入口、源码、类型、示例、内容、i18n 与模板
  output?: DocsPackageOutput; // 按角色配置输出根目录与 README 路径
}

export interface DocsSiteConfig {
  siteId: 'kit' | 'cli' | 'runtime' | 'platform' | 'root';
  input?: DocsSiteInput; // 输入基准目录与 entries 条目
  output?: DocsSiteOutput; // 输出根目录与 pages / sidebar / manifest / missing 路径
  routes?: Partial<Record<DocKind, string>>; // 页面前缀，默认 component→components、library→packages、cli→cli、guide→guide
  categories?: Record<string, { label: Record<string, string>; order?: number }>;
  templates?: { overview?: string; theme?: string }; // 站点级 EJS 模板
  plugins?: DocsPlugin[];
  nav?: NavItem[];
  sidebar?: SidebarConfig;
}

export interface UiloConfig {
  rules?: RulesConfig;
  docs?: { package?: DocsPackageConfig; site?: DocsSiteConfig };
  release?: ReleaseConfig;
}
```

`DocsPackageInput` / `DocsPackageOutput` / `DocsSiteInput` / `DocsSiteOutput` 的字段定义以 `@uilo/config/docs` 为准；旧 `docs.package.source` / `templates` / `i18n`、`docs.site.sources` / `outDir` 与路径字符串/数组简写已移除。

- 发现顺序 `uilo.config.ts > .mjs > .js > .json`；`loadUiloConfig(root)` 带缓存，`@uilo/cli-agents-md` 通过它读取 `rules` 段。
- 内置包已迁移到 `uilo.config.*` 的 `rules` 段；旧 `rules.config.*` 仅保留迁移期兼容兜底并告警，后续按发布版本删除。
- 旧 `package.json.uilo` 迁移到 `docs.package`，兼容读取一个 minor 并告警。
- 叶子包只写 `docs.package`；聚合仓写 `docs.site`，可同时写自身 `docs.package`。

CLI 命令模型：

```ts
export interface CliCommandDoc {
  name: string;
  aliases?: string[];
  summary: LocalizedText;
  usage?: string;
  args?: { name: string; required?: boolean; variadic?: boolean; description: LocalizedText }[];
  options?: {
    name: string;
    alias?: string;
    type?: 'string' | 'boolean' | 'number';
    default?: string;
    required?: boolean;
    description: LocalizedText;
  }[];
  examples?: { key: string; title: LocalizedText; code: string; lang?: string }[];
}
```

- 中文是唯一源；英文缺失写入 `docs/i18n-missing.json`，翻译后写包内 `src/i18n/en-US.json`，key 为 `cli.<command>.summary`、`.args.<name>`、`.options.<name>`、`.examples.<key>`。
- 一个 CLI 包生成一个页面，命令为页内章节，锚点 `#command-<name>`；不为每个子命令单独建页。

### 3. 数据模型与 adapter

四种 adapter 实现同一接口：

```ts
export interface DocAdapter {
  kind: DocKind;
  collect(entry: EntryContext): Promise<DocEntryModel>;
  validate?(model: DocEntryModel, ctx: DocsPluginContext): Diagnostic[];
}
```

`DocEntryModel`：

```ts
{
  id, kind, group, slug, packageName, dir, siteId,
  meta: { title, description, since, category },
  content: { 'zh-CN'?: string, 'en-US'?: string },
  examples: { key, files, sources, title }[],
  api: { props, events, slots, expose, functions, variables, classes, types },
  commands?: CliCommandDoc[],
  types: TypeDefinition[],
  typeLinks: Record<string, string>,
}
```

- `component`：meta + SFC/types + examples + i18n + content + API（沿用现有解析）。
- `library`：入口可达导出 TSDoc + examples + content + API（复用现有 `loadExtraApi`）。
- `cli`：`docs.commands` + 入口 TSDoc + 可选 examples + content。
- `guide`：仅 `content/*.md`（tokens、style、桌面端纯指南）。
- 判定只认 `docs.package.kind`；缺失报错。旧推断仅迁移期兜底并告警。
- 交叉类型链接：同页 `#type-X`，同站跨包 `./slug#type-X`，跨站用矩阵 `siteUrl`。

### 4. 插件协议

```ts
export interface DocsPlugin {
  name: string;
  order?: number;
  beforeCollect?(ctx: DocsPluginContext): Promise<void> | void;
  afterCollect?(ctx: DocsPluginContext): Promise<void> | void;
  render?(ctx: DocsPluginContext): Promise<void> | void;
  afterRender?(ctx: DocsPluginContext): Promise<void> | void;
  validate?(ctx: DocsPluginContext): Promise<void> | void;
}

export function definePlugin<T extends DocsPlugin>(plugin: T): T;
```

`DocsPluginContext`（完整声明见 `packages/cli/packages/press/src/index.d.mts`）：

```ts
{
  root, docsDir, siteId, locales,
  entries,                    // 全量 entries，按站点配置排序
  only: Set<string> | null,   // group/name；只影响写页，不影响全量索引
  siteConfig, packageConfig,
  pages, files,               // 待写页面与非页面文件；check / --dry-run 不写盘
  sidebar, nav, diagnostics,
  siteUrl(path, locale?): string,
  writePage(relPath, content): void,
  emitFile(relPath, content): void,
  addSidebar(locale, group): void,
  addNav(locale, item): void,
}
```

- 插件只消费 `entries` 与显式 options，不自行扫描 sources；需要额外文件时由 options 传路径。
- 执行顺序按 `order` 再按 `name`，输出确定。
- 渲染管线固定为：核心 collect → 核心渲染 `DocPage` → 插件 `render` 追加页面 → 插件 `transformPage` 处理**全部页面**（含核心页面，用于报告链接等）→ `afterRender` 写全局产物 → 校验 → 无 error 才写盘。
- `--only` 时核心加载全部 entries、重建 sidebar/nav/index，只写匹配 entry 的页面与插件页；插件可用 `ctx.only` 跳过无关页，但全局索引必须全量重建。
- 站点级文案（插件页标题、changelog 摘要等）由插件/站点配置提供；当前 `translate` 只处理缺失报告中的包级 i18n 与 CLI 元数据条目，不自动翻译站点级插件文案。
- 官方插件：
  - `changelog({ files, basePath, locales })`：读 `CHANGELOG*.md`，生成页面与 sidebar 组。
  - `reports({ dataDir, publicDir, basePath, injectLinks })`：读测试报告数据，生成报告页，并通过 `transformPage` 给组件页加报告链接。
  - `playground({ output, categories })`：从 `entries[].api.props` 与类型值生成演练场 meta，不再自行解析源码。
- 站点本地插件可写 `docs/plugins/*.mjs` 并直接传入，作为例外；标准能力必须进官方插件包。

### 5. EJS 模板

- 依赖 `ejs`；模板路径相对仓库根，限制在仓库内，忽略 `node_modules` 与绝对路径。
- `docs.package.input.templates.readme` 覆盖 README 渲染；`docs.package.input.templates.page` 覆盖单页渲染；`docs.site.templates.overview` / `theme` 覆盖总览页与主题页。
- 渲染上下文固定：`entry`（`DocEntryModel`）、`locale`、`site`（矩阵项）、`siteUrl`、`title`、`description`、`content`、`examples`、`api`、`commands`、`text`（内置文案）、`helpers`（`installBlock`、`renderExamples`、`renderApi`）。
- 使用 `ejs.renderFile`，`async: true` + `root` 限定模板目录；`<%= %>` 默认转义，Markdown 原文用 `<%- %>`，由站点作者显式选择。
- 未配置模板时保持现有内置渲染，保证迁移前后输出字节一致；配置模板后仍由生成器写盘，禁止手改。
- `uilo-press readme --template <file>` 与 `uilo-press --page-template <file>` 可临时覆盖配置；`check` 会渲染一遍校验模板语法与缺失变量。
- 模板缺失、变量引用不存在、渲染抛错均计入诊断并以非 0 退出；不写半成品。

### 6. CLI 命令面

```bash
uilo-press                    # 按 docs.site 构建站点（默认命令 build）
uilo-press readme             # 按 docs.package 生成 README 与 README.zh-CN.md
uilo-press check              # 校验配置、entries、content、i18n、链接，不写盘
uilo-press translate          # 消费 i18n 缺失报告，写回 en-US.json
```

- 命令与别名：`build`/`b`、`readme`/`r`、`check`/`c`、`translate`/`t`；每个命令只接受自身选项，默认命令为 `build`。
- 通用选项：`--root <dir>`、`--lang <locale>`、`--json`；`build` 另支持 `--docs`、`--readmes`、`--only`、`--template`、`--page-template`、`--dry-run`；`readme` / `check` 支持 `--component`、`--meta`、`--only`、`--template`；`check` 另支持 `--docs`、`--readmes`、`--standalone`、`--page-template`；`translate` 支持 `--docs`、`--only`。
- 兼容旧写法：裸 `--standalone` 映射 `readme`；`--with-readmes` / `-w` 等价 `build --readmes`；`--component` 仅用于 `readme` / `check`，站点局部更新用 `--only`。
- 编程 API：`buildSite(options)`、`buildReadme(options)`、`checkDocs(options)`、`definePlugin(plugin)`；返回 `DocsBuildResult`：`{ command, entries, outputDir, siteId?, readmes }`。
- CLI 文档：由 Commander 静态链式声明解析；声明为 `{ hidden: true }` / `{ noHelp: true }` 的隐藏命令跳过，不生成命令文档。
- 导航与配置：插件 `addNav` 写入 `docs.site.output.nav`，站点配置用 `@uilo/config/docs-site` 的 `readDocsNav` / `mergeDocsNav` 合并；`docs.site.nav` / `sidebar` 参与合并，`docs.site.ignore` 接受路径或 glob。
- 退出码：0 成功；1 配置、校验、生成、翻译或参数错误；错误走 stderr（`--json` 输出单行 JSON）。

### 7. 产物与 manifest

- 站点页面默认按 kind 分前缀：`components/<slug>`、`packages/<slug>`、`cli/<slug>`、`guide/<slug>`；`docs.site.routes` 可改前缀，`docs.package.sitePath` 决定 README 链接并必须与站点前缀一致。kit 为兼容现有链接把四类都映射到 `components`，迁移脚本为 kit 的非组件包写入 `sitePath: 'components/<slug>'`。
- 生成 `docs/.vitepress/sidebar.json`、`nav.json`、`docs/.uilo-docs/manifest.json`。
- manifest：

```json
{
  "version": 1,
  "generator": "@uilo/cli-press@x.y.z",
  "siteId": "kit",
  "locales": ["en-US", "zh-CN"],
  "entries": [
    {
      "id": "button",
      "kind": "component",
      "group": "basic",
      "slug": "button",
      "package": "@uilo/kit-button",
      "dir": "packages/basic/button",
      "hash": "..."
    }
  ],
  "pages": [
    { "file": "components/button.md", "entry": "button", "locale": "en-US", "plugin": null }
  ],
  "missing": "i18n-missing.json"
}
```

- 写入使用临时文件 + rename；`--check` 在内存生成并与磁盘逐字节比较（忽略 manifest 的 version/generator 字段）。
- 输出确定性：entries 按 category order、group、name 排序；JSON 固定 key 顺序；示例按 `examplesOrder`，`BasicDemo` 默认第一。

### 8. 聚合与站点矩阵

- 聚合器只读 `docs.site.input.entries` 匹配到的包目录，每个目录必须有 `uilo.config.ts`；缺失直接报错，不再按目录名猜。
- `@uilo/config/docs-site` 导出站点矩阵与 `siteUrl`：

```ts
export const docsSites = {
  root: { origin: 'https://uiloorg.github.io', base: '/uilo-stack/' },
  kit: { origin: 'https://uiloorg.github.io', base: '/kit/' },
  cli: { origin: 'https://uiloorg.github.io', base: '/cli/' },
  runtime: { origin: 'https://uiloorg.github.io', base: '/runtime/' },
  platform: { origin: 'https://uiloorg.github.io', base: '/platform/' },
};
```

- 根站生产入口为组织 Pages 仓 `UiloOrg/uiloorg.github.io`（`https://uiloorg.github.io/`），由根仓 Pages workflow 以 `UILO_SITE_BASE=/` 构建同步；`docsSites.root.base` 的 `/uilo-stack/` 保留供项目页与本地兼容。
- 文档站页面与首页不读取、不展示 `package.json` 版本号；版本信息由 npm 发布产物与包管理器提供。
- `UILO_DOCS_ORIGIN` 与站点级 `origin/base` 可覆盖，未来换域名不改页面。
- README 链接用 `docs.package.siteId` + `sitePath` + `siteUrl`；缺 `siteId` 或 `sitePath` 报错。
- 站点切换器由 `@uilo/docs-theme` 读取矩阵，保持当前 locale。

### 9. 模块拆分

```text
packages/cli/packages/press/src/
├── cli.mjs                 # 参数解析与命令分发
├── index.mjs / index.d.ts  # 公开 API 与类型
├── config.mjs              # loadUiloConfig 适配
├── discover.mjs            # sources → EntryContext
├── model.mjs               # DocEntryModel 构造与排序
├── diagnostics.mjs         # DOCS001… 错误码与汇总
├── plugin/{define,run}.mjs
├── parse/{meta,tsdoc,sfc,types,examples,source}.mjs
├── adapters/{component,library,cli,guide}.mjs
├── render/{page,readme,api,examples,sidebar,nav,index}.mjs
├── site/{build,manifest,check,links}.mjs
└── i18n/{missing,translate}.mjs
```

- 原 `generate.mjs` 保留为薄壳，委托新模块一个 minor，之后删除。
- 新测试按目录镜像，fixtures 放 `tests/fixtures/`。

## 二、迁移与兼容

1. 先抓基线：用当前生成器产出 fixture（组件、非组件、多组件包）快照，重构后逐字节对比（manifest 版本字段除外）。
2. `@uilo/config` 增加 loader、类型、矩阵；`uilo-agents-md` 改读 `uilo.config.ts` 的 `rules` 段，旧文件兼容告警。
3. `@uilo/cli-press` 内部拆模块，行为保持不变；新增 `readme` / `check` / kind adapter；旧参数映射。
4. 新增 `@uilo/cli-docs-plugins`，把 kit 的 playground/changelog/report 逻辑迁入；kit 脚本删除，`uilo.config.ts` 配置插件。
5. kit 全量迁移 `package.json.uilo` → `docs.package`；脚本批量生成初稿，逐仓提交、推送、更新指针。
6. 删旧推断与旧配置字段在下一个 minor；CI 在迁移期对旧字段告警。
7. `sync-readmes` 保留为 kit 薄包装（复制品牌资产 + 调 `readme` + 审计），`verify-docs` 保留组件数量等站点专属断言；排序、locale、链接、写盘统一走核心。

## 三、阶段计划

### 阶段一：工具层 + kit

1. 更新规则：`docs/agents/engineering/config-system.md` 增加 `uilo.config.ts`；`docs/agents/frontend/component-docs.md` 改元数据来源与插件边界；规则仓提交后更新子仓指针。
2. `@uilo/config`：loader、类型、`docs-site`、兼容读取与测试。
3. `@uilo/cli-press`：模块拆分、四种 adapter、`readme`/`check`、manifest、诊断、公开 API、EJS 模板渲染与基线对比测试。
4. `@uilo/cli-docs-plugins`：`changelog`、`reports`、`playground` 与测试。
5. `@uilo/docs-theme`：从 kit `.vitepress` 抽主题与通用组件；kit 保留演练场/画廊。
6. kit 根与叶子配置迁移；删除 4 个文档专属脚本；`docs:gen` 只调 `uilo-press`。
7. 全仓 README 迁移：根仓、kit、cli、runtime、platform 与工具包全部改为 `uilo-press readme` 产物；`uilo-press check --readmes` 校验语言切换、文档链接、生成标记与示例源码数量。
8. 验收：kit `docs:gen` 两次无 diff、旧 fixture 字节一致、`docs:build` 通过、关键页截图；全仓 README `--check` 通过。

### 阶段二：cli 站

1. `UiloOrg/cli` 根 `uilo.config.ts` 声明 site 与 sources。
2. CLI 包写 `kind: 'cli'` 与 `docs.commands`；库包写 `kind: 'library'`。
3. 新建 cli VitePress 站，接入主题、插件与 README。
4. 增加 cli Pages workflow；命令 schema 与实际参数一致性测试。

### 阶段三：runtime / platform

1. 新建两个聚合仓并挂叶子 submodule；根仓改为 submodule 指针，更新 workspace 与 CI。
2. launcher/shell 用 `guide` + API；平台库用 `library`。
3. 两站接入主题与生成器，增加 Pages workflow。
4. 验收：临时目录独立 clone、安装、`docs:gen`、`docs:build` 全部通过。

### 阶段四：根矩阵与五仓 Pages

1. 根仓新增 `site/` VitePress 矩阵首页，读取 `docsSites` 生成卡片与互链。
2. 五仓添加 Pages workflow（`configure-pages` + `upload-pages-artifact` + `deploy-pages`）。
3. 跨站切换器、locale 保持、深层页面回目标站首页的冒烟测试。
4. 预留自定义域：矩阵 origin 覆盖 + 逐仓 `CNAME`。

## 四、测试与验收

- `pnpm --filter @uilo/config test`
- `pnpm --filter @uilo/cli-press test`（适配器、渲染 golden、插件、CLI、check、增量）
- `pnpm --filter @uilo/cli-docs-plugins test`
- 类型契约：用 `tsc --noEmit` 校验 fixture 中的 `uilo.config.ts`（package/site 两套配置与插件 options）
- `pnpm test:rules`
- 基线对比：重构前后组件/非组件输出逐字节一致
- `uilo-press check`：配置缺失、kind 非法、content 缺对、示例缺英文、slug 重复、`sitePath` 与站点 routes 不一致、i18n 缺失、跨站链接死链
- `uilo-press check --readmes`：全仓 README 均含生成标记、语言切换、文档站链接与示例源码，且与 `uilo.config.ts`/content 一致
- EJS 模板：配置模板可渲染、临时 `--template` 覆盖生效、缺变量/语法错误返回非 0 且不写盘
- kit：`docs:gen` 连续两次无 diff、`docs:build`、关键页中英文截图
- cli/runtime/platform：各自 `docs:gen`、`docs:build`、独立 clone 验证

## 五、风险

- 基线字节一致要求高：先把现有渲染输出冻结为 fixture，再重构；不一致先修行为再继续。
- `@uilo/docs-theme` 与 kit 存在版本顺序：先发布主题所需的 kit 包，再发主题，最后升级 kit 站点。
- 约百个叶子子仓迁移是最大冲突面：脚本生成 + 逐仓提交 + 指针更新，禁止一次性手改。
- `--only` 与插件全局产物容易产生半更新：核心强制全量索引、局部页面、无 error 才写盘。
- GitHub Pages 项目页 `base`、locale 前缀与跨站链接必须全部走矩阵工具，并加死链检查。
- 旧配置兼容期可能漂移：设定删除版本节点，CI 对旧字段告警。

## 实施进度

已完成（阶段一工具层）：

- `@uilo/config`：`uilo.config.*` 加载、`rules` 兼容、`docs.package` / `docs.site` / `templates` 类型与校验、`docsSites` 矩阵与 `siteUrl`，25 个测试通过。
- `@uilo/cli-press`：配置模式聚合、kind 显式判定、CLI 命令渲染、`readme` / `check`、manifest、EJS 模板（配置 + `--template`）、插件协议与内联插件；40 个测试通过。
- `@uilo/cli-docs-plugins`：`changelog`、`reports`、`playground` 与 3 个测试。
- `@uilo/cli-press` 与 `@uilo/config` 自身 README 已改为 `uilo-press readme` 生成，`check --readmes` 通过。
- 新增 `scripts/migrate-docs-config.mjs`：把 `package.json.uilo` 迁移为叶子仓 `uilo.config.ts`，默认 dry-run，已覆盖 100 个包并有 2 个测试。
- 新规则「所有 README 必须由 `uilo-press readme` 生成」已写入 `docs/agents/engineering/architecture.md`。
- kit：91 个叶子配置已写入（1 个无文档源被 prune），kit `uilo.config.ts` 接管聚合；`docs:gen`、`docs:build` 通过，90 条页面与 README 审计通过。
- 新增 `@uilo/docs-theme`：通用表格、DocLink、TypeText、Markdown 表格插件与基础样式；主题包 lint/format/README 通过。
- cli / runtime / platform / 根矩阵四个站点均已生成页面并 `docs:build` 通过；runtime/platform 使用共享主题，根矩阵首页读取 `docsSites`。
- 五仓 Pages workflow 已添加（kit、cli、runtime、platform、root）。
- 新增 `@uilo/config/docs-site` 的 `defineDocsSiteConfig`，统一 base、locales、站点切换器、`srcExclude` 与默认 themeConfig；cli/runtime/platform/root 四份配置已改为调用工厂。
- 配置复核：ESLint/Vite/Vitest/tsconfig 已是 `@uilo/config` 的一行 re-export 或 extends，无逐包重复正文。
- README 生成覆盖：kit 91（含根与 tokens）、cli 12（含根）、runtime 2（launcher/shell）、platform 5、hub 2、root 1；对应 `check --readmes` 通过。
- kit 已迁移到 `@uilo/docs-theme/theme` 与 `@uilo/docs-theme/config` 共享主题/工厂，删除本地通用组件与插件副本，`components: 'theme'` 与 `docs:build` 通过。

待完成：

- `UiloOrg/runtime`、`UiloOrg/platform` 聚合仓尚未真正创建与切换根指针（需远程仓库创建 + 子仓提交/推送授权）。
- 内置包已移除 `rules.config.*`；`package.json.uilo` 清理与旧配置兼容读取移除需按发布版本节点执行。
