# Uilo Stack — 项目规则

> 分级：通用规则以全局 `~/.config/kilo/AGENTS.md` 为准，此处不重复；本文件只放 Stack 常驻必读（差异/架构/红线/门禁）；细则按规则索引按需读取。
> 修改 `packages/runtime/launcher`、`packages/hub/server`、发布/更新逻辑前，必须先读对应的 `docs/agents/` 专题。

## 一、与全局的差异清单（Stack 特有 · 必读）

1. **语言**：全仓 TypeScript 5.x，源码不写 JS；工具脚本可用 `.mjs`。
2. **校验**：HTTP、IPC、环境变量、manifest 边界统一用 Zod。
3. **更新**：asar 增量补丁 + resources 整包；发布后锁定；同版本覆盖重发用内容指纹判定。
4. **测试**：Vitest Browser Mode（Playwright Chromium，headless；禁止 jsdom）、`packages/hub/server` 用 Jest、E2E 用 Playwright。
5. **安装**：per-user（Windows `%LOCALAPPDATA%\Programs`、macOS `~/Applications`）。
6. **仓库**：三级子仓；规则源唯一在 `docs/agents`，子仓只挂载并生成 L0 索引。
7. **进程**：一期只支持 isolated；shared 字段保留但运行时与 CLI 均拒绝。
8. **凭据**：环境文件就近放服务目录（提交版仅非敏感默认值）；敏感值用 macOS Keychain（`uilo-*`）或编排层注入；GitHub 操作现取 `TOK=$(security find-generic-password -s uilo-github-mcp -w)`，禁止回显/落文件。细则见 `docs/agents/security/凭据与密钥.md`。

## 二、架构原则（Stack 特有 · 必读）

- **运行时只装一份**：Launcher 是唯一携带 Electron 运行时的程序；子应用不打包运行时。
- **子应用 = 原生壳 + resources**：壳只检测/安装 Launcher 并唤起，不解析、不加载业务资源。
- **会话唯一源在 Launcher**：`refreshToken` 只存 Launcher（`safeStorage`），不下发子应用。
- **平台能力走白名单**：Electron 能力经 Launcher 封装，Hub 与 bridge 按 `appId` + `scope` 限制，不暴露内部模块。
- **发布可回滚**：产物签名、内容指纹、发布锁定、回滚路径必须同时具备。
- **内部包可独立安装**：发布依赖用 semver，禁止只靠 `workspace:*`；子仓自带 lockfile、CI 与规则挂载，并能独立运行 `uilo-rules validate`、`check-rules`、`index --check`；新增能力必须下沉到叶子子仓，父仓只编排。
- **父仓只统合**：父仓只做聚合导出、文档站与命令编排；测试、文档源、CI 与配置留在子仓；生成物不入库（组件 README 例外）。
- **前端 kit 体系**：`@uilo/kit` 只做聚合导出与文档站；每子库 = 独立 Git 仓 + npm 包 + submodule，一库一仓一包。
- **规则挂载**：所有子仓规则都注册为 submodule；父仓内用软链复用根规则（节省空间），独立 clone 用 `--recurse-submodules`；细则见 `docs/agents/core/架构与仓库.md`。
- **地区与语言独立**：国家控制市场可见性与版本范围；推荐语言只作默认，不限制用户切换。

## 三、红线（Stack 与通用结论 · 必读）

- 子仓必须能独立 clone（`--recurse-submodules`）、`pnpm install`、构建、测试并读取规则；新增依赖/脚本/构建/发布/文档生成能力必须下沉到每个叶子子仓，禁止只装在父仓或依赖父仓 git/私有路径。验收：临时目录独立 clone 后 `pnpm install --frozen-lockfile && pnpm <cmd>` 成功（细则见 `docs/agents/core/架构与仓库.md`）。
- 运行时不启动第二份 Electron；Launcher 全局单实例，子应用按 `appId` 单实例、默认单窗口。
- `refreshToken` 不得下发子应用、不得写日志、不得返回渲染端。
- 一期不得启用 shared：`supportedModes` 可保留，运行时与 CLI 必须拒绝。
- 发布后不得直接改产物：先下架再改，改完重新发布并重新生成补丁；未加 `--full` 的发布不得混入整包。
- 更新判定必须含内容指纹；同版本覆盖重发只推 asar/patch。
- 产物默认发布到 GitHub/Gitee Release，站内为兜底；Hub 不代理外部下载，站内流量只统计 `internal` 源。
- 外部源必须 HTTPS + 域名校验 + sha256/签名校验，禁止私网/回环/任意跳转；下载不得悬挂（超时、暂停/继续、断点续传可用）。
- 项目说明与版本只以各 `package.json` 为准；代码、文档、UI 不得硬编码。
- 角色 = 权限包，默认拒绝；管理/发布/配额/协议操作必须写审计；管理员、reviewer、operator 强制 2FA。
- 注册/首次启动必须同意当前版本服务条款与隐私政策；重大变更要求重新同意；投诉/申诉留审计，安全/违法投诉 24 小时内响应。
- 遥测首次启动征得同意；内部默认 90 天、第三方默认 7 天，可配置；不得采集 IP/文件内容。
- 私钥/密钥不入库、不进明文 CI；制品与清单都验签。
- 响应式：布局 token px、字号 rem；禁止触屏把 `--uilo-unit` 改 rem 做整体布局缩放；页面断点 640/768/1024/1280/1536，容器断点 320/480/640/768；字号接入按 `docs/architecture/responsive-adaptation.md`。
- GUI E2E 必须产出入口/过程/结果关键截图（焦点 `#4F7CFF`、before `#F43F5E`、after `#22C55E`）与含结论的 HTML 报告；缺失视为未完成。
- 测试基础设施只维护在 `@uilo/test-utils`；测试文件一律放 `tests/` 并镜像被测路径，禁止在 `src/` 放 `*.test.*` / `*.spec.*`。
- 第三方应用受配额限制（应用/版本/存储/下载/遥测保留），超限必须阻止发布。
- 专题以 frontmatter `description` 进入索引；README 写体系说明、使用与引入，不列文件清单。

## 四、提交前门禁（提交时必读）

1. 首选 `pnpm ci:local`（串行执行，步骤以 `scripts/local-ci.mjs` 为准）；至少 `pnpm lint` 与 `pnpm typecheck` 通过。
2. 改动包对应测试通过；发布/更新跑 `pnpm test:release:gate`；规则/文档跑 `pnpm test:rules`；kit 聚合入口与组件目录一致由 `pnpm --filter @uilo/kit check:components` 校验（根与 kit 的 pre-commit 已自动执行）。
3. UI/E2E 改动附关键截图（入口 → 过程 → 结果）与 HTML 报告，高亮与视口按 `docs/agents/testing/测试环境与纪律.md`。
4. 临时脚本删除；测试现场按通过/失败分别处理。
5. 未收到明确提交指令，不执行 `git commit` / `git push`；提交身份固定：`user.name = "UiloAgent DsV4.1"`，邮箱 `35365908+Binote@users.noreply.github.com`；不重写已推送历史。

## 五、规则维护（改规则时必读）

- **唯一源**：项目规则正文只写 `docs/agents/` 主题子仓；根只保留定位、差异、红线与门禁。
- **project 只写真实差异**：`AGENTS.project.md` 只在通用规则覆盖不了本仓差异时编写，且只写差异（≤5 条）；无差异不创建，缺失只告警。禁止为过门禁批量生成模板化项目规则或把命令、`docs:gen`、依赖源等通用内容复制到子仓。
- **配置**：根 `rules.config.ts` 是唯一配置源；`always` 为会话必读，`resident` 构建时全文内联；子仓配置由 `postinstall` 生成。
- **规则维护**：分层、格式、校验、子库与 submodule 模式见 `docs/agents/core/规则体系.md` 与 `规则维护.md`。

## 六、安装初始化（必读）

- `pnpm install` 的根 `postinstall`（`scripts/init-workspace.mjs`）自动生成根/子仓 `AGENTS.md`，并为子仓生成 `rules.config.mjs`。
- 根 `rules.config.ts` 是唯一配置源；`always` 为会话必读，`resident` 构建时全文内联到 `AGENTS.md`（frontmatter 的 name/description 渲染为引用块）。
- 配置支持 `.ts` / `.mjs` / `.js` / `.json`，按顺序读取第一个；公共函数 `defineRulesConfig` 与类型在 `@uilo/cli-rules/config`。
- 非 CI 在 `prepare` 自动执行 `pnpm rules:link`，CI 跳过（由 `rules:link:check` 门禁兜底）；AGENTS 生成逻辑在 `postinstall`，避免与子仓 postinstall 并发 deinit。
- `packages/hub/server` 的 `postinstall` 自动执行 `prisma generate`；`prisma migrate` 不自动执行，需手动运行。
