# Uilo Stack — 项目规则

> 分级：项目公共规则（`docs/agents`）为项目内跨项目通用基线；`docs/agents.custom` 写项目差异；本文件只放 Stack 常驻必读（差异/架构/红线/门禁）；全局 `~/.config/kilo` 仅保留个人偏好与本机约定；细则按规则索引按需读取。

## 一、与全局的差异清单（Stack 特有 · 必读）

1. **语言**：全仓 TypeScript 5.x，源码不写 JS；工具脚本可用 `.mjs`。
2. **校验**：HTTP、IPC、环境变量、manifest 边界统一用 Zod。
3. **更新**：asar 增量补丁 + resources 整包；发布后锁定；同版本覆盖重发用内容指纹判定。
4. **测试**：Vitest Browser Mode（Playwright Chromium，headless；禁止 jsdom）、`packages/hub/server` 用 Jest、E2E 用 Playwright。
5. **安装**：per-user（Windows `%LOCALAPPDATA%\Programs`、macOS `~/Applications`）。
6. **仓库**：三级子仓；规则源唯一在 `docs/agents`，项目定制/私有在 `docs/agents.custom`，本机规则在 `docs/agents.local`；项目独立规则仅在 `docs/agents.project` 写本仓差异；层级与格式细则按公共规则索引读取。
7. **进程**：一期只支持 isolated；shared 字段保留但运行时与 CLI 均拒绝。
8. **凭据**：环境文件就近放服务目录（提交版仅非敏感默认值）；敏感值用 macOS Keychain（`uilo-*`）或编排层注入；GitHub 操作现取 `TOK=$(security find-generic-password -s uilo-github-mcp -w)`，禁止回显/落文件。细则见 `docs/agents/security/credentials.md`。

## 二、架构原则（Stack 特有 · 必读）

- **运行时只装一份**：Launcher 是唯一携带 Electron 运行时的程序；子应用不打包运行时。
- **子应用 = 原生壳 + resources**：壳只检测/安装 Launcher 并唤起，不解析、不加载业务资源。
- **会话唯一源在 Launcher**：`refreshToken` 只存 Launcher（`safeStorage`），不下发子应用。
- **平台能力走白名单**：Electron 能力经 Launcher 封装，Hub 与 bridge 按 `appId` + `scope` 限制，不暴露内部模块。
- **发布可回滚**：产物签名、内容指纹、发布锁定、回滚路径必须同时具备。
- **内部包可独立安装**：新增能力必须下沉到叶子子仓，父仓只编排；独立安装与验收细则按 `docs/agents/engineering/architecture.md`。
- **父仓只统合**：父仓只做聚合导出、组件文档站与命令编排；测试、文档源、CI 与配置留在子仓；站点页面/报告等生成物不入库；README 由生成器生成并提交入库（含根与各包），禁止手改生成物。
- **前端 kit 体系**：`@uilo/kit` 只做聚合导出与组件文档站；每子库 = 独立 Git 仓 + npm 包 + submodule，一库一仓一包。
- **规则挂载**：细则按 `docs/agents/core/document-maintenance.md` 与 `docs/agents/engineering/architecture.md`；纯 gitlink 更新直接推送 `main` 并校验仅含 `160000` 变更，不走 PR。
- **地区与语言独立**：国家控制市场可见性与版本范围；推荐语言只作默认，不限制用户切换。

## 三、红线（Stack 与通用结论 · 必读）

- 运行时不启动第二份 Electron；Launcher 全局单实例，子应用按 `appId` 单实例、默认单窗口。
- `refreshToken` 不得下发子应用、不得写日志、不得返回渲染端。
- 一期不得启用 shared：`supportedModes` 可保留，运行时与 CLI 必须拒绝。
- 发布后不得直接改产物：先下架再改，改完重新发布并重新生成补丁；未加 `--full` 的发布不得混入整包。
- 更新判定必须含内容指纹；同版本覆盖重发只推 asar/patch。
- 产物默认发布到 GitHub/Gitee Release，站内为兜底；Hub 不代理外部下载，站内流量只统计 `internal` 源。
- 外部源必须 HTTPS + 域名校验 + sha256/签名校验，禁止私网/回环/任意跳转；下载不得悬挂（超时、暂停/继续、断点续传可用）。
- 角色 = 权限包，默认拒绝；管理/发布/配额/协议操作必须写审计；管理员、reviewer、operator 强制 2FA。
- 注册/首次启动必须同意当前版本服务条款与隐私政策；重大变更要求重新同意；投诉/申诉留审计，安全/违法投诉 24 小时内响应。
- 遥测首次启动征得同意；内部默认 90 天、第三方默认 7 天，可配置；不得采集 IP/文件内容。
- 私钥/密钥不入库、不进明文 CI；制品与清单都验签。
- 响应式布局与断点按 `docs/reference/architecture/responsive-adaptation.md`；禁止触屏把 `--uilo-unit` 改 rem 做整体布局缩放。
- 第三方应用受配额限制（应用/版本/存储/下载/遥测保留），超限必须阻止发布。

## 四、提交前门禁（提交时必读）

1. 首选 `pnpm ci:local`（串行执行，步骤以 `scripts/local-ci.mjs` 为准）；至少 `pnpm lint` 与 `pnpm typecheck` 通过。
2. 改动包对应测试通过；发布/更新跑 `pnpm test:release:gate`；规则跑 `pnpm test:rules`；文档/包元数据改动跑 `pnpm test:docs`；kit 聚合入口与组件目录一致由 `pnpm --filter @uilo/kit check:components` 校验（根与 kit 的 pre-commit 已自动执行）。
3. UI/E2E 改动附关键截图（入口 → 过程 → 结果）与 HTML 报告，高亮与视口按 `docs/agents/testing/discipline.md`。
4. 提交身份固定：`user.name = "UiloAgent DsV4.1"`，邮箱 `35365908+Binote@users.noreply.github.com`；提交前核对工作区，只暂存预期文件，不重写已推送历史。
