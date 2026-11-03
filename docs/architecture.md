# Uilo Stack 架构方案

> 状态：一期落地版（2026-11）
> 依据：豆包对话最终方案（#73「图标 / 名称双源规则」）+ 本轮确认决策
> 一句话：Uilo Stack 是一套「Electron 运行时只装一份 + 子应用独立原生入口」的桌面应用平台。

## 1. 定位与一期范围

Uilo 由四部分组成：

- **Launcher**：唯一携带 Electron 运行时的桌面基座，负责应用市场、安装/卸载/更新、本地注册表、子应用进程调度、全局会话、日志与遥测。
- **Hub**：服务端与 Web 后台，负责应用元数据、resources 资源包分发、Launcher 安装包分发、账号会话、签名校验、遥测汇聚；订阅计费为远期能力。
- **子应用**：独立的原生引导壳（Windows `.exe` / macOS `.app`）+ `resources/` 资源目录；壳只负责找到并唤起 Launcher。
- **配套包**：`@uilo/sdk`、`@uilo/bridge`、`@uilo/tracker`、`@uilo/shared`、`@uilo/ui`、`@uilo/cli`。

一期范围：

| 能力 | 一期 | 说明 |
|---|---|---|
| isolated 独立进程启动 | ✅ | 唯一实现的进程模式 |
| shared 共享主进程 | ⏸ 暂缓 | 字段与接口保留，运行时拒绝 shared |
| 原生引导壳（stub） | ✅ | 检测/安装 Launcher、`--run-app` 唤起 |
| 应用市场、安装/卸载/更新 | ✅ | resources 整包覆盖更新 |
| 全局登录会话（host 侧托管） | ✅ | Launcher 登录弹窗，子应用只拿短期 token |
| 错误/遥测上报 | ✅ | `@uilo/tracker` |
| 订阅与支付 | ⏸ 远期 | 预留数据表与接口命名 |
| 三级 git submodule | ⏸ 目录就位 | 本地先以 pnpm workspace 组织，远程仓库建好后接入 |

## 2. 术语

| 术语 | 含义 |
|---|---|
| 壳 / Bootstrap | 子应用原生入口程序，内置 `appId`、`requireLauncherVersion`、系统名称与系统图标 |
| resources | 子应用静态业务资源根目录，含 `app.asar`、`app.asar.unpacked`、素材、原生二进制 |
| HubMarketMeta | 平台展示元数据，Launcher 市场/列表使用，上传时提交、可后台修改 |
| AppContext | Launcher 启动子应用时注入的只读上下文 |
| registry.json | Launcher 本地注册表，仅存 `appPath` 与运行管控字段 |

## 3. 仓库拓扑

一级主仓 `uilo-stack`，二级为 `packages/@uilo/*`，`ui`、`cli` 为聚合二级仓并在内部挂三级子仓：

```text
uilo-stack/                      # 一级主仓
├── packages/
│   ├── @uilo/launcher           # 叶子二级仓｜Electron 基座（private）
│   ├── @uilo/hub-server         # 叶子二级仓｜后端服务（private）
│   ├── @uilo/hub-admin          # 叶子二级仓｜Vue3 管理后台（private）
│   ├── @uilo/sdk                # 叶子二级仓｜子应用 SDK（publish）
│   ├── @uilo/bridge             # 叶子二级仓｜通信抽象（publish）
│   ├── @uilo/tracker            # 叶子二级仓｜遥测上报（publish）
│   ├── @uilo/shared             # 叶子二级仓｜常量、类型、工具（publish）
│   ├── @uilo/ui/                # 聚合二级仓｜UI 顶层聚合
│   │   └── packages/
│   │       ├── @uilo/ui-core    # 三级｜基础组件、主题、CSS 变量
│   │       ├── @uilo/ui-icons   # 三级｜图标库
│   │       ├── @uilo/ui-business# 三级｜平台业务组件（依赖 sdk）
│   │       └── @uilo/ui-utils   # 三级｜样式与工具函数
│   └── @uilo/cli/               # 聚合二级仓｜CLI 顶层聚合
│       └── packages/
│           ├── @uilo/cli-create    # 三级｜脚手架
│           ├── @uilo/cli-dev       # 三级｜本地调试
│           ├── @uilo/cli-build     # 三级｜asar/resources/壳/安装包
│           ├── @uilo/cli-validate  # 三级｜校验
│           └── @uilo/cli-publish   # 三级｜上传发布
```

约定：

- 包名统一 `@uilo/*`；`private: true` 的包永不发布。
- 聚合仓只做 re-export、聚合文档、版本流水线，不写核心逻辑。
- 三级子包可独立安装；聚合包与三级包二选一使用。
- 落地阶段先用 pnpm workspace 模拟，待远程仓库建立后逐个替换为 `git submodule`。

## 4. 角色边界

### 4.1 @uilo/launcher（Electron，private）

- 应用市场：拉取 Hub 清单、搜索、详情、截图展示。
- 生命周期：下载 resources 包、验签、解压、安装、卸载、更新、版本回滚。
- 本地注册表：`registry.json`，只存 `appPath` 与运行管控字段。
- 运行时：按 `processMode` 调度；一期只允许 `isolated`。
- 全局能力：登录会话托管、access token 下发、`uilo://` 协议、`--run-app <appId>`。
- 观测：本地日志、崩溃捕获、遥测转发。
- 更新：Launcher 自身升级与子应用 resources 更新是两条独立链路。

### 4.2 @uilo/hub-server（private）

- 元数据权威源：应用、版本、渠道、灰度、平台展示信息。
- resources 资源包存储与分发：签名 URL、完整性校验、存储抽象（本地磁盘 / S3 兼容）。
- Launcher 安装包分发与最低版本策略。
- 账号、会话、刷新、登出。
- 遥测与错误汇聚。
- 远期：订阅套餐、订单、支付回调、权限下发。

### 4.3 @uilo/hub-admin（Vue3，private）

- 应用与版本管理、发布审核、渠道/灰度。
- 平台名称、平台图标、简介、截图维护（不需要重新打包壳）。
- 报错大盘、安装/启动统计。
- 远期：订阅套餐与订单。

### 4.4 子应用 SDK

- `@uilo/sdk`：统一入口，读取 `AppContext`、登录态、更新、订阅鉴权、遥测。
- `@uilo/bridge`：通信抽象。isolated 走 Electron IPC RPC；shared 预留同进程 EventEmitter 实现。
- `@uilo/tracker`：错误与性能上报客户端。
- `@uilo/shared`：`BootstrapMeta`、`HubMarketMeta`、`AppContext`、路径规则、错误码等共享类型与常量。

## 5. 子应用模型

### 5.1 产物结构

```text
MySubApp.exe                       # Windows：原生壳 + resources/
├── MySubApp.exe
└── resources/
    ├── app.asar
    ├── app.asar.unpacked/
    ├── assets/
    ├── native/
    └── ...

MySubApp.app                       # macOS
├── Contents/
│   ├── Info.plist                 # CFBundleDisplayName / CFBundleIconFile 固化
│   ├── MacOS/MySubApp             # 原生壳
│   └── Resources/                 # 统一 resources 根
│       ├── app.asar
│       ├── app.asar.unpacked/
│       └── ...
```

约定：所有静态、只读、随安装包分发的业务资源都收敛在 `resources/`。壳不解析、不加载 resources 内业务资源。

### 5.2 壳职责

1. 读取内置 `appId`、`requireLauncherVersion`。
2. 检测 Launcher 是否存在且版本达标。
3. 存在：执行 `uilo-launcher --run-app <appId>`，收到受理信号后退出。
4. 不存在/过低：向 Hub 获取对应平台 Launcher 安装包，验签、安装，再执行第 3 步。
5. 壳不读取 Hub 平台名称/图标，不做进程调度，不接触业务代码。

## 6. 四类元数据

### 6.1 BootstrapMeta（壳内固化，不可篡改）

```ts
interface BootstrapMeta {
  appId: string;
  requireLauncherVersion: string;
}
```

### 6.2 HubMarketMeta（Hub 权威，上传时提交，可后台修改）

```ts
interface HubMarketMeta {
  appId: string;
  displayName: string;
  description: string;
  iconUrl: string;
  screenshots: string[];
  tags: string[];
  category: string;
  author: string;
  homepage?: string;
  trusted: boolean;
  supportedModes: ('isolated' | 'shared')[];
}
```

平台名称/图标与壳的系统名称/图标是两套来源：前者改后台即时生效，后者改必须重新打包。

### 6.3 AppContext（Launcher 注入，只读）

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
    "appPath": "C:/Program Files/UiloApps/MySubApp",
    "userPreferredMode": "isolated",
    "portable": false
  }
}
```

只存 `appPath`。`resourcesPath`、`asarPath`、`asarUnpackedPath` 由 `appPath` + 平台规则推导；`userData`、`cache` 放 Launcher 全局目录，与安装目录解耦。平台名称/图标不入注册表，拉 Hub 接口并本地缓存。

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
    L->>H: 拉取最新 resources 清单
    H-->>L: 签名 URL + 元数据
    L->>L: 下载、验签、解压、写注册表
    L->>L: 启动
  end
```

## 9. 进程模型

### 9.1 isolated（一期唯一实现）

- Launcher `spawn` 自带 Electron 二进制，`--app-path` 指向子应用 `resources/app.asar`（或解压目录，取决于原生模块）。
- 子应用拥有独立主进程、独立渲染进程、独立 `userData`。
- 与 Launcher 仅通过 IPC/stdio 通信，由 `@uilo/bridge` 封装。
- 崩溃、死循环、原生模块故障均不影响 Launcher 与其他子应用。

### 9.2 shared（预留，不实现）

- 子应用主进程代码作为模块加载进 Launcher 主进程，共享 Node 上下文。
- 风险：异常/死循环/原生崩溃会拖垮 Launcher；版本强耦合。
- 一期运行时直接拒绝 `shared`，manifest 字段保留，避免后续破坏兼容。

## 10. 平台能力

### 10.1 登录会话

- Launcher 是唯一权威源，`refreshToken` 只存 Launcher（Electron `safeStorage` 加密），不下发子应用。
- 子应用通过 `sdk.auth.getState()` / `sdk.auth.login()`（唤起 Launcher 登录窗）/ `sdk.auth.onChange()` 使用。
- 子应用只拿短期 `accessToken`，过期由 Launcher 刷新。

### 10.2 更新

| 对象 | 触发 | 行为 |
|---|---|---|
| resources 业务资源 | 市场 / 子应用内检查 | Hub 下发完整 resources 包，整目录覆盖；壳与系统图标不变 |
| 平台展示信息 | 后台修改 | 无需重打包，Launcher 刷新元数据 |
| Launcher | 自身检查 | 全局升级，安装包校验签名 |
| 引导壳 | 极少数 | 重新分发子应用原生安装包 |

### 10.3 卸载边界

- 系统卸载入口：删除壳与 `appPath`（连带 resources），保留 Launcher 全局 `userData`/`cache` 与注册表记录。
- Launcher 内卸载：移除注册表记录，默认保留用户数据，不卸载壳。
- 可选：Launcher 内卸载时调用系统卸载接口同步移除壳。

### 10.4 遥测

- 子应用崩溃、未捕获异常、关键事件经 `@uilo/tracker` → Launcher → Hub。
- 离线先落本地队列，网络恢复后重试；上报不阻塞业务。

## 11. Hub API 草案（/v1）

```text
# 市场
GET  /market/apps?query=&category=&page=
GET  /market/apps/:appId
GET  /market/apps/:appId/releases/latest?channel=stable

# 分发
GET  /apps/:appId/releases/:version/download   -> 302 签名 URL
GET  /launcher/latest?platform=&arch=          -> 安装包 + 签名
POST /apps/:appId/releases                     -> 开发者/后台发布

# 账号
POST /auth/login
POST /auth/refresh
POST /auth/logout
GET  /auth/me

# 遥测
POST /telemetry/errors
POST /telemetry/events

# 远期
GET  /subscriptions/:appId
POST /subscriptions/:appId/orders
POST /payments/callback
```

统一约定：`Authorization: Bearer <accessToken>`；错误返回 `{ code, message, requestId }`；包与元数据均带 Ed25519 签名。

## 12. 安全

- 信任根：Launcher 内置公钥；resources 包、Launcher 安装包、Hub 元数据分别签名校验。
- 子应用只拿短期 access token；refresh token 不出 Launcher。
- isolated 子应用按最小权限运行，禁止直接访问 Launcher 内部模块。
- Hub 上传接口需要开发者身份与版本审核；下载走短期签名 URL。
- 平台图标由 Hub/CDN 托管，不打入壳、不打入 resources。

## 13. 技术栈（建议）

| 层 | 选型 | 理由 |
|---|---|---|
| 包管理/构建 | pnpm + Turborepo + Changesets | workspace 成熟，缓存与发布流水线清晰 |
| 语言 | TypeScript 5.x，Node 22 LTS | 全栈统一类型，Node 22 为当前 LTS |
| Launcher | Electron 33+、electron-vite、Vue3、Pinia | 与子应用技术栈一致，生态成熟 |
| Hub Server | NestJS 11 + Fastify、PostgreSQL 16、Prisma、Redis + BullMQ | 多域模块化清晰；关系型数据适合应用/版本/订单；队列处理签名、解压、遥测聚合 |
| Hub Admin | Vue3 + Vite + Pinia + Vue Router + @uilo/ui | 与组件库复用 |
| UI | Vue3 + Vite + VitePress（文档）+ Histoire（组件预览） | 组件库与文档站一体 |
| CLI | TypeScript + tsup + commander | 与仓库同语言，构建快 |
| 原生壳 | Rust（clap、serde、reqwest、windows-rs、objc2） | 单二进制、体积小、跨平台、无运行时依赖 |
| 测试 | Vitest（单元）、Playwright（E2E） | 与 Vue/Vite 生态一致 |
| 包签名 | Ed25519（minisign 兼容格式） | 验签简单，公钥内置 Launcher |

数据库一期核心表：`User`、`Session`、`App`、`AppRelease`、`Asset`、`LauncherRelease`、`TelemetryError`、`AuditLog`；远期 `Plan`、`Subscription`、`Order`。

## 14. 一期里程碑

1. **M1 骨架**：仓库结构、根配置、类型包、CI 校验。
2. **M2 Hub 最小闭环**：应用/版本表、上传、签名 URL、Launcher 安装包分发。
3. **M3 Launcher 最小闭环**：市场列表、下载安装、isolated 启动、`--run-app`。
4. **M4 原生壳**：Rust 壳模板、检测/安装 Launcher、握手退出；CLI 打包出可双击的安装包。
5. **M5 平台能力**：登录会话、resources 更新、错误上报。
6. **M6 组件库**：`ui-core` 基础组件 + `ui-business` 平台组件 + 文档站。

## 15. 明确不做（一期）

- shared 模式的实际运行与沙箱。
- 订阅、支付、订单。
- 第三方开发者自助注册与开放上传（先由后台管理员发布）。
- 灰度/多渠道之外的高级发布策略。
- Linux 原生壳（先 Windows/macOS）。

## 16. 待确认

1. Launcher 应用的正式名称与英文名（影响安装包名、协议名、目录名）。
2. 子应用技术栈是否限定 Vue3；若允许任意 Web 技术，需要确定本地服务/自定义协议方案。
3. 代码签名证书（Windows EV / Apple Developer ID）与公证流程归属。
4. Hub 部署形态（单机 Docker Compose / 云托管）与对象存储供应商。
