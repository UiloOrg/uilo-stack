---
name: architecture-overview
description: 参考：核对 Uilo Stack 总体架构、仓库分层、模块边界和依赖方向时使用（非规则）。
metadata:
  relatedRules: 'engineering/architecture, core/document-system'
---

# Uilo Stack 架构方案

> 状态：一期落地中（完成度见 `docs/records/execution-plan.md` 当前状态）
> 更新：2026-12-30
> 依据：豆包对话最终方案 + 后续确认决策（isolated 一期、socket 通信、per-user 安装、NestJS 技术栈、多语言、国家/地区）
> 一句话：Uilo Stack 是一套「Electron 运行时只装一份 + 子应用独立原生入口」的桌面应用平台。

## 1. 定位与一期范围

Uilo 由四部分组成：

- **Launcher**：唯一携带 Electron 运行时的桌面基座，负责应用市场、安装/卸载/更新、本地注册表、子应用进程调度、全局会话、日志与遥测。
- **Hub**：服务端与 Web 后台，负责应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、签名校验、遥测汇聚；订阅计费为远期能力。
- **子应用**：独立原生引导壳（Windows `.exe` / macOS `.app`）+ `resources/` 资源目录；壳只负责找到并唤起 Launcher。
- **配套包**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/kit`、`@uilo/cli`。

一期范围（目标与当前状态；完成度以 `docs/records/execution-plan.md` 的 M 阶段为准；变更与缺口见 `docs/records/implementation-status.md`）：

| 能力                     | 一期目标 | 当前状态 | 说明                                                                                  |
| ------------------------ | -------- | -------- | ------------------------------------------------------------------------------------- |
| isolated 独立进程启动    | 是       | 完成     | 唯一实现的进程模式                                                                    |
| shared 共享主进程        | 否       | 远期     | schema 保留字段，运行时与 CLI 拒绝                                                    |
| 原生引导壳               | 是       | 完成     | Rust shell：检测/安装 Launcher、深链唤起；构建需 cargo                                |
| 应用市场、安装/卸载/更新 | 是       | 完成     | resources 整包覆盖更新与回滚；UI 体验在 M11 重构                                      |
| 全局登录会话             | 是       | 完成     | Launcher 托管 refreshToken，子应用只拿短期 token                                      |
| 错误/遥测上报            | 是       | 完成     | `@uilo/tracker` 队列与批量入库                                                        |
| 多语言 zh-CN / en-US     | 是       | 核心完成 | Launcher、Admin、组件文档与 Hub 元数据；远程语言包待 M10                              |
| 国家/地区配置            | 是       | 完成     | 应用级可见性 + 版本级可下载范围                                                       |
| 发布异步校验             | 是       | 完成     | Redis + BullMQ                                                                        |
| 第三方开发者发布         | 是       | 部分     | 审核/协议/配额流程已有模型，M5 管理端功能未实现                                       |
| 权限/角色/审计           | 是       | 部分     | 权限模型与守卫已有；管理操作审计随 M5 收尾                                            |
| 管理员 2FA               | 是       | 部分     | 登录与 2FA 校验已有；管理员端管理功能未实现                                           |
| 2FA 恢复                 | 是       | 完成     | 10 个一次性恢复码 + 超管重置                                                          |
| 用户协议/隐私政策        | 是       | 部分     | 同意记录已有；版本化重新同意未实现                                                    |
| 投诉/申诉                | 是       | 部分     | 数据模型与接口已有；状态机与 SLA 未完成                                               |
| 配额                     | 是       | 部分     | 模型与运营调整已有；发布链路验证未完成                                                |
| 遥测同意与保留           | 是       | 部分     | 同意与 90 天策略已有；第三方 7 天策略未完成                                           |
| 性能上报                 | 是       | 部分     | 启动耗时已有；内存与下载耗时指标未完成                                                |
| 备份/可观测性            | 是       | 未开始   | Compose、日志/指标/告警、备份恢复在 M10                                               |
| 桌面壳                   | 是       | 部分     | 单实例/深链/通知已有；托盘在 M11                                                      |
| 订阅与支付               | 否       | 远期     | 预留数据表与接口命名                                                                  |
| 三级 git submodule       | 是       | 完成     | 根 12 个二级；kit 69 个、cli 11 个、platform 5 个、docs/agents 8 个三级（2026-11-27） |

## 2. 术语

| 术语           | 含义                                                                           |
| -------------- | ------------------------------------------------------------------------------ |
| 壳 / Bootstrap | 子应用原生入口程序，内置 `appId`、`requireLauncherVersion`、系统名称与系统图标 |
| resources      | 子应用静态业务资源根目录，含 `app.asar`、`app.asar.unpacked`、素材、原生二进制 |
| HubMarketMeta  | 平台展示元数据，Launcher 市场/列表使用，上传时提交、可后台修改                 |
| AppContext     | Launcher 启动子应用时注入的只读上下文                                          |
| registry.json  | Launcher 本地注册表，仅存 `appPath` 与运行管控字段                             |
| 推荐语言       | 国家配置附带的默认语言建议，不限制用户切换                                     |

## 3. 仓库拓扑

### 3.1 分层

- **L0 主仓**：`uilo-stack`，只做子模块编排、聚合命令、架构文档与规则入口。
- **L1 领域仓**：`runtime`（launcher、shell）、`platform`（宿主与跨端：sdk、bridge、tracker、shared、i18n-server）、`hub`（server、admin）、`kit`（前端库聚合：UI 组件 / hooks / functions / commons）、`cli`（工具链聚合，含 test-utils、config、agents-md、press）、`docs/agents`（中文公开规则主仓 `agent-rules-zh`）。
- **L2 聚合内三级**：`kit` 下按分类的组件/功能子仓 + 规则主题；`cli` 下工具包子仓；`docs/agents` 下 9 个规则主题仓（数量以 `.gitmodules` 为准）。
- **规则挂载**：已落地 `.gitmodules` 原生 submodule：私有/可选条目设 `update = none`，由通用 `uilo-subrepo` 按权限逐项初始化真实目录，禁止规则软链；详见 §29（已实施，旧软链方案已废止）。

```text
uilo-stack/
├── AGENTS.md                       # 项目规则入口（矩阵/红线/门禁）
├── README.md
├── docs/
│   ├── architecture.md
│   ├── execution-plan.md
│   ├── reference/                  # 历史参考，不是规则
│   └── agents/                     # agent-rules-zh 子模块（中文公开规则主仓）
├── packages/
│   ├── runtime/
│   │   ├── launcher/               # @uilo/launcher（Electron，private）
│   │   └── shell/                  # Rust 原生引导壳（非 npm 包）
│   ├── platform/
│   │   ├── i18n/                    # @uilo/i18n（服务端语言包与 CLI；前端运行时见 kit-i18n）
│   │   ├── sdk/                    # @uilo/sdk
│   │   ├── bridge/                 # @uilo/bridge
│   │   ├── tracker/                # @uilo/tracker
│   │   └── shared/                 # @uilo/shared
│   ├── hub/
│   │   ├── server/                 # @uilo/hub-server（NestJS + Prisma，private）
│   │   └── admin/                  # @uilo/hub-admin（Vue3，private）
│   ├── kit/                        # @uilo/kit 前端库聚合（UI 组件 / hooks / functions / commons）+ 文档站
│   │   ├── src/index.ts            # re-export
│   │   ├── docs/                   # VitePress，站点页面构建生成
│   │   └── packages/
│   │       ├── <分类>/<名称>/       # 按分类的 @uilo/kit-<名称> 组件/功能子仓（submodule）
│   │       ├── hooks/              # use-id、use-controllable-state、use-async-action
│   │       ├── commons/            # kit-tokens、kit-style、kit-config、kit-overlay
│   │       └── functions/          # 前端函数/类库：clipboard、canvas、script、env、location、i18n
│   └── cli/                        # @uilo/cli 聚合
│       └── packages/               # config、agents-md、press、create、dev、build、validate、publish、skeleton、test-utils
└── tests/                          # 根级部署、i18n、集成与脚本测试
```

### 3.2 workspace

根 `pnpm-workspace.yaml`：

```yaml
packages:
  - 'packages/runtime/*'
  - 'packages/platform/*'
  - 'packages/hub/*'
  - 'packages/kit'
  - 'packages/cli'
  - 'packages/kit/packages/*/*'
  - 'packages/cli/packages/*'
```

- `packages/kit` 另有自己的 `pnpm-workspace.yaml`（`packages/*/*`），支持组件仓独立安装。
- `packages/cli` 不单独维护 workspace，依赖根 workspace 解析内部包。

### 3.3 依赖方向

- **应用层**：`launcher` → `shared` / `tracker` / `kit-tokens` / `kit-i18n`；`hub-admin` → `shared` / `kit` / `kit-tokens` / `kit-i18n`；子应用 → `sdk` → `bridge` / `tracker` / `shared` / `kit-i18n`。
- **前端 kit 层**：`@uilo/kit`（聚合）→ 组件（UI）/ hooks / functions（前端函数与类库，含 location、i18n）/ commons；组件 → `kit-config` / `kit-overlay` / hooks；functions 不依赖组件，组件可选依赖 functions。
- **工具层**：`@uilo/cli` → 工具包（含 `test-utils`、`config`、`agents-md`、`press`）；组件仓与各子仓以 devDependency 使用 `@uilo/config`（配置）与 `@uilo/cli-agents-md`（`uilo-agents-md` 规则文档构建与校验命令）。
- **服务层**：`hub-server` 无内部包依赖，独立部署；平台服务端（`@uilo/i18n`）可依赖 kit 的纯逻辑库（`@uilo/kit-i18n`）以复用格式化核心。
- **禁止反向**：`platform/*` 不得依赖 kit 的 UI 组件、hooks 与浏览器 DOM 工具（纯逻辑库除外），不得依赖 `hub/*`；`kit` 不依赖应用层；三级包不反向依赖聚合包。

### 3.4 仓库数量与同步

- 根仓：12 个二级子模块。
- `kit`：按分类组织的组件/功能子仓 + 规则主题（数量以 `.gitmodules` 为准）。
- `cli`：工具包子模块（`create/dev/build/validate/publish/config/agents-md/press/skeleton/test-utils`，另有 `cli-ci`、`cli-i18n`、`docs-plugins`、`docs-theme`，以 `.gitmodules` 为准）。
- `docs/agents`：9 个规则主题子模块。
- 仓库数量以各层 `.gitmodules` 与 GitHub API 为准，新增/移除后同步更新本节。
- 子仓独立 Git、分支 `main`；先提交推送子仓，再更新父仓指针；规则仓使用 `.gitmodules` 与 gitlink 管理，私有/可选条目由通用子仓库管理工具 `uilo-subrepo` 按权限初始化（见 §29）；旧软链方案已废止。

### 3.5 构建、测试、文档与发布

- **构建**：根 `turbo run build` 编排 npm 包；`launcher` 用 electron-vite，`hub-server` 用 NestJS，`hub-admin` 用 Vue3，`kit` 用 tsc，`cli` 工具包直接运行 `.mjs` 或用 tsup。`shell` 是 Rust 项目，用 `cargo build`，**不在 turbo 编排内**。
- **测试**：前端与包用 Vitest，`hub-server` 用 Jest，E2E 用 Playwright（launcher + 组件仓），`shell` 用 `cargo test`。
- **文档**：`uilo-press`（`@uilo/cli-press`）按包内 `uilo.config.ts` 的 `docs.package` / `docs.site` 读取 `content/*.md`、`src/i18n`、`examples/*.vue` 与入口 TSDoc，生成组件、库、CLI、指南四类页面与 sidebar、README、manifest；`uilo-press readme` 是 README 唯一生成方式，禁止手写。站点分 kit / cli / runtime / platform 四域站 + 根矩阵首页，独立构建、互相链接；域名与路径统一来自 `@uilo/config/docs-site`（`siteId` + `sitePath` + `siteUrl`），`UILO_DOCS_ORIGIN` 可覆盖。默认英文：站点根 `/` 英文、`/zh-CN/` 中文；`README.md` 英文、`README.zh-CN.md` 中文。骨架示例用 `flushExamples` 贴边，缺失英文翻译记录到 `docs/i18n-missing.json`。方案与阶段见 `docs/reference/architecture/docs-site-matrix.md`。
- **发布**：所有仓库统一 PR 流程：机器人/GitHub App 创建 PR → 本仓 CI（或 gated 本地 CI 回报 `local-ci`）→ 邮件通知 `Binote` 审批 → Auto-merge（squash only）→ 本仓 release/deploy。公开 npm 包由各包 `release.yml`（薄 caller → `UiloOrg/ci-workflows/.github/workflows/package-release.yml@<pinned>`）执行 `uilo-release plan` 生成单 release PR，合并后主 CI 成功再经 `release-confirm` 环境审批，按 tag→guard→单次构建→npm Trusted Publishing OIDC→verify→GitHub Release 发布；内部/私有包保留 gated 或内部 registry 发布。`@uilo/shared` 按固定 `openapi.snapshot.json` 与 hub/server 私有 Release 制品更新 API 契约；Pages 由各站/根 `pages.yml` 经 `notify` 邮件与 `github-pages` 环境审批后部署。根仓不再保留 `release-main.yml` / `release-gate.yml` / `publish-internal.yml`。
- **规则**：中文公开主仓 `docs/agents`（`agent-rules-zh`）为中文规则协作入口；规则文档由 `uilo-agents-md build` 构建（按 `rules.outputs` 生成 `AGENTS.md` / `CLAUDE.md`；`rules.sources` 以是否声明 `index` 区分规则文档与外置索引非规则文档，不使用 `kind`；内置共享 `docs/{reference,runbooks,records,archive}` 与本机 `docs/{reference,runbooks,records}.local` 非规则源；规则文档生成 inline 正文与按需索引，非规则文档通过 `relatedRules` 关联规则并生成独立 `docs/.../index.md` 索引；本地生成物每组写一次绝对基准目录；ignored 辅助索引不要求入库/存在，`check` 只读在内存中校验）；frontmatter 仅使用 Agent Skills 字段；每个仓自身的 `test:rules` 执行只读 `uilo-agents-md check`（根仓只校验本仓规则/AGENTS；`packages/kit` 校验 components/sub-components，应用/平台包校验 i18n 等本仓 facet）；根 `test:rules` 不再聚合子仓规则测试。

### 3.6 约定

- 目录名不带 npm scope，包名写在各自 `package.json`。
- 叶子二级仓（`runtime/launcher`、`platform/*`、`hub/*`）内部不再嵌套。
- 聚合二级仓（`kit`、`cli`）只做 re-export、聚合文档与命令编排，不承载子仓实现。
- 三级子仓可单独安装；聚合包与三级包二选一使用。前端 kit 细则见 §27。

## 4. 角色职责

### 4.1 @uilo/launcher（Electron，private）

- 应用市场：拉取 Hub 清单、搜索、详情、截图展示。
- 生命周期：下载 resources 包、验签、解压、安装、卸载、更新、回滚。
- 本地注册表：`registry.json`，只存 `appPath` 与运行管控字段。
- 运行时：按 `processMode` 调度；一期只允许 `isolated`。
- 全局能力：登录会话托管、access token 签发、`uilo://` 协议、`--run-app <appId>`。
- 多语言与地区：系统语言/区域 + 用户手动覆盖，请求 Hub 时带 `locale`、`country`。
- 观测：本地日志、崩溃捕获、遥测转发。
- 更新：Launcher 自身升级与子应用 resources 更新是两条独立链路；自身更新策略可配置（自动下载 / 仅提示 / 手动），默认自动下载并提示重启安装。

**UI 结构（M11 定稿）**

Launcher 首先是 Electron 运行时入口，UI 只是轻量启动器；市场与管理是辅助能力，必须降权。

- **窗口**：560×420 小弹窗，无边框、可拖动、置顶；失焦隐藏，但二级页、确认框、下载中不隐藏；关闭 = 隐藏到托盘。
- **托盘**：常驻；左键切换显示，右键「显示启动器 / 设置 / 检查更新 / 退出」；不做全局快捷键。
- **首页**：已安装应用 4 列格子；单击启动，右键「启动 / 详情 / 打开目录」；搜索只过滤已安装；更新用小圆点与底部一行提示，不弹窗。
- **应用市场**：右上角入口进入的二级页；搜索 + 分类、每页 20 滚动加载；显示安装状态并可直接安装；点击进入详情。入口可用 `--hide-market` / `UILO_LAUNCHER_HIDE_MARKET` 隐藏，隐藏后保留已安装详情与后台更新。
- **应用详情**：独立窗口，按 appId 单例；展示图标、名称、版本、简介、标签、截图、大小、来源与运营字段；已安装提供启动、更新（有更新时）、卸载。
- **更新**：底部队列，并发默认 2、可配置；单个与全部更新；检查频率为启动时 + 每 6 小时 + 手动。
- **设置**：语言/主题跟随系统、开机自启、启动器更新策略三档、子应用自动检查、遥测、版本与目录操作。
- **账号**：登录、注册（邮箱 + 密码 + 验证码）、找回密码、TOTP、退出；不强制登录；验证通过后自动登录。

完整任务与验收见 `docs/records/execution-plan.md` M11。

### 4.2 @uilo/hub-server（private）

- 元数据权威源：应用、版本、渠道、灰度、平台展示信息、国家配置。
- resources 资源包存储与分发：签名 URL、完整性校验、存储抽象（本地磁盘 / S3 兼容）。
- Launcher 安装包分发与最低版本策略。
- 账号、会话、刷新、登出。
- 身份与权限：角色=权限包、权限点直授/直拒、管理员 2FA、审计；开发者与应用审核、协议签署、配额与扩容。
- 邮件：注册/找回密码验证码与审核通知（凭据由项目负责人提供）。
- 发布异步校验、遥测汇聚与批量入库。
- 远期：订阅套餐、订单、支付回调、权限下发。

### 4.3 @uilo/hub-admin（Vue3，private）

- 应用与版本管理、发布审核、渠道/灰度。
- 平台名称、平台图标、简介、截图按语言维护（不重新打包壳）。
- 应用级支持国家、版本级可下载国家、国家推荐语言。
- 发布任务状态、报错大盘、安装/启动统计。
- 角色/权限管理、2FA、审计查看；应用审核、协议版本、配额调整。
- 投诉/申诉处理（应用/版权/封禁），紧急下架可先执行后补审。
- 远期：订阅套餐与订单。

### 4.4 子应用 SDK

- `@uilo/sdk`：统一入口，读取 `AppContext`、登录态、更新、订阅鉴权、遥测。
- `@uilo/bridge`：通信抽象。isolated 走 socket JSON-RPC；shared 预留同进程实现。
- `@uilo/tracker`：错误与性能上报客户端，本地队列 + 重试。
- `@uilo/shared`：`BootstrapMeta`、`HubMarketMeta`、`AppContext`、路径规则、locale/region 常量、错误码。

## 5. 子应用模型与安装位置

### 5.1 产物结构

```text
MySubApp.exe                       # Windows
├── MySubApp.exe
└── resources/
    ├── app.asar
    ├── app.asar.unpacked/
    ├── assets/
    ├── native/
    └── resources.manifest.json

MySubApp.app                       # macOS
├── Contents/
│   ├── Info.plist                 # CFBundleDisplayName / CFBundleIconFile 固化
│   ├── MacOS/MySubApp             # 原生壳
│   └── Resources/
│       ├── app.asar
│       ├── app.asar.unpacked/
│       └── ...
```

约定：所有静态、只读、随安装包分发的业务资源都收敛在 `resources/`；壳不解析、不加载 resources 内业务资源。

### 5.2 安装位置（per-user，完全按独立应用）

| 平台    | 安装目录                            | 系统注册                                                                                   |
| ------- | ----------------------------------- | ------------------------------------------------------------------------------------------ |
| Windows | `%LOCALAPPDATA%\Programs\<AppName>` | `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\<appId>`；开始菜单与桌面快捷方式 |
| macOS   | `~/Applications/<AppName>.app`      | Launchpad/访达可见；卸载即删除 app                                                         |

- 安装与更新都在当前用户权限内完成，不需要 UAC。
- 子应用有独立图标、独立快捷方式、独立卸载项，与普通 Electron 应用一致。
- `appPath` 记录安装根目录，`resources/` 位于其下。

### 5.3 壳职责

1. 读取内置 `appId`、`requireLauncherVersion`。
2. 检测 Launcher 是否存在且版本达标。
3. 存在：执行 `uilo-launcher --run-app <appId>`，收到受理信号后退出。
4. 不存在/过低：显示简易原生进度窗，向 Hub 获取对应平台 Launcher 安装包，验签、安装，再执行第 3 步。
5. 壳不读取 Hub 平台名称/图标，不做进程调度，不接触业务代码。

## 6. 元数据

### 6.1 BootstrapMeta（壳内固化，不可篡改）

```ts
interface BootstrapMeta {
  appId: string;
  requireLauncherVersion: string;
}
```

### 6.2 HubMarketMeta（Hub 权威）

基础字段：`appId`、`category`、`author`、`homepage`、`trusted`、`supportedModes`。
展示字段按 locale 存 `AppTranslation`；地区字段存 `AppCountry`；版本级国家范围存 `AppReleaseCountry`。

平台名称/图标与壳的系统名称/图标是两套来源：前者改后台即时生效，后者改必须重新打包。

### 6.3 AppContext（只读注入）

```ts
interface AppContext {
  appId: string;
  version: string;
  trusted: boolean;
  supportedModes: ('isolated' | 'shared')[];
  requireHostVersion: string;
  resourcesPath: string;
  userDataPath: string;
  cachePath: string;
  hostVersion: string;
  userPreferredMode: 'isolated' | 'shared';
  platformDisplayName: string;
  platformIconUrl: string;
  locale: string;
  region: string;
}
```

注入方式：isolated 用环境变量 `UILO_APP_CONTEXT`；shared 预留 `globalThis.UILO_APP_CONTEXT`。SDK 统一用 `sdk.app.getContext()`。

### 6.4 业务展示信息

子应用窗口标题、关于页文案由业务自行维护，可用 `sdk.app.getDisplayMeta()` 读取平台展示信息，也可完全内置一套。不参与系统注册与市场列表渲染。

## 7. 路径与注册表

### 7.1 registry.json

```json
{
  "com.xxx.demo": {
    "appId": "com.xxx.demo",
    "version": "1.2.0",
    "trusted": true,
    "supportedModes": ["isolated"],
    "requireHostVersion": ">=0.4.0",
    "installTime": 1762000000,
    "appPath": "C:/Users/xxx/AppData/Local/Programs/MySubApp",
    "userPreferredMode": "isolated",
    "pendingVersion": "1.3.0",
    "portable": false
  }
}
```

只存 `appPath`。`resourcesPath`、`asarPath`、`asarUnpackedPath` 由 `appPath` + 平台规则推导；`userData`、`cache` 放 Launcher 全局目录，与安装目录解耦。平台名称/图标/国家/语言不入注册表，拉 Hub 接口并本地缓存。

### 7.2 路径推导

```ts
const resourcesPath =
  process.platform === 'darwin'
    ? path.join(appPath, 'Contents', 'Resources')
    : path.join(appPath, 'resources');

const asarPath = path.join(resourcesPath, 'app.asar');
const asarUnpackedPath = path.join(resourcesPath, 'app.asar.unpacked');

const launcherGlobalRoot =
  process.platform === 'win32'
    ? path.join(process.env.APPDATA!, 'uilo-launcher')
    : process.platform === 'darwin'
      ? path.join(os.homedir(), 'Library/Application Support/uilo-launcher')
      : path.join(os.homedir(), '.config/uilo-launcher');

const userDataPath = path.join(launcherGlobalRoot, 'apps', appId, 'userData');
const cachePath = path.join(launcherGlobalRoot, 'apps', appId, 'cache');
```

`portable: true` 时改用 `resourcesPath/.uilo-data`。

## 8. 启动流程

### 8.1 双击子应用壳

```mermaid
sequenceDiagram
  participant U as 用户
  participant S as 子应用壳
  participant L as Launcher
  participant H as Hub
  U->>S: 双击
  S->>S: 读取内置 appId / requireLauncherVersion
  S->>L: 查询安装状态与版本
  alt 已安装且版本达标
    S->>L: --run-app <appId>
    L-->>S: 已受理
    S->>S: 退出
    L->>L: 查注册表、校验、启动 isolated 进程
  else 未安装或版本过低
    S->>H: 获取对应平台 Launcher 安装包
    H-->>S: 安装包 + 签名
    S->>S: 验签、静默安装
    S->>L: --run-app <appId>
    L->>L: 启动子应用
  end
```

### 8.2 从 Launcher 市场启动

```mermaid
sequenceDiagram
  participant U as 用户
  participant L as Launcher
  participant H as Hub
  U->>L: 点击启动
  L->>L: 查注册表
  alt 已安装
    L->>L: 直接 isolated 启动
  else 未安装
    L->>H: 拉取最新 resources 清单（带 country）
    H-->>L: 签名 URL + 元数据
    L->>L: 下载、验签、解压、写注册表
    L->>L: 启动
  end
```

### 8.3 直链/壳安装（地区不受支持）

跳过市场可见性限制，允许安装并提示「当前地区不受支持」；若 release 明确排除当前地区，拒绝并返回 `RELEASE_NOT_AVAILABLE_IN_REGION`。

## 9. 进程模型

### 9.1 isolated（一期唯一实现）

- Launcher `spawn` 自带 Electron 二进制，入口指向子应用 `resources/app.asar`（或解压目录，取决于原生模块）。
- 子应用拥有独立主进程、独立渲染进程、独立 `userData`。
- 子应用是完整 Electron 应用，拥有自身 Node/系统能力，**不是安全沙箱**；Electron 能力经 Launcher 封装，Hub 与 bridge 按 `appId` + `scope` 白名单限制；信任边界是审核 + 签名 + 用户授权。
- 与 Launcher 仅通过 socket 通信，由 `@uilo/bridge` 封装。
- 崩溃、死循环、原生模块故障均不影响 Launcher 与其他子应用。

### 9.2 shared（预留，不实现）

- 子应用主进程代码作为模块加载进 Launcher 主进程，共享 Node 上下文。
- 风险：异常/死循环/原生崩溃会拖垮 Launcher；版本强耦合。
- 一期运行时直接拒绝；`supportedModes` 含 `shared` 时忽略并告警，CLI 校验直接报错。

## 10. 多语言

### 10.1 覆盖范围与方案

| 端         | 方案                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Launcher   | `@uilo/kit-i18n` + JSON 语言包；系统语言检测 + 手动覆盖；持久化设置                                                                                    |
| Hub Admin  | `@uilo/kit-i18n` + JSON 语言包；账号优先 + 本地缓存：登录后以 `User.locale` 为准，未登录用浏览器语言                                                   |
| @uilo/kit  | 组件不硬编码文案；`createUiloConfig` 实例与 `UiloConfigProvider` 子作用域接收 locale、文案字典、theme/brand/token 覆盖；内置 zh-CN/en-US 与 light/dark |
| Hub 元数据 | `AppTranslation` 按 locale 独立字段，后台按语言 tab 维护                                                                                               |
| Hub 接口   | `Accept-Language` 返回本地化 `message`；稳定 `code` 供前端翻译                                                                                         |
| 子应用模板 | CLI 模板内置 `@uilo/kit-i18n` + `locales/`；默认取 `AppContext.locale`；开发者自行翻译                                                                 |

### 10.2 约定

- 支持语言：`zh-CN`、`en-US`；BCP 47 标识。
- 回退链：用户选择 → 系统语言 → 国家推荐语言 → `zh-CN`。
- `@uilo/shared` 提供 `SUPPORTED_LOCALES`、`DEFAULT_LOCALE = 'zh-CN'`、`normalizeLocale()`；不提供翻译运行时。
- key 规范：英文点分层 `domain.component.key`，如 `market.app.install`；中文 JSDoc 由构建生成。
- 日期、数字、货币、复数使用 ICU 模板或 `Intl`；模板进语言包，格式化由 `intl-messageformat` 完成。
- 语言包默认随版本内置；远程语言包可选，必须 HTTPS + 签名校验，缺 key 回退 `zh-CN`。CI 校验所有语言 key 一致。
- 统一使用 `@uilo/kit-i18n` 独立包（服务端用 `@uilo/i18n`），禁止各应用重复实现；应用只保留对象访问，不提供 `t('key')`。
- 责任边界：第三方应用自行负责翻译与语言包；内置自研应用以 `zh-CN` 为源语言，增量生成目标语言并人工校对；平台只提供 key 规范与校验工具。

### 10.3 Hub 元数据

```text
App
AppTranslation(appId, locale, displayName, description, screenshots, tags)
```

- 未提供某语言时回退默认语言；`category` 由平台枚举 + 前端翻译，不入翻译表。
- 后台应用编辑页按语言 tab 维护，缺少语言给提示。

### 10.4 Hub 接口

- 解析 `Accept-Language`，支持 `zh-CN` / `en-US`，兜底 `zh-CN`。
- 错误统一 `{ code, message, requestId }`：`code` 稳定，`message` 按请求语言返回。
- `GET /v1/market/apps` 返回当前 locale 的展示字段；详情支持 `?locale=` 覆盖。

### 10.5 Launcher 与子应用

- Launcher 用 `app.getLocale()` 检测系统语言，用户选择写入本地设置，`@uilo/kit-i18n` 运行时切换。
- `AppContext.locale` 注入 Launcher 当前语言；子应用模板据此初始化，匹配不到回退 `zh-CN`。
- 子应用可自行提供语言切换，不影响 Launcher；平台不代为翻译子应用文案。

## 11. 国家/地区

### 11.1 两级配置

| 层级   | 字段                                                 | 作用                                             |
| ------ | ---------------------------------------------------- | ------------------------------------------------ |
| 应用级 | `AppCountry(appId, countryCode, recommendedLocale?)` | 控制市场可见性；推荐语言仅作首次默认，不限制切换 |
| 版本级 | `AppReleaseCountry(releaseId, countryCode)`          | 控制该版本可下载国家；为空继承应用级             |

- `countryCode` 使用 ISO 3166-1 alpha-2，`*` 表示全球，后台默认全球。
- 后台保存校验：版本国家集合必须是应用级集合的子集。

### 11.2 地区判定

- Launcher 从 `app.getLocale()` 解析 region（如 `zh-CN` → `CN`、`en-US` → `US`），用户可在设置中手动覆盖并持久化。
- 不使用 IP 定位；账号地区不作为判定依据。
- 请求 Hub 时带 `country` 与 `locale`。

### 11.3 行为边界

| 场景                     | 行为                                                |
| ------------------------ | --------------------------------------------------- |
| 市场列表/搜索            | 只返回当前地区可见的应用                            |
| 市场内安装               | 仅允许安装当前地区可用且 release 覆盖当前地区的版本 |
| 壳唤起 / 直链安装        | 允许安装，界面提示「当前地区不受支持」              |
| release 明确排除当前地区 | 拒绝安装，返回 `RELEASE_NOT_AVAILABLE_IN_REGION`    |
| 已安装应用               | 不因地区变化而禁用；启动时提示可选                  |

错误码：`APP_NOT_AVAILABLE_IN_REGION`、`RELEASE_NOT_AVAILABLE_IN_REGION`。

### 11.4 后台

- 应用编辑页：支持国家多选（默认全球）、每个国家的推荐语言。
- 版本发布页：可下载国家多选（默认继承应用级）。
- 列表展示「全球 / N 个国家」与推荐语言摘要。

## 12. 通信链路

### 12.1 通道

- macOS/Linux：`<launcher-userData>/run/bridge-<appId>-<nonce>.sock`，权限 `0600`，启动前清理残留。
- Windows：`\\.\pipe\uilo-<appId>-<nonce>`，默认当前用户 ACL。

### 12.2 注入

spawn 时写入环境变量：

- `UILO_BRIDGE_ENDPOINT`
- `UILO_BRIDGE_TOKEN`（32 字节随机）
- `UILO_APP_CONTEXT`

### 12.3 协议

- JSON-RPC 2.0，NDJSON 帧，单帧上限 1 MiB。
- 首帧 `bridge.hello` 携带 token/appId/pid，校验通过后才接受请求。

### 12.4 方法白名单

`auth.getState`、`auth.getAccessToken`、`auth.login`、`auth.logout`、`update.check`、`update.apply`、`telemetry.report`、`log.write`。

事件（notification）：`auth.changed`、`update.progress`、`launcher.shutdown`。

### 12.5 约束

- 每 appId 一条连接；请求按 id 复用。
- 默认超时 10s，下载/安装类 30min 并推送进度。
- 子应用进程退出 → 连接断开 → Launcher 清理 socket。
- Launcher 退出 → 子应用收到断开，按策略提示并退出。
- 子应用渲染进程不直连 socket：主进程持有连接，preload 暴露 `window.uilo`，SDK 分 `main` / `renderer` 入口。

## 13. 登录链路

- 唯一权威源是 Launcher；`refreshToken` 用 Electron `safeStorage` 加密落盘，`accessToken` 仅在内存。
- 一期只支持 `host-modal`：子应用 `auth.login()` → bridge → Launcher 打开登录窗 → 成功后 `auth.changed` 广播。
- 注册：邮箱 + 密码 + 邮箱验证码；找回密码用一次性 token；密码 Argon2id。
- 管理员/reviewer/operator 强制 TOTP 2FA；developer 上架前强制；user 可选。
- refresh token 轮换 + 重用检测；设备列表与单设备撤销；注销 30 天软删除。
- 子应用默认只拿到 `{ isLogin, userId, displayName }`；需要调用 Hub 业务接口时，用 `auth.getAccessToken()` 按需取短期 token（30 分钟，audience 绑定 appId），**不下发 refreshToken**。
- `trusted: false` 或未声明 `requireAuth` 的应用，Launcher 拒绝签发 token。
- `app-inline`（子应用自渲染登录）一期不做，接口保留。

## 14. 更新链路

per-user 安装目录可写，更新不需要提权。更新产物分四类：

| 产物             | 内容                           | 使用场景               |
| ---------------- | ------------------------------ | ---------------------- |
| `resources-full` | 完整 `resources/` 目录         | 首次安装、大版本、回滚 |
| `asar`           | 仅 `resources/app.asar`        | 日常迭代默认产物       |
| `patch`          | `fromSha → toSha` 的 asar 增量 | 更小的日常更新         |
| `launcher-full`  | Launcher 安装包                | Launcher 自身升级      |

主流对齐记录见 §26：manifest 签名与 trust list 形态对齐 electron-builder v27（#9877，2026-09 合并）；日常 asar 差分主选 RPAT2（文件级 + 文件内 CDC），blockmap 仅用于 `launcher-full` 或兜底。

### 14.1 检查与下载

1. `update.check()` 或市场定时检查 → Hub 按当前国家返回可用 release：`version / channel / size / sha256 / signature / sources[] / notes / minLauncherVersion / assets`。
2. Launcher 上报本地 `asarSha`；服务端精确匹配 `fromSha` 时下发 `patch`，否则回落 `asar`。
3. 下载按 `sources[]`（`internal` / `github` / `gitee` / `custom`，含优先级与地区）依次尝试，外部源不代理；校验 sha256 + Ed25519；失败不留坏包。

### 14.2 asar 增量补丁

- 仅针对 `resources/app.asar`；resources 内其他文件走 `resources-full`。
- 主选形态：**RPAT2 定向补丁**——服务端按 `fromSha → toSha` 生成，按 asar 文件表对齐、文件内内容定义分块（CDC）；客户端只合成、不解包；对文件大小变化与偏移位移鲁棒。
- 备选形态：blockmap 固定块（electron-updater 内建，用于 `launcher-full` 或兜底）；bsdiff 仅实验，不做 Courgette/Zucchini 反汇编预处理。
- 服务端保留最近 N 个活跃旧 asar，按需生成补丁 + LRU；无基准或补丁 ≥ asar 90% 时回落 asar/full。
- 服务端按需生成：客户端 `asarSha` 与目标 `fromSha` 匹配才生成/下发；差分体积 ≥ asar 90% 视为无收益，回落 asar。
- 跨版本：RPAT2 机制支持任意 `from → to`，用 `fromSha` 精确匹配，不以版本号作为唯一条件；跨度越大差异越大，超阈值回落全量。
- 补丁/块清单头含 `fromSha / toSha / blockSize / entries`；客户端用本地旧 asar 合成新 asar，sha256 校验通过后整体替换。
- 构建可复现：混淆 seed 固定、产物文件名不带内容 hash、加壳 IV 内容寻址。
- 不支持反向补丁；回滚只用 `asar` 或 `resources-full`。
- manifest 签名防回放：Ed25519 manifest 签名 + trusted-comment 绑定 release 身份（见 §26）。

### 14.3 应用与回滚

1. 解压/合成到 `cache/staging/<appId>/<version>`，按 `resources.manifest.json` 逐文件校验。
2. 子应用未运行：`appPath/resources` → `resources.prev`，新目录原子落位，更新注册表 `version`，删除 `resources.prev`。
3. 子应用运行中：记录 `pendingVersion`，提示「退出后更新」；退出后执行第 2 步。
4. 任一步失败：清理 staging，恢复 `resources.prev`，注册表不变，返回明确错误码。
5. 回滚：保留最近一个 `resources.prev`；不支持反向增量补丁。

### 14.4 下载可靠性

- 超时：连接 15s、数据空闲 15s、总时长 30min；网络类失败自动重试 2 次，HTTP 错误码不重试。
- 暂停/继续：`update.cancel` 立即结束在途下载；暂停只记日志，不进错误上报。
- 断点续传：按 assetId 保留 `.part`，重新下载带 `Range`；206 续传、416 视为完成、200 丢弃半截重下。
- sha256 校验失败删除 `.part` 从头下载；残留 `.part` 超 7 天清理。

### 14.5 待应用与自愈

- 替换失败写 `resources/.new` + `.pending`；退出时替换，启动时 `applyPendingOnStart()` 兜底。
- 独立更新器：`ELECTRON_RUN_AS_NODE=1` 运行 Launcher 自身可执行文件，探活等父进程退出，复制重试 120 次，成功后唤起。
- 自愈最多 2 次，超限停止自动重启并保留现场。
- 成功写 `update-applied.json`，只记日志不上报。

### 14.6 失败上报

- 先同步落盘 `userData/pending-reports/report-*.json`，再异步补现场并上报。
- 上报失败/退出中断：下次启动登录后补发；token 失效保留。
- 队列上限 20，单条超 12MB 先丢截图再截断日志；成功事件不上报。

### 14.7 Launcher 自身更新

- `updatePolicy: 'auto' | 'manual'`，默认 `auto`。
- `auto`：定时检查、后台下载、校验签名，下载完成后提示重启安装。
- `manual`：仅在用户点击「检查更新」时检查；发现新版本后由用户确认下载与安装。
- 两种策略都不在运行时静默替换安装包，避免文件占用与回滚困难。
- **工具链对齐主流**：`launcher-full` 优先复用 electron-builder + electron-updater（v27 起 manifest 默认 Ed25519 签名、generic provider 静态托管、blockmap 差分内建），Hub 只把它作为普通 asset 托管与策略下发；自研仅当与 per-user 安装、隔离要求或地区策略冲突时才覆盖。

## 15. 卸载边界

- 系统卸载：删除壳与 `appPath`（含 resources），移除 HKCU 卸载项/快捷方式，保留 Launcher 全局 `userData`/`cache` 与注册表记录。
- Launcher 内卸载：移除注册表，默认保留用户数据，不卸载壳；可选调用系统卸载接口。
- 清理对应 socket、pending 更新与下载缓存。

## 16. Hub 错误模型（洋葱圈）

### 16.1 请求链路

```text
Middleware → Guard → Interceptor(before) → Pipe → Controller → Service
          → Interceptor(after) → ExceptionFilter
```

### 16.2 统一响应

```ts
interface ApiErrorBody {
  code: string;
  message: string;
  requestId: string;
  details?: unknown;
}
```

成功响应统一为 `{ data, requestId }`。

### 16.3 分层职责

- `DomainError` 基类：`code`、`httpStatus`、`details`、`i18nKey`；业务层只抛具体错误，如 `AppNotFoundError`、`ReleaseNotAvailableInRegionError`。
- 全局 `AllExceptionsFilter`：`DomainError` → 对应状态码；`HttpException` → 标准化；未知异常 → 500 `INTERNAL_ERROR`，记录日志与堆栈，不返回堆栈。
- `ZodValidationPipe`：用 Zod schema 校验 DTO，失败 → 400 `VALIDATION_ERROR`，`details` 为 `error.flatten()`；schema 同时用 `z.infer` 导出类型。
- `RequestContextInterceptor`：生成 `requestId`，写入 `AsyncLocalStorage`，日志与响应共用。
- `ResponseInterceptor`：成功响应统一包装。
- `I18nErrorService`：按 `Accept-Language` 翻译 `message`，`code` 稳定不变。

### 16.4 目录

```text
hub-server/src/common/
├── errors/domain-error.ts
├── errors/app-errors.ts
├── filters/all-exceptions.filter.ts
├── interceptors/request-context.interceptor.ts
├── interceptors/response.interceptor.ts
├── pipes/zod-validation.pipe.ts
└── i18n/error-messages.ts
```

约束：错误码集中登记，禁止在 controller 临时拼 `code`；未知错误只记录不外泄；日志脱敏 token、密码、cookie。

## 17. 异步任务（Redis + BullMQ）

| 队列                  | 触发                                 | 内容                                                                    |
| --------------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| `release.validate`    | `POST /apps/:appId/releases`         | 验签、解压、逐文件 hash、写存储、`AppRelease.status` → `ready`/`failed` |
| `telemetry.ingest`    | `POST /telemetry/errors` / `/events` | 批量聚合后写 Postgres                                                   |
| `maintenance.cleanup` | 定时                                 | 清理过期上传、失败残留、旧 `resources.prev`、过期遥测                   |
| `email.send`          | 注册/找回密码/审核通知               | 发送验证码与通知，失败重试                                              |
| `quota.rollup`        | 定时/发布后                          | 统计应用数、版本数、存储、下载流量                                      |
| `telemetry.aggregate` | 定时                                 | 性能/错误聚合，供 Dashboard 与配额分析                                  |

- 发布接口先返回 `202 + taskId`，后台任务 `jobId = release:<appId>:<version>` 保证幂等。
- 任务失败重试 3 次并保留失败记录；后台可查看任务状态并重试。
- Redis 只做队列与短期状态，业务状态以 Postgres 为准。
- 遥测保留期可配置（默认 90 天），后台可调整；清理按配置执行，聚合数据可另行长期保留。

## 18. 安全

- Electron 基线：`contextIsolation: true`、`sandbox: true`、`nodeIntegration: false`、CSP、导航与新窗口拦截、权限请求默认拒绝；preload 只暴露最小 API。
- 子应用能力：isolated 子应用拥有完整 Node/系统能力，不是安全沙箱；Electron 能力经 Launcher 封装，Hub 与 bridge 按 `appId` + `scope` 白名单限制；高风险能力安装/首次使用时授权。
- 信任根：Launcher 内置 Ed25519 公钥列表；resources 包、Launcher 安装包、Hub 元数据/清单分别验签；私钥本地加密保存、不入库、不进明文 CI。
- 会话：socket 文件权限 + 一次性 token + `appId` 绑定 + 方法白名单；refreshToken 不出 Launcher；accessToken 短期且 audience 绑定 `appId`。
- Hub Web：CORS 白名单；登录/验证码/发布/遥测/下载分别限流；请求体与上传大小限制、zip 解压上限、路径穿越与符号链接校验；签名 URL 短 TTL + 一次性 nonce。
- 下载走短期签名 URL；上传需开发者身份、协议签署与审核。
- 平台图标由 Hub/CDN 托管，不打入壳与 resources。
- 地区判定只依赖系统区域与用户选择，不采集 IP。
- 一期 OS 代码签名采用自签（Windows 自签证书、macOS ad-hoc/自签），用户需手动信任；正式发布前替换为正式证书与公证。包内容签名（Ed25519）一期就启用，与 OS 代码签名是两套机制。
- 详细清单见 `docs/agents/security/baseline.md`、`docs/agents/identity/permissions.md`。

## 19. Hub API 草案

```text
GET  /v1/market/apps?country=&locale=&query=&category=&page=
GET  /v1/market/apps/:appId?country=&locale=
GET  /v1/market/apps/:appId/releases/latest?channel=stable&country=
GET  /v1/apps/:appId/releases/:version/download?country=      -> 200 { sources[], sha256, size, signature }
GET  /v1/launcher/latest?platform=&arch=
POST /v1/apps/:appId/releases                                 -> 202 { taskId }
GET  /v1/tasks/:taskId
POST /v1/apps/:appId/translations/:locale
POST /v1/apps/:appId/countries
POST /v1/apps/:appId/releases/:version/countries
POST /v1/auth/login | /refresh | /logout
GET  /v1/auth/me
POST /v1/auth/register | /verify-email | /password/forgot | /password/reset
POST /v1/auth/2fa/setup | /2fa/verify
GET  /v1/auth/sessions
DELETE /v1/auth/sessions/:id
GET  /v1/admin/roles | /permissions
POST /v1/admin/users/:id/roles | /permissions
POST /v1/developer/applications
POST /v1/apps/:appId/submit | /approve | /reject | /suspend | /delist
POST /v1/apps/:appId/agreements
GET  /v1/apps/:appId/quota
POST /v1/agreements/user | /apps/:appId
POST /v1/complaints | /appeals
GET  /v1/admin/complaints
POST /v1/telemetry/errors | /events | /performance           -> 202
GET  /v1/subscriptions/:appId                                 -> 远期
POST /v1/subscriptions/:appId/orders                          -> 远期
POST /v1/payments/callback                                    -> 远期
```

统一 `Authorization: Bearer <accessToken>`；`Accept-Language` 决定 `message` 语言；错误返回 `{ code, message, requestId }`。

## 20. 数据模型（一期）

`User`（含 `locale`、`region`）、`Session`、`Role`、`Permission`、`RolePermission`、`UserRole`、`UserPermission`、`DeveloperProfile`、`EmailVerification`、`PasswordReset`、`TwoFactorSecret`、`UserAgreement`、`App`、`AppTranslation`、`AppCountry`、`AppReview`、`AppAgreement`、`AppQuota`、`UsageRecord`、`AppComplaint`、`AppAppeal`、`AppRelease`、`AppReleaseCountry`、`ReleaseSource`、`Asset`、`LauncherRelease`、`TelemetryError`、`PerformanceReport`、`AuditLog`；远期 `Plan`、`Subscription`、`Order`。

约束：

- `User.email` 唯一；`Session` 存 refresh 哈希与轮换记录。
- `RolePermission` / `UserRole` / `UserPermission` 以联合键唯一；`UserPermission.effect` 为 `allow | deny`，可带 `expiresAt`。
- `AppTranslation` 以 `(appId, locale)` 唯一。
- `AppCountry` 以 `(appId, countryCode)` 唯一。
- `AppReleaseCountry` 以 `(releaseId, countryCode)` 唯一；为空继承应用级。
- `AppRelease.status`：`pending | validating | ready | failed | revoked`；`AppRelease` 记录 `hostingType`、`assetSha256`、`assetSize`、`sourceStatus`。
- `ReleaseSource` 以 `(releaseId, type, url)` 唯一；含 `priority`、`region`、`status`（`ok | degraded | unreachable`）、`lastCheckedAt`；外部源不代理下载。
- `AppReview` 记录审核人、结论、原因、关联版本；`AppAgreement` 以 `(appId, agreementType, version)` 唯一。
- `UserAgreement` 以 `(userId, agreementType, version)` 唯一。
- `AppComplaint` / `AppAppeal` 状态：`open | reviewing | resolved | rejected | appealed | closed`。
- `AppQuota` 以 `appId` 唯一；`UsageRecord` 按周期聚合应用数、版本数、存储、下载流量。

## 21. 技术栈

| 层         | 选型                                                                                                           |
| ---------- | -------------------------------------------------------------------------------------------------------------- |
| 包管理     | pnpm + Turborepo + Changesets（2026 monorepo 主流组合）                                                        |
| 语言       | TypeScript 5.x，Node 24 LTS（开发与 CI 统一）                                                                  |
| 运行时校验 | Zod（HTTP / IPC / 环境变量 / manifest 边界）                                                                   |
| Launcher   | Electron 33.x（当前实现）；目标随 M10 升级到 stable 45.x、electron-vite、Vue3、Pinia、@uilo/kit-i18n           |
| Hub Server | NestJS 11 + Fastify、PostgreSQL 16、Prisma、Redis 7 + BullMQ、`@fastify/rate-limit`、TOTP、Argon2id            |
| 邮件       | SMTP / 邮件服务 API（凭据由项目负责人提供）                                                                    |
| 可观测性   | Pino 结构化日志、指标与告警（OpenTelemetry 后接）                                                              |
| 多语言     | `@uilo/kit-i18n`（前端）+ `@uilo/i18n`（服务端）+ `intl-messageformat`；zh-CN 唯一源，构建生成类型与中文 JSDoc |
| Hub Admin  | Vue3 + Vite + Pinia + Vue Router + `@uilo/kit-i18n` + `@uilo/kit`                                              |
| UI         | Vue3 + Vite + VitePress + Histoire                                                                             |
| CLI        | TypeScript + tsup + commander                                                                                  |
| 原生壳     | Rust（clap、serde、reqwest、windows-rs、objc2）                                                                |
| 单元/集成  | Vitest（前端与包）、Jest + ts-jest + Supertest（hub-server）、Testcontainers（Postgres/Redis）                 |
| E2E        | Playwright（`_electron.launch` / `connectOverCDP`）                                                            |
| 原生壳测试 | cargo test + assert_cmd                                                                                        |
| 签名       | Ed25519（minisign 兼容）                                                                                       |
| 部署       | Docker Compose 单机（Hub + PostgreSQL + Redis + Admin + Nginx）                                                |
| 代码质量   | ESLint 9（typescript-eslint strict + eslint-plugin-vue）、Prettier、Stylelint、lint-staged、simple-git-hooks   |

## 22. 一期里程碑

1. 骨架与类型包（locale/region/错误码、pnpm workspace、Turbo、Changesets）。
2. Hub 最小闭环：身份权限/审计、应用审核/协议/配额、邮箱验证、隐私同意与保留、Docker Compose 部署、应用/版本/多语言元数据/国家配置/错误过滤层/发布队列/签名 URL。
3. Launcher 最小闭环：市场、安装、isolated 启动、`--run-app`、i18n、地区判定、单实例/深链/通知；托盘与小弹窗 UI 在 M11。
4. Rust 壳 + CLI 打包：asar、resources、引导壳（含简易进度窗）、原生安装包、自签。
5. 登录、更新、遥测、性能上报、可观测性与备份恢复。
6. 前端 kit 与文档站。

## 23. 已定稿项

- 语言：TypeScript 5.x；运行时校验统一 Zod。
- 子应用技术栈：Vue3 优先，SDK 接口框架中立。
- 登录模式：仅 host-modal，`app-inline` 延后。
- 兜底语言：`zh-CN`。
- 安装范围：per-user。
- 仓库落法：单仓 workspace + 三级 git submodule；根仓与 ui/cli 已配置并推送。
- Launcher 自身更新：`auto`（自动下载并提示重启）/ `notify`（仅提示）/ `manual`（手动检查）三档，默认 `auto`；均不静默替换。
- Hub 部署：Docker Compose 单机。
- 代码签名：一期自签，发布前替换正式证书与公证。
- Rust 壳：带简易进度窗。
- 后台语言偏好：账号优先 + 本地缓存。
- 遥测保留：可配置，默认 90 天。
- 版本发布：草稿/发布锁定、同版本覆盖重发、内容指纹、asar 增量补丁。
- 产物托管：站内 `internal` 可配置，GitHub/Gitee Release 默认推荐，支持发布者自有 CDN/OSS 链接；外部源按不可信校验，Hub 不代理下载，站内流量只统计 `internal`。
- 更新可靠性：超时、暂停继续、Range 续传、待应用与自愈、失败上报队列。
- 测试数据：不明文入库，统一环境变量与 fixture。
- 文档体系：AGENTS.md + docs/agents + `uilo-agents-md`；规则继续使用 `.gitmodules` 原生 submodule，由独立通用 `uilo-subrepo` 按权限初始化私有/可选条目，废弃规则软链（见 §29）。
- 测试框架：Vitest + Jest + Playwright + Testcontainers + cargo test。
- 发布前必测：先搭框架，逐项补齐。
- 身份与权限：角色=权限包，权限拆到 `resource:action`，支持直授/直拒；Admin 复用 `User` + `role`，管理员/reviewer/operator 强制 2FA。
- 2FA 恢复：10 个一次性恢复码；超管重置需 `user:reset-2fa` 权限并审计。
- 用户协议：服务条款 + 隐私政策版本化；注册/首次启动同意，重大变更重新同意。
- 第三方配额默认：3 应用、50 版本/应用、2 GB 存储、50 GB 月下载、7 天遥测；内部应用单独配置；订阅扩容远期。
- 投诉/申诉：安全/违法 24 小时、普通投诉 3 个工作日、申诉 5 个工作日；紧急下架可先执行后补审。
- 账号：邮箱 + 密码 + 邮箱验证码；注册、找回密码、设备管理、注销软删除。
- 第三方发布：允许；必须先签署开发者协议与应用级协议并通过审核；免费配额 + 订阅扩容（支付远期）。
- 子应用能力：拥有完整 Node/系统能力；Electron 能力经 Launcher 封装；Hub 与 bridge 按 scope 白名单限制。
- 遥测：首次启动征得同意；内部默认 90 天、第三方默认 7 天，可配置；不采集 IP/文件内容。
- 部署：一期本地 Docker Compose；CI 先本地脚本，GitHub Actions 后接；Node 24 统一。
- 桌面壳：Launcher 全局单实例；子应用按 `appId` 单实例；深链/通知/开机自启一期全做；托盘与小弹窗 UI 在 M11，不做全局快捷键。
- 存储：一期本地磁盘，S3 兼容后接；性能只上报不设硬限制。
- 版本：Hub API `/v1` 只增不改，弃用 ≥ 6 个月；Launcher/子应用/Hub 用兼容矩阵判定偏斜。

## 24. 后续细化项（不阻塞一期）

1. 补丁算法已定稿于 §14.2/§26：主选 RPAT2（文件级 + CDC），blockmap 用于 launcher-full/兜底。
2. 自签证书的生成与分发方式。
3. 邮件服务凭据（SMTP/API key）由项目负责人提供。
4. 子仓日常升级策略：是否允许 `git submodule update --remote`（当前默认不自动更新）。
5. 发布前必测清单的逐项命令与证据路径补齐。
6. 订阅/支付与自动扩容自动化（远期）。
7. RTL 与多语言增量生成工具链（远期）。

## 25. 规则与测试落地

### 25.1 规则仓库拓扑

规则源在中文公开主仓 `UiloOrg/agent-rules-zh` 父仓，按主题拆为 9 个子仓；根仓与子仓都只挂载、不手改。

```text
UiloOrg/agent-rules-zh           # 中文公开父仓：README、索引、子仓 .gitmodules、统一 CI
├── core        # 文档体系、文档维护、任务执行、知识沉淀
├── testing     # 测试框架、测试环境与纪律、覆盖率、发布前必测
├── frontend    # 前端样式、组件规范、页面拆分、国际化
├── security    # 安全基线、安全与签名、凭据与密钥、数据与隐私
├── identity    # 身份与权限、应用与账号生命周期
├── release     # 发布与更新、运维与发布
├── desktop     # 桌面壳
├── api         # hub-api
└── workspace   # 父仓协作、子代理并发
```

挂载方式：

- 根仓 `docs/agents` 挂 `agent-rules-zh` 父仓，递归检出得到全部规则。
- 子仓按需挂主题子仓到 `docs/agents/<主题>/`，例如 launcher 挂 `core + testing + frontend + security + release + desktop`，`config` 挂 `core + release + testing`。
- 挂载后是 detached HEAD，只读；修改规则只能在规则仓提交，使用侧只更新指针。
- 同步单向：`git submodule update --remote` 或脚本批量 bump 指针，再提交指针变更。
- 差异用 `git diff --submodule=log` 查看；不再使用 `SUBSET.json` 与生成副本。
- `AGENTS.md` 只写该仓定位、命令、改动面矩阵、专属红线与指路。
- 子仓根 `AGENTS.md` 指路路径为 `docs/agents/<主题>/<文件>.md`。
- 全部规则仓默认 private；需要公开时逐个调整可见性，公开子仓只能引用已公开的规则子仓。
- 公开与定制双层已落地：中文公开主题仓 `agent-rules-<theme>-zh`、私有定制主题仓 `agent-rules-<theme>-custom` 与 `agent-rules-private`；多语言配对发布见 `docs/archive/plans/rules-publication-plan.md`。
- `uilo-agents-md check --only rules` 校验 submodule 已初始化、指针有效、规则文档（`AGENTS.md` / `CLAUDE.md`）指路存在。

### 25.1.1 旧双模式：完整项目软链 / 独立子仓 submodule（已废止）

> 本节仅记录既有方案；目标架构见 §29（`.gitmodules` 原生 submodule + 通用 `uilo-subrepo`，禁止规则软链）。

同一套规则支持两种工作方式，按 clone 范围切换：

| 场景                          | 规则目录形态                                                        | 初始化                                                            |
| ----------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 完整项目（`uilo-stack` 全量） | 子仓 `docs/agents/<主题>` 为相对软链，指向根仓 `docs/agents/<主题>` | `git submodule update --init`（不递归）→ `pnpm rules:link`        |
| 独立子仓开发                  | 子仓 `docs/agents/<主题>` 为 submodule                              | `git clone --recurse-submodules` 或 `git submodule update --init` |

规则实体只保留一份：完整项目里由根仓 `docs/agents` 持有，子仓不再各自检出规则副本。

约定：

- 软链只在本机生效，不提交；`scripts/rules-link.mjs` 只做本地目录替换，不写 git 索引内容；`.gitmodules` 注册与 gitlink 始终保留，独立 clone 用 `--recurse-submodules`。
- 脚本先用 `git update-index --skip-worktree` 抑制状态噪声，避免 `git status` 把 gitlink 变软链当成改动。
- 子仓有未提交改动时脚本拒绝替换；`--restore` 可恢复 submodule。
- 软链用相对路径（Windows 用 junction），不写绝对路径。
- `pnpm rules:sync:check` 校验软链指向与子库索引；`docs/agents` 未初始化时自动跳过。
- 提交仍以 submodule 结构为准；完整项目下不提交子仓的软链变更。

> 迁移已完成：根仓不再保留规则散篇副本，规则实体在 `docs/agents` 父仓与各主题子仓；各子仓规则目录只由原生 submodule 提供，不再使用软链。

- 每个专题以 Skill frontmatter（`name` + `description`）开头，首屏结论建议前置；校验用 `uilo-agents-md check --only rules`，规则文档用 `uilo-agents-md build` 生成。
- `npm run test:rules` 执行校验；frontmatter 缺失或死链视为失败。
- 改动面 → 先读 → 必须跑矩阵写在根 `AGENTS.project.md`；`AGENTS.md` 由 `rules.sources` 的 inline 源（默认含 `AGENTS.project.md` / `AGENTS.local.md`）与按需索引生成并被 git 忽略（绝对路径只留在本地生成物，不入库）。

### 25.2 测试分层

| 层            | 工具                           | 位置                                          | 说明                                                 |
| ------------- | ------------------------------ | --------------------------------------------- | ---------------------------------------------------- |
| 单元          | Vitest（前端与包）             | 各包 `tests/**/*.test.ts`                     | 纯函数、组件、SDK                                    |
| 后端单元/集成 | Jest + ts-jest + Supertest     | `hub/server/tests/**/*.spec.ts`               | Nest 装饰器元数据无坑                                |
| 依赖集成      | Testcontainers                 | `hub/server/tests/integration`                | 真实 Postgres / Redis                                |
| Electron E2E  | Playwright                     | `tests/e2e`                                   | dev 用 `_electron.launch`，安装包用 `connectOverCDP` |
| 视觉          | Playwright screenshot          | `tests/e2e/visual`                            | 关键页面固定视口                                     |
| 原生壳        | cargo test + assert_cmd        | `packages/cli/packages/build`（壳模板，待建） | 检测、安装、唤起                                     |
| API 契约      | OpenAPI + Schemathesis（可选） | `hub/server`                                  | 向后兼容属性测试                                     |

### 25.3 测试数据

- 测试账号、联系人、地址只来自环境变量或本地 `.env.test.local`（已忽略）。
- 仓库内只放合成 fixture，不写明文凭据与真实信息。
- CI 使用 secrets；缺失凭据时用例跳过并明确标注。

### 25.4 发布前必测

`docs/agents/testing/pre-release.md` 先建立场景表：Launcher 安装、resources 更新、asar 补丁、回滚、isolated 启动、登录、地区/语言、Hub 发布。每项包含命令、前置、通过标准、证据路径；命令先占位，后续逐项接入 `pnpm test:release:gate`。

### 25.5 前端样式与组件

- 样式规范：`docs/agents/frontend/style.md`（design tokens、间距、排版、颜色、响应式、可访问性、自检）。
- 组件规范：`docs/agents/frontend/component.md`（API、状态矩阵、a11y、表单/表格/弹窗、文档与测试）。
- tokens：`packages/kit/packages/commons/tokens/src/styles/tokens.css`（primitive / semantic / dark 映射；`--uilo-unit` 布局、`--uilo-font-unit` 字号）。
- skill：组件库 skill 由 kit 自身脚本 `scripts/gen-skill.mjs` 扫描子包目录与 README/i18n 生成，复用 rules 的通用文档源扫描与 frontmatter 约定（`uilo-agents-md` 通过 `rules.sources` 的 glob 分组生成按需索引，不区分 Skill 类型，不增加 skill facet）；输出英文 `packages/kit/skills/uilo-kit` 与中文 `packages/kit/skills/uilo-kit-zh-cn`（主 `SKILL.md` 索引 + `resources/*.md` 子技能），由 `pnpm docs:gen` 同步并随 `@uilo/kit` 发布；文档站首页、指南 `guide/agent-skill` 与 README 提供接入方案。
- 外部参考：`docs/reference/design-systems.md`（Material 3、Apple HIG、Fluent 2、Primer、Carbon、Polaris、Spectrum、Ant Design、WAI-ARIA APG、DTCG）。
- 主题：light/dark/system + brand + 局部 token 覆盖；`createUiloConfig` / `uiloConfig` 统一入口，Provider 只做子树作用域；切换不闪烁、不位移。
- 保障：只用 token、复用 `@uilo/kit`、三态齐全、深色与窄屏验证、UI 改动必须截图。
- 响应式：组件优先容器查询，页面用统一断点 640/768/1024/1280/1536（Stylelint 强制）；320–1440 视口与 320–768 容器宽度测试，无横向溢出。
- 响应式定稿：`docs/reference/architecture/responsive-adaptation.md`（分层模型、单位契约、组件白/黑名单、测试矩阵、发布顺序）。

### 25.6 代码规范与提交前校验

- 所有子仓必须具备：`eslint.config.mjs`、`lint-staged.config.mjs`、simple-git-hooks；有样式文件的子仓额外需要 `stylelint.config.mjs`、`.stylelintignore`。
- 统一配置包：`@uilo/config`（ESLint flat config + Stylelint + lint-staged）。
- 提交前：`pre-commit` 只对 staged 文件执行 `eslint --fix`、`prettier --write`；有样式文件时执行 `stylelint --fix`。
- CI：`pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm test:rules`、`pnpm format:check`。
- 体系来源与取舍：`docs/reference/frontend-standards.md`。

## 26. 主流方案对齐记录（2026-11 复核）

对照 2026 年主流生态复核后的校准结论，均有可查依据；后续重大选型改动时在此追加复核行。

| 主题          | 本方案                                                                                           | 主流参照与结论                                                                                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 更新器        | 子应用 resources 自研更新器；Launcher 自身更新复用 electron-builder + electron-updater（v27）    | electron-updater 是 Electron 生态事实标准（generic provider 静态托管）；v27 起 `latest*.yml` 默认要求 Ed25519 manifest 签名（#9877，2026-09 合并，trust list + keyId + 多签名轮换，`EBUM1` 规范化序列化），无 key 构建直接失败 |
| 差分更新      | 主选 RPAT2（文件级 + 文件内 CDC）；blockmap 仅用于 `launcher-full`/兜底；不做 Courgette/Zucchini | 固定块遇到 asar 内文件大小变化会整体位移，命中率可能降到接近 0；RPAT2 文件级对齐对位移鲁棒，实测单文件改动 0.43% vs 固定块 89%；blockmap 生态成熟，保留给 electron-updater                                                     |
| 内容签名      | Ed25519 + minisign 兼容；manifest 签名 + trusted-comment 绑定 release 身份                       | 与 Tauri updater（minisign/Ed25519）一致；Tauri 生态研究（F4/F27）证明"只签 artifact 不签 manifest"可被工具型回放攻击，trusted-comment 双签名可绑定 release 身份；electron-builder v27 同向                                    |
| 密钥轮换      | 信任公钥列表 + 多签名                                                                            | 与 electron-builder v27（`updateManifestPublicKey` 列表 + `signatures[]`）与 Tauri 双签名一致；轮换无需 flag day                                                                                                               |
| 灰度          | channel 配置 + 版本级国家策略上报 allowlist                                                      | 主流无内置灰度（electron-updater 有 stagingPercentage 或需自建渠道）；语义一致                                                                                                                                                 |
| 版本语义      | semver 三段                                                                                      | electron-updater 严格 semver；四段版本会破坏比较                                                                                                                                                                               |
| 回滚          | 本地 `resources.prev` + Hub 保留旧 release                                                       | 主流服务器端"保留最近 ≥2 个 release + 重发旧 `latest.yml`"即回滚；两者同时具备                                                                                                                                                 |
| consent-first | `auto` / `notify` / `manual` 三档，均不静默替换                                                  | 主流推荐 `autoDownload=false` 或显式策略；更新应是用户同意导向                                                                                                                                                                 |
| 通信          | Unix socket / named pipe + NDJSON JSON-RPC 2.0 + 方法白名单                                      | MCP 传输规范同构：newline-delimited JSON-RPC over 双向字节流，规范明示可平移到 Unix socket 等通道；Windows named pipe 带内核级 ACL 优势                                                                                        |
| 共享运行时    | 运行时只装一份，子应用绑定 `requireLauncherVersion`                                              | Shared Pair（36 个 apt 应用共享 Electron 42/44 runtime，paired-not-floating）与 multi-tenant host 先例证明模式成立；"每个应用声明其测试过的 runtime major + 可多版本并存"是共同结论                                            |
| monorepo      | pnpm + Turborepo + Changesets                                                                    | 2026 共识：pnpm workspace 默认；Turborepo 是低侵入默认任务运行器；Nx 仅多语言/治理需求时                                                                                                                                       |
| Electron 版本 | 当前实现 33.x；目标跟随 stable（2026-11 为 45.x）                                                | 升级到 45 需要主进程 API、electron-builder/updater 与原生模块兼容验证，列入 M11/M10 前置；未验证前不直接改依赖                                                                                                                 |

依据链接：electron-builder signed manifests `website/docs/features/signed-update-manifests.md`、PR #9877；Tauri updater v2 文档与 tauri-updater-delta-core 研究（F4/F27）；MCP transports 规范（2026-07-28 stdio）；Shared Pair 仓库说明；releases.electronjs.org。

## 27. 前端基础库（kit）目录与子库归档（2026-11-16 梳理）

> 归档说明：组件数量与清单以 `packages/kit/.gitmodules` 与各组件 README 为准；本节保留 2026-11-16 的结构归档。

> 架构不变：每个组件 = 独立 npm 包 + 独立 Git 仓 + kit submodule。
> 本章只梳理目录、命名、基础库边界与子库归档规则，不改变拆仓方案。

### 27.1 分层

| 层             | 组成                                                                                                             | 仓库形态                        | 说明                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------- |
| 组件子库（56） | basic / form / feedback / layout / navigation / overlay / data                                                   | **独立 Git 仓 + submodule**     | 每个组件一个包、一个仓、一套测试与文档                         |
| 基础子库（8）  | `commons/{tokens,style,config,overlay,sub-components}`、`hooks/{use-id,use-controllable-state,use-async-action}` | **各自独立 Git 仓 + submodule** | 被组件共享的基础能力；每库独立发布与 lockfile                  |
| 函数子库（6）  | `functions/{clipboard,canvas,script,env,location,i18n}`                                                          | **各自独立 Git 仓 + submodule** | 前端函数与类库（含导航、运行时多语言），每库一个包；不依赖组件 |
| 父 kit         | 聚合导出、文档站、脚本、`.gitmodules`、3 个规则 submodule                                                        | 单一父仓                        | 不存放任何组件实现；必须可独立克隆开发                         |

`commons`、`hooks`、`functions` 是基础层的固定分类；组件只允许放在七个组件分类下。所有子库（组件 / commons / hooks / functions）统一「一库一仓一包」，禁止跨库合并。

移动端与触屏适配（含全组件分级、Table/Tree/Select 方案与 TreeSelect）见 `docs/records/mobile-touch-adaptation.md`；执行规则见 `docs/agents/frontend/mobile-touch.md`。

**分类定义**：

- **kit（前端库）**：可被任意前端应用（浏览器 / Electron 渲染端）独立安装，不依赖 Node/Electron 特权 API；含 UI 组件、hooks、浏览器 functions、前端基础库（tokens/config/overlay/location/i18n-vue）。
- **platform（宿主与跨端）**：需要 Node/Electron/服务端能力，或定义跨端协议与宿主通信（shared/bridge/sdk/tracker/i18n-server）。
- **cli（工具链）**：构建、发布、脚手架、文档生成、规则校验与统一工程配置（含 test-utils、config）。

### 27.2 目录

```text
packages/kit/
├── packages/
│   ├── basic/                    # 6 个组件子库（独立仓）
│   ├── form/                     # 12 个
│   ├── feedback/                 # 9 个
│   ├── layout/                   # 7 个
│   ├── navigation/               # 6 个
│   ├── overlay/                  # 8 个
│   ├── data/                     # 7 个
│   ├── commons/                  # 基础子库（各自独立仓 + submodule）
│   │   ├── tokens/               # @uilo/kit-tokens
│   │   ├── style/                # @uilo/kit-style
│   │   ├── config/               # @uilo/kit-config
│   │   ├── overlay/              # @uilo/kit-overlay
│   │   └── sub-components/       # @uilo/kit-sub-components
│   ├── hooks/                    # 基础子库（各自独立仓 + submodule）
│   │   ├── use-id/               # @uilo/kit-use-id
│   │   ├── use-controllable-state/
│   │   └── use-async-action/
│   └── functions/                # 函数/类库子库（各自独立仓 + submodule）
│       ├── clipboard/            # @uilo/kit-clipboard
│       ├── canvas/               # @uilo/kit-canvas
│       ├── script/               # @uilo/kit-script
│       ├── env/                  # @uilo/kit-env
│       ├── location/             # @uilo/kit-navigation
│       └── i18n/                 # @uilo/kit-i18n
├── docs/                         # kit 组件文档站
├── scripts/                      # 构建/文档/校验脚本
├── src/                          # 父仓聚合导出
├── package.json
└── .gitmodules                   # 组件 + commons/hooks/functions 子库 + 3 个规则 submodule
```

组件子库目录固定为：

```text
packages/<category>/<name>/
├── src/
│   ├── U<Name>.vue           # 类型写在 SFC <script> 并 export
│   ├── index.ts
│   └── i18n/
│       ├── zh-CN.json        # 中文源：meta / 示例标题
│       └── en-US.json        # 英文翻译：meta / props / events / slots / 示例标题
├── examples/                     # 中英成对示例 + gallery/
├── tests/                        # 单元测试 + e2e/
├── docs/agents/                  # 3 个规则 submodule
├── AGENTS.md
├── package.json
├── vite.config.ts
├── tsconfig.json
├── playwright.config.ts
└── pnpm-lock.yaml
```

### 27.3 命名与归档公式

| 项        | 规则                         | 示例                          |
| --------- | ---------------------------- | ----------------------------- |
| 目录      | `packages/<category>/<name>` | `packages/basic/button-group` |
| Git 仓    | `UiloOrg/kit-<name>`         | `UiloOrg/kit-button-group`    |
| npm 包    | `@uilo/kit-<name>`           | `@uilo/kit-button-group`      |
| 组件名    | `U<PascalName>`              | `UButtonGroup`                |
| CSS 前缀  | `u-<name>`                   | `u-button-group`              |
| 文档 slug | `<name>`                     | `/components/button-group`    |

新增组件顺序固定：

1. 建远端仓 `UiloOrg/kit-<name>`，初始提交包含源码、示例、测试、`AGENTS.md`、3 个规则 submodule、`pnpm-lock.yaml`。
2. 父仓 `git submodule add` 到 `packages/<category>/<name>`。
3. 父仓更新 `package.json`、`src/index.ts`、`.gitmodules`。
4. 运行 `pnpm docs:gen` 生成文档、sidebar、演练场与 README。
5. 新仓单独跑 `pnpm ci`，再回父仓跑 `pnpm components:build` 与 `components:test`。

下线组件顺序固定：

1. 父仓移除文档、依赖、导出与 submodule。
2. 远端仓 archive 为只读，不打 tag、不保留空目录。
3. 清理 `.git/modules` 与本地目录。
4. 历史版本以 tag/commit 为准，不做兼容层。

### 27.4 依赖方向

```text
commons / hooks / functions（基础与前端类库）
        ↑
组件子库（七个分类）
        ↑
父 kit 聚合与文档
```

- 组件可以依赖基础子库（`@uilo/kit-config`、`@uilo/kit-overlay`、`@uilo/kit-use-*`）与已登记的结构基元；跨组件依赖必须在 `package.json` 显式声明，禁止循环与隐式引用。
- 固定组合链：`UImageViewer → UCarousel → UImage`；`UDialog` / `UDrawer` / `UToast` → `UPopup`；`UTabs → USticky`。
- 组件之间共享的上下文/逻辑必须下沉到 `commons` 或 `hooks`；`BUTTON_GROUP_KEY` 已下沉 `@uilo/kit-config`。
- `functions` 子库（clipboard/canvas/script/env/location/i18n）是前端函数与类库，不得依赖任何组件；组件按需依赖 functions。
- 基础库不得反向依赖任何组件；组合组件通过 `subComponents` 暴露内部实例，内部实现不得被外部绕过。

### 27.5 基础库清单

| 包                                 | 分类      | 仓库形态                    | 职责                                                                            |
| ---------------------------------- | --------- | --------------------------- | ------------------------------------------------------------------------------- |
| `@uilo/kit-tokens`                 | commons   | **独立 Git 仓 + submodule** | CSS 变量、dark/brand、语义 token                                                |
| `@uilo/kit-style`                  | commons   | **独立 Git 仓 + submodule** | 初始化样式：tokens、reset、基础排版                                             |
| `@uilo/kit-config`                 | commons   | **独立 Git 仓 + submodule** | `createUiloConfig` 实例、`UiloConfigProvider` 作用域、`useUiloConfig`、尺寸解析 |
| `@uilo/kit-overlay`                | commons   | **独立 Git 仓 + submodule** | 容器管理、`createImperative`、滚动锁、anchor、dismiss                           |
| `@uilo/kit-sub-components`         | commons   | **独立 Git 仓（基础子库）** | 复合组件透传：子组件 props/events 合并与保护项策略                              |
| `@uilo/kit-use-id`                 | hooks     | **独立 Git 仓 + submodule** | 稳定 id                                                                         |
| `@uilo/kit-use-controllable-state` | hooks     | **独立 Git 仓 + submodule** | 受控/非受控状态                                                                 |
| `@uilo/kit-use-async-action`       | hooks     | **独立 Git 仓（基础子库）** | 异步动作并发去重与 loading                                                      |
| `@uilo/kit-navigation`             | functions | **独立 Git 仓（基础子库）** | 导航核心：push/replace、插件管道、跳转策略、透传参数                            |
| `@uilo/kit-i18n`                   | functions | **独立 Git 仓（基础子库）** | 前端运行时多语言：对象访问、ICU、Vue 集成                                       |
| `@uilo/kit-popup`                  | overlay   | **独立 Git 仓（基础子库）** | `UPopup` 弹层基元，文档归入浮层                                                 |

所有基础子库（commons / hooks / functions）均为独立 Git 仓 + submodule，发布时各自独立发版，依赖用 semver，禁止只用 `workspace:*` 作为唯一来源。`test-utils` 与 `config` 属工具链，归 `cli/packages/`。

### 27.6 组件子库清单（56）

| 分类       | 数量 | 子库                                                                                                                 |
| ---------- | ---- | -------------------------------------------------------------------------------------------------------------------- |
| basic      | 6    | avatar、badge、button、button-group、icon、link                                                                      |
| form       | 13   | checkbox、form、form-field、input、input-number、label、radio、radio-group、select、slider、switch、textarea、upload |
| feedback   | 9    | alert、async-content、loading-block、loading-overlay、progress、result、skeleton、spinner、toast                     |
| layout     | 10   | app-shell、aspect-ratio、card、divider、grid、splitter、stack、sticky、tabs、toolbar                                 |
| navigation | 4    | breadcrumb、menu、pagination、steps                                                                                  |
| overlay    | 7    | dialog、drawer、dropdown、image-viewer、popover、popup*、tooltip                                                     |
| data       | 7    | carousel、countdown、data-grid、image、list、table、tree                                                             |

`*` `popup` 虽在 overlay 目录，但作为弹层基元按独立仓/独立包归档。每个子库的仓库名、包名、路径按 §27.3 公式推导，不再单独维护映射表；文档 slug 与目录名一致。

### 27.7 与 2026-11-07 方案的差异

| 变更             | 说明                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------ |
| 删除 IconButton  | 组件与 `UiloOrg/kit-icon-button` 远端仓已删除；图标统一用 `UIcon` + `UButton circle` |
| 新增 Icon        | `packages/basic/icon`，`@uilo/kit-icon`                                              |
| 新增 ButtonGroup | `packages/basic/button-group`，`@uilo/kit-button-group`                              |
| 新增 Popup       | `packages/overlay/popup`，`@uilo/kit-popup`，作为 dialog/drawer/toast 的公共基元     |
| 删除 ActionSheet | 移动端动作面板改用 `UDrawer` 底部抽屉 + 可点击列表；包与远端仓已删除                 |
| 删除 USidebar    | 折叠能力并入 `UAppAside`，支持 edge/header/footer/none 四种折叠按钮位置              |
| 文档默认英文     | 根 `/` 英文、`/zh-CN/` 中文；README 英文/中文分文件；链接经 locale-path 统一处理     |
| 组件总数         | 40 → 56                                                                              |

### 27.8 归档校验

- `.gitmodules` 允许以下条目：
  - `packages/<category>/<name>`（七个组件分类，含基础子库 `overlay/popup`）；
  - `packages/commons/<name>`、`packages/hooks/<name>`、`packages/functions/<name>`（基础与函数子库，含 `functions/navigation`、`functions/i18n`）；
  - `docs/agents/{core,testing,frontend}`（3 个规则 submodule）。
- commons/hooks/functions 与组件一样是独立 Git 仓（submodule），不得回退为 kit 仓内包，也不得跨库合并。`test-utils`、`config` 属工具链，必须在 `cli/packages/`，不得回流 `platform/`。
- 父 kit 必须可单独 clone 后独立开发；规则继续使用 `.gitmodules` submodule，私有/可选条目由通用 `uilo-subrepo` 按权限初始化，不再使用规则软链（见 §29）。
- 禁止使用 `pnpm rules:link` 或相对软链挂载规则目录；旧方案见已废止的 §25.1.1。
- 每个组件 / 基础 / 工具目录必须是独立 Git 仓，包名遵循 `@uilo/kit-<name>`。
- 组件 `package.json` 的 `repository` 必须指向 `UiloOrg/kit-<name>`，包名必须为 `@uilo/kit-<name>`。
- 父仓文档、侧边栏、演练场必须来自同一份子库扫描结果。
- 下线组件不得在父仓残留目录、依赖、导出或文档。

### 27.9 与 base-vue 的能力缺口

迁移目标不是「base-vue 全量对齐」，而是「桌面端 Launcher/Admin + Element Plus 对齐 + 已有 56 个组件」。因此 base-vue 的移动端、业务与 SDK 能力默认不进入 kit。

**此前缺口与当前状态**

| 能力                     | 现状                                                                             | 建议                                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Tabs 高级能力            | 已完成：sticky、scrollspy、showAll、animated、fillScreen、card/icon、键盘与 a11y | 保持 `@uilo/kit-tabs`，滑动切换仍不进入 kit                                                                               |
| Avatar                   | 已完成：`UAvatar`（basic）                                                       | 维持独立包                                                                                                                |
| Steps                    | 已完成：`USteps`（navigation）                                                   | 维持独立包                                                                                                                |
| InputNumber / Stepper    | 已完成：`UInputNumber`（form），不单独建 Stepper                                 | 维持独立包                                                                                                                |
| Upload                   | 已完成：`UUpload`（form）                                                        | 维持独立包                                                                                                                |
| Image / ImageViewer      | 已完成：`UImage`（data）+ `UImageViewer`（overlay，内部 `UCarousel`）            | 维持独立包；查看器支持缩放、旋转、捏合、平移与键盘                                                                        |
| Carousel                 | 已完成：循环、拖动、纵向、peek/scale、自动播放、悬停暂停、slot active/clone      | 维持 `UCarousel`（data）                                                                                                  |
| Countdown                | 已完成：`UCountdown`（data）                                                     | 维持独立包                                                                                                                |
| Sticky/Affix             | 已完成：`USticky`（layout），并为 `UTabs` 提供透传                               | 维持独立包                                                                                                                |
| 全屏/遮罩加载            | 无                                                                               | 已完成：`ULoadingOverlay` / `ULoadingBlock`（分别 `@uilo/kit-loading-overlay` / `@uilo/kit-loading-block`，含命令式 API） |
| List/Cell 语义           | List 仅 label/description                                                        | 扩展 title/value/icon/arrow/click，避免新增重复组件                                                                       |
| Button/Switch/Empty 细节 | 缺少 loading 颜色/尺寸、开关自定义色、Empty 加载/图片/按钮                       | 按需补 props，不新增组件                                                                                                  |

**明确不迁**

| 类别                    | 代表能力                                                                                                                                                                         | 原因                                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Vue 2 / 旧移动端基建    | event-utils、fastclick、flexible、vueRuntimeHelpers、iconFont/wIconfont、numToRem、mixins/touch、preventBack、lazy-component、better-scroll、occupying、load-dialog              | Vue 3 / 现代浏览器已有替代；保留会造成双套机制（`wrapper` 的三态编排迁为 `UAsyncContent` + `useAsyncAction`） |
| 平台/SDK 能力           | request/httpRequest、user、logger、uaParse、externals、wxSdk、imSdk、imEncryption、player、resourceCenter、base-mall/mallConfig、errorClassify、addAppHeader、baseShare、getWxQr | 归属 `@uilo/shared`/`@uilo/sdk`/`@uilo/tracker` 或业务应用                                                    |
| 前端库（kit functions） | location*、envUtils、injectScript、canvas2image（通用导出）、copyText                                                                                                            | 前端函数/类库，迁 `@uilo/kit-navigation` / `kit-env` / `kit-script` / `kit-canvas` / `kit-clipboard`          |
| 移动端交互              | refresh、scroll、index-list、wall、tabs-bar、touch                                                                                                                               | 桌面 Launcher/Admin 不使用；需要时按产品单独实现                                                              |
| 业务组件                | shop-level、commission-tag、live-small-card、red-bag-img、banner-resource、bottom-x、FixedBuoy、LocationLink、share-dialog                                                       | 单一业务语义，复用价值低                                                                                      |
| 媒体                    | video                                                                                                                                                                            | 播放器属于平台媒体能力或第三方库，不放进基础 UI                                                               |

**遗漏原因**：22 个新增组件按 Element Plus 清单与桌面产品需要选取，未以 base-vue 清单为基线；上表第一组缺口已收口为 56 个组件，其余按上述边界不迁。

迁移批次、组件 API 规格、验收矩阵与进度清单见 `docs/reference/architecture/kit-migration.md`。

## 28. 多语言与客户端标识（2026-11-08 定稿）

### 28.1 @uilo/kit-i18n（前端）与 @uilo/i18n（服务端）

- 前端运行时：独立包 `packages/kit/packages/functions/i18n`（`@uilo/kit-i18n`，仓库 `UiloOrg/kit-i18n`），职责：核心格式化、Vue 响应式对象、类型访问。
- 服务端：`packages/platform/i18n`（`@uilo/i18n`，仓库 `UiloOrg/i18n`），职责：服务端格式化、语言包校验与 `uilo-i18n` CLI；复用 `@uilo/kit-i18n` 的纯格式化核心。
- 语言包 JSON：`zh-CN` 唯一源，`en-US` / `ja-JP` 同 key；ICU MessageFormat，`intl-messageformat` 格式化。
- 对象访问 `i18n.launcher.auth.title`；英文 key + 生成的中文 JSDoc；带 ICU 参数的叶子是函数。
- 构建期 `uilo-i18n generate/check` 生成 `messages.d.ts`、目标语言骨架并阻断缺 key。
- 语言包内置 + 可远程更新；缺失回退 `zh-CN`。
- 应用（launcher/admin）删除 `vue-i18n`，统一 `@uilo/kit-i18n`；kit 组件不内置文案。
- 服务端独立语言包，按 locale 返回 `{ code, message }`；前端直接展示 message，仅传输层错误本地兜底。
- 文档多语言仍由 `uilo-press`（`@uilo/cli-press`）构建期生成，不依赖运行时包。

### 28.2 客户端标识

| 端       | `X-Uilo-Client-Type` | User-Agent                                                      |
| -------- | -------------------- | --------------------------------------------------------------- |
| launcher | `launcher`           | `UiloLauncher/<version> (<platform>; Electron/<version>)`       |
| 子应用   | `app`                | `UiloApp/<appId>/<appVersion> UiloLauncher/<hostVersion> (...)` |
| web      | `web`                | 浏览器自身 UA                                                   |
| cli      | `cli`                | `UiloCli/<version>`                                             |
| server   | `server`             | `UiloHubServer/<version>`                                       |

- 版本读各自 `package.json`；子应用从 `AppContext` 的 `appId` / `version` / `hostVersion` 读取。
- 语言用 `Accept-Language`，不塞进 UA。
- 服务端解析后写入请求上下文，用于版本偏斜、兼容提示、遥测与审计；不作为鉴权。
- 详见 `docs/agents/frontend/i18n.md` 与 `docs/agents/api/hub-api.md`。

### 28.3 组件文档多语言

- 默认英文：站点根 `/` 英文、`/zh-CN/` 中文；`README.md` 英文、`README.zh-CN.md` 中文。
- 默认双语：`zh-CN` 为源，`en-US` 由 `src/i18n/en-US.json` 与 `*.en-US.vue` 提供；组件可通过 `uilo.i18n` 配置单语言或多语言，数组第一项固定为源语言 `zh-CN`。
- 语言包 key 一律扁平点分（`examples.BasicDemo`、`props.title`），禁止嵌套对象；生成器按扁平 key 读取。
- 含中文的示例需为每个非源语言提供 `<示例名>.<locale>.vue`（默认 `.en-US.vue`），英文示例不得残留中文；每个非源语言需配置 `examples.<Name>`。
- README 与文档页同结构，包含全部示例源码和文档站链接；README 由 `uilo-press readme` 生成，`pnpm docs:gen` 末尾批量同步所有子仓 README。
- 校验：组件仓 `pnpm test:rules` 自动执行 `uilo-agents-md check`（包含 `i18n` facet）；根仓 `pnpm test:i18n`。以源语言为基准，非源语言必须覆盖源 key 且无空值，允许额外 `props/slots/events/examples` 文档 key；未配置 `src/i18n` 或 `uilo.i18n=false` 时跳过。
- 站内链接统一经 `packages/kit/docs/.vitepress/locale-path.ts`，禁止硬编码 `/en/`；页面骨架示例用 `uilo.flushExamples`。

## 29. 子仓库管理与规则挂载方案（2026-12-30 定稿，已实施）

> 状态：架构与迁移已落地（2026-12-31 更新）：保留原生 `.gitmodules` 与 gitlink，私有/可选条目使用 `update = none`，由 `@uilo/cli-subrepo-manager` / `uilo-subrepo` 按权限同步，禁止规则软链。本节取代 §25.1.1 的旧双模式；`.rulesmodules` 与 `uilo-agents-md bootstrap` 方案取消。
> 执行任务、迁移步骤与验收清单见 `docs/records/subrepo-manager-execution-plan.md`。

### 29.1 决策与边界

- **继续使用原生 submodule**：公开、定制、私有规则以及其他私有子仓全部保留标准 `.gitmodules` 与 gitlink，继续使用原生 Git submodule 目录结构与命令体验。
- **根仓唯一规则源**：`uilo-stack` 是完整 workspace 的唯一规则源；子仓在母仓内不初始化、不复制规则，也不保留规则软链。
- **子仓库管理独立成包**：新建通用包 `@uilo/cli-subrepo-manager`，提供 CLI `uilo-subrepo`，管理 `.gitmodules` 中的全部子仓库（公开、私有、代码、规则），不是私有子仓库专用工具；不再把任何相关能力放入 `uilo-agents-md`。
- **职责分离**：`uilo-subrepo` 负责子仓库 `sync/update/status/check/add/remove/permissions`、权限探测、公开性检测、缓存与逐项原生 submodule 操作；`uilo-agents-md` 只负责规则 `build` 与只读 `check`，不访问网络、不执行 clone、不参与权限判断。
- **每仓一行脚本**：各仓配置 `"subrepo:sync": "uilo-subrepo sync"`，不复制通用脚本；规则仓可在其后按需调用 `uilo-agents-md build`。
- **父仓初始化脚本**：根仓/聚合父仓保留受跟踪的初始化子仓脚本（改造 `scripts/init-workspace.mjs` 等，去除软链），用于初始化直接子仓，不复制到每个子仓；BOOTSTRAP 保持 `pnpm install` 优先，随后调用父仓脚本或 `subrepo:sync`。
- **真实目录、禁止软链**：所有规则仓与其他 submodule 均使用原生 Git 真实目录，禁止相对软链、目录软链和 JSON junction。
- **链接可入库、凭据禁止**：私有仓库 URL、路径及 gitlink 允许随仓库提交；token、SSH 私钥、cookie、账号密码及任何凭据禁止入库或写入日志。
- **按权限执行**：初始化时按当前 Git 用户权限决定是否拉取；无权限不再导致普通用户整仓递归 clone 失败。

### 29.2 `.gitmodules` 协议与 `update = none`

- 所有规则与非规则 submodule 继续在 `.gitmodules` 注册，使用标准字段 `path`、`url`、`branch` 等；允许公开与私有地址，禁止 URL 内嵌凭据。
- 私有/可选 submodule 设置 standard `update = none`，避免无权限用户执行 `git clone --recurse-submodules` 或 `git submodule update --init` 时尝试拉取并失败：

```ini
[submodule "docs/agents.core"]
  path = docs/agents/core
  url = https://github.com/UiloOrg/agent-rules-core-zh.git
  branch = main

[submodule "docs/agents.custom.core"]
  path = docs/agents.custom/core
  url = https://github.com/UiloOrg/agent-rules-core-custom.git
  branch = main
  update = none
```

- 公开规则与公开条目保持标准 checkout，可由原生递归 clone 获取（原生递归可能拉取子仓公开规则，已确认接受）；仅私有/定制规则及按需私有子仓设置 `update = none`。
- `docs/agents` 下未公开的 `api`、`desktop`、`identity` 主题迁移为私有 submodule：`.gitmodules` 声明私有 URL、gitlink 并设置 `update = none`，由权限控制同步；迁移前保留现有本地内容。
- `.gitmodules` 为 URL/update 真源；本地 `.git/config` 的 URL 漂移、`ignore=all`、陈旧配置与 `.git/info/exclude` 规则残留必须清理，sync 使用 `git submodule sync`/显式 `-c` 覆盖。
- `uilo-subrepo` 扫描 `.gitmodules` 的全部条目；`update = none` 条目按权限控制处理，未设置 `update = none` 的条目校验公开性，发现非公开时同样执行权限判断并输出缺少 `update = none` 的告警；不新增 `.rulesmodules` 或自定义注册文件。
- 版本固定继续使用索引中的 gitlink SHA；`uilo-subrepo` 通过原生 `git submodule update` 检出对应提交。
- 根仓与规则使用仓的关键公共/项目规则源设置 `optional: false`（私有/定制源保持可选），必需规则缺失时 `uilo-agents-md build/check` 直接失败；`update = none` 无权限条目默认跳过并输出状态，非公开但缺少 `update = none` 的无权限条目告警并按错误处理。

### 29.3 `uilo-subrepo` 通用流程

1. `sync` 默认处理当前仓库 `.gitmodules` 中的全部子仓库；可通过位置参数过滤路径，`--recursive` 默认关闭（根仓/CI 显式传入并精确排除代码子仓规则路径），支持 `--exclude`、`--dry-run`、`--refresh-permissions`、`--cache-file`、`--timeout`、`--json` 等；另有 `update`、`status`、`check`、`add`、`remove`、`permissions` 子命令。
2. 先解析并校验条目（路径、URL、无凭据、gitlink、无重复/越界），检查本地 `.git/config` 漂移；路径校验先于写入；dirty 不覆盖；非法目录/软链报错。
3. `update = none` 条目：使用当前 Git 用户凭据按缓存或重新探测判断权限；有权限时初始化，明确无权限时跳过，网络/服务异常单独报错且不得缓存为无权限。
4. 未设置 `update = none` 的条目：检查公开性。HTTP(S) 用隔离凭据的无交互匿名探测；匿名不可读但当前用户可读则判定非公开；非公开条目有权限初始化并告警缺少 `update = none`，无权限告警、跳过并按错误返回非零。SSH 等无法匿名判断的协议记录 `visibility = unknown` 并提醒执行当前用户权限检测，`sync` 告警可继续，`check --online` 对未设 `update = none` 的 unknown 返回非零。初始化认证失败也触发探测与告警。
5. 有权限时逐项执行真实原生 submodule 初始化，优先用 `git submodule update --init --checkout -- <path>` 或等效显式 checkout 方式覆盖 `update = none`。
6. 初始化父仓库后，仅在显式启用递归时处理其内部 `.gitmodules`；根仓/CI 显式递归规则父仓并排除代码子仓规则路径；公开规则保持标准 checkout，原生递归拉子仓公开规则已接受。
7. 工具不修改全局 Git 配置、不自动提交/推送、不自动 reset、不输出凭据；`check --online` 可复现非公开/未知公开性告警并阻断不合规条目。

常用命令：

```bash
pnpm subrepo:sync
pnpm subrepo:sync -- --refresh-permissions
pnpm subrepo:sync -- --cache-file <path>
uilo-subrepo status
uilo-subrepo check --online
uilo-subrepo permissions refresh
```

### 29.4 权限判断与本地缓存

- 使用当前 Git 用户已有凭据执行权限探测（例如 `git ls-remote`），必须禁用交互提示、设置超时，不绕过验证码、2FA 或凭据保护机制。
- 权限状态区分有权限、明确无权限、网络/服务异常；网络抖动、超时和临时服务错误不得缓存为无权限。
- 权限结果保存到本机忽略文件，默认 `.uilo/subrepo-manager.cache.json`，支持 `--cache-file <path>` 覆盖。
- 缓存记录仓库标识/URL、权限结果、公开性结果、检测时间、检测方式、失败分类、缓存版本及可配置过期时间；缓存键包含规范化 URL 与本地用户身份指纹。
- 默认执行优先读缓存，只对未命中或过期项重新探测；`permissions list/refresh/clear` 提供缓存管理。
- `--refresh-permissions` 与 `permissions refresh` 必须绕过缓存重新探测并覆盖更新缓存。
- 缓存显示有权限但实际初始化失败时，重新探测并更新缓存，不静默继续。
- 缓存文件加入忽略规则，不得提交；不缓存凭据本身。

### 29.5 子仓入口与规则生成

- 根仓与各子仓提交受跟踪的最小 `AGENTS.md`，只指向 `BOOTSTRAP.md` 并声明必须先完整阅读，确保 Agent 在初始化前必读引导文档；不写规则正文、不重复触发矩阵。
- 根仓、父仓、叶子仓保留各自受跟踪的 `BOOTSTRAP.md` 模板，并按项目类型区分：pnpm 仓使用 `pnpm install` → `pnpm subrepo:sync` → `pnpm exec uilo-agents-md build`（根仓 `subrepo:sync` 调用保留的根初始化脚本递归并排除子仓规则路径，父仓调用 `uilo-subrepo sync --recursive`，叶子仓直接同步自身子仓库）；Rust/Cargo 仓使用适用极简命令；纯规则主题仓写“无需初始化”；完成后建议切换新会话使新 `AGENTS.md` 生效；不包含当前位置判断；详细模板见执行文档 §5.2。
- 运行 `uilo-agents-md build` 后，`AGENTS.md` 被生成的完整规则覆盖（根仓为 workspace 统一入口、子仓独立构建为本仓入口），生成内容中的必读门禁指向下方规则文档与按需索引；生成后的完整版本不提交、不手改，提交内容始终是初始最小引导版本。构建后工作区保留生成版；pre-commit 拒绝暂存生成版，提供 restore-min，release 干净检查豁免/恢复该文件；规则校验在生成态执行。取消 `AGENTS.generated.md` 方案。
- `.uilo/` 缓存与 `/AGENTS.md` 保持加入 `.gitignore`，避免生成的完整规则被误入库；最小 `AGENTS.md` 通过强制添加受跟踪并随 clone 存在（Git 对已跟踪文件的生成修改由 pre-commit/repo-check 门禁拦截，不能只靠忽略），`BOOTSTRAP.md` 正常受跟踪且不被构建覆盖。根仓与各仓 README/模板指向 `BOOTSTRAP.md`。
- 不复制规则正文，不新增第二触发矩阵。
- 母仓内子仓默认不运行子仓库管理工具，由根仓统一提供规则；通用子仓库管理工具仅处理所在仓库的 `.gitmodules`，不依赖 Uilo 规则结构；`--workspace` 规则发现逻辑不得把空 `docs/agents` 目录误判为已初始化规则根。
- 执行完成后必须同步全部相关文档（规则文档公共/定制成对、架构与架构子文档、项目/包/根说明、README/生成文档与索引等），详见执行文档 §7.4；文档同步是完成条件。

### 29.6 原生 submodule 体验与收敛

- 保留 `.gitmodules`、gitlink、`.git/modules` 与标准 Git 子模块结构；`git submodule status`、IDE/Git 客户端识别、diff 与父仓指针同步继续可用。
- 与普通 submodule 的差异仅在：`update = none` 的私有/定制条目不会被原生递归命令自动拉取，需通过 `uilo-subrepo` 按权限初始化；公开规则保持标准 checkout，原生递归 clone 可能拉取子仓公开规则，已确认接受。
- 公开条目可继续由 `git clone --recurse-submodules` 获取；私有/定制条目由通用子仓库管理工具统一处理，避免无权限失败。
- `uilo-agents-md check` 保持只读；规则缺失时提示用户运行 `pnpm subrepo:sync`，不在规则工具内执行网络或 clone。
- `repo-check` 检测规则目录缺失、非真实仓库或误用软链，并给出修复命令；README、子仓引导、CI 与 pre-commit 统一说明脚本入口。

### 29.7 迁移与清理

- 迁移已完成：规则目录均为原生 submodule 真实目录，旧软链与迁移复制目录已清理；执行记录见 `docs/records/subrepo-manager-execution-plan.md`。
- 根仓恢复并保持 `docs/agents`、`docs/agents.custom` 为真实规则仓检出；全部继续使用 `.gitmodules` 注册，仅私有/定制规则与按需私有子仓设置 `update = none`；公开规则保持标准 checkout。
- `docs/agents` 下未公开主题已按私有 `.gitmodules` 条目 + gitlink + `update = none` 管理，由权限控制同步；不再以本地隐藏目录作为最终态。
- 清理本地 `.git/config` 漂移（URL 不一致、`submodule.*.ignore=all`、陈旧配置）与 `.git/info/exclude` 规则残留，`git submodule sync`/显式 `-c` 使 `.gitmodules` 成为真源；保留本机敏感排除项。
- 子仓已删除规则软链与迁移复制目录；保留原生规则 gitlink 与 `.gitmodules` 声明；母仓内不初始化规则工作树。
- 已取消 `.rulesmodules` 与自定义注册文件方案。
- 已清理旧软链逻辑 `scripts/rules-link.mjs`、`pnpm rules:link`；保留并改造父仓初始化子仓脚本（`scripts/init-workspace.mjs` 等），移除软链逻辑、负责初始化直接子仓；`repo-check.mjs` 检查软链、`.gitmodules`、本地配置漂移、缓存、生成物、凭据和越界路径。
- 修改 gitlink 使用 `git update-index --cacheinfo 160000,...` 或明确 submodule 操作，禁止用 `git add -A` 将 gitlink 误转为软链。
- 保留并行会话改动及本机文件：`docs/agents.local/credentials-registry.md`、`promotion-status.md` 保留正文与 frontmatter，不删除、不移动、不提交；删除前核对 git 状态与归属。

### 29.8 发布、版本与校验流程

- 发布顺序固定：检查相关代码/文档已提交（最小 `AGENTS.md` 生成态按约定豁免）→ 执行测试/类型检查/lint/规则校验/构建 → 重建并更新 CHANGELOG 及 build 生成的 README/文档/版本文件 → 提交 CHANGELOG 与生成文档/版本文件 → 打 tag → 正式发布 → 发布后校验版本与 tag。
- 非 patch 版本升版必须在 CHANGELOG 或发布提交说明中写明原因；版本语义遵循修复/重发 patch、新功能 minor、破坏性 major。
- 已发布的 `@uilo/config@1.1.0`、`@uilo/cli-agents-md@1.1.0` 不回滚、不改写既有 tag；新通用子仓库管理包 `@uilo/cli-subrepo-manager` 首次可人工自举，接入受保护 PR + main 自动发布流水线后由 main 合并且校验通过自动发布。
- npm 生命周期统一使用 `prepublishOnly` 做发布前校验、`prepack` 构建，不使用旧 `prepublish`。
- 核查并处理 `@uilo/cli-agents-md` 发布时 `bin[uilo-agents-md] ... invalid and removed` 的警告。
- 继续使用 `simple-git-hooks`，不切换 Husky；pre-commit 执行 `lint-staged` + `uilo-agents-md check --only bootstrap`，pre-push 执行本仓 `pnpm run ci`；根仓与各子仓分别配置，禁止在根仓聚合子仓门禁；pre-commit 拒绝暂存生成后的 `AGENTS.md`，仅允许最小模板。
- CI 以每仓 `pnpm run ci` 为唯一入口（`uilo-ci` 统一串行执行版本/浏览器/只读规则检查/build/format/lint/typecheck/test/docs 等可选步骤）；根仓 CI 只执行根仓 `pnpm run ci`，子仓由 `package-ci.yml` 或 gated 本地 runner 回报 `local-ci`；构建与文档站部署按共享 `pages-deploy.yml` 参数化执行；匿名探测隔离 CI token。
- 分支/PR：`main` 受保护，所有代码/规则/文档/CI/gitlink 变更统一走 PR；PR 检查通过后邮件通知，`Binote` 审批后 Auto-merge（squash only）；仅 `OrganizationAdmin` 紧急绕过且留痕审计，自动化不得使用 admin 绕过。发布/部署需 `release-confirm` 或 `github-pages` 产品确认。
- 自动发布/部署：`main` 推送触发校验与发布计划，发布前邮件通知人工确认（配合 protected environment 审批），确认后才 tag/publish/deploy；私有/未发布包在受信任环境或内网 registry 先处理，公开 CI 明细跳过。
- 公共规则与定制规则成对更新：`core/document-system`、`engineering/architecture`、`core/document-maintenance`、`release/publish` 等内容同步；文档体系内除 README/AGENTS 外所有文档必须有合法 frontmatter，校验失败即阻断。

### 29.9 测试与验收

- 无规则软链、无规则复制目录；规则继续在 `.gitmodules` 注册，公开规则标准 checkout、私有/定制条目设置 `update = none`；未公开主题迁移为 `update = none` 私有 submodule。
- 通用子仓库管理工具覆盖：默认处理全部子仓库、解析 `.gitmodules`、本地 `.git/config` 漂移检查、`update = none` 权限控制、路径/URL/凭据非法失败、逐项初始化覆盖 `update = none`、递归嵌套 submodule、跳过无权限条目、`status/check/check --online/update/add/remove/permissions`；`remove` 默认保留 `.git/modules` 并保护未推送提交。
- 非公开未设置 `update = none` 覆盖：有权限初始化并告警、无权限告警且跳过并返回非零、公开无告警、SSH 等 `visibility = unknown` 在 sync 告警可继续、`check --online` 返回非零、初始化认证失败触发探测与告警。
- 权限与缓存覆盖：默认读缓存、未命中探测、`--refresh-permissions`/`permissions refresh` 绕过缓存、无权限跳过、网络失败不缓存为无权限、缓存允许但初始化失败后刷新、原子写入与损坏重建；匿名探测隔离 credential helper/token/extraHeader；测试隔离 HOME/Git 配置/SSH/缓存。
- 公开规则独立 clone 无私有权限可按 BOOTSTRAP 完成初始化与同步；有权限环境可拉取私有规则与其他私有 submodule；父仓保留初始化子仓脚本且 `pnpm install` 优先；所有 submodule 路径均为原生真实目录。
- 关键规则源 `optional: false` 缺失失败、最小/生成 `AGENTS.md` 提交状态机、按仓库类型 BOOTSTRAP 模板、规则分类基线回归与隔离真实 kilo-cli 验收通过。
- `uilo-agents-md build` 与只读 `check` 不触发网络/clone；发布脚本、hook 与 CI 流程完成验证。
- 实施顺序：确认方案 → 审计当前迁移状态 → 实现通用 `uilo-subrepo` 与测试 → 更新 `.gitmodules`、`update = none`、最小 `AGENTS.md`、`BOOTSTRAP.md` 与构建覆盖初始化 → 清理软链/旧脚本 → 更新发布/hook/CI/PR 分支保护与 main 自动发布部署 → 全量同步规则文档、架构设计与其他相关文档并重建生成文档/索引 → 全量验证后按子仓到父仓整理提交；目标为受保护 main PR 合并且校验通过后自动发布/部署，首次接入前按人工指令。完整任务清单与 CI/CD/PR 方案见 `docs/records/subrepo-manager-execution-plan.md`。
