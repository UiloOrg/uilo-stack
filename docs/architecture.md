# Uilo Stack 架构方案

> 状态：一期落地中（完成度见 `docs/execution-plan.md` 当前状态）
> 更新：2026-11-08
> 依据：豆包对话最终方案 + 后续确认决策（isolated 一期、socket 通信、per-user 安装、NestJS 技术栈、多语言、国家/地区）
> 一句话：Uilo Stack 是一套「Electron 运行时只装一份 + 子应用独立原生入口」的桌面应用平台。

## 1. 定位与一期范围

Uilo 由四部分组成：

- **Launcher**：唯一携带 Electron 运行时的桌面基座，负责应用市场、安装/卸载/更新、本地注册表、子应用进程调度、全局会话、日志与遥测。
- **Hub**：服务端与 Web 后台，负责应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、签名校验、遥测汇聚；订阅计费为远期能力。
- **子应用**：独立原生引导壳（Windows `.exe` / macOS `.app`）+ `resources/` 资源目录；壳只负责找到并唤起 Launcher。
- **配套包**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/kit`、`@uilo/cli`。

一期范围（目标与当前状态；完成度以 `docs/execution-plan.md` 的 M 阶段为准）：

| 能力                     | 一期目标 | 当前状态 | 说明                                                      |
| ------------------------ | -------- | -------- | --------------------------------------------------------- |
| isolated 独立进程启动    | 是       | 完成     | 唯一实现的进程模式                                        |
| shared 共享主进程        | 否       | 远期     | schema 保留字段，运行时与 CLI 拒绝                        |
| 原生引导壳               | 是       | 完成     | Rust shell：检测/安装 Launcher、深链唤起；构建需 cargo    |
| 应用市场、安装/卸载/更新 | 是       | 完成     | resources 整包覆盖更新与回滚；UI 体验在 M11 重构          |
| 全局登录会话             | 是       | 完成     | Launcher 托管 refreshToken，子应用只拿短期 token          |
| 错误/遥测上报            | 是       | 完成     | `@uilo/tracker` 队列与批量入库                            |
| 多语言 zh-CN / en-US     | 是       | 完成     | Launcher、Admin、组件文档与 Hub 元数据                    |
| 国家/地区配置            | 是       | 完成     | 应用级可见性 + 版本级可下载范围                           |
| 发布异步校验             | 是       | 完成     | Redis + BullMQ                                            |
| 第三方开发者发布         | 是       | 部分     | 审核/协议/配额流程已有模型，M5 管理端功能未实现           |
| 权限/角色/审计           | 是       | 部分     | 权限模型与守卫已有；管理操作审计随 M5 收尾                |
| 管理员 2FA               | 是       | 部分     | 登录与 2FA 校验已有；管理员端管理功能未实现               |
| 2FA 恢复                 | 是       | 完成     | 10 个一次性恢复码 + 超管重置                              |
| 用户协议/隐私政策        | 是       | 部分     | 同意记录已有；版本化重新同意未实现                        |
| 投诉/申诉                | 是       | 部分     | 数据模型与接口已有；状态机与 SLA 未完成                   |
| 配额                     | 是       | 部分     | 模型与运营调整已有；发布链路验证未完成                    |
| 遥测同意与保留           | 是       | 部分     | 同意与 90 天策略已有；第三方 7 天策略未完成               |
| 性能上报                 | 是       | 部分     | 启动耗时已有；内存与下载耗时指标未完成                    |
| 备份/可观测性            | 是       | 未开始   | Compose、日志/指标/告警、备份恢复在 M10                   |
| 桌面壳                   | 是       | 部分     | 单实例/深链/通知已有；托盘在 M11                          |
| 订阅与支付               | 否       | 远期     | 预留数据表与接口命名                                      |
| 三级 git submodule       | 是       | 完成     | 约 71 个仓库；根 14 个二级，kit 43 个、cli 8 个三级已关联 |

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
- **L1 领域仓**：`runtime`（launcher、shell）、`platform`（sdk、bridge、tracker、shared、test-utils、lint-config）、`hub`（server、admin）、`kit`（组件库聚合）、`cli`（工具链聚合）、`docs/uilo-rules`（规则父仓）。
- **L2 聚合内三级**：`kit` 下 40 个组件独立仓；`cli` 下 8 个工具包；`docs/uilo-rules` 下 8 个规则主题仓。
- **规则挂载**：独立仓（kit、40 组件）用真 submodule；monorepo 内非独立仓用相对软链，且不写 `.gitmodules`（见 `docs/uilo-rules/core/架构与仓库.md`）。

```text
uilo-stack/
├── AGENTS.md                       # 项目规则入口（矩阵/红线/门禁）
├── README.md
├── docs/
│   ├── architecture.md
│   ├── execution-plan.md
│   ├── reference/                  # 历史参考，不是规则
│   └── uilo-rules/                 # agent-rules 子模块（规则唯一源）
├── packages/
│   ├── runtime/
│   │   ├── launcher/               # @uilo/launcher（Electron，private）
│   │   └── shell/                  # Rust 原生引导壳（非 npm 包）
│   ├── platform/
│   │   ├── i18n/                    # @uilo/i18n
│   │   ├── sdk/                    # @uilo/sdk
│   │   ├── bridge/                 # @uilo/bridge
│   │   ├── tracker/                # @uilo/tracker
│   │   ├── shared/                 # @uilo/shared
│   │   ├── test-utils/             # @uilo/test-utils（private）
│   │   └── lint-config/            # @uilo/lint-config
│   ├── hub/
│   │   ├── server/                 # @uilo/hub-server（NestJS + Prisma，private）
│   │   └── admin/                  # @uilo/hub-admin（Vue3，private）
│   ├── kit/                        # @uilo/kit 聚合导出 + 文档站
│   │   ├── src/index.ts            # re-export
│   │   ├── docs/                   # VitePress，站点页面构建生成
│   │   └── packages/
│   │       ├── <分类>/<名称>/       # 40 个 @uilo/kit-<名称> 独立组件仓（submodule）
│   │       ├── hooks/              # @uilo/kit-use-id、use-controllable-state
│   │       └── commons/            # @uilo/kit-tokens、kit-config、kit-overlay
│   └── cli/                        # @uilo/cli 聚合
│       └── packages/               # config、docs、rules、create、dev、build、validate、publish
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

- **应用层**：`launcher` → `shared` / `tracker` / `kit-tokens` / `i18n`；`hub-admin` → `shared` / `kit` / `kit-tokens` / `i18n`；子应用 → `sdk` → `bridge` / `tracker` / `shared` / `i18n`。
- **组件层**：`@uilo/kit`（聚合）→ 40 组件 / 2 hooks / 3 commons；组件 → `kit-config` / `kit-overlay` / hooks。
- **工具层**：`@uilo/cli` → 8 个 `cli-*`；组件仓与各子仓以 devDependency 使用 `cli-config` / `cli-rules` / `cli-docs`。
- **服务层**：`hub-server` 无内部包依赖，独立部署。
- **禁止反向**：`platform/*` 不依赖 `kit` 或 `hub/*`；`kit` 不依赖应用层；三级包不反向依赖聚合包。

### 3.4 仓库数量与同步

- 根仓：14 个二级子模块。
- `kit`：43 个子模块（40 组件 + 3 规则主题）。
- `cli`：8 个子模块（`create/dev/build/validate/publish/config/docs/rules`）。
- `docs/uilo-rules`：8 个规则主题子模块。
- 合计约 70 个仓库；数量以各层 `.gitmodules` 与 GitHub API 为准，新增/移除后同步更新本节。
- 子仓独立 Git、分支 `main`；先提交推送子仓，再更新父仓指针；软链仓不记录指针。

### 3.5 构建、测试、文档与发布

- **构建**：根 `turbo run build` 编排 npm 包；`launcher` 用 electron-vite，`hub-server` 用 NestJS，`hub-admin` 用 Vue3，`kit` 用 tsc，`cli` 工具包直接运行 `.mjs` 或用 tsup。`shell` 是 Rust 项目，用 `cargo build`，**不在 turbo 编排内**。
- **测试**：前端与包用 Vitest，`hub-server` 用 Jest，E2E 用 Playwright（launcher + 40 组件仓），`shell` 用 `cargo test`。
- **文档**：`kit/docs` 由 `@uilo/cli-docs` 扫描各组件 `src/meta.ts`、`src/*.types.ts`、`examples/*.vue` 生成站点页面与 sidebar（不入库）；组件 `README.md` / `README.en.md` 由子仓生成后提交入库。
- **发布**：根 Changesets 管理聚合版本；组件独立版本；内部包发布顺序 `kit-tokens` → `kit-config` / `kit-overlay` / hooks → 组件 → `@uilo/kit`。当前内部包发布到本地 Verdaccio：`pnpm publish:internal`（预览）/ `pnpm publish:internal:apply`，按依赖拓扑发布并以 npm pack SRI 做同版本覆盖判定；组件仓在空目录安装并连续两次 `ci` 通过（`pnpm verify:components`）。
- **规则**：`docs/uilo-rules` 为唯一手改来源；子仓 `test:rules` 统一执行 `uilo-rules check`；根 `test:rules` 校验规则仓结构、软链与引用。

### 3.6 约定

- 目录名不带 npm scope，包名写在各自 `package.json`。
- 叶子二级仓（`runtime/launcher`、`platform/*`、`hub/*`）内部不再嵌套。
- 聚合二级仓（`kit`、`cli`）只做 re-export、聚合文档与命令编排，不承载子仓实现。
- 三级子仓可单独安装；聚合包与三级包二选一使用。组件库细则见 §27。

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

完整任务与验收见 `docs/execution-plan.md` M11。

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

| 端         | 方案                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| Launcher   | `@uilo/i18n` + JSON 语言包；系统语言检测 + 手动覆盖；持久化设置                                                      |
| Hub Admin  | `@uilo/i18n` + JSON 语言包；账号优先 + 本地缓存：登录后以 `User.locale` 为准，未登录用浏览器语言                     |
| @uilo/kit  | 组件不硬编码文案；`UiloConfigProvider` 接收 locale、文案字典、theme/brand/token 覆盖；内置 zh-CN/en-US 与 light/dark |
| Hub 元数据 | `AppTranslation` 按 locale 独立字段，后台按语言 tab 维护                                                             |
| Hub 接口   | `Accept-Language` 返回本地化 `message`；稳定 `code` 供前端翻译                                                       |
| 子应用模板 | CLI 模板内置 `@uilo/i18n` + `locales/`；默认取 `AppContext.locale`；开发者自行翻译                                   |

### 10.2 约定

- 支持语言：`zh-CN`、`en-US`；BCP 47 标识。
- 回退链：用户选择 → 系统语言 → 国家推荐语言 → `zh-CN`。
- `@uilo/shared` 提供 `SUPPORTED_LOCALES`、`DEFAULT_LOCALE = 'zh-CN'`、`normalizeLocale()`；不提供翻译运行时。
- key 规范：英文点分层 `domain.component.key`，如 `market.app.install`；中文 JSDoc 由构建生成。
- 日期、数字、货币、复数使用 ICU 模板或 `Intl`；模板进语言包，格式化由 `intl-messageformat` 完成。
- 语言包默认随版本内置；远程语言包可选，必须 HTTPS + 签名校验，缺 key 回退 `zh-CN`。CI 校验所有语言 key 一致。
- 统一使用 `@uilo/i18n` 独立包，禁止各应用重复实现；应用只保留对象访问，不提供 `t('key')`。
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

- Launcher 用 `app.getLocale()` 检测系统语言，用户选择写入本地设置，`@uilo/i18n` 运行时切换。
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
- 详细清单见 `docs/uilo-rules/security/安全基线.md`、`docs/uilo-rules/identity/身份与权限.md`。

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

| 层         | 选型                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| 包管理     | pnpm + Turborepo + Changesets（2026 monorepo 主流组合）                                                      |
| 语言       | TypeScript 5.x，Node 24 LTS（开发与 CI 统一）                                                                |
| 运行时校验 | Zod（HTTP / IPC / 环境变量 / manifest 边界）                                                                 |
| Launcher   | Electron 33.x（当前实现）；目标随 M10 升级到 stable 45.x、electron-vite、Vue3、Pinia、@uilo/i18n             |
| Hub Server | NestJS 11 + Fastify、PostgreSQL 16、Prisma、Redis 7 + BullMQ、`@fastify/rate-limit`、TOTP、Argon2id          |
| 邮件       | SMTP / 邮件服务 API（凭据由项目负责人提供）                                                                  |
| 可观测性   | Pino 结构化日志、指标与告警（OpenTelemetry 后接）                                                            |
| 多语言     | `@uilo/i18n` + `intl-messageformat`；zh-CN 唯一源，构建生成类型与中文 JSDoc                                  |
| Hub Admin  | Vue3 + Vite + Pinia + Vue Router + `@uilo/i18n` + `@uilo/kit`                                                |
| UI         | Vue3 + Vite + VitePress + Histoire                                                                           |
| CLI        | TypeScript + tsup + commander                                                                                |
| 原生壳     | Rust（clap、serde、reqwest、windows-rs、objc2）                                                              |
| 单元/集成  | Vitest（前端与包）、Jest + ts-jest + Supertest（hub-server）、Testcontainers（Postgres/Redis）               |
| E2E        | Playwright（`_electron.launch` / `connectOverCDP`）                                                          |
| 原生壳测试 | cargo test + assert_cmd                                                                                      |
| 签名       | Ed25519（minisign 兼容）                                                                                     |
| 部署       | Docker Compose 单机（Hub + PostgreSQL + Redis + Admin + Nginx）                                              |
| 代码质量   | ESLint 9（typescript-eslint strict + eslint-plugin-vue）、Prettier、Stylelint、lint-staged、simple-git-hooks |

## 22. 一期里程碑

1. 骨架与类型包（locale/region/错误码、pnpm workspace、Turbo、Changesets）。
2. Hub 最小闭环：身份权限/审计、应用审核/协议/配额、邮箱验证、隐私同意与保留、Docker Compose 部署、应用/版本/多语言元数据/国家配置/错误过滤层/发布队列/签名 URL。
3. Launcher 最小闭环：市场、安装、isolated 启动、`--run-app`、i18n、地区判定、单实例/深链/通知；托盘与小弹窗 UI 在 M11。
4. Rust 壳 + CLI 打包：asar、resources、引导壳（含简易进度窗）、原生安装包、自签。
5. 登录、更新、遥测、性能上报、可观测性与备份恢复。
6. 组件库与文档站。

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
- 规则体系：照搬 iphone-rush 的 AGENTS.md + docs/agents + rules-check 结构。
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

规则源唯一在 `UiloOrg/agent-rules` 父仓，按主题拆为 8 个子仓；根仓与子仓都只挂载、不手改。

```text
UiloOrg/agent-rules              # 父仓：README、索引、子仓 .gitmodules、统一 CI
├── core        # 架构与仓库、代码规范、函数拆分、版本与兼容、github-仓库与MCP、规则体系
├── testing     # 测试框架、测试环境与纪律、覆盖率、发布前必测
├── frontend    # 前端样式、组件规范、页面拆分、国际化
├── security    # 安全基线、安全与签名、凭据与密钥、数据与隐私
├── identity    # 身份与权限、应用与账号生命周期
├── release     # 发布与更新、运维与发布
├── desktop     # 桌面壳
└── api         # hub-api
```

挂载方式：

- 根仓 `docs/uilo-rules` 挂 `agent-rules` 父仓，递归检出得到全部规则。
- 子仓按需挂主题子仓到 `docs/agents/<主题>/`，例如 launcher 挂 `core + testing + frontend + security + release + desktop`，`lint-config` 只挂 `core`。
- 挂载后是 detached HEAD，只读；修改规则只能在规则仓提交，使用侧只更新指针。
- 同步单向：`git submodule update --remote` 或脚本批量 bump 指针，再提交指针变更。
- 差异用 `git diff --submodule=log` 查看；不再使用 `SUBSET.json` 与生成副本。
- `AGENTS.md` 只写该仓定位、命令、改动面矩阵、专属红线与指路。
- 子仓根 `AGENTS.md` 指路路径为 `docs/agents/<主题>/<文件>.md`。
- 全部规则仓默认 private；需要公开时逐个调整可见性，公开子仓只能引用已公开的规则子仓。
- `scripts/rules-check.mjs` 校验 submodule 已初始化、指针有效、`AGENTS.md` 指路存在。

### 25.1.1 双模式：完整项目软链 / 独立子仓 submodule

同一套规则支持两种工作方式，按 clone 范围切换：

| 场景                          | 规则目录形态                                                            | 初始化                                                            |
| ----------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 完整项目（`uilo-stack` 全量） | 子仓 `docs/agents/<主题>` 为相对软链，指向根仓 `docs/uilo-rules/<主题>` | `git submodule update --init`（不递归）→ `pnpm rules:link`        |
| 独立子仓开发                  | 子仓 `docs/agents/<主题>` 为 submodule                                  | `git clone --recurse-submodules` 或 `git submodule update --init` |

规则实体只保留一份：完整项目里由根仓 `docs/uilo-rules` 持有，20 个子仓不再各自检出规则副本。

约定：

- 软链只在本机生效，不提交；`scripts/rules-link.mjs` 只做本地目录替换，不写 git 索引内容。
- 脚本先用 `git update-index --skip-worktree` 抑制状态噪声，避免 `git status` 把 gitlink 变软链当成改动。
- 子仓有未提交改动时脚本拒绝替换；`--restore` 可恢复 submodule。
- 软链用相对路径（Windows 用 junction），不写绝对路径。
- `pnpm rules:link:check` 校验软链指向；迁移期 `docs/uilo-rules` 不存在时自动跳过。
- 提交仍以 submodule 结构为准；完整项目下不提交子仓的软链变更。

> 迁移已完成：根仓不再保留 `docs/agents/*.md` 副本，规则实体在 `docs/uilo-rules` 父仓与 8 个主题子仓；各子仓规则目录由 submodule 或软链提供。

- 每个专题统一文件头：适用 / 必读级别 / 关键结论 / 验证 / 最后更新。
- `npm run test:rules` 执行校验；未登记或死链视为失败。
- 改动面 → 先读 → 必须跑矩阵写在根 `AGENTS.md`。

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

`docs/uilo-rules/testing/发布前必测.md` 先建立场景表：Launcher 安装、resources 更新、asar 补丁、回滚、isolated 启动、登录、地区/语言、Hub 发布。每项包含命令、前置、通过标准、证据路径；命令先占位，后续逐项接入 `pnpm test:release:gate`。

### 25.5 前端样式与组件

- 样式规范：`docs/uilo-rules/frontend/前端样式规范.md`（design tokens、间距、排版、颜色、响应式、可访问性、自检）。
- 组件规范：`docs/uilo-rules/frontend/组件规范.md`（API、状态矩阵、a11y、表单/表格/弹窗、文档与测试）。
- tokens：`packages/kit/packages/core/src/styles/tokens.css`（primitive / semantic / dark 映射）。
- skill：`.kilo/skills/uilo-ui-style/SKILL.md`，agent 写样式前自动加载。
- 外部参考：`docs/reference/design-systems.md`（Material 3、Apple HIG、Fluent 2、Primer、Carbon、Polaris、Spectrum、Ant Design、WAI-ARIA APG、DTCG）。
- 主题：light/dark/system + brand + 局部 token 覆盖；`UiloConfigProvider` 统一入口；切换不闪烁、不位移。
- 保障：只用 token、复用 `@uilo/kit`、三态齐全、深色与窄屏验证、UI 改动必须截图。
- 响应式：组件优先容器查询，页面用统一断点 640/768/1024/1280/1536（Stylelint 强制）；320–1440 视口与 320–768 容器宽度测试，无横向溢出。

### 25.6 代码规范与提交前校验

- 所有子仓必须具备：`eslint.config.mjs`、`lint-staged.config.mjs`、simple-git-hooks；有样式文件的子仓额外需要 `stylelint.config.mjs`、`.stylelintignore`。
- 统一配置包：`@uilo/lint-config`（ESLint flat config + Stylelint + lint-staged）。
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

## 27. 前端基础库方案（base-vue，2026-11-07 定稿）

目标：`@uilo/kit` 作为 Uilo 前端基础库，覆盖 Vue 组件、组合式函数、纯函数与基础设施；每个子库是独立 Git 仓 + 独立 npm 包 + 独立测试与发布，文档只在父级聚合站生成。

### 27.1 目录与分类

`packages/kit/packages/` 一级是分类目录，二级是具体子库；分类与组件 `meta.category` 一一对应，文档分组直接复用。

```text
packages/kit/packages/
├── basic/        # button、icon-button、link、badge
├── form/         # input、textarea、select、checkbox、radio、radio-group、switch、slider、form-field、label
├── feedback/     # alert、toast、progress、spinner、skeleton、empty、error-state
├── layout/       # card、tabs、stack、grid、divider、toolbar
├── navigation/   # pagination、breadcrumb、menu、sidebar
├── overlay/      # dialog、drawer、tooltip、popover、dropdown
├── data/         # table、data-grid、list、tree
├── hooks/        # 纯 hooks：use-id、use-controllable-state
└── commons/      # 非 hook 的其他通用库：tokens、config、overlay
```

- 组件子库：`packages/<category>/<name>`，在 kit 仓中是指向 `UiloOrg/kit-<name>` 的 submodule。
- `hooks/*`：只放 `use-*` 组合式函数（`@uilo/kit-use-*`）。
- `commons/*`：放非 hook 的通用库（`@uilo/kit-tokens`、`@uilo/kit-config`、`@uilo/kit-overlay`）。
- 构建配置不在 kit 仓：统一由 CLI 的 `@uilo/cli-config` 提供，组件 `vite.config.ts` 只写一行导入。
- `hooks/*` 与 `commons/*` 作为 kit 仓内 workspace 包，按需再独立成仓。
- 原先的 `core`、`icons`、`utils`、`business` 四个三级包删除：`core` 的 tokens 迁入 `commons/tokens`，其余三个是空壳（单函数/常量），不保留架构占位；对应 `ui-*` 远端仓未保留，需要时重新建仓。

### 27.2 命名

| 维度      | 规则               | 示例                  |
| --------- | ------------------ | --------------------- |
| npm 包    | `@uilo/kit-<name>` | `@uilo/kit-button`    |
| 组件      | `U<Name>`          | `UButton`、`UTooltip` |
| 文件      | `U<Name>.vue`      | `UButton.vue`         |
| CSS       | `u-<name>`         | `u-button__label`     |
| Git 仓    | `kit-<name>`       | `UiloOrg/kit-button`  |
| 文档 slug | `<name>`           | `button`              |

`base-vue` 只作为产品名出现在文档站标题，不再进入包名、组件名或目录。规则专题 `组件规范.md` 的 `U` 前缀要求由此生效，不再保留 `Base`/`Common` 例外。

### 27.3 依赖方向

```text
commons/tokens  ←  commons/config  ←  components/*  ←  @uilo/kit（聚合）
                                        ↑
                                   hooks/use-*
@uilo/cli-config（构建期，来自 CLI 仓）→ 所有组件的 vite/vitest 配置
```

- 组件只依赖 `vue`（peer）、`@uilo/kit-tokens`（dev/test）、`@uilo/kit-use-*` 与 `@uilo/kit-config`。
- 组件之间不互相依赖；跨组件组合放业务仓或页面层。
- `@uilo/kit` 只做 re-export 与聚合发布，不承载实现。

### 27.4 独立组件仓的必备内容

每个 `kit-<name>` 仓必须自带：

- `package.json`（`name: @uilo/kit-<name>`、`packageManager`、`engines.node >=24`、`peerDependencies.vue`）。
- `src/U<Name>.vue`、`src/<name>.types.ts`（TSDoc 中文）、`src/meta.ts`、`src/i18n/en-US.json`、`src/index.ts`。
- `examples/`（`*.vue` + `*.en-US.vue`）、`tests/`、`README.md` / `README.en.md`（生成后提交入库，供仓库首页与 npm 页面展示）。
- 组件级 E2E：`tests/e2e/<name>.spec.ts`、`playwright.config.ts`、fixture（Vite build + preview）；`test:e2e` 可在组件仓独立执行。
- `vite.config.ts`（用 `@uilo/cli-config`）、`tsconfig.json`（extends `@uilo/lint-config/tsconfig`）、`eslint.config.mjs`、`stylelint.config.mjs`、`lint-staged.config.mjs`。
- `.nvmrc`、`.editorconfig`、`.gitattributes`、`.prettierignore`、`.npmrc`、`pnpm-lock.yaml`。
- `AGENTS.md`；`ci` 与 `test:rules` 分别由 `@uilo/cli-config` 的 `uilo-ci`、`@uilo/cli-rules` 的 `uilo-rules` 提供，不在子仓复制脚本。
- 规则 submodule：`docs/agents/core`、`docs/agents/testing`、`docs/agents/frontend`。
- 不包含独立 VitePress 站；文档由父仓生成。

### 27.5 文档与发布

- 唯一文档站：`packages/kit/docs`，由 CLI 的 `@uilo/cli-docs` 扫描各组件 submodule 的 `src/*.types.ts`、`src/meta.ts`、`examples/*.vue`、`src/i18n/en-US.json` 生成。
- 文档生成脚本属于 CLI（`@uilo/cli-docs`），组件仓可 `uilo-docs --root . --standalone` 独立生成 README，不依赖父仓。
- 规则校验属于 CLI（`@uilo/cli-rules`）：各仓 `test:rules` 统一执行 `uilo-rules check`，不再复制 `scripts/rules-check.mjs`。
- 中英文规则不变：中文是唯一源，英文只写 `en-US.json`；生成物禁止手改；`docs:gen` 连续两次无 diff。
- 组件 README 由 `@uilo/cli-docs` 在各组件仓执行 `uilo-docs --root . --standalone` 生成后提交入库，内容自足（安装、样式、用法、API、示例），不维护第二套 API 表，也不依赖父站链接。
- 测试与文档均由组件仓各自管理；父仓 `@uilo/kit` 只用 `pnpm -r` 聚合调用 `test`、`test:e2e`、`docs:gen`；聚合 `docs:gen` 只生成站点页面与 sidebar，不写子仓 README。
- 发布：每个组件独立版本（Changesets 或各仓 `pnpm publish`），`@uilo/kit` 用 caret 聚合；`dist` 不入库；每个组件仓提交 `pnpm-lock.yaml`，保证脱离 workspace 可复现安装。
- 独立仓 CI 依赖内部 registry（Verdaccio 或 GitHub Packages），发布顺序：`kit-tokens` → `cli-config`/`kit-config`/`kit-overlay`/`use-*` → 组件 → `@uilo/kit`。

### 27.5.1 浮层挂载

所有浮层（dialog、drawer、toast、popover、dropdown、tooltip）默认挂到 `document.body` 下按类型创建的容器；容器由 `@uilo/kit-overlay` 内部管理，同类复用、懒创建：

```html
<body>
  <div class="uilo-overlay-root" data-uilo-overlay-root>
    <div class="uilo-overlay-container uilo-overlay-container--dialog" data-uilo-overlay="dialog">
      <div class="u-dialog">…</div>
    </div>
  </div>
</body>
```

- 浮层全部关闭后，空容器与根节点自动移除。
- 函数式调用：`openOverlay({ component, props, events, slots, appendTo, kind })`；dialog 提供 `openDialog`、`alert`、`confirm`（Promise），完整保留 message / props / events / slots。
- 全局默认位置：`setDefaultOverlayContainer('#app')`；传 `null` 恢复默认容器。
- 单次位置：组件 `append-to="#app"`，或 `resolveOverlayContainer('dialog', target)`。
- SSR 下返回 `body`，由 Teleport 处理；不访问 `document`。

- `@uilo/kit-config` 是运行时全局配置：`UiloConfigProvider` + `useUiloConfig`，默认 `locale: 'zh-CN'`、`size: 'md'`；组件默认尺寸优先取 props，其次全局配置。

### 27.6 40 个组件与分批

| 分类            | 组件                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------- |
| basic（4）      | button、icon-button、link、badge                                                         |
| form（10）      | input、textarea、select、checkbox、radio、radio-group、switch、slider、form-field、label |
| feedback（7）   | alert、toast、progress、spinner、skeleton、empty、error-state                            |
| layout（6）     | card、tabs、stack、grid、divider、toolbar                                                |
| navigation（4） | pagination、breadcrumb、menu、sidebar                                                    |
| overlay（5）    | dialog、drawer、tooltip、popover、dropdown                                               |
| data（4）       | table、data-grid、list、tree                                                             |

分批：

1. **P0 结构收口**：删四个空壳包、tokens 迁 `commons/tokens`、共享配置迁 `commons/config`、18 个现有组件按分类归位、改名 `@uilo/kit-*`/`U*`、父站文档改造。
2. **P1 拆仓验证**：button、input、checkbox、tooltip、dialog 五个仓拆成独立 Git 仓 + submodule，跑通独立 CI 与发布。
3. **P2 存量拆仓**：其余 13 个现有组件拆仓。
4. **P3 新增 22 个**：按分类补齐到 40 个，每批 4–6 个。
5. **P4 收口**：40 仓 CI、文档、发布矩阵全绿。

### 27.7 风险与约束

- 40 个组件仓 = 40 个 gitlink + 每个仓 3 个规则 submodule；规则或 tokens 变更需脚本批量 bump，禁止手工逐仓改。
- 根仓 clone 必须 `--recurse-submodules`；漏初始化会导致文档缺组件，`rules-check`/`repo-check` 必须显式校验。
- 独立组件仓的 CI 不能用 workspace 协议，依赖必须走内部 registry；发布顺序错了会装不上。
- 组件之间禁止互相依赖，否则 40 仓会出现版本环。
- 删除 `core/icons/utils/business` 前先把 tokens 迁出并验证 18 个组件样式仍加载；远端 `ui-*` 仓未建/未保留。

## 28. 多语言与客户端标识（2026-11-08 定稿）

### 28.1 @uilo/i18n

- 独立包 `packages/platform/i18n`（`UiloOrg/i18n`），职责：核心格式化、Vue 响应式对象、服务端格式化、类型与语言包生成。
- 语言包 JSON：`zh-CN` 唯一源，`en-US` / `ja-JP` 同 key；ICU MessageFormat，`intl-messageformat` 格式化。
- 对象访问 `i18n.launcher.auth.title`；英文 key + 生成的中文 JSDoc；带 ICU 参数的叶子是函数。
- 构建期 `uilo-i18n generate/check` 生成 `messages.d.ts`、目标语言骨架并阻断缺 key。
- 语言包内置 + 可远程更新；缺失回退 `zh-CN`。
- 应用（launcher/admin）删除 `vue-i18n`，统一 `@uilo/i18n/vue`；组件库不内置文案。
- 服务端独立语言包，按 locale 返回 `{ code, message }`；前端直接展示 message，仅传输层错误本地兜底。
- 文档多语言仍由 `@uilo/cli-docs` 构建期生成，不依赖运行时包。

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
- 详见 `docs/uilo-rules/frontend/国际化.md` 与 `docs/uilo-rules/api/hub-api.md`。
