# Uilo Stack — 项目规则

> 通用规范以全局 `~/.config/kilo/AGENTS.md` 为准；本文只保留项目特有规则、差异与索引。
> 修改 `runtime/launcher`、`hub/server`、发布/更新逻辑前，必须先读对应的 `docs/uilo-rules/` 专题。
> 本文件目标 ≤16 KB；超出时把细节下沉到 `docs/uilo-rules/`，只留一句结论 + 路径。

## 一、与全局的差异清单

1. **语言**：全仓 TypeScript 5.x，不写 JS 源码；脚本可用 `.mjs`。
2. **运行时校验**：统一 Zod；HTTP、IPC、环境变量、manifest 边界都必须显式校验。
3. **更新**：asar 增量补丁 + resources 整包；发布后锁定；同版本覆盖重发用内容指纹判定。
4. **测试**：前端与包用 Vitest Browser Mode（Playwright Chromium，headless；禁止新增 jsdom），`hub/server` 用 Jest，E2E 用 Playwright；测试数据不明文入库。
5. **安装**：per-user，Windows `%LOCALAPPDATA%\Programs`、macOS `~/Applications`。
6. **仓库**：三级子仓；父仓只做索引，子仓各自规则以子仓为准。
7. **进程**：一期只支持 isolated；shared 字段保留但运行时与 CLI 均拒绝。
8. **环境变量与凭据**：环境文件就近放在所属服务（后端 `packages/hub/server/`），命名 `.env` / `.env.dev` / `.env.test`，提交版只放非敏感默认值；敏感值优先 macOS Keychain（`uilo-*`），非 macOS/CI 用 `.env*.local`，线上由编排层注入。GitHub 远端操作（删库、改设置）现取 `TOK=$(security find-generic-password -s uilo-github-mcp -w)`，禁止回显、`set -x`、落文件；失效用 `security add-generic-password -U -s uilo-github-mcp -a "$USER" -w` 重录。细则见 `docs/uilo-rules/security/凭据与密钥.md`。

## 二、架构原则（强制）

- **运行时只装一份**：Launcher 是唯一携带 Electron 运行时的程序；子应用不打包运行时。
- **子应用 = 原生壳 + resources**：壳只负责检测/安装 Launcher 并唤起，不解析、不加载业务资源。
- **会话唯一源在 Launcher**：`refreshToken` 只存 Launcher（`safeStorage`），不下发子应用。
- **平台能力走白名单**：子应用拥有自身 Node/系统能力；Electron 能力经 Launcher 封装，Hub 与 bridge 能力按 `appId` + `scope` 白名单限制，不暴露 Launcher 内部模块。
- **发布可回滚**：产物签名、内容指纹、发布锁定、回滚路径必须同时具备。
- **内部包可独立安装**：发布依赖用 semver，禁止只靠 `workspace:*`；子仓需自带 lockfile、CI 与规则 submodule。
- **父仓只统合，子仓自治**：父仓只做聚合导出、聚合文档站与命令编排；子仓的测试、文档源、CI 实现与配置必须留在子仓，父仓不得复制；同一内容禁止跨仓重复，通用能力抽到共享包，生成物不入库（组件 README 例外，必须入库）。
- **前端 kit 体系**：`@uilo/kit` 是前端能力套件（组件 / hooks / functions / commons），只做聚合导出与文档站；每个子库 = 独立 Git 仓 + 独立 npm 包 + submodule，一库一仓一包，禁止合并或内包；细则见 `docs/uilo-rules/core/架构与仓库.md`。
- **规则挂载混用**：monorepo 内非独立仓用相对软链（不写 `.gitmodules`），独立仓用真 submodule；细则见 `docs/uilo-rules/core/架构与仓库.md`。
- **地区与语言独立**：国家控制市场可见性与版本范围；推荐语言只作默认，不限制用户切换。

- **执行前先读规则**：对应规则未在本会话读取过时，先读原文再动手，禁止凭记忆、印象或通用经验推断（细则见全局 `AGENTS.md`）。

## 三、改动面 → 先读 → 必须跑

| 改动面                                             | 先读（必读）                                                                                                                                                                | 完成后必须跑                                                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `packages/runtime/launcher/**`                     | `docs/uilo-rules/core/架构与仓库.md`、`docs/uilo-rules/release/发布与更新.md`                                                                                               | `pnpm --filter @uilo/launcher typecheck`、`pnpm test:e2e`（相关场景）                                     |
| `packages/hub/server/**`                           | `docs/uilo-rules/core/架构与仓库.md`、`docs/uilo-rules/security/安全与签名.md`                                                                                              | `pnpm --filter @uilo/hub-server test`、`typecheck`                                                        |
| Hub API / OpenAPI 客户端                           | `docs/uilo-rules/api/hub-api.md`                                                                                                                                            | `pnpm generate:api`、`pnpm check:api`、生成器测试、关键调用验证                                           |
| 发布/更新/补丁                                     | `docs/uilo-rules/release/发布与更新.md`                                                                                                                                     | `pnpm test:release:gate`、`pnpm test:rules`                                                               |
| 权限/账号/审核/协议/投诉                           | `docs/uilo-rules/identity/身份与权限.md`、`docs/uilo-rules/identity/应用与账号生命周期.md`                                                                                  | 权限矩阵、越权 403、状态机测试、投诉 SLA                                                                  |
| 安全/密钥/子应用能力                               | `docs/uilo-rules/security/安全基线.md`、`docs/uilo-rules/security/凭据与密钥.md`                                                                                            | Electron 检查、限流/越权、私钥扫描、Keychain 读取验证                                                     |
| 遥测/隐私/保留/删除                                | `docs/uilo-rules/security/数据与隐私.md`                                                                                                                                    | 同意/删除/脱敏测试                                                                                        |
| 部署/CI/监控/备份                                  | `docs/uilo-rules/release/运维与发布.md`                                                                                                                                     | 本地 compose、备份恢复演练、告警验证                                                                      |
| 版本/兼容/弃用                                     | `docs/uilo-rules/core/版本与兼容.md`                                                                                                                                        | 契约测试、旧客户端回归                                                                                    |
| 桌面壳/单实例/深链/托盘/Launcher UI                | `docs/uilo-rules/desktop/桌面壳.md`                                                                                                                                         | 单实例/深链/通知/Launcher UI E2E                                                                          |
| 国际化/翻译                                        | `docs/uilo-rules/frontend/国际化.md`                                                                                                                                        | key 一致性、缺失回退                                                                                      |
| `packages/platform/**`                             | `docs/uilo-rules/core/架构与仓库.md`、`docs/uilo-rules/security/安全与签名.md`                                                                                              | `pnpm --filter @uilo/sdk test`、`typecheck`                                                               |
| `packages/kit/**`、`hub/admin/**`、launcher 渲染端 | `docs/uilo-rules/frontend/前端样式规范.md`、`docs/uilo-rules/frontend/组件规范.md`、`docs/uilo-rules/frontend/页面拆分规范.md`、`docs/uilo-rules/testing/测试环境与纪律.md` | `pnpm --filter @uilo/kit build`、`pnpm --filter @uilo/kit test`、`pnpm test:sub-components`、关键页面截图 |
| 测试/脚本                                          | `docs/uilo-rules/testing/测试环境与纪律.md`、`docs/uilo-rules/testing/测试框架.md`                                                                                          | `pnpm ci:local`、目标套件连续运行两次、`@uilo/test-utils` 测试、E2E 截图与 HTML 报告校验                  |
| 代码风格/Lint                                      | `docs/uilo-rules/core/代码规范.md`、`docs/uilo-rules/core/函数拆分规范.md`                                                                                                  | `pnpm lint`、`pnpm typecheck`、`pnpm format:check`                                                        |
| 覆盖率                                             | `docs/uilo-rules/testing/覆盖率.md`                                                                                                                                         | `pnpm test:coverage`                                                                                      |
| GitHub 仓库/MCP                                    | `docs/uilo-rules/core/github-仓库与MCP.md`                                                                                                                                  | GitHub API 仓库列表、Kilo `/mcps`                                                                         |
| 规则/文档                                          | `docs/uilo-rules/core/规则体系.md`                                                                                                                                          | `pnpm test:rules`                                                                                         |

## 四、红线（违反即未完成）

- 测试/实例隔离：临时 `DATA_DIR`、独立 `userData`、独立 CDP/端口；不动用户数据与正式客户端。
- 测试数据不明文入库：凭据与真实信息只放 Keychain、`.env*.local` 或环境变量。
- 每个子仓必须可完整运行并通过规范测试；骨架期至少有可运行入口与冒烟测试（见 `docs/uilo-rules/testing/测试框架.md`）。
- 运行时不启动第二份 Electron：子应用不得自带或另装 Electron。
- `refreshToken` 不得下发子应用、不得写日志、不得返回渲染端。
- 一期不得启用 shared：`supportedModes` 可保留，运行时与 CLI 必须拒绝。
- 发布后不得直接改产物：先下架再改，改完重新发布并重新生成补丁。
- 未加 `--full` 的发布不得混入整包。
- 更新判定必须含内容指纹；同版本覆盖重发只推 asar/patch。
- 产物默认发布到 GitHub/Gitee Release，站内为兜底；Hub 不代理外部下载，站内流量只统计 `internal` 源。
- 外部源必须 HTTPS + 域名校验 + sha256/签名校验，禁止私网/回环/任意跳转。
- 下载不得悬挂：超时、暂停/继续、断点续传必须可用。
- 项目说明与版本只以各 `package.json` 为准；代码、文档、UI 不得硬编码。
- 角色=权限包，默认拒绝；管理/发布/配额/协议操作必须写审计。
- 管理员、reviewer、operator 强制 2FA；第三方应用发布前必须签署开发者协议与应用级协议。
- 注册/首次启动必须同意当前版本服务条款与隐私政策；重大变更要求重新同意。
- 投诉/申诉必须留审计；安全/违法投诉 24 小时内响应。
- 遥测首次启动征得同意；内部默认 90 天、第三方默认 7 天，可配置；不得采集 IP/文件内容。
- 私钥/密钥不入库、不进明文 CI；制品与清单都验签。
- Launcher 全局单实例；子应用按 `appId` 单实例、默认单窗口。
- GUI E2E 必须产出入口/过程/结果关键截图，统一高亮（焦点 `#4F7CFF`、before `#F43F5E`、after `#22C55E`），缺失视为未完成。
- 每次 E2E 结束必须自动生成含结论与截图的 HTML 报告；报告缺失或结论未通过视为未完成。
- 测试基础设施只维护在 `@uilo/test-utils`；子仓不得复制隔离、等待/重试、截图高亮与报告逻辑。
- 测试文件一律放项目 `tests/` 目录并镜像被测路径，禁止在 `src/` 内放 `*.test.*` / `*.spec.*`。
- 第三方应用受配额限制（应用/版本/存储/下载/遥测保留），超限必须阻止发布。
- 规则/专题未在 `docs/uilo-rules/docs/agents/README.md` 登记视为缺失。

- kit 子库必须一库一仓一包；禁止聚合包、单包多子路径与 commons / hooks / functions 内包。

## 五、提交前门禁

1. 首选 `pnpm ci:local`（串行 format:check → lint → lint:root → typecheck → test → test:deploy → test:rules）；至少 `pnpm lint` 与 `pnpm typecheck` 通过。
2. 改动包对应测试通过；发布/更新改动跑 `pnpm test:release:gate`。
3. 规则/文档改动跑 `pnpm test:rules`。
4. UI/E2E 改动附关键截图（入口 → 过程 → 结果）与 HTML 报告，高亮与视口按 `docs/uilo-rules/testing/测试环境与纪律.md`。
5. 临时脚本删除；测试现场按通过/失败分别处理。
6. 未收到明确提交指令，不执行 `git commit` / `git push`。
7. 提交身份固定：`user.name = "UiloAgent DsV4.1"`，邮箱 `35365908+Binote@users.noreply.github.com`；不重写已推送历史。

## 六、规则维护

- **唯一源**：项目规则正文只写在 `docs/uilo-rules/` 的主题子仓；本文件只保留定位、差异、矩阵、红线与门禁，新增规则不得在根复制全文。
- 新规则先判断归属：通用规则写全局 `~/.config/kilo/AGENTS.md`，项目规则写 `docs/uilo-rules/` 对应主题；根文件只补一句结论与指路。
- 每个专题必须有文件头：适用 / 必读级别 / 关键结论 / 验证 / 最后更新。
- 新增专题必须在 `docs/uilo-rules/docs/agents/README.md` 登记类型（必读 / 参考 / 转发）。
- 方案与决策沉淀：讨论中形成的架构、接口、发布、测试方案与取舍，当轮或下一步写入 `docs/architecture.md` 或 `docs/uilo-rules/`；对话中的表格/结论不得作为唯一来源，结束前声明写入位置。
- 子仓规则按「规则挂载混用」获取（软链或 submodule）；各仓 `AGENTS.md` 只写定位/命令/矩阵/专属红线，不复制全文。
- **软链与 submodule 声明共存**：完整根仓为省空间用软链替换规则 submodule，但 `.gitmodules` 声明保留（独立 clone 仍可 init）。软链占位会触发 `expected submodule path ... not to be a symbolic link`，由 `pnpm rules:link` 自动处理：已声明的路径写入本地 `submodule.<name>.ignore=all`，未声明的写入该仓 `.git/info/exclude`；`rules:link --restore` 清理、`--check` 校验。两者都只改本地配置，不入库、不影响他人 clone；`ignore=all` 会隐藏该子模块的状态变更（含指针），恢复子模块前必须先 restore。
- 本文件超过 16 KB 时继续下沉细节，不保留长期双源。
