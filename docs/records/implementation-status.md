---
name: record-implementation-status
description: 记录：查看架构与文档体系实现进度、缺口和当前事实时使用（非规则，执行前核实）。
metadata:
  relatedRules: 'engineering/architecture'
---

# 架构实现进度与方案变更（2026-11-27；2026-12-30 规则挂载更新）

> 2026-12-30：规则挂载已改为原生 `.gitmodules` + 私有/定制 `update = none` + 通用 `uilo-subrepo` 权限同步；规则软链与 `rules:link` 方案已废止。本文旧表格中涉及规则软链/submodule 双模式的描述以 `docs/reference/architecture/overview.md` §29 与 `docs/records/subrepo-manager-execution-plan.md` 为准。

> 适用：确认架构基线、评估实现进度、同步架构文档时先读。
> 关键结论：基础与 Hub/Launcher 主链路已完成；未完成集中在管理后台闭环、Launcher UI/安全基线、真包发布与 Electron 45 升级。规则系统、kit 定位、多语言与更新算法均发生过方案变更。
> 验证：`docs/records/execution-plan.md` 的 M 状态 + 代码目录 + `git log`；本文件只记录可核对的事实。

## 1. 当前基线

| 项       | 现状                                                                                                    | 证据                                          |
| -------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 仓库     | 根 + kit 91 个组件/功能子仓（另 4 个规则 submodule）、cli 11、platform 5、hub 2、runtime 2、规则 9 主题 | `.git`/`.gitmodules` 统计                     |
| 技术栈   | TypeScript 5.x、Node 24、pnpm + Turbo + Changesets                                                      | 各 `package.json`                             |
| Hub      | NestJS 11 + Fastify、Postgres/Prisma、Redis/BullMQ                                                      | `packages/hub/server/package.json`            |
| Launcher | Electron 33.2.1、Vue3、自研更新器、Rust 引导壳                                                          | `packages/runtime/launcher/package.json`      |
| 多语言   | 自研 `@uilo/i18n`（不是 `@uilo/kit-i18n`）                                                              | `packages/platform/i18n/package.json`         |
| 规则     | 规则父仓 + 9 主题子仓；每仓 `AGENTS.project.md` + `AGENTS.local.md` → 生成 `AGENTS.md`（忽略）          | 本仓规则文档与 `packages/cli/packages/config` |

## 2. 已发生的方案变更

| 主题     | 原方案                                                     | 现方案                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 证据                                                                                                                                 |
| -------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 文档体系 | 根 `AGENTS.md` + `docs/agents` + `scripts/rules-check.mjs` | 规则父仓 + 主题子仓；原生 `.gitmodules` submodule 注册，私有/定制条目 `update = none` 由 `uilo-subrepo` 按权限同步（不再使用规则软链）；`uilo-agents-md` 默认 `build`、显式 `check`（`rules`、`agents` 等 facets）；`rules.sources` 以是否声明 `index` 区分规则文档与外置索引非规则文档（不再使用 `kind`），规则源生成 inline 正文与规则按需索引，非规则文档区分共享 `docs/{reference,runbooks,records,archive}` 与本机 `docs/*.local`，通过 `relatedRules` 挂到规则条目下并生成 `docs/.../index.md` 独立按需索引（生成索引自动排除出扫描）；文档 ID 为 glob 通配符段，绝对基准目录每组写一次；默认配置内置共享/本机非规则源与 `limit` / `totalLimit` / `indexLimit` / `purity` 默认值；生成物输出绝对路径并忽略，共享索引入 `.gitignore`，本机目录不入库 | `packages/cli/packages/agents-md`、`packages/cli/packages/config`、`docs/reference`、`docs/runbooks`、`docs/records`、`docs/archive` |
| kit 定位 | 55 个 UI 组件仓                                            | 前端库：69 个子仓，含 commons/hooks/functions；移除 `USidebar`、路由并入 `ULink`、新增 `kit-sub-components`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `55be31b`、`408fda2`、`c628d8f`、`e94f2a1`                                                                                           |
| 组件结构 | 普通 SFC + 分散元数据                                      | 统一 SFC 类型 + `package.json` 元数据；文档默认英文、meta 多来源                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `0ab8a65`、`83496cc`                                                                                                                 |
| 多语言   | `vue-i18n`                                                 | 自研 `@uilo/i18n`（核心 + CLI + 三端接入）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `4d670b9`、`c894502`；`M13`                                                                                                          |
| Hub      | 裸 Fastify                                                 | NestJS 11 + Fastify adapter                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `packages/hub/server/package.json`；`architecture.md` §21                                                                            |
| 更新算法 | blockmap 主选                                              | RPAT2（文件级 + CDC）主选；blockmap 仅 launcher-full/兜底                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `architecture.md` §14/§26；`platform/shared/src/patch`                                                                               |
| Electron | 33.x                                                       | 目标 45.x（未升级，M10/M11 前置）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `architecture.md` §26；`launcher/package.json`                                                                                       |
| 测试     | jsdom 单测                                                 | Vitest Browser Mode（Playwright Chromium），禁止 jsdom                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 规则差异清单；`@vitest/browser` 2.1.9                                                                                                |
| 规则校验 | `scripts/rules-check.mjs`                                  | CLI 命令 `check --only rules`（子仓可复用）                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `fbc27ef` 之前的实现提交                                                                                                             |
| 规则挂载 | 软链仓不注册 submodule                                     | 所有子仓 submodule 注册；父仓内软链只做空间优化                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `architecture.md` §25.1.1                                                                                                            |

## 3. 实现进度

### 已完成

- M0/M1：基线、CI、lint、Changesets、Rust 壳样板、内部包 Verdaccio 与独立 lockfile。
- Hub 核心：`apps/auth/authz/health/market/releases/storage/tasks/telemetry/prisma`。
- Launcher 主进程：安装、启动、单实例、深链、更新检查/下载/应用、登录会话、遥测、安全策略。
- Rust 引导壳；`@uilo/shared`（patch/locale/错误码/UA）；`@uilo/tracker`。
- 多语言核心：`@uilo/i18n` 注册/fallback/ICU/CLI/三端接入。
- kit：91 个组件/功能子仓（另 4 个规则 submodule）、文档站、独立发布与 lockfile。
- 规则系统：当前方案已落地并接入全部子仓。

### 部分完成

| 模块               | 缺口                                                                     | 证据                                                                     |
| ------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| M2 Hub 最小闭环    | 洋葱圈收尾、Testcontainers、`/docs` 部署验证                             | `execution-plan.md` 当前状态                                             |
| M3 壳与打包        | 原生进度窗、证书生成流水线                                               | 同上                                                                     |
| M5 管理后台        | 权限/审计/审核/协议/配额/投诉管理页                                      | `hub/admin/src/views` 仅 Apps/AppDetail/Release/Errors/Performance/Login |
| 第三方发布         | 审核/协议/配额流程已有模型，管理端闭环未完成                             | `architecture.md` §1                                                     |
| 2FA/协议/投诉/配额 | 2FA 与恢复码已有；协议版本化重新同意、投诉状态机/SLA、配额发布链路未完成 | `architecture.md` §1；`hub/server` 无 complaint 实现                     |
| 遥测               | 同意与内部 90 天已有；第三方 7 天策略未完成                              | `architecture.md` §1                                                     |
| M8 性能            | app 级 token、内存/下载指标未完成                                        | `execution-plan.md`                                                      |
| M9 kit             | 响应式、token 收口、应用接入未完成                                       | `execution-plan.md`                                                      |
| M12 应用接入       | launcher 已接 6 个 kit 组件；OpenAPI 类型生成、a11y 未完成               | `launcher/package.json`                                                  |
| M13 多语言         | 远程语言包与发布验证待 M10                                               | `execution-plan.md`                                                      |

### 未开始 / 未实现

- M10：真实安装包、签名证书、产物托管、发布门禁；当前无 `.dmg/.exe` 产物。
- M11：Launcher UI（托盘、市场、设置、详情、安装队列）与安全基线（CSP、导航拦截、IPC 校验）；渲染端目前只有 `App.vue` + 两个弹窗。
- 备份/可观测性（Compose、日志/指标/告警、恢复演练）。
- `@uilo/bridge` 客户端：`createBridgeClient` 明确抛 `not implemented`（`platform/bridge/src/index.ts`）。
- `shared` 进程模式：字段保留，运行时与 CLI 拒绝。
- Electron 45 升级与 `electron-updater` 自身更新接入（随 M10）。

## 4. 文档偏差（需后续修正）

- `architecture.md` §1 的 kit 数量与 §3.4 已同步为 91 个组件/功能子仓（另 4 个规则 submodule）；§27 改为“数量以 `.gitmodules` 为准”。
- `architecture.md` §25.2 未写 Vitest Browser Mode / 禁止 jsdom。
- `execution-plan.md` 当前状态停在 2026-11-08，未反映规则产物化、kit 规模与 i18n 命名。
- 历史记录 `execution-plan.md`、`reference/*` 保留原文，不按当前实现改写。
- 已修正（2026-12-14）：§3.4/§3.5/§25.1/§28.3 的规则主题数与文档站描述已按 9 主题、`uilo-press` 五站更新；新增 `docs/reference/architecture/docs-site-matrix.md` 与 `docs/archive/plans/rules-publication-plan.md`。

## 5. 建议顺序

1. M5 管理后台闭环（权限/审核/协议/配额/投诉）——第三方发布成立的前提。
2. M11 Launcher UI + 安全基线——真包与可用性的前提。
3. M10 真包、签名、托管与发布门禁。
4. Electron 45 升级验证；`electron-updater` 自身更新接入。
5. 按本文件第 4 节修正架构文档数字与命名。
