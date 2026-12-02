# Uilo Stack — 项目规则

> 分级：通用规则以全局 `~/.config/kilo/AGENTS.md` 为准，此处不重复；本文件只放 Stack 常驻必读（差异/架构/红线/门禁）；细则按第三节矩阵按需读取、命中后必读。
> 修改 `runtime/launcher`、`hub/server`、发布/更新逻辑前，必须先读对应的 `docs/uilo-rules/` 专题。
> 本文件是规则源（提交）；`AGENTS.md` 由它 + `AGENTS.local.md` + 规则索引生成并忽略。正文目标 ≤16 KB（索引不计入）；超出时把细节下沉到 `docs/uilo-rules/`，只留一句结论 + 路径。

## 一、与全局的差异清单（Stack 特有 · 必读）

1. **语言**：全仓 TypeScript 5.x，源码不写 JS；工具脚本可用 `.mjs`。
2. **校验**：HTTP、IPC、环境变量、manifest 边界统一用 Zod。
3. **更新**：asar 增量补丁 + resources 整包；发布后锁定；同版本覆盖重发用内容指纹判定。
4. **测试**：Vitest Browser Mode（Playwright Chromium，headless；禁止 jsdom）、`hub/server` 用 Jest、E2E 用 Playwright。
5. **安装**：per-user（Windows `%LOCALAPPDATA%\Programs`、macOS `~/Applications`）。
6. **仓库**：三级子仓；规则源唯一在 `docs/uilo-rules`，子仓只挂载并生成 L0 索引。
7. **进程**：一期只支持 isolated；shared 字段保留但运行时与 CLI 均拒绝。
8. **凭据**：环境文件就近放服务目录（提交版仅非敏感默认值）；敏感值用 macOS Keychain（`uilo-*`）或编排层注入；GitHub 操作现取 `TOK=$(security find-generic-password -s uilo-github-mcp -w)`，禁止回显/落文件。细则见 `docs/uilo-rules/security/凭据与密钥.md`。

## 二、架构原则（Stack 特有 · 必读）

- **运行时只装一份**：Launcher 是唯一携带 Electron 运行时的程序；子应用不打包运行时。
- **子应用 = 原生壳 + resources**：壳只检测/安装 Launcher 并唤起，不解析、不加载业务资源。
- **会话唯一源在 Launcher**：`refreshToken` 只存 Launcher（`safeStorage`），不下发子应用。
- **平台能力走白名单**：Electron 能力经 Launcher 封装，Hub 与 bridge 按 `appId` + `scope` 限制，不暴露内部模块。
- **发布可回滚**：产物签名、内容指纹、发布锁定、回滚路径必须同时具备。
- **内部包可独立安装**：发布依赖用 semver，禁止只靠 `workspace:*`；子仓自带 lockfile、CI 与规则挂载，并能独立运行 `uilo-rules validate`、`check-rules`、`index --check`。
- **父仓只统合**：父仓只做聚合导出、文档站与命令编排；测试、文档源、CI 与配置留在子仓；生成物不入库（组件 README 例外）。
- **前端 kit 体系**：`@uilo/kit` 只做聚合导出与文档站；每子库 = 独立 Git 仓 + npm 包 + submodule，一库一仓一包。
- **规则挂载**：所有子仓规则都注册为 submodule；父仓内用软链复用根规则（节省空间），独立 clone 用 `--recurse-submodules`；细则见 `docs/uilo-rules/core/架构与仓库.md`。
- **地区与语言独立**：国家控制市场可见性与版本范围；推荐语言只作默认，不限制用户切换。
- **批量操作子仓**：同步/检查/批量修改多个子仓时，无依赖与共享资源冲突的任务用子代理并发；有依赖或共享资源（同一 git 索引、端口、测试套件）时串行。细则见 `docs/uilo-rules/core/规则体系.md`。

## 三、改动面 → 先读 → 必须跑（按需 · 命中必读）

| 改动面                                             | 先读（主题 id，路径见规则索引）                                                                             | 完成后必须跑                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `packages/runtime/launcher/**`                     | `core/架构与仓库.md`、`release/发布与更新.md`                                                               | `pnpm --filter @uilo/launcher typecheck`、`pnpm test:e2e`（相关场景）                                     |
| `packages/hub/server/**`                           | `core/架构与仓库.md`、`security/安全与签名.md`                                                              | `pnpm --filter @uilo/hub-server test`、`typecheck`                                                        |
| Hub API / OpenAPI 客户端                           | `api/hub-api.md`                                                                                            | `pnpm generate:api`、`pnpm check:api`、生成器测试、关键调用验证                                           |
| 发布/更新/补丁                                     | `release/发布与更新.md`                                                                                     | `pnpm test:release:gate`、`pnpm test:rules`                                                               |
| 权限/账号/审核/协议/投诉                           | `identity/身份与权限.md`、`identity/应用与账号生命周期.md`                                                  | 权限矩阵、越权 403、状态机测试、投诉 SLA                                                                  |
| 安全/密钥/子应用能力                               | `security/安全基线.md`、`security/凭据与密钥.md`                                                            | Electron 检查、限流/越权、私钥扫描、Keychain 读取验证                                                     |
| 遥测/隐私/保留/删除                                | `security/数据与隐私.md`                                                                                    | 同意/删除/脱敏测试                                                                                        |
| 部署/CI/监控/备份                                  | `release/运维与发布.md`                                                                                     | 本地 compose、备份恢复演练、告警验证                                                                      |
| 版本/兼容/弃用                                     | `core/版本与兼容.md`                                                                                        | 契约测试、旧客户端回归                                                                                    |
| 桌面壳/单实例/深链/托盘/Launcher UI                | `desktop/桌面壳.md`                                                                                         | 单实例/深链/通知/Launcher UI E2E                                                                          |
| 国际化/翻译                                        | `frontend/国际化.md`                                                                                        | `pnpm test:i18n`、key 一致性、缺失回退                                                                    |
| `packages/platform/**`                             | `core/架构与仓库.md`、`security/安全与签名.md`                                                              | `pnpm --filter @uilo/sdk test`、`typecheck`                                                               |
| `packages/kit/**`、`hub/admin/**`、launcher 渲染端 | `frontend/前端样式规范.md`、`frontend/组件规范.md`、`frontend/页面拆分规范.md`、`testing/测试环境与纪律.md` | `pnpm --filter @uilo/kit build`、`pnpm --filter @uilo/kit test`、`pnpm test:sub-components`、关键页面截图 |
| 测试/脚本                                          | `testing/测试环境与纪律.md`、`testing/测试框架.md`                                                          | `pnpm ci:local`、目标套件连续运行两次、`@uilo/test-utils` 测试、E2E 截图与 HTML 报告校验                  |
| 代码风格/Lint                                      | `core/代码规范.md`、`core/函数拆分规范.md`                                                                  | `pnpm lint`、`pnpm typecheck`、`pnpm format:check`                                                        |
| 覆盖率                                             | `testing/覆盖率.md`                                                                                         | `pnpm test:coverage`                                                                                      |
| GitHub 仓库/MCP                                    | `core/github-仓库与MCP.md`                                                                                  | GitHub API 仓库列表、Kilo `/mcps`                                                                         |
| 规则/文档                                          | `core/规则体系.md`                                                                                          | `pnpm test:rules`                                                                                         |

## 四、红线（Stack 与通用结论 · 必读）

- 子仓必须能独立 clone（`--recurse-submodules`）、安装、构建、测试并通过规则索引校验；骨架期至少有可运行入口与冒烟测试（见 `docs/uilo-rules/testing/测试框架.md`）。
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
- GUI E2E 必须产出入口/过程/结果关键截图（焦点 `#4F7CFF`、before `#F43F5E`、after `#22C55E`）与含结论的 HTML 报告；缺失视为未完成。
- 测试基础设施只维护在 `@uilo/test-utils`；测试文件一律放 `tests/` 并镜像被测路径，禁止在 `src/` 放 `*.test.*` / `*.spec.*`。
- 第三方应用受配额限制（应用/版本/存储/下载/遥测保留），超限必须阻止发布。
- 规则/专题未在主题 README 与 `docs/uilo-rules/docs/agents/README.md` 登记视为缺失。

## 五、提交前门禁（提交时必读）

1. 首选 `pnpm ci:local`（串行 format:check → lint → lint:root → typecheck → test → test:deploy → test:rules）；至少 `pnpm lint` 与 `pnpm typecheck` 通过。
2. 改动包对应测试通过；发布/更新跑 `pnpm test:release:gate`；规则/文档跑 `pnpm test:rules`。
3. UI/E2E 改动附关键截图（入口 → 过程 → 结果）与 HTML 报告，高亮与视口按 `docs/uilo-rules/testing/测试环境与纪律.md`。
4. 临时脚本删除；测试现场按通过/失败分别处理。
5. 未收到明确提交指令，不执行 `git commit` / `git push`；提交身份固定：`user.name = "UiloAgent DsV4.1"`，邮箱 `35365908+Binote@users.noreply.github.com`；不重写已推送历史。

## 六、规则维护（改规则时必读）

- **唯一源**：项目规则正文只写 `docs/uilo-rules/` 主题子仓；根只保留定位、差异、矩阵、红线与门禁。
- **规则维护**：分层、登记、校验、子库与 submodule 模式见 `docs/uilo-rules/core/规则体系.md` 与 `规则维护.md`。
