# Uilo Stack 一期执行计划

> 依据：`docs/architecture.md`（§4–§22 里程碑与已定稿项）与 `docs/agents/*` 各专题
> 更新：2026-11-05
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
  M7 --> M10[M10 发布门禁与首个真包]
  M8 --> M10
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

贯穿纪律（每阶段都要遵守）：改动面 → 先读 → 必须跑矩阵见根 `AGENTS.md`；测试/实例隔离见 `测试环境与纪律.md`；UI 改动必须产出入参对比与关键元素截图；双语言 key 一致性校验随 M1 建立，此后每次文案改动都跑；每个子仓保持可完整运行并通过规范测试（要求见 `docs/agents/测试框架.md` 的"子仓完整运行与测试要求"）。

---

## M0 基线（已完成）

- [x] 20 个 UiloOrg 仓库创建、推送，根仓 10 个二级 + ui/cli 9 个三级 submodule 关联。
- [x] 规则体系：`AGENTS.md` + `docs/agents/*` + `rules-check.mjs`，`pnpm test:rules` 通过。
- [x] 统一 lint：`@uilo/lint-config` + 各子仓 ESLint/lint-staged，样式按需 Stylelint。
- [x] 各仓库 lint 18/18、typecheck 31/31、test 36/36。
- [x] hub-server 骨架：Fastify、洋葱圈错误模型、Zod 校验、health/market 控制器、Swagger `/openapi.json`。
- [x] 项目元信息统一 `package.json`（AGENTS 红线 + `代码规范.md`）。
- [x] 文档体系补齐（README 死链、submodule 章节、lint 现状）。

## M1 仓库与规则收尾

目标：把"骨架"变"基线"，后续代码全部在某条受控流水线上。

- [ ] 网络恢复后推送 pending 文档提交（根仓 `ahead=1`）。
- [ ] 根仓 GitHub Actions：`lint`、`typecheck`、`test`、`test:rules`、`format:check`（子仓按 paths 过滤跑对应任务）。
- [ ] ui/cli 三级子仓同样接入 Actions（独立触发）。
- [ ] `@uilo/shared` 补齐：`SUPPORTED_LOCALES`、`DEFAULT_LOCALE`、`normalizeLocale()`、country code 校验、错误码常量表（§10.2、§11.3）。
- [ ] 双语言 key 一致性校验脚本（`scripts/i18n-keys-check.mjs`），接入 `test:rules` 同级 CI。
- [ ] Changesets 首次 version/publish 流水线验证（私有包全部跳过发布，只验证流程）。
- [ ] 五类子仓可运行样板：应用（launcher/hub-admin）、后端（hub-server）、库（shared/sdk…）、CLI（cli-*）、壳（Rust）各一个，`dev/build` 入口 + 冒烟测试真实通过。
- [ ] 消除测试双轨：子仓配置自身 `vitest.config.ts` / Jest 配置，保证 `pnpm --filter <pkg> test` 能真实执行该仓测试（当前根 `test:unit` 与子仓执行存在双轨，`cli-*` 等仓 0 断言被 `--passWithNoTests` 掩盖）；根 `test:unit` 改为聚合转发或删除。
- [ ] 各子仓 README 补齐：用途、运行命令、环境变量、测试命令。
- [ ] `scripts/repo-check.mjs`：校验每仓 `dev|build`/`typecheck`/`lint`/`test` 命令齐全、README 存在；只做编排与静态校验，不复制子仓测试逻辑；接入 CI。
- 验收：CI 绿；`pnpm lint/typecheck/test/test:rules` 全通过；`pnpm changeset version` 干演练成功；`repo-check` 全仓通过，无 0 断言子仓。
- 先读：`架构与仓库.md`、`代码规范.md`、`测试框架.md`。

## M2 Hub 后端最小闭环

目标：Hub 能承载元数据、发布、下载分发三件事，可被 Admin/Launcher 调用。

- [ ] Prisma schema：`User`、`Session`、`App`、`AppTranslation`、`AppCountry`、`AppRelease`、`AppReleaseCountry`、`Asset`、`LauncherRelease`、`TelemetryError`、`AuditLog`（§20 约束唯一键齐全）。
- [ ] 洋葱圈收尾：`RequestContextInterceptor`、`ResponseInterceptor`、错误 schema 集中登记、`I18nErrorService`（§16）。
- [ ] Market API：`GET /v1/market/apps`（country/locale/query/category/page）、详情、`releases/latest`、`GET /v1/apps/:appId/releases/:version/download`（302 签名 URL）、地区可见性与 release 覆盖判定（§11.3）。
- [ ] 发布链路：`POST /v1/apps/:appId/releases` → `202 { taskId }` → `release.validate` BullMQ 校验（签名、解压、逐文件 hash、写存储、状态 ready/failed）；`GET /v1/tasks/:taskId`。
- [ ] Auth API：`login/refresh/logout/me`；accessToken 短期且 audience 绑 appId；refreshToken 服务端仅在 Session 表（§13 原则）。
- [ ] 遥测 API：`POST /v1/telemetry/errors|events` → `202` → `telemetry.ingest` 批量入库（§17）。
- [ ] 存储抽象：本地磁盘 + S3 兼容接口（§4.2）。
- [ ] Testcontainers 集成测试：market 可见性、发布状态机、签名 URL、auth。
- [ ] `docs/agents/hub-api.md` 的 `/docs`、`/openapi.json` 真实部署验证（Swagger UI、Zod DTO 全量映射）。
- 验收：`pnpm --filter @uilo/hub-server test` 全绿；Testcontainers 场景覆盖以上 API；OpenAPI 快照生成一致。
- 先读：`架构与仓库.md`、`安全与签名.md`、`测试框架.md`。

## M3 Rust 壳与 CLI 打包

目标：能从命令行产出一个"双击即可唤起 Launcher"的独立子应用安装包。

- [ ] Rust 壳模板工程（clap、serde、reqwest、windows-rs、objc2）：读取 BootstrapMeta → 检测 Launcher → 唤起/下载安装（§5.3）。
- [ ] 简易原生进度窗（Windows / macOS 双实现）。
- [ ] `@uilo/cli-create`：子应用脚手架（Vue3 + vue-i18n 模板、壳位配置、resources 目录约定）。
- [ ] `@uilo/cli-build`：asar 合成、`resources.manifest.json`、resources 整包产物、Windows/macOS 原生打包、Ed25519 内容签名。
- [ ] `@uilo/cli-validate`：版本约束（`supportedModes` 含 shared 直接报错）、manifest 与 asar 校验、资源核对。
- [ ] `@uilo/cli-publish`：按 Hub 发布 API 上传 signed release（依赖 M2）。
- [ ] 自签证书生成流水线（后续细化项 2，随本阶段出决策文档）。
- 验收：`cargo test` + `assert_cmd` 壳行为测试；CLI 出包 → 壳双击 → Launcher 唤起成功（手动真机 + 报告）。
- 先读：`架构与仓库.md`、`发布与更新.md`、`安全与签名.md`。

## M4 Hub API 客户端

目标：前端（Admin/Launcher）不再手写请求，统一从 openapi.json 生成。

- [ ] `packages/hub/server/src/export-openapi.ts` 导出脚本（Nest 不 listen）。
- [ ] `scripts/generate-api-client.mjs` + `api-client-runtime.ts`：嵌套路径对象 + HTTP 方法叶子、超时、Bearer、`ApiClientError`。
- [ ] 生成物落地 `@uilo/shared`（generated 目录），`git diff --exit-code` 防漂移进 CI。
- [ ] lookup 测试覆盖 URL/query/token/错误/超时/204。
- [ ] `AGENTS.md` 矩阵中"Hub API / OpenAPI 客户端"行的验收命令转为强制。
- 验收：生成测试绿；`pnpm generate:api` 后无 diff；Launcher/Admin 接入调用样例至少 1 处真机调用成功。
- 先读：`docs/agents/hub-api.md`（本阶段直接按方案实施）、`代码规范.md`。

## M5 Hub Admin 最小闭环

目标：后台能维护应用、版本、翻译、国家，并能看见发布任务状态。

- [ ] 应用列表/详情：多语言 tab 维护（缺语言提示）、国家多选（默认全球）、推荐语言。
- [ ] 版本发布页：上传 release（直连 M2 发布 API）、可下载国家多选（默认继承应用级）、任务状态/重试。
- [ ] 报错大盘基础表（依赖 M8 ingest 就绪数据时可延后）。
- [ ] `@uilo/ui` 组件交付并接入（Core/基础组件优先）。i18n、账号语言偏好（`User.locale` 优先 + 本地缓存）。
- [ ] 管理接口鉴权（BFF/角色权限随 M2 补齐）。
- 验收：`pnpm --filter @uilo/hub-admin test`、关键页面截图（入口 → 过程 → 结果）；前后端联调跑通一次完整发布流程。
- 先读：`组件规范.md`、`页面拆分规范.md`、`前端样式规范.md`。

## M6 Launcher 最小闭环

目标：用户在应用中心能装一个应用、启动一个应用、卸载一个应用。

- [ ] 本地注册表 + 路径推导（复用 `@uilo/shared`）：registry.json 读写、`resourcesPath`/`userData`/`cache`（§7）。
- [ ] 市场页：列表/搜索/详情，带 `country`、`locale`（走 M4 客户端）。
- [ ] resources 接入（full 包）：下载 → sha256 + 验签 → 解压 → 注册表 → isolated 启动。
- [ ] isolated 启动 + socket bridge（M2 就绪前先用内存桩实现最小方法集）：`auth.getState`、`update.check`、`telemetry.report`、`log.write` 白名单即上（§12.4）。
- [ ] `UILO_BRIDGE_ENDPOINT/TOKEN/APP_CONTEXT` 环境变量注入 + `bridge.hello` 校验。
- [ ] 卸载：Launcher 内卸载 + 系统卸载联动（`HKCU/快捷方式/卸载项`）。
- [ ] i18n + 地区判定与用户覆盖（§10.5、§11.2）。
- [ ] Playwright E2E：isolated-start、market-visibility、install-uninstall 三个场景（`tests/e2e`）。
- 验收：`pnpm test:e2e` 上述三场景通过；真机安装包一条龙（出包 → 安装 → 唤起 → 更新检查占位）。
- 先读：`架构与仓库.md`、`前端样式规范.md`、`页面拆分规范.md`、`测试环境与纪律.md`。

## M7 更新链路与可靠性

目标：是真"用起来不坏"：升级、回滚、断点续传、自愈全靠自动化。

- [ ] 补丁算法已定稿（§26 主流对齐）：主选 blockmap 块差分（Range + 4 KiB SHA-256 清单），备选 bsdiff；实现前补决策记录到 `docs/agents/发布与更新.md`。
- [ ] `update.check` 返回结构、`asarSha` 上报、blockmap/asar 回落策略（§14.1–14.2）。
- [ ] release/manifest 签名对齐 electron-builder v27 形态：`signatures[]` + `keyId` + 信任列表 + trusted-comment release 绑定（`安全与签名.md`）。
- [ ] 合成 → staging 校验 → 原子落位 → `resources.prev` 回滚（§14.3）。
- [ ] 下载超时/暂停/Range 续传/`.part` 清理（§14.4）。
- [ ] 待应用与自愈：`.new`/`.pending`、独立更新器、自愈 2 次上限（§14.5）。
- [ ] 失败上报：落盘 → 异步补现场 → 队列补发（§14.6，依赖 tracker）。
- [ ] Launcher 自身更新：优先评估 electron-builder + electron-updater（v27 signed manifest + generic provider）能否直接承载 launcher-full；自研仅当冲突时实施（§14.7）。
- [ ] `发布前必测.md` 场景逐项接入 `test:release:gate`：update-full、update-patch、update-rollback、isolated-start。
- 验收：`pnpm test:release:gate` 上述四项变强制且通过；断网/断点/篡改包三类故障注入的 E2E 通过。
- 先读：`发布与更新.md`、`安全与签名.md`、`测试环境与纪律.md`。

## M8 登录与遥测

目标：账号链路与观测闭环。

- [ ] Launcher 登录窗（host-modal 唯一模式）：登录、刷新、登出、`auth.changed` 广播。
- [ ] safeStorage 落盘 refreshToken；bridge `auth.getState/getAccessToken/logout` 完整实现（audience 绑 appId）。
- [ ] `@uilo/tracker`：本地队列、重试、Connection 失败识别、`pending-reports` 兜底。
- [ ] Hub `telemetry.ingest` 批量入库 + Admin 报错大盘。
- [ ] Playwright E2E `auth` 场景。
- 验收：E2E auth 通过；Admin 报错大盘见真实错误。
- 先读：`安全与签名.md`、`组件规范.md`。

## M9 组件库与文档站

目标：所有高层 UI 复用同一套组件与主题。

- [ ] `@uilo/ui-core` 补齐表单/表格/弹窗/反馈类组件（对照现有页面需求）。
- [ ] `ui-business` 提炼第二复用场景组件（安装卡片、发布状态卡、错误卡片等）。
- [ ] Histoire + VitePress 文档站（组件状态矩阵 a11y）。
- [ ] Dark/system/brand token 覆盖样例页。
- [ ] 响应式能力：布局组件容器查询、断点白名单（Stylelint）、窄屏行为矩阵；Histoire 覆盖 320/480/640/768 容器与 320–1440 视口，断言无横向溢出。
- [ ] 设计语言落地：OKLCH token、语义补全（`state-*-bg/fg`、`border-input`、`bg-accent`）、`UButton` 样板、密度（控件 28/32/36、行 36/40）、禁止渐变/玻璃/多强调色。
- 验收：组件文档 + 截图入库；Launcher/Admin 全部使用 `@uilo/ui`，无重复实现（`grep` 审计为 0）；响应式视口/容器用例通过；风格 token 与禁止项通过 `pnpm lint:style`。
- 先读：`组件规范.md`、`前端样式规范.md`、`页面拆分规范.md`。

## M10 发布门禁与首次真包

目标：一切可发布，可回滚。

- [ ] `scripts/release-gate.mjs` 从占位_refs 变强制：Launcher 安装、resources 更新、补丁、回滚、isolated 启动、登录、地区/语言、Hub 发布全量通过。
- [ ] Docker Compose 上最新 Hub → Admin → Postgres → Redis → Nginx，真机部署验收。
- [ ] 首个 `v0.1.0` tag 发布：Launcher 安装包 + 端到端子应用资源包；"构建可复现"双跑 md5 一致。
- [ ] 回滚演练一次：从 produced 产物回退。
- 验收：`pnpm test:release:gate` 全绿；tag 与产物一一对应；演示可复现。
- 先读：`发布与更新.md`、`发布前必测.md`、`安全与签名.md`。

---

## 悬而未决（进入对应阶段前先决策）

| 决策                                                | 所属阶段 | 产出                                 |
| --------------------------------------------------- | -------- | ------------------------------------ |
| 自签证书生成与分发                                  | M3       | `docs/agents/发布与更新.md` 扩展章节 |
| macOS 正式证书与公证的采购与流程                    | M10      | `docs/agents/安全与签名.md` 更新     |
| 遥测保留粒度（全局 vs 应用级）                      | M8       | `架构与仓库.md` 补充                 |
| 子仓升级策略（submodule --remote）                  | M1       | `架构与仓库.md` 补充                 |
| electron-updater 是否直接承载 launcher-full（评估） | M7       | `docs/agents/发布与更新.md`          |

已定稿（2026-11 主流对齐复核，见 `architecture.md` §26）：补丁算法 blockmap 主选 + bsdiff 备选；release/manifest Ed25519 签名 + 信任列表 + trusted-comment release 绑定；monorepo pnpm + Turborepo。
