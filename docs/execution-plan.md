# Uilo Stack 一期执行计划

> 依据：`docs/architecture.md`（§4–§22 里程碑与已定稿项）与 `docs/uilo-rules/*` 各专题
> 更新：2026-11-08
> 用法：按阶段推进，状态用 `[ ] 待开始 / [x] 完成`；每阶段结束时必须实际执行验收命令并留证；架构文档只定方向，计划不重复设计。

## 0. 阶段总览与依赖

```mermaid
graph LR
  M0["M0 基线（已完成）"] --> M1[M1 仓库与规则收尾]
  M1 --> M2[M2 Hub 后端最小闭环]
  M1 --> M3[M3 壳与 CLI 打包]
  M2 --> M4[M4 Hub API 客户端]
  M4 --> M5[M5 Hub Admin]
  M4 --> M6[M6 Launcher 闭环]
  M3 --> M6
  M6 --> M7[M7 更新链路]
  M6 --> M8[M8 登录与遥测]
  M1 --> M9[M9 组件库与文档站]
  M9 --> M12[M12 组件发布与应用接入]
  M6 --> M11[M11 Launcher UI 与体验]
  M7 --> M11
  M8 --> M11
  M11 --> M10[M10 发布门禁与首个真包]
  M12 --> M10
  M2 --> M13[M13 多语言与客户端标识]
  M11 --> M13
  M13 --> M10
```

| 阶段 | 内容                                                                                         | 里程碑对应            |
| ---- | -------------------------------------------------------------------------------------------- | --------------------- |
| M0   | 已完成：20 仓库 + submodule、规则体系、统一 lint、hub-server 骨架 + OpenAPI、shared 类型雏形 | —                     |
| M1   | 仓库与规则收尾（CI、版本流水线、pending 推送）                                               | §22.1                 |
| M2   | Hub 后端最小闭环                                                                             | §22.2                 |
| M3   | Rust 壳 + CLI 打包                                                                           | §22.4                 |
| M4   | Hub API 客户端工具库                                                                         | `hub-api.md` 实施清单 |
| M5   | Hub Admin 最小闭环                                                                           | §4.3                  |
| M6   | Launcher 最小闭环                                                                            | §22.3                 |
| M7   | 更新链路与可靠性                                                                             | §22.5、§14            |
| M8   | 登录与遥测                                                                                   | §22.5、§13、§17       |
| M9   | 组件库与文档站                                                                               | §22.6                 |
| M10  | 发布门禁接入与首次真包发布                                                                   | §22、`发布前必测.md`  |
| M11  | Launcher UI 与运行时体验（小弹窗、市场、详情、设置、账号、自身更新）                         | 新增（2026-11）       |
| M12  | 组件发布与应用接入（Verdaccio、独立安装、kit 落地）                                          | 新增（2026-11）       |
| M13  | 多语言与客户端标识（@uilo/i18n、ICU、UA/Client-Type、服务端 locale）                         | 新增（2026-11）       |

### 当前状态（2026-11-08）

| 阶段 | 完成/未完成 | 说明                                                                                   |
| ---- | ----------- | -------------------------------------------------------------------------------------- |
| M0   | 7/0         | 完成                                                                                   |
| M1   | 19/0        | 完成                                                                                   |
| 横向 | 5/7         | 账号补充、安全基线、隐私、运维、版本兼容、国际化、洋葱圈未完成                         |
| M2   | 11/3        | 洋葱圈收尾、Testcontainers、`/docs` 部署验证未完成                                     |
| M3   | 5/2         | 原生进度窗、证书生成流水线未完成                                                       |
| M4   | 5/0         | 完成                                                                                   |
| M5   | 4/1         | 管理后台功能（权限/审计/审核/协议/配额/投诉）未完成                                    |
| M6   | 9/0         | 最小闭环完成；托盘、详情页、UI 重构转 M11                                              |
| M7   | 10/0        | 完成；启动器自身更新接入转 M11/M10                                                     |
| M8   | 8/2         | app 级 token、内存/下载指标未完成                                                      |
| M9   | 14/4        | 组件发布/独立安装、响应式、token、应用接入未完成                                       |
| M10  | 0/9         | 未开始                                                                                 |
| M11  | 新增        | Launcher UI 与运行时体验                                                               |
| M12  | 3/6         | Verdaccio、发布脚本、组件 lockfile/独立安装已完成；应用接 kit、OpenAPI 类型、a11y 待做 |
| M13  | 进行中      | 核心已完成；远程语言包与发布验证待 M10                                                 |

**关键路径**

1. M12（内部包发布 → 独立安装 → 应用接 kit）→ M10 真包。
2. M11（Launcher UI + 安全基线 + 自身更新）→ M10 真包。
3. M13（`@uilo/i18n`、服务端 locale、UA/Client-Type）→ M10 真包。
4. 横向（CSP/导航/IPC 校验、发布密钥、可观测性、备份）→ M10 门禁。

**当前阻塞（按影响排序）**

1. 内部包未发布：40 个组件仓无法脱离 workspace 安装，launcher/admin 不能接 kit。
2. Launcher 安装包构建、签名证书、产物托管未接入：无法产出可安装的 `v0.1.0`。
3. Electron 安全基线缺失（CSP、导航拦截、权限拒绝、IPC 校验）：发布阻断。
4. M5 管理后台功能未实现：第三方发布闭环不成立。
5. 文档与实现状态不一致：`architecture.md` §1 的完成标记已在本轮修正为「目标 + 当前状态」。

贯穿纪律（每阶段都要遵守）：改动面 → 先读 → 必须跑矩阵见根 `AGENTS.md`；测试/实例隔离见 `docs/uilo-rules/testing/测试环境与纪律.md`；UI 改动必须产出入参对比与关键元素截图；文案改动跑 `uilo-i18n check`（M13 接入后）；每个子仓保持可完整运行并通过规范测试（要求见 `docs/uilo-rules/testing/测试框架.md` 的"子仓完整运行与测试要求"）。

---

## M0 基线（已完成）

- [x] 21 个 UiloOrg 仓库创建、推送，根仓 11 个二级 + ui/cli 9 个三级 submodule 关联。
- [x] 规则体系：`AGENTS.md` + `docs/agents/*` + `rules-check.mjs`，`pnpm test:rules` 通过。
- [x] 统一 lint：`@uilo/lint-config` + 各子仓 ESLint/lint-staged，样式按需 Stylelint。
- [x] 各仓库 lint 18/18、typecheck 31/31、test 36/36。
- [x] hub-server 骨架：Fastify、洋葱圈错误模型、Zod 校验、health/market 控制器、Swagger `/openapi.json`。
- [x] 项目元信息统一 `package.json`（AGENTS 红线 + `代码规范.md`）。
- [x] 文档体系补齐（README 死链、submodule 章节、lint 现状）。

## M1 仓库与规则收尾

目标：把"骨架"变"基线"，后续代码全部在某条受控流水线上。

- [x] 配置与提交基线：根仓与全部子仓 `ahead=0`，无未推送提交。
- [x] 本地 CI 脚本：`pnpm ci:local` 串行 `format:check → lint → lint:root → typecheck → test → test:deploy → test:i18n → test:rules`；8/8 通过（59.5s，日志 `tests/artifacts/ci/<runId>/ci.log`）；pre-commit 已接入，GitHub Actions 后接。
- [x] Node 24 统一：根与 20 个子仓 `engines.node >=24`、`.nvmrc=24`，本地 CI 与后续 GitHub Actions 统一使用 Node 24。
- [x] GitHub Actions：根 `.github/workflows/ci.yml` 提供 root job（format/lint/repo-check/rules/deploy/i18n）与 20 包 matrix（`pnpm --dir <pkg> ci`），子仓通过 `submodules: recursive` 取得规则；子仓独立仓库的 workflow 待 M10 Verdaccio 服务化后补（依赖内部 registry）。
- [x] `@uilo/shared` 补齐：`SUPPORTED_LOCALES`（zh-CN/en-US）、`DEFAULT_LOCALE`、`normalizeLocale()`、country code 校验、`ERROR_CODES`（§10.2、§11.3）。
- [x] 双语言 key 一致性校验：`scripts/i18n-keys-check.mjs` + 单测，`pnpm test:i18n` 接入 `pnpm ci:local`；无 `src/locales` 时跳过。
- [x] Changesets 首次 version/publish 流水线验证：`changeset status` 正确识别 patch/minor 与依赖传播，`changeset version` 干演练成功并已恢复（未改版本）；private 应用在 `ignore` 中。
- [x] 四类子仓构建冒烟：`@uilo/shared`、`@uilo/cli-build`、`@uilo/hub-server`、`@uilo/hub-admin`、`@uilo/launcher` 的 `pnpm build` 全部通过；`hub-server` 以 `PORT=3999` 启动后 `/health` 与 `/openapi.json` 均返回 200。
- [x] Rust 引导壳样板：`UiloOrg/shell` 仓库 + clap/serde + `cargo test` 3 项（缺失退出码 3、非法 meta 撤回 2、dry-run 决策）。
- [x] 消除测试双轨：根 `test:unit` 已删除，统一 `pnpm test`；已有测试的包统一 `tests/**` 并配置自身 Vitest/Jest；剩余 `cli-*` 等无测试包补冒烟测试（禁止 `--passWithNoTests` 掩盖）。
- [x] 各子仓 README 补齐：用途、运行命令、环境变量、测试命令。
- [x] 规则仓化：`UiloOrg/agent-rules` 父仓 + 8 个主题子仓（core/testing/frontend/security/identity/release/desktop/api），默认 private；根仓 `docs/uilo-rules` 递归挂父仓，子仓按矩阵挂主题子仓到 `docs/agents/<主题>/`；移除生成副本与 `SUBSET.json`；批量 bump 指针脚本 + `test:rules` 校验 submodule 初始化与指路有效。
- [x] 双模式规则加载：`scripts/rules-link.mjs`（`pnpm rules:link` / `rules:unlink` / `rules:link:check`）；完整项目用相对软链指向 `docs/uilo-rules`，独立子仓用 submodule；软链不提交、不带绝对路径、有未提交改动时拒绝替换。
- [x] 子仓自包含：`.nvmrc`/`.editorconfig`/`.gitattributes`/`.prettierignore`/`.npmrc`、`scripts/ci.mjs`、`scripts/rules-check.mjs`、`packageManager`；prettier 与 tsconfig 走 `@uilo/lint-config` 导出；根 `local-ci` 改为逐仓调用 `pnpm ci`。
- [x] 内部包分发：临时 Verdaccio（`127.0.0.1:4873`）发布 16 个 `@uilo/*` 包，20 个子仓 `pnpm install --ignore-workspace` 生成并提交独立 `pnpm-lock.yaml`；验证 registry 版本（非 workspace 软链）与独立测试通过；正式 Verdaccio 部署归 M10 Compose。
- [x] 各子仓 `.gitignore` 增加 `tests/artifacts/`，测试产物不入库（20 个子仓已加）。
- [x] 根 `test:coverage` 聚合：`scripts/coverage.mjs` 串行运行 17 个包，coverage 落到 `tests/artifacts/<runId>/coverage/`。
- [x] `@uilo/test-utils` 建立并接入根 E2E：隔离目录、`waitFor`/`retry`、脱敏、截图高亮、HTML 报告；子仓新测试统一复用，禁止复制测试基础设施。
- [x] `scripts/repo-check.mjs`：校验每仓 `dev|build`/`typecheck`/`lint`/`test` 命令齐全、README 存在；只做编排与静态校验，不复制子仓测试逻辑；接入 CI。
- 验收：CI 绿；`pnpm lint/typecheck/test/test:rules` 全通过；`pnpm changeset version` 干演练成功；`repo-check` 全仓通过，无 0 断言子仓。
- 先读：`架构与仓库.md`、`代码规范.md`、`测试框架.md`。

## 横向方案（P0/P1，先于 M2 完成）

目标：把上线必需的权限、安全、隐私、运维、账号、版本、桌面壳与国际化方案先定稿，M2 按专题实施。

- [x] 落地 8 份专题并通过 `pnpm test:rules`：身份与权限、应用与账号生命周期、安全基线、数据与隐私、运维与发布、版本与兼容、桌面壳、国际化。
- [x] 权限模型：角色=权限包、`resource:action` 权限点、直授/直拒与过期、`PermissionGuard`、审计服务；管理员 2FA 强制策略待接入。
- [ ] 账号补充：2FA 恢复码已实现；用户协议/隐私政策版本化同意、投诉/申诉状态机未实现。
- [x] 配额默认与超限策略：50 版本/2 GB 存储/50 GB 月流量/7 天遥测，发布前校验超限拒绝；3 应用上限与订阅扩容未实现。
- [ ] 安全基线：Hub 限流与请求体上限已实现；Electron CSP/导航拦截、子应用能力模型、密钥管理未实现。
- [ ] 隐私：遥测同意、90 天保留、删除/导出已实现；第三方 7 天策略与日志脱敏未实现。
- [ ] 账号：邮箱+密码+验证码、找回密码、会话轮换、设备列表/撤销已实现；注销软删除与邮件服务未接入。
- [x] 审核与协议：应用审核状态机、开发者协议 + 应用级协议、发布前协议校验与配额；投诉/申诉状态机未实现。
- [ ] 运维：本地 Compose、日志/指标/告警/SLO、备份恢复、性能上报。
- [ ] 版本与兼容：`/v1` 只增不改、弃用 ≥ 6 个月、三方版本偏斜矩阵。
- [x] 桌面壳：Launcher 全局单实例、子应用按 appId 单实例、深链、通知、自启已实现。
- [ ] 托盘：转 M11。
- [x] 国际化：已统一到 `@uilo/i18n`（对象访问、ICU、类型生成）；第三方语言包流程随 M13 收尾。
- 验收：专题登记齐全；权限矩阵/越权 403、协议未签 403、配额超限、遥测同意/删除、单实例/深链用例可执行。

## M2 Hub 后端最小闭环

目标：Hub 能承载元数据、发布、下载分发三件事，可被 Admin/Launcher 调用。

- [x] Prisma schema：`User`、`Session`、`Role`、`Permission`、`RolePermission`、`UserRole`、`UserPermission`、`DeveloperProfile`、`EmailVerification`、`PasswordReset`、`TwoFactorSecret`、`UserAgreement`、`App`、`AppTranslation`、`AppCountry`、`AppReview`、`AppAgreement`、`AppQuota`、`UsageRecord`、`AppComplaint`、`AppAppeal`、`AppRelease`、`AppReleaseCountry`、`ReleaseSource`、`Asset`、`LauncherRelease`、`TelemetryError`、`PerformanceReport`、`AuditLog`（§20 约束唯一键齐全）。
- [x] 权限与审计：权限解析（角色包 + 直授/直拒 + 过期）、`PermissionGuard`、`AuthGuard`、`AuditService`（只追加）、2FA 恢复码；业务写审计待逐接口接入。
- [x] 账号：邮箱+密码+验证码、refresh 轮换与重用检测（全会话撤销）、2FA 启用/关闭；找回密码、设备列表/撤销、注销软删除未实现。
- [x] 应用治理：开发者申请、审核提交/决定状态机、开发者协议 + 应用级协议签署与发布前校验、配额（版本/存储）超限拒绝；投诉/申诉状态机与用户协议版本化同意未实现。
- [x] 安全：限流（120/min）、请求体 10 MB 上限、internal 源 HMAC 签名 URL（短 TTL）；CORS 白名单、zip 解压上限、路径穿越防护未实现。
- [x] 隐私：遥测同意记录、按用户删除/导出、保留期清理方法（默认 90 天）；日志脱敏与第三方 7 天策略未接入。
- [ ] 洋葱圈收尾：`RequestContextInterceptor`、`ResponseInterceptor`、错误 schema 集中登记、`I18nErrorService`（§16）。
- [x] Market API：列表（country/locale/query/category/page + locale 回退）、详情、`releases/latest`、`download`（地区校验 + `sources[]`）已实现；签名 URL 尚未接入。
- [x] 发布链路：`POST /v1/apps/:appId/releases` → `202 { taskId }` → 异步校验（sha256 格式、逐文件指纹、状态 ready/failed）、`GET /v1/tasks/:taskId`；当前用进程内任务表，BullMQ 队列待接 Redis。
- [x] Auth API：`register/verify-email/login/refresh/logout/me/2fa/setup|confirm|disable` 已实现并通过真实 Postgres 端到端验证；`forgot/reset` 与 `sessions` 设备列表未实现。accessToken 短期，refreshToken 只存哈希。
- [x] 遥测 API：`errors|events|performance` 三个端点已实现并返回 `202`；当前同步批量入库，异步队列待接。
- [x] 存储抽象：`StorageAdapter` + 本地磁盘实现（`UILO_DATA_DIR`）；S3 适配器待接。
- [ ] Testcontainers 自动化集成测试：已用临时 Postgres 16 容器完成等价的端到端手工回归（协议未签 403、审核 200、配额、签名下载、2FA、重置密码、隐私删除/导出）；自动化用例待补。
- [ ] `docs/uilo-rules/api/hub-api.md` 的 `/docs`、`/openapi.json` 真实部署验证（Swagger UI、Zod DTO 全量映射）。
- 验收：`pnpm --filter @uilo/hub-server test` 全绿；Testcontainers 覆盖以上场景；OpenAPI 快照一致。
- 先读：`架构与仓库.md`、`身份与权限.md`、`应用与账号生命周期.md`、`安全基线.md`、`数据与隐私.md`、`测试框架.md`。

## M3 Rust 壳与 CLI 打包

目标：能从命令行产出一个"双击即可唤起 Launcher"的独立子应用安装包。

- [x] Rust 壳骨架：clap + serde 读取 BootstrapMeta，按 `--launcher` → meta → 平台默认路径解析，缺失退出码 3，非法 meta 退出码 2；`cargo test` 3 项通过。reqwest 下载安装与 windows-rs/objc2 原生进度窗未实现。
- [ ] 简易原生进度窗（Windows / macOS 双实现）。
- [x] `@uilo/cli-create`：生成 Vue3 + Vite 脚手架、`app.json`（`supportedModes: [isolated]`）、resources 约定与命令；vue-i18n 模板未接入。
- [x] `@uilo/cli-build`：`resources.manifest.json`、ustar + gzip 整包、逐文件 sha256、Ed25519 清单签名；asar 合成与 Windows/macOS 原生安装包未实现。
- [x] `@uilo/cli-validate`：shared 直接拒绝、semver/appId/sha256 校验、资源存在与哈希核对、asar 校验。
- [x] `@uilo/cli-publish`：调用 `POST /v1/apps/:appId/releases` 上传清单与资源包，轮询 `/v1/tasks/:taskId` 到 READY/FAILED。
- [ ] 自签证书生成流水线（`generateSigningKey` 已提供 Ed25519 密钥对生成；证书分发与信任链未实现）。
- 验收：`cargo test` + `assert_cmd` 壳行为测试；CLI 出包 → 壳双击 → Launcher 唤起成功（手动真机 + 报告）。
- 先读：`架构与仓库.md`、`发布与更新.md`、`安全与签名.md`。

## M4 Hub API 客户端

目标：前端（Admin/Launcher）不再手写请求，统一从 openapi.json 生成。

- [x] `packages/hub/server/src/export-openapi.ts` 导出脚本（跳过 Prisma 连接、不 listen），输出 `openapi.json`。
- [x] `scripts/generate-api-client.mjs` + `@uilo/shared/src/api-client.ts`：嵌套路径对象 + HTTP 方法叶子、超时、Bearer、`ApiClientError`、路径参数（`:id` 与 `{id}`）。
- [x] 生成物落地 `@uilo/shared/src/generated/api-routes.ts`（31 条路由），`pnpm check:api` 校验漂移。
- [x] lookup 测试覆盖 URL/query/token/错误/超时/204 与参数路径，17 项通过。
- [x] `AGENTS.md` 矩阵中"Hub API / OpenAPI 客户端"行的验收命令转为 `pnpm generate:api`、`pnpm check:api`。
- 验收：生成测试绿；`pnpm generate:api` 后无 diff；Launcher/Admin 接入调用样例至少 1 处真机调用成功。
- 先读：`docs/uilo-rules/api/hub-api.md`（本阶段直接按方案实施）、`代码规范.md`。

## M5 Hub Admin 最小闭环

目标：后台能维护应用、版本、翻译、国家，并能看见发布任务状态。

- [x] 应用列表/详情：列表、详情、语言 tab（zh-CN/en-US）切换与缺失翻译提示；国家多选与推荐语言编辑未实现（详情只读）。
- [x] 版本发布页：表单直连 `POST /v1/apps/:appId/releases`、国家字段、任务状态轮询与 StatusBadge；文件上传与重试未实现。
- [x] 报错大盘基础表：`GET /v1/telemetry/errors` + Admin `/errors` 页面（M8 已交付）。
- [x] i18n（zh-CN/en-US key 一一对应）、`@uilo/kit-core` 样式接入、`@uilo/shared` ApiClient 接入；UI 组件库复用待 M9。
- [ ] Admin 权限/2FA/审计、审核队列、协议版本、配额调整、投诉/申诉处理（登录已支持 2FA 输入；管理功能未实现）。
- 验收：`pnpm --filter @uilo/hub-admin test` 9 项通过；关键页面截图（`docs/screenshots/admin/01-05`）已产出；真实 Postgres + Hub 后端联调跑通登录 → 列表 → 详情 → 发布，任务状态 READY。
- 先读：`组件规范.md`、`页面拆分规范.md`、`前端样式规范.md`。

## M6 Launcher 最小闭环

目标：用户在应用中心能装一个应用、启动一个应用、卸载一个应用。

- [x] 本地注册表 + 路径推导：`registry.json` 原子读写、注册/注销、`resourcesPath`/`userData`/`cache` 复用 `@uilo/shared`。
- [x] 市场页：列表/搜索、安装/启动/卸载按钮、已安装版本标记（走 `@uilo/shared` ApiClient）；详情页未做独立页面。
- [x] resources 接入：下载 → sha256 校验 → gunzip + ustar 解包（路径穿越防护）→ 注册表 → isolated 启动。
- [x] isolated 启动 + socket bridge：NDJSON over Unix socket，`bridge.hello` 校验 token，`auth.getState`/`update.check`/`telemetry.report`/`log.write` 最小方法集。
- [x] `UILO_BRIDGE_ENDPOINT/TOKEN/APP_CONTEXT` 环境变量注入 + `bridge.hello` 校验。
- [x] Launcher 内卸载（删除目录 + 注册表项）；系统卸载联动未实现。
- [x] 桌面壳：Launcher 全局单实例、子应用按 appId 单实例、深链（`uilo://app?appId=` / `uilo://market`）、安装通知、开机自启（IPC 开关）已实现。
- [ ] 托盘、应用详情页、小弹窗 UI 重构：转 M11。
- [x] i18n（zh-CN/en-US）；地区判定与用户覆盖未实现。
- [x] Playwright E2E：isolated-start、market-visibility、install-uninstall 三个场景（`tests/e2e/launcher.spec.ts`）；本地 Hub stub + 临时 launcher 根 + 独立 Electron userData；连续两次 3/3 通过，报告 `tests/artifacts/<runId>/report/index.html`，截图归档 `docs/screenshots/e2e/launcher/`。
- 验收：`pnpm test:e2e` 上述三场景通过；真机安装包一条龙（出包 → 安装 → 唤起 → 更新检查占位）。
- 先读：`架构与仓库.md`、`前端样式规范.md`、`页面拆分规范.md`、`docs/uilo-rules/testing/测试环境与纪律.md`。

## M7 更新链路与可靠性

目标：是真"用起来不坏"：升级、回滚、断点续传、自愈全靠自动化。

- [x] 补丁算法已定稿（§26 主流对齐）：主选 RPAT2（文件级 + 文件内 CDC），blockmap 用于 `launcher-full`/兜底；决策与 v1 格式规格见 `docs/uilo-rules/release/发布与更新.md`。
- [x] RPAT2 生成/合成核心：`@uilo/shared/patch`（asar 头解析、gear CDC、copy/insert 编码、基准/结果 sha256 与分段校验、90% 无收益回落）；8 项单测含真实 Electron asar、256 KiB 大文件小改动、增删文件与篡改场景。
- [x] `update.check` 判定（版本更高、asarSha 变化、minLauncher 门槛）与源优先级选择；Hub 侧按 `fromSha` 生成/保留旧 asar 待发布链路接入。
- [x] release/manifest 签名对齐 electron-builder v27 形态：`signatures[]` + `keyId` + 信任列表 + trusted-comment release 绑定；CLI 产出 JSON 信封并支持多签名轮换，6 项验签测试（不承诺 EBUM1 字节兼容）。
- [x] staging → 原子落位 → `resources.prev` 保留与回滚（测试覆盖）。
- [x] 下载超时、Range 续传、`.part` 清理、sha256 校验（本地 HTTP 服务测试通过）。
- [x] 待应用与自愈：`update.pending.json` + `resources.new`，启动与启动应用前 `applyPendingOnStart` 兜底，失败累计 2 次后停止并保留现场，成功写 `update-applied.json`（独立更新器归 Launcher 自身更新项，§14.5）。
- [x] 失败上报：更新失败/重试耗尽时带 appId、attempts 上下文入 tracker 队列，失败落盘 `pending-reports` 并在下次启动补发（Launcher 无截图现场，记录应用上下文）。
- [x] Launcher 自身更新评估：结论采用 electron-builder + electron-updater（generic provider、v27 签名），以 `autoDownload=false` + 用户确认重启规避静默替换；接入随 M10 首个真实安装包。
- [x] `发布前必测.md` 场景逐项接入 `test:release:gate`：update-full、update-patch、update-rollback、isolated-start（10/10 通过）。
- 验收：`pnpm test:release:gate` 上述四项变强制且通过；断网保留断点、超时中止、篡改包清理三类故障注入通过（本地 HTTP 服务注入，下载器测试）。
- 先读：`发布与更新.md`、`安全与签名.md`、`docs/uilo-rules/testing/测试环境与纪律.md`。

## M8 登录与遥测

目标：账号链路与观测闭环。

- [x] Launcher 登录窗（应用内 modal）：登录、按需刷新、登出、`auth.changed` 广播到渲染端与运行中子应用 bridge；E2E `auth` 场景覆盖。
- [x] safeStorage 落盘 refreshToken（不可用时不落盘）；bridge `auth.getState/getAccessToken/logout` 完整实现。
- [ ] accessToken audience 绑 appId（需 Hub 签发 app 级 token，当前复用用户 token）。
- [x] `@uilo/tracker`：本地队列、按类型批量发送、连接/鉴权失败落盘 `pending-reports`（20 文件上限、下次启动补发）、单条 12 MB 先丢截图再截断日志；7 项单测。
- [x] Hub `telemetry.ingest` 批量入库 + `GET /v1/telemetry/errors`（`telemetry:read`）+ Admin 报错大盘（筛选/分页/空态，2 项视图测试）。
- [x] 遥测同意：首次启动应用内弹窗、本地持久化、同意后启用 tracker 并调用 Hub `consent`；E2E `consent` 场景。
- [x] 保留策略：内部/匿名 90 天、第三方按 `AppQuota.telemetryDays`（默认 7 天），`purgeExpiredByPolicy` + `POST /v1/telemetry/purge`（由运维定时调用）。
- [x] 启动耗时上报（Launcher → `POST /v1/telemetry/performance`）+ Hub `performance/summary` 聚合 + Admin 性能看板。
- [ ] 内存与下载耗时指标。
- [x] Playwright E2E `auth` 场景：登录 → 账号状态 → safeStorage 密文校验 → 退出；截图归档 `docs/screenshots/e2e/launcher/auth/`。
- 验收：E2E auth 通过；Admin 报错大盘见真实错误。
- 先读：`安全与签名.md`、`组件规范.md`。

## M9 组件库与文档站

目标：`@uilo/kit` 即 base-vue，40 个基础组件各为独立 Git 仓 + 独立 npm 包；只保留父级聚合文档站。方案见 `architecture.md` §27。

**已完成（待按新结构迁移）**

- [x] 18 个基础组件的实现与测试：Button/Input/Textarea/Select/Checkbox/Switch/FormField/Card/Alert/Badge/Spinner/Empty/Table/Tabs/Pagination/Dialog/Drawer/Tooltip；每个已有 TSDoc、meta、i18n、中英文示例与测试。
- [x] 非组件通用包：`use-id`、`use-controllable-state`。
- [x] VitePress 文档生成器：扫描 TSDoc + meta + 示例，产出中英双语页面、sidebar、总览与 README；中文唯一源，示例按 `.vue` / `.en-US.vue` 分语言。
- [x] Dark/system/brand token 与 OKLCH 基础 token 已写入 `tokens.css`。

**P0 结构收口**

- [x] 删除 `core/icons/utils/business` 四个三级包：tokens 迁入 `packages/commons/tokens`（`@uilo/kit-tokens`），其余三个空壳解除 submodule（远端仓保留）。
- [x] 分类目录：`packages/kit/packages/{basic,form,feedback,layout,navigation,overlay,data,hooks,commons}`；组件按 `meta.category` 归位。
- [x] 命名统一：`@uilo/base-*` → `@uilo/kit-*`，`Base*` → `U*`，文件改 `U*.vue`；meta、示例、文档、测试同步。
- [x] 清理分类目录 `node_modules` 残留；workspace 改为 `packages/*/*`。
- [x] 父站生成器改为扫描分类目录并按 category 分组；删除组件内独立 VitePress 站。
- [x] 构建配置上移 CLI：`@uilo/cli-config` 提供 `defineComponentConfig`，组件 `vite.config.ts` 只导入一行。
- [x] 全局前端配置：`@uilo/kit-config` 提供 `UiloConfigProvider`、`useUiloConfig`、`useUiloLocale`，默认语言 `zh-CN`、默认尺寸 `md`；有 size 的组件接入全局默认值。
- [x] 浮层复用：`@uilo/kit-overlay` 提供 `useAnchorStyle` 与 `useDismiss`，popover/dropdown 共用。

**P1–P4 拆仓与补齐**

- [ ] P1 拆仓验证：40 个组件已全部拆为独立 Git 仓 + submodule，`AGENTS.md` 与规则 submodule 已落；`pnpm-lock.yaml`、脱离 workspace 的独立安装与发布待内部包发布后补验。
- [x] P2 存量拆仓：其余组件全部拆仓并推送，当前共 40 个 `kit-*` 独立仓（与 P1 范围合并完成）。
- [x] P3 新增 22 个组件，补齐到 40 个（清单见 `architecture.md` §27.6）：icon-button、link、radio、radio-group、slider、label、toast、progress、skeleton、error-state、stack、grid、divider、toolbar、breadcrumb、menu、sidebar、popover、dropdown、data-grid、list、tree。
- [ ] 响应式能力：容器查询、断点白名单、320–1440 视口与容器宽度用例，无横向溢出。
- [ ] 设计语言落地：语义 token 补全、Stylelint 禁止项、`UButton` 样板与密度迁移。
- [ ] Launcher/Admin 全量切到 `@uilo/kit`：转 M12。

- 当前验证：40 个组件全部构建通过；43 个测试文件 / 97 项通过；`docs:gen` 无翻译缺失；`docs:build` 通过；`@uilo/kit` typecheck/build 通过。
- 验收：40 个组件仓 CI 全绿；父站 `docs:gen` 两次无 diff、`docs:build` 通过；组件文档 + 关键截图入库；独立组件仓可 `pnpm ci` 并发布；响应式与 token 检查通过。
- 先读：`组件规范.md`、`前端样式规范.md`、`页面拆分规范.md`、`组件文档与示例.md`。

## M10 发布门禁与首次真包

目标：一切可发布，可回滚。依赖 M11（UI 与安全基线）、M12（组件发布与应用接入）与 M13（多语言与客户端标识）。

- [ ] `scripts/release-gate.mjs` 从占位_refs 变强制：Launcher 安装、resources 更新、补丁、回滚、isolated 启动、登录、地区/语言、Hub 发布全量通过。
- [ ] Docker Compose 上最新 Hub → Admin → Postgres → Redis → Nginx，本地部署验收。
- [ ] 本地可观测性：结构化日志、指标、告警（5xx/队列/磁盘/证书）、SLO Dashboard。
- [ ] 备份恢复演练：Postgres 日备 + 恢复记录；密钥离线备份。
- [ ] 密钥：本地生成 Ed25519、加密保存、构建签名；CI Secret 注入接口预留。
- [ ] 产物托管源：`internal` / `github` / `gitee` / `custom`，默认推荐 GitHub/Gitee Release；发布时校验 HEAD/sha256/签名，客户端按优先级回退；Hub 不代理外部下载。
- [ ] 站内发布保留为兜底；月下载流量只统计 `internal` 源，外部源定期探测与告警。
- [ ] 首个 `v0.1.0` tag 发布：Launcher 安装包 + 端到端子应用资源包；"构建可复现"双跑 md5 一致。
- [ ] 回滚演练一次：从 produced 产物回退。
- 验收：`pnpm test:release:gate` 全绿；tag 与产物一一对应；演示可复现。
- 先读：`发布与更新.md`、`发布前必测.md`、`安全与签名.md`。

## M11 Launcher UI 与运行时体验

目标：Launcher 首先是 Electron 运行时入口，UI 是轻量启动器；应用管理与市场降权、可隐藏。

**窗口与托盘**

- [ ] 主窗口 560×420，无边框、可拖动、置顶；失焦隐藏，但二级页、确认框、下载中不隐藏。
- [ ] 托盘常驻：左键切换显示；右键菜单「显示启动器 / 设置 / 检查更新 / 退出」；不做全局快捷键。
- [ ] 关闭 = 隐藏到托盘；退出只从托盘或设置页触发。

**首页（已安装应用）**

- [ ] 4 列格子、图标 56、最近启动优先；iconUrl 安装时缓存到应用目录，缺失或加载失败用名称首字母色块。
- [ ] 单击启动；右键「启动 / 详情 / 打开目录」；搜索只过滤已安装。
- [ ] 有更新时显示小圆点与底部一行「N 个更新 · 全部更新」，不弹窗打扰。

**应用市场（二级页）**

- [ ] 右上角入口打开；顶部搜索 + 分类筛选；每页 20，滚动到底加载。
- [ ] 列表显示安装状态，可直接安装；点击列表项进入详情；安装后留在市场并标记已安装。
- [ ] `--hide-market` 或 `UILO_LAUNCHER_HIDE_MARKET=1` 隐藏入口；隐藏后保留已安装详情与后台更新。

**应用详情（独立窗口）**

- [ ] 按 appId 单例；展示图标、名称、版本、简介、标签、截图、大小、来源与运营字段（评分/评论/版本历史依赖 Hub 接口，见悬而未决）。
- [ ] 已安装显示启动、更新（有更新时）、卸载；未安装显示安装。
- [ ] 更新/卸载成功后同步主窗口与市场列表。

**更新**

- [ ] 底部队列；并发默认 2、可配置（1–3）；支持单个更新与全部更新。
- [ ] 进度、失败重试、断点续传与回滚沿用 M7 能力。
- [ ] 检查频率：启动时 + 每 6 小时 + 设置页手动。

**设置**

- [ ] 语言与主题跟随系统（语言无匹配回退 zh-CN）；开机自启。
- [ ] 启动器更新策略 auto/notify/manual；子应用自动检查开关。
- [ ] 遥测开关、清空队列、隐私政策；版本、检查更新、日志目录、数据目录、配置目录。

**账号**

- [ ] 登录（邮箱 + 密码 + TOTP）、注册（邮箱 + 密码 + 验证码）、找回密码（邮箱 + 验证码 + 新密码）、退出。
- [ ] 验证码通过后自动登录；开发环境 devCode 显示在表单；不强制登录。

**启动器自身更新**

- [ ] GitHub Release + 内置公钥验签；macOS / Windows 首批；下载、校验、外部进程替换、重启、失败回滚。
- [ ] 设置页与托盘菜单共用同一条检查与安装链路。

**安全基线**

- [ ] CSP、`will-navigate` / `setWindowOpenHandler` 拦截、权限拒绝、IPC Zod 校验。

**验收**

- [ ] 主进程单测 + 渲染组件测试 + E2E（启动、安装、更新、登录、设置、隐藏市场）。
- [ ] 入口/过程/结果截图与 HTML 报告；`pnpm --filter @uilo/launcher test`、`test:e2e`、`test:rules` 通过。
- 先读：`前端样式规范.md`、`页面拆分规范.md`、`测试环境与纪律.md`、`安全基线.md`。

## M12 组件发布与应用接入

目标：内部包可发布，40 个组件仓可独立安装，launcher/admin 真正使用 kit。

- [x] Verdaccio：启动、权限、备份、健康检查写入运维专题；CI 用 secret 注入。
- [x] `uilo-publish`：按 tokens → config/overlay/hooks → 组件 → kit 顺序发布，发布后更新父仓指针；支持同版本覆盖内容指纹。
- [x] 40 个组件仓补 `pnpm-lock.yaml`，脱离 workspace 安装并连续两次 `pnpm run ci` 通过；cli/i18n/lint-config/test-utils 已补 lockfile 并通过独立安装。
- [ ] launcher/admin 接 kit：按需引入组件样式，替换 BaseDialog / LoginDialog / ConsentDialog / StatusBadge。
- [ ] API 客户端类型从 OpenAPI 生成，删除 launcher/admin 手写 `as unknown as` 断言。
- [ ] 组件 a11y 自动检查（axe）与响应式/token 收口（从 M9 移入）。
- 验收：空目录 clone 组件仓可安装、构建、测试；应用无重复对话框/表单实现；`pnpm check:api` 通过。
- 先读：`架构与仓库.md`、`发布与更新.md`、`组件文档与示例.md`、`测试框架.md`。

---

## M13 多语言与客户端标识

目标：运行时多语言统一到 `@uilo/i18n`，对象访问 + ICU + 类型生成；请求带 UA 与客户端类型；服务端按 locale 返回文案。

- [x] 创建 `packages/platform/i18n` 独立仓（`UiloOrg/i18n`）、规则 submodule、CI 与 README/AGENTS；根 CI matrix 加入该包。
- [x] 核心：语言包注册、fallback、ICU 格式化缓存、远程语言包加载。
- [x] Vue：`createVueI18n` 响应式 Proxy、函数叶子、`setLocale`。
- [x] CLI：`uilo-i18n generate/check`，生成 `messages.d.ts`（中文 JSDoc）与目标语言骨架；CI 阻断缺 key。
- [x] launcher 迁移试点：删除 `vue-i18n`，语言包改 JSON，模板改对象访问；launcher `package.json` 版本通过 `app.getVersion()` 注入。
- [x] hub-admin 迁移。
- [x] Hub Server：独立语言包、错误 message 按 locale 生成，保持 `{ code, message, requestId }`。
- [x] 客户端标识：`@uilo/shared` 提供 `buildUserAgent` / `clientHeaders`；launcher、子应用、web、cli、server 接入；web 只带 `X-Uilo-Client-Type`，不生成 UA。
- [x] 服务端解析 UA / `X-Uilo-Client-Type`，写入请求上下文、日志与版本偏斜。
- [x] 文档：更新国际化、hub-api、版本兼容与发布前必测。
- 验收：`uilo-i18n check`、`pnpm typecheck`、语言切换截图、服务端 locale 用例、请求头断言。
- 先读：`国际化.md`、`hub-api.md`、`版本与兼容.md`、`测试环境与纪律.md`。

## 悬而未决（进入对应阶段前先决策）

| 决策                                                       | 所属阶段 | 产出                                                          |
| ---------------------------------------------------------- | -------- | ------------------------------------------------------------- |
| 自签证书生成与分发                                         | M3       | `docs/uilo-rules/release/发布与更新.md` 扩展章节              |
| macOS 正式证书与公证的采购与流程                           | M10      | `docs/uilo-rules/security/安全与签名.md` 更新                 |
| 邮件服务凭据（SMTP/API key）                               | M2       | 由项目负责人提供，配置到本地 `packages/hub/server/.env.local` |
| 本地 CI 与服务器就绪时间                                   | M1/M10   | 本地脚本先行；Actions/部署后接                                |
| 子仓升级策略（submodule --remote）                         | M1       | `架构与仓库.md` 补充                                          |
| electron-updater 是否直接承载 launcher-full（评估）        | M7       | `docs/uilo-rules/release/发布与更新.md`                       |
| RPAT2 旧 asar 保留与按需生成策略                           | M7       | 最近 N 个活跃构建 + LRU；无基准回落 asar/full                 |
| GitHub/Gitee Release 凭据与应用仓库绑定                    | M10      | 发布者授权后存服务端密钥，不入库                              |
| custom 源域名白名单与所有权验证流程                        | M10      | `发布与更新.md` 补充                                          |
| test-utils 对外发布方式（npm / 公开仓库）                  | 待确认   | 确认后调整仓库可见性与发布流水线                              |
| electron-updater 的 GitHub provider 与内置公钥验签接入方式 | M11/M7   | 复用 generic provider 形态；确认公钥内置位置与轮换流程        |
| Launcher 详情页运营字段（评分/评论/版本历史）后端支持      | M11/M2   | 决定补 Hub 模型与公开接口，或首批只展示已有字段               |
| 托盘与安装包图标资源                                       | M11/M10  | 设计提供 png / ico / icns，随安装包构建接入                   |
| 更新并发上限的配置范围                                     | M11      | 默认 2，允许 1–3                                              |
| IPC Zod 校验与 preload 类型共享方式                        | M11      | schema 放 main，类型从 schema 推导                            |
| 订阅/支付与自动扩容                                        | 远期     | `应用与账号生命周期.md` 扩展                                  |
| RTL 与多语言增量生成工具链                                 | 远期     | `国际化.md` 扩展                                              |

已定稿（2026-11 主流对齐复核，见 `architecture.md` §26）：补丁算法 RPAT2 主选 + blockmap 兜底；release/manifest Ed25519 签名 + 信任列表 + trusted-comment release 绑定；monorepo pnpm + Turborepo。权限模型、安全基线、隐私保留、账号/审核/协议/配额、版本兼容、桌面壳、国际化见对应专题。

Launcher UI 已定稿（2026-11-08，详见 M11）：560×420 小弹窗、失焦隐藏、托盘常驻且无全局快捷键；首页为已安装应用格子；应用市场是右上角二级页且可通过 `--hide-market` / `UILO_LAUNCHER_HIDE_MARKET` 隐藏；详情为独立窗口；更新用底部队列、并发默认 2 可配置；设置全量；账号含登录/注册/找回密码；启动器自身更新采用 GitHub Release + 内置公钥验签，覆盖 macOS/Windows 并支持完整替换与回滚。
