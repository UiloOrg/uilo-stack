> 生成物：由 `uilo-agents-md build` 按 `uilo.config.*` 的 `rules` 配置生成，勿手改；修改规则文档或配置后重新运行 `uilo-agents-md build` 重建。

# 必读门禁（强制，先于一切操作）

开始任何工作前必须按顺序执行，违反视为任务未完成：

1. 先输出必读清单（`core/document-system`），再开始任何操作。
2. 用读取工具逐个读取下列文件全文（不是摘要、不是目录、不是“系统提示里已有”）：
   - `/Users/chujunyang/Code/personal/uilo-stack/docs/agents/core/document-system.md` — 启动必读全文。
   - `/Users/chujunyang/Code/personal/uilo-stack/docs/agents.custom/core/document-system.md` — 启动必读全文。
3. 上下文压缩、会话恢复或发现遗漏时，必须重新读取。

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
- **规则挂载**：细则按 `docs/agents/core/document-maintenance.md` 与 `docs/agents/engineering/architecture.md`；所有变更（含 gitlink 指针更新）统一走 PR，不直接推送 `main`；仅 `OrganizationAdmin` 紧急绕过且必须留痕审计，自动化不得使用 admin 绕过。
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

1. 首选 `pnpm run ci`（根仓唯一检查入口，串行执行，步骤以 `scripts/local-ci.mjs` 为准）；至少 `pnpm lint` 与 `pnpm typecheck` 通过。
2. 改动包对应测试通过；发布/更新跑 `pnpm test:release:gate`；规则跑 `pnpm test:rules`；文档/包元数据改动跑 `pnpm test:docs`；kit 聚合入口与组件目录一致由 kit 自身 CI/pre-push 校验。
3. UI/E2E 改动附关键截图（入口 → 过程 → 结果）与 HTML 报告，高亮与视口按 `docs/agents/testing/discipline.md`。
4. 提交身份固定：`user.name = "UiloAgent DsV4.1"`，邮箱 `35365908+Binote@users.noreply.github.com`；提交前核对工作区，只暂存预期文件，不重写已推送历史。

# 知识沉淀

> 文档 `core-knowledge-capture` — 在任务完成、用户纠错、发现新约束、踩坑经验、可复用流程或架构决策时使用：按文档维护规则归类并沉淀到合适文档。

- 触发：任务收尾、用户纠错、重复问题、新约束、踩坑、可复用流程、架构/发布/测试决策、历史记录补漏。
- 分类、分层与落库的完整依据见 `core/document-maintenance`（知识分类与落库）；触发知识沉淀时先读取该规则，再按生命周期判断类型（规则/参考/手册/记录/归档；经验默认落一个主文档，反复发生或被指出后升级为规则与自动检查）和层级（公共/custom/private/project/local）。
- 先收集事实与证据（问题、复现、影响范围、是否重复、验证结果）；先查重并优先改写已有文档，能合并就不新增；能用测试/脚本约束的优先写测试；含敏感信息或本机专属内容不得写公共规则。
- 落位遵守高内聚低耦合、单一主归属、非规则文档通过 `relatedRules` 关联规则、规则不复制手册/记录正文；生成索引由构建生成，不手写；迁移用 `git mv` 保留历史。
- 多步任务把沉淀检查列入待办；范围外发现先报告并纳入方案确认后再写；结束输出 `知识沉淀：无` 或 `知识沉淀：已写入 <路径>（说明）`；更新后运行规则构建/校验。

# 任务执行

> 文档 `core-task-execution` — 执行多步任务时使用：持续完成全部要求，直到完成或明确阻塞。

- 改动请求、多步任务、重大方案或破坏性操作前先输出完整方案并等待确认；已确认方案内持续执行，不重复确认；范围外问题先报告并纳入方案确认后再做。
- 用户提出疑问、质疑或插话时先回应问题，再继续原任务与待办，不因打断停止或搁置既定工作；需求变更打断时先确认新需求，立即补入或调整待办清单并继续执行。
- 多步任务先建立待办清单，随进度更新并逐项核销；不得以阶段性汇报代替完成，不得遗漏原有待办。
- 持续执行到全部要求完成或遇到明确阻塞；阻塞时先完成可独立部分，再报告剩余项、阻塞原因与所需输入。
- 清理本机磁盘或用户文件前先给建议并征得确认；改动、回滚、清理前核对 Git 工作区与并行会话归属，不确定先问，不自行删除。
- 结束前逐项核对原始需求与验证结果；未完成或未验证的事项不得声称完成。

# 本机规则

> 定位：只放本机环境相关的操作方案（路径、应用、临时命令），换开发者按自己的环境执行。
> 不入库：本文件已加入 `.git/info/exclude`；生成 `AGENTS.md` 时固定合并。可复现的项目规则写 `AGENTS.project.md` 或 `docs/agents/`。

## 本机 Docker / OrbStack

- Docker 只在登录 shell 的 PATH 中：`zsh -l -c 'which docker'`。工具默认 shell 无 docker，直接判断会误报“docker 不可用”。
- Docker context 为 OrbStack；daemon 未运行时 `docker info` 报 `~/.orbstack/run/docker.sock` 不存在，不代表镜像或 compose 有问题。

## 检查顺序

1. `pgrep -fl OrbStack` 确认应用进程。
2. `zsh -l -c 'docker info --format "{{.ServerVersion}}"'` 确认 daemon 就绪。
3. `lsof -nP -iTCP:4873 -sTCP:LISTEN` 与 `zsh -l -c 'docker ps'`：确认监听是否来自 `uilo-registry`，不要按端口盲杀。
4. `zsh -l -c 'cd "$(git rev-parse --show-toplevel)" && pnpm registry:status'` 作为结论。

## 启动顺序

> 探活失败即主动启动：`lsof` 无监听或 `pnpm registry:status` 报不可用时，直接执行本节流程并轮询到就绪；禁止只报“registry 未启动”后干等或把启动留给用户。就绪后可重复执行 `pnpm registry:up`（健康检查通过才返回）。

1. OrbStack 未运行：`open -a OrbStack`，轮询 `zsh -l -c 'docker info'` 直到成功（≤120s），不要固定 `sleep`。
2. registry：`pnpm registry:up`（脚本内部健康检查通过才返回）。
3. 验证：`curl -fsS http://127.0.0.1:4873/-/ping` 返回 200；`curl -fsS http://127.0.0.1:4873/@uilo%2Fkit-button` 返回版本列表。
4. 容器为 `restart: unless-stopped`：OrbStack 启动后会自动拉起既有容器，先查状态，已 healthy 不重复 up。

## 失败处理

- `open -a OrbStack` 后 socket 未出现：继续轮询初始化，不重复 open、不切换到 Docker Desktop。
- 端口被占：用 `lsof` 与 `docker ps` 对照端口映射，只处理本项目的 `uilo-registry` 容器。
- Docker 不可用且无法启动 GUI：临时降级 `npx verdaccio@5 --config <临时配置>`，storage 指向 `infra/registry/data`、listen `127.0.0.1:4873`；用完关闭并记录。

## 本机服务

| 服务      | 端口 | 启动                               | 探活                               |
| --------- | ---- | ---------------------------------- | ---------------------------------- |
| Verdaccio | 4873 | `pnpm registry:up`                 | `pnpm registry:status`             |
| 文档站    | 6069 | `pnpm --filter @uilo/kit docs:dev` | `curl -fsS http://localhost:6069/` |

## 本地 Verdaccio 发布账号（仅本机，不提交）

- 地址：`http://localhost:4873`；账号：`uilo-dev`；密码从 `~/.npmrc` 或 Keychain 读取，不写入规则。
- 用途：仅本机内部包发布与 lockfile 生成，不得用于其他系统。
- 登录/验证：`npm adduser --registry http://localhost:4873`（账号同上，密码按上一行方式读取）或 `npm whoami --registry http://localhost:4873`。
- `~/.npmrc` 现有 localhost token 属于 `uilo-agent`；该账号密码不可恢复，但 token 仍有效，删除前先确认。

## 按需索引

按各条目 description 判断是否与当前任务相关；命中后读取基准目录下对应文件全文，未命中不必通读。

规则绑定（强制）：

- 「项目定制」↔「公共规则」：同名 ID 必须成对读取；命中其中任一条时必须同时读取该 ID 在两组下的全部条目（无论位于必读门禁还是按需索引），缺少任一视为未执行该规则。

### 公共规则

> 基准目录：`/Users/chujunyang/Code/personal/uilo-stack/docs/agents`

- `api-hub` — 在改 Hub API、OpenAPI 客户端或生成器时使用。 — `api/hub-api`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-hub-api-current` — `docs/reference/hub-api-current.md`
- `core-document-maintenance` — 在新增/修改/归档规则或文档、归类沉淀知识、维护文档仓与挂载或多语言发布时使用。 — `core/document-maintenance`
  - ↳ 归档：`docs/archive/index.md`（相关 2 项）
  - ↳ 非规则文档：`archive-rules-publication-plan` — `docs/archive/plans/rules-publication-plan.md`
  - ↳ 非规则文档：`archive-rules-cli-research` — `docs/archive/research/rules-cli-design-research.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 4 项）
  - ↳ 非规则文档：`record-agents-md-rules-execution` — `docs/records/agents-md-rules-system-execution-plan.md`
  - ↳ 非规则文档：`record-global-rules-absorption-execution` — `docs/records/global-rules-absorption-execution-plan.md`
  - ↳ 非规则文档：`record-open-source-publication-plan` — `docs/records/publication/open-source-publication-plan.md`
  - ↳ 非规则文档：`record-subrepo-manager-execution-plan` — `docs/records/subrepo-manager-execution-plan.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 2 项）
  - ↳ 非规则文档：`architecture-agents-md-rules-redesign` — `docs/reference/architecture/agents-md-rules-system-redesign.md`
  - ↳ 非规则文档：`architecture-global-rules-absorption` — `docs/reference/architecture/global-rules-absorption-and-knowledge-capture.md`
- `desktop-shell` — 在改 Launcher 窗口、单实例、深链或托盘时使用。 — `desktop/shell`
- `engineering-architecture` — 在改包结构、子仓边界、Launcher/子应用运行时边界、安装与更新链路、新增依赖/脚本/构建/发布/文档生成能力、调整规则挂载方式，或新增规则/修改功能后同步文档时使用。 — `engineering/architecture`
  - ↳ 项目记录：`docs/records/index.md`（相关 5 项）
  - ↳ 非规则文档：`record-ci-pr-release-migration` — `docs/records/ci-pr-release-migration.md`
  - ↳ 非规则文档：`record-execution-plan` — `docs/records/execution-plan.md`
  - ↳ 非规则文档：`record-implementation-status` — `docs/records/implementation-status.md`
  - ↳ 非规则文档：`record-mobile-touch-adaptation` — `docs/records/mobile-touch-adaptation.md`
  - ↳ 非规则文档：`record-subrepo-manager-execution-plan` — `docs/records/subrepo-manager-execution-plan.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 3 项）
  - ↳ 非规则文档：`architecture-kit-migration` — `docs/reference/architecture/kit-migration.md`
  - ↳ 非规则文档：`architecture-overview` — `docs/reference/architecture/overview.md`
  - ↳ 非规则文档：`architecture-responsive-adaptation` — `docs/reference/architecture/responsive-adaptation.md`
- `engineering-cli-script-execution` — 执行命令与脚本、管理后台服务、清理进程或编写 Windows 脚本时使用。 — `engineering/cli-script-execution`
- `engineering-code-comments` — 编写或评审代码注释、判断注释是否必要与风格时使用。 — `engineering/code-comments`
- `engineering-code-style` — 在写代码、配置 lint 或提交前检查时使用。 — `engineering/code-style`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-frontend-standards` — `docs/reference/frontend-standards.md`
- `engineering-config-system` — 在新增或修改工程配置 / docs 配置、配置复用与后处理（composeConfig/customize）、ESLint、Stylelint、Prettier、tsconfig、Vite、Vitest、lint-staged、规则配置，或调整配置包结构时使用。 — `engineering/config-system`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`architecture-docs-site-matrix` — `docs/reference/architecture/docs-site-matrix.md`
- `engineering-function-split` — 在拆分函数/组件或评审实现结构时使用。 — `engineering/function-split`
- `engineering-review-evidence` — 做代码审查、缺陷定级（P0/P1）、修复结论与验证报告时使用。 — `engineering/review-evidence`
- `engineering-user-facing-copy-log` — 编写用户可见 UI 文案、接口 message、CLI 输出、运行日志与错误上报时使用。 — `engineering/user-facing-copy-log`
- `engineering-version-control-rollback` — 初始化或整理 Git 仓库、提交/分支/回滚、版本 tag 与密钥产物入库判断时使用。 — `engineering/version-control-rollback`
- `engineering-versioning` — 在改 API 版本、弃用或兼容策略时使用。 — `engineering/versioning`
- `frontend-component` — 在新增或修改组件 API 与行为时使用。 — `frontend/component`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-component-audits` — `docs/reference/component-audits.md`
- `frontend-component-docs` — 在改组件文档、示例或多语言时使用。 — `frontend/component-docs`
  - ↳ 归档：`docs/archive/index.md`（相关 1 项）
  - ↳ 非规则文档：`archive-kit-docs-theme-review` — `docs/archive/reviews/kit-docs-theme-extraction-review.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`architecture-docs-site-matrix` — `docs/reference/architecture/docs-site-matrix.md`
- `frontend-i18n` — 在改文案、i18n key 或语言包，或修改功能/规则后同步国际化支持时使用。 — `frontend/i18n`
- `frontend-mobile-touch` — 在实现或评审移动端/触屏交互、响应式布局、浮层与数据展示组件时使用。 — `frontend/mobile-touch`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-mobile-touch-adaptation` — `docs/records/mobile-touch-adaptation.md`
- `frontend-page-split` — 在新增页面或拆分页面组件时使用。 — `frontend/page-split`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-wanwu-conventions` — `docs/reference/wanwu-conventions.md`
- `frontend-result-state` — 在设计空态、错误或加载等结果状态时使用。 — `frontend/result-state`
- `frontend-skeleton` — 在做骨架屏或改生成 CLI 时使用。 — `frontend/skeleton`
- `frontend-style` — 在写前端样式、组件或 UI 状态时使用。 — `frontend/style`
  - ↳ 项目参考：`docs/reference/index.md`（相关 3 项）
  - ↳ 非规则文档：`architecture-responsive-adaptation` — `docs/reference/architecture/responsive-adaptation.md`
  - ↳ 非规则文档：`reference-design-systems` — `docs/reference/design-systems.md`
  - ↳ 非规则文档：`design-brand-identity` — `docs/reference/design/brand-identity.md`
- `frontend-subcomponent-passthrough` — 在设计复合组件与内部插槽透传时使用。 — `frontend/subcomponent-passthrough`
- `frontend-z-index` — 在新增浮层、弹窗或调整层级时使用。 — `frontend/z-index`
- `identity-app-lifecycle` — 在改注册登录、审核、协议或投诉时使用。 — `identity/app-lifecycle`
- `identity-permissions` — 在改角色、权限、审计或 2FA 时使用。 — `identity/permissions`
- `release-ops` — 在改部署、CI、监控、备份、流量预算、容器、nginx/反向代理或排查 502 时使用。 — `release/ops`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-ci-pr-release-migration` — `docs/records/ci-pr-release-migration.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-ci-pr-release` — `docs/runbooks/ci-pr-release.md`
- `release-publish` — 在改发布、更新、补丁、回滚或清单时使用。 — `release/publish`
  - ↳ 归档：`docs/archive/index.md`（相关 1 项）
  - ↳ 非规则文档：`archive-rules-publication-plan` — `docs/archive/plans/rules-publication-plan.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 2 项）
  - ↳ 非规则文档：`record-open-source-publication-plan` — `docs/records/publication/open-source-publication-plan.md`
  - ↳ 非规则文档：`record-npm-web-operation-incidents` — `docs/records/release/npm-web-operation-incidents.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 2 项）
  - ↳ 非规则文档：`reference-iphone-rush` — `docs/reference/iphone-rush.md`
  - ↳ 非规则文档：`reference-npm-publishing` — `docs/reference/release/npm-publishing.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-npm-trusted-publisher` — `docs/runbooks/release/npm-trusted-publisher.md`
- `security-baseline` — 在改 Electron 安全、preload 或子应用能力时使用。 — `security/baseline`
- `security-credentials` — 在改凭据、环境变量注入、密钥存储，或记录/读取账号密码与个人隐私信息时使用。 — `security/credentials`
  - ↳ 本地记录：`docs/records.local/index.md`（相关 1 项）
  - ↳ 非规则文档：`local-credentials-registry` — `docs/records.local/credentials-registry.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-npm-web-operation-incidents` — `docs/records/release/npm-web-operation-incidents.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-npm-publishing` — `docs/reference/release/npm-publishing.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 2 项）
  - ↳ 非规则文档：`runbook-npm-trusted-publisher` — `docs/runbooks/release/npm-trusted-publisher.md`
  - ↳ 非规则文档：`runbook-human-verification` — `docs/runbooks/security/human-verification.md`
- `security-privacy` — 在改遥测、保留期、删除/导出，或处理账号隐私与个人身份信息时使用。 — `security/privacy`
- `security-signing` — 在改签名、token、信任列表或验签时使用。 — `security/signing`
- `testing-browser-automation` — 使用无头/有头浏览器自动化、CDP 操作现有浏览器、处理点击等待与加载态时使用。 — `testing/browser-automation`
- `testing-coverage` — 在调整覆盖率指标或采集方式时使用。 — `testing/coverage`
- `testing-discipline` — 在运行测试、E2E 或处理测试现场时使用。 — `testing/discipline`
- `testing-framework` — 在新增测试、选框架或配置测试环境时使用。 — `testing/framework`
- `testing-pre-release` — 在发布前或改发布门禁场景时使用。 — `testing/pre-release`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-test-readiness` — `docs/records/test-readiness.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-release-gate` — `docs/runbooks/release-gate.md`
- `workspace-batch-subagents` — 同一任务要改 / 查 / 校验 / 生成 / 提交 ≥2 个子仓、组件、包或文件组时先读（含串行与提交推送）：先判依赖与共享写入资源，可并发则用子代理并发，否则串行；测试与共享文件仍串行。 — `workspace/batch-subagents`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-execution-plan` — `docs/records/execution-plan.md`

### 项目定制

> 基准目录：`/Users/chujunyang/Code/personal/uilo-stack/docs/agents.custom`

- `api-hub-custom` — 项目差异：在改 Hub API、OpenAPI 客户端或生成器时使用。 — `api/hub-api`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-hub-api-current` — `docs/reference/hub-api-current.md`
- `core-document-maintenance-custom` — 项目差异：在新增/修改/归档规则或文档、归类沉淀知识、维护文档仓与挂载或多语言发布时使用。 — `core/document-maintenance`
  - ↳ 归档：`docs/archive/index.md`（相关 2 项）
  - ↳ 非规则文档：`archive-rules-publication-plan` — `docs/archive/plans/rules-publication-plan.md`
  - ↳ 非规则文档：`archive-rules-cli-research` — `docs/archive/research/rules-cli-design-research.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 4 项）
  - ↳ 非规则文档：`record-agents-md-rules-execution` — `docs/records/agents-md-rules-system-execution-plan.md`
  - ↳ 非规则文档：`record-global-rules-absorption-execution` — `docs/records/global-rules-absorption-execution-plan.md`
  - ↳ 非规则文档：`record-open-source-publication-plan` — `docs/records/publication/open-source-publication-plan.md`
  - ↳ 非规则文档：`record-subrepo-manager-execution-plan` — `docs/records/subrepo-manager-execution-plan.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 2 项）
  - ↳ 非规则文档：`architecture-agents-md-rules-redesign` — `docs/reference/architecture/agents-md-rules-system-redesign.md`
  - ↳ 非规则文档：`architecture-global-rules-absorption` — `docs/reference/architecture/global-rules-absorption-and-knowledge-capture.md`
- `desktop-shell-custom` — 项目差异：在改 Launcher 窗口、单实例、深链或托盘时使用。 — `desktop/shell`
- `engineering-architecture-custom` — 项目差异：在改包结构、子仓边界、Launcher/子应用运行时边界、安装与更新链路、新增依赖/脚本/构建/发布/文档生成能力、调整规则挂载方式，或新增规则/修改功能后同步文档时使用。 — `engineering/architecture`
  - ↳ 项目记录：`docs/records/index.md`（相关 5 项）
  - ↳ 非规则文档：`record-ci-pr-release-migration` — `docs/records/ci-pr-release-migration.md`
  - ↳ 非规则文档：`record-execution-plan` — `docs/records/execution-plan.md`
  - ↳ 非规则文档：`record-implementation-status` — `docs/records/implementation-status.md`
  - ↳ 非规则文档：`record-mobile-touch-adaptation` — `docs/records/mobile-touch-adaptation.md`
  - ↳ 非规则文档：`record-subrepo-manager-execution-plan` — `docs/records/subrepo-manager-execution-plan.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 3 项）
  - ↳ 非规则文档：`architecture-kit-migration` — `docs/reference/architecture/kit-migration.md`
  - ↳ 非规则文档：`architecture-overview` — `docs/reference/architecture/overview.md`
  - ↳ 非规则文档：`architecture-responsive-adaptation` — `docs/reference/architecture/responsive-adaptation.md`
- `engineering-code-style-custom` — 项目差异：在写代码、配置 lint 或提交前检查时使用。 — `engineering/code-style`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-frontend-standards` — `docs/reference/frontend-standards.md`
- `engineering-config-system-custom` — 项目差异：在新增或修改工程配置 / docs 配置、配置复用与后处理（composeConfig/customize）、ESLint、Stylelint、Prettier、tsconfig、Vite、Vitest、lint-staged、规则配置，或调整配置包结构时使用。 — `engineering/config-system`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`architecture-docs-site-matrix` — `docs/reference/architecture/docs-site-matrix.md`
- `engineering-versioning-custom` — 项目差异：在改 API 版本、弃用或兼容策略时使用。 — `engineering/versioning`
- `frontend-component-custom` — 项目差异：在新增或修改组件 API 与行为时使用。 — `frontend/component`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-component-audits` — `docs/reference/component-audits.md`
- `frontend-component-docs-custom` — 项目差异：在改组件文档、示例或多语言时使用。 — `frontend/component-docs`
  - ↳ 归档：`docs/archive/index.md`（相关 1 项）
  - ↳ 非规则文档：`archive-kit-docs-theme-review` — `docs/archive/reviews/kit-docs-theme-extraction-review.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`architecture-docs-site-matrix` — `docs/reference/architecture/docs-site-matrix.md`
- `frontend-i18n-custom` — 项目差异：在改文案、i18n key 或语言包，或修改功能/规则后同步国际化支持时使用。 — `frontend/i18n`
- `frontend-mobile-touch-custom` — 项目差异：在实现或评审移动端/触屏交互、响应式布局、浮层与数据展示组件时使用。 — `frontend/mobile-touch`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-mobile-touch-adaptation` — `docs/records/mobile-touch-adaptation.md`
- `frontend-page-split-custom` — 项目差异：在新增页面或拆分页面组件时使用。 — `frontend/page-split`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-wanwu-conventions` — `docs/reference/wanwu-conventions.md`
- `frontend-result-state-custom` — 项目差异：在设计空态、错误或加载等结果状态时使用。 — `frontend/result-state`
- `frontend-skeleton-custom` — 项目差异：在做骨架屏或改生成 CLI 时使用。 — `frontend/skeleton`
- `frontend-style-custom` — 项目差异：在写前端样式、组件或 UI 状态时使用。 — `frontend/style`
  - ↳ 项目参考：`docs/reference/index.md`（相关 3 项）
  - ↳ 非规则文档：`architecture-responsive-adaptation` — `docs/reference/architecture/responsive-adaptation.md`
  - ↳ 非规则文档：`reference-design-systems` — `docs/reference/design-systems.md`
  - ↳ 非规则文档：`design-brand-identity` — `docs/reference/design/brand-identity.md`
- `frontend-subcomponent-passthrough-custom` — 项目差异：在设计复合组件与内部插槽透传时使用。 — `frontend/subcomponent-passthrough`
- `frontend-z-index-custom` — 项目差异：在新增浮层、弹窗或调整层级时使用。 — `frontend/z-index`
- `identity-app-lifecycle-custom` — 项目差异：在改注册登录、审核、协议或投诉时使用。 — `identity/app-lifecycle`
- `identity-permissions-custom` — 项目差异：在改角色、权限、审计或 2FA 时使用。 — `identity/permissions`
- `release-ops-custom` — 项目差异：在改部署、CI、监控、备份、流量预算、容器、nginx/反向代理或排查 502 时使用。 — `release/ops`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-ci-pr-release-migration` — `docs/records/ci-pr-release-migration.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-ci-pr-release` — `docs/runbooks/ci-pr-release.md`
- `release-publish-custom` — 项目差异：在改发布、更新、补丁、回滚或清单时使用。 — `release/publish`
  - ↳ 归档：`docs/archive/index.md`（相关 1 项）
  - ↳ 非规则文档：`archive-rules-publication-plan` — `docs/archive/plans/rules-publication-plan.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 2 项）
  - ↳ 非规则文档：`record-open-source-publication-plan` — `docs/records/publication/open-source-publication-plan.md`
  - ↳ 非规则文档：`record-npm-web-operation-incidents` — `docs/records/release/npm-web-operation-incidents.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 2 项）
  - ↳ 非规则文档：`reference-iphone-rush` — `docs/reference/iphone-rush.md`
  - ↳ 非规则文档：`reference-npm-publishing` — `docs/reference/release/npm-publishing.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-npm-trusted-publisher` — `docs/runbooks/release/npm-trusted-publisher.md`
- `security-baseline-custom` — 项目差异：在改 Electron 安全、preload 或子应用能力时使用。 — `security/baseline`
- `security-credentials-custom` — 项目差异：在改凭据、环境变量注入、密钥存储，或记录/读取账号密码与个人隐私信息时使用。 — `security/credentials`
  - ↳ 本地记录：`docs/records.local/index.md`（相关 1 项）
  - ↳ 非规则文档：`local-credentials-registry` — `docs/records.local/credentials-registry.md`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-npm-web-operation-incidents` — `docs/records/release/npm-web-operation-incidents.md`
  - ↳ 项目参考：`docs/reference/index.md`（相关 1 项）
  - ↳ 非规则文档：`reference-npm-publishing` — `docs/reference/release/npm-publishing.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 2 项）
  - ↳ 非规则文档：`runbook-npm-trusted-publisher` — `docs/runbooks/release/npm-trusted-publisher.md`
  - ↳ 非规则文档：`runbook-human-verification` — `docs/runbooks/security/human-verification.md`
- `security-privacy-custom` — 项目差异：在改遥测、保留期、删除/导出，或处理账号隐私与个人身份信息时使用。 — `security/privacy`
- `security-signing-custom` — 项目差异：在改签名、token、信任列表或验签时使用。 — `security/signing`
- `testing-coverage-custom` — 项目差异：在调整覆盖率指标或采集方式时使用。 — `testing/coverage`
- `testing-discipline-custom` — 项目差异：在运行测试、E2E 或处理测试现场时使用。 — `testing/discipline`
- `testing-framework-custom` — 项目差异：在新增测试、选框架或配置测试环境时使用。 — `testing/framework`
- `testing-pre-release-custom` — 项目差异：在发布前或改发布门禁场景时使用。 — `testing/pre-release`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-test-readiness` — `docs/records/test-readiness.md`
  - ↳ 操作手册：`docs/runbooks/index.md`（相关 1 项）
  - ↳ 非规则文档：`runbook-release-gate` — `docs/runbooks/release-gate.md`
- `workspace-batch-subagents-custom` — 项目差异：同一任务要改 / 查 / 校验 / 生成 / 提交 ≥2 个子仓、组件、包或文件组时先读（含串行与提交推送）：先判依赖与共享写入资源，可并发则用子代理并发，否则串行；测试与共享文件仍串行。 — `workspace/batch-subagents`
  - ↳ 项目记录：`docs/records/index.md`（相关 1 项）
  - ↳ 非规则文档：`record-execution-plan` — `docs/records/execution-plan.md`

### 私有规则

> 基准目录：`/Users/chujunyang/Code/personal/uilo-stack/docs/agents.custom/private`

- `core-github-mcp` — 在创建仓库、修改仓库设置或使用 GitHub MCP 时使用。 — `core/github-mcp`

### 项目规则

> 基准目录：`/Users/chujunyang/Code/personal/uilo-stack/docs/agents.project`

- `promotion` — 在做 CLI/Kit 文档站与 @uilo/cli-agents-md 的推广、内容制作、素材生成或对外发布时使用。 — `promotion`
  - ↳ 营销资料：`docs/marketing/index.md`（相关 29 项）
  - ↳ 非规则文档：`marketing-channels` — `docs/marketing/channels.md`
  - ↳ 非规则文档：`marketing-content-01-launch-en` — `docs/marketing/content/01-launch-en.md`
  - ↳ 非规则文档：`marketing-content-01-launch-zh` — `docs/marketing/content/01-launch-zh.md`
  - ↳ 非规则文档：`marketing-content-03-remix-en` — `docs/marketing/content/03-remix-en.md`
  - ↳ 非规则文档：`marketing-content-03-remix-zh` — `docs/marketing/content/03-remix-zh.md`
  - ↳ 非规则文档：`marketing-content-04-flagship-en` — `docs/marketing/content/04-flagship-en.md`
  - ↳ 非规则文档：`marketing-content-04-flagship-zh` — `docs/marketing/content/04-flagship-zh.md`
  - ↳ 非规则文档：`marketing-content-05-docsys-en` — `docs/marketing/content/05-docsys-en.md`
  - ↳ 非规则文档：`marketing-content-05-docsys-zh` — `docs/marketing/content/05-docsys-zh.md`
  - ↳ 非规则文档：`marketing-content-06-abstract-zh` — `docs/marketing/content/06-abstract-zh.md`
  - ↳ 非规则文档：`marketing-content-published-devto-01` — `docs/marketing/content/published/devto-01.md`
  - ↳ 非规则文档：`marketing-content-published-devto-02` — `docs/marketing/content/published/devto-02.md`
  - ↳ 非规则文档：`marketing-content-published-devto-03` — `docs/marketing/content/published/devto-03.md`
  - ↳ 非规则文档：`marketing-content-published-devto-04` — `docs/marketing/content/published/devto-04.md`
  - ↳ 非规则文档：`marketing-content-published-juejin-01` — `docs/marketing/content/published/juejin-01.md`
  - ↳ 非规则文档：`marketing-content-published-juejin-02` — `docs/marketing/content/published/juejin-02.md`
  - ↳ 非规则文档：`marketing-content-published-juejin-03` — `docs/marketing/content/published/juejin-03.md`
  - ↳ 非规则文档：`marketing-content-published-social-copies` — `docs/marketing/content/published/social-copies.md`
  - ↳ 非规则文档：`marketing-content-video-v13-zh` — `docs/marketing/content/video/v13-zh.md`
  - ↳ 非规则文档：`marketing-content-video-v14-zh` — `docs/marketing/content/video/v14-zh.md`
  - ↳ 非规则文档：`marketing-content-video-v15-zh` — `docs/marketing/content/video/v15-zh.md`
  - ↳ 非规则文档：`marketing-content-video-v16-zh` — `docs/marketing/content/video/v16-zh.md`
  - ↳ 非规则文档：`marketing-engagement` — `docs/marketing/engagement.md`
  - ↳ 非规则文档：`marketing-experiments-rule-compliance-results-summary` — `docs/marketing/experiments/rule-compliance/results/summary.md`
  - ↳ 非规则文档：`marketing-performance-review-2026-12-30` — `docs/marketing/performance-review-2026-12-30.md`
  - ↳ 非规则文档：`marketing-plan` — `docs/marketing/plan.md`
  - ↳ 非规则文档：`marketing-playbook` — `docs/marketing/playbook.md`
  - ↳ 非规则文档：`marketing-research` — `docs/marketing/research.md`
  - ↳ 非规则文档：`marketing-series-ai-coding-rules-course` — `docs/marketing/series/ai-coding-rules-course.md`
  - ↳ 本地记录：`docs/records.local/index.md`（相关 1 项）
  - ↳ 非规则文档：`local-promotion-status` — `docs/records.local/promotion-status.md`

### 本地规则

> 基准目录：`/Users/chujunyang/Code/personal/uilo-stack/docs/agents.local`

- `local-credentials-registry-usb` — 在本机登记或核对 Uilo 推广与第三方账号凭据的服务、账号与用途时使用。 — `credentials-registry`
- `local-promotion-env` — 在本机做 Uilo 推广、用专用手机发布或配置代理时使用。 — `promotion-env`
- `local-promotion-status-usb` — 在本机核对 Uilo 推广账号、代理环境、内容与定时任务状态时使用。 — `promotion-status`
