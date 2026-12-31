---
name: architecture-global-rules-absorption
description: '参考：制定和核对吸取全局规则、知识沉淀流程与公共规则内联模型方案时使用（非规则）。'
metadata:
  relatedRules: 'core/document-system, core/document-maintenance, core/knowledge-capture'
---

# 吸取全局规则、知识沉淀与公共规则内联模型方案

## 目标与边界

- 将全局 `~/.config/kilo` 中跨项目通用的规则吸收到项目公共规则主题，壮大公共规则；公共规则成为项目内跨项目通用基线，全局仅保留个人语言偏好、本机路径、账号环境与本机工具约定。
- 新增 `core/knowledge-capture.md`，作为默认内联规则，覆盖规则、经验、参考、手册、记录、归档等全部文档形态的分析、归类、落位、校验与升级闭环。
- 统一公共规则内联模型：inline 配置放在 target source 上；inline 命中文档默认自动从常规扫描和按需索引排除；custom source 自身不能独立 inline，但其 target 规则 inline 时同 ID 定制差异自动同步 inline。
- 只修改项目规则、项目配置与验证代码；不改全局规则源，不提交、不推送、不发布，除非另行明确授权。
- 项目专属内容留 `docs/agents.custom`；私有内容留 `private`；本机内容留 `docs/agents.local` 或本机目录，不进入公共规则。
- 项目 `AGENTS.project.md` 只保留项目专属差异与单一事实源说明，不重复公共规则/全局规则正文；规则细节通过索引按需读取。
- 项目规则防重复：`AGENTS.project.md` / `docs/agents.project` 只写本仓差异、命令、架构与红线；新增前先查重公共/定制文档，`repo-check` 对明显重复行报 `project-rules-duplicate`。

## 内联、必读门禁与定制同步模型

- **inline**：target source（如 `公共规则`）使用 `inline` 选择器选中常驻规则（如 `core/task-execution`、`core/knowledge-capture`）；命中文档默认从常规扫描、按需索引和索引条目计数排除，不再要求手写 exclude。
- **必读门禁**：`always` 命中文档写入门禁并在按需索引中自动排除；`always` 与 `inline` 不能命中同一文档。
- **custom 同步**：`项目定制` 继续通过 `custom: true` / `custom.target` 指向 `公共规则`，自身不得配置 `inline`。target 规则被 inline 时，同 ID 的定制差异自动随 target 内联，与 target 内容相邻输出，不单独进入索引，不单独使用 inline 配置。
- **校验**：允许 custom target 指向带 inline 选择器的规则源；target 配对必须使用 target 的全部规则条目（包含被 inline 的条目）；整组 `inline: true` 源仍不作为 custom target。`optional` 源的内联选择器未命中时不报错，非 `optional` 源未命中报错。
- **输出顺序**：按 target inline 文档路径顺序输出；每个被 inline 的 target 规则后紧跟同 ID 定制差异内容（若存在）。非 inline 定制继续走原索引与绑定提示。

## 知识沉淀规则设计

`docs/agents/core/knowledge-capture.md`（默认 inline）规定完整流程：

1. **触发与证据**：任务收尾、用户纠错、重复问题、新约束、踩坑、可复用流程、架构/发布/测试决策、历史记录补漏；先收集问题、复现、影响范围、重复情况与验证结果。
2. **准入**：只沉淀长期稳定、可复用、可验证的内容；能用测试/脚本约束的优先写测试；含凭据、账号、本机路径、内部设施、私有配额或真实用户数据的不得写公共规则，按定制/私有/本机分流。
3. **查重**：先搜索已有规则与文档，已有内容优先改写，不重复新增。
4. **归类**：
   - 规则：强制约束、红线、稳定决策；
   - 参考：稳定背景、架构、接口、当前实现事实；
   - 手册：可执行流程、排障步骤；
   - 记录：事故、进度、证据、状态、验证；
   - 归档：被替代的历史方案与调研；
   - 经验不新增独立顶层类型：默认落一个主文档，按性质选择上述类别；反复发生或被用户指出后升级为规则及自动检查。
5. **分层**：跨项目通用 → 公共规则；项目差异/不可公开 → custom/private；仅本仓 → 项目规则；仅本机 → 本机规则。
6. **落位**：先按“顶层生命周期 + 二级领域”确定主题和目录；高内聚低耦合、单一主归属；其他文档引用不复制；非规则文档通过 `relatedRules` 关联规则；规则不复制手册/记录正文；流程型技能可落 `.kilo/skills`。
7. **编写与迁移**：规则在前、frontmatter 合法、沿用既有目录和最小必要内容；迁移使用 `git mv` 保留历史，先压缩去重再下沉/上浮/拆文件，不长期双源。
8. **收尾与验证**：多步任务把沉淀检查列入待办；范围外发现先报告并纳入方案确认后再写；结束输出 `知识沉淀：无` 或 `知识沉淀：已写入 <路径>`；运行规则构建与校验，索引由构建生成，不手写；过期内容归档并保持可达。

详细的文档模型、分类矩阵与迁移原则同步写入 `core/document-system`、`core/document-maintenance`、`engineering/config-system` 及对应定制文档；后续以构建器实际模型为准，移除旧 `kind` 与顶层扩展字段描述。

## 全局规则吸收映射

| 全局来源                | 项目落点                                                       | 处理方式                                                                                                                   |
| ----------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 全局规则治理            | `core/document-maintenance`、`core/document-system`            | 补 P0–P3、准入四问、沉淀升级与退役；全局本机路径/本地 Git 约定不改写为公共规则                                             |
| 全局协作与执行          | 合并到 `core/task-execution`                                   | 补方案确认、范围控制、提问格式、先回应打断再继续、清理确认；不新建 `core/协作与执行`                                       |
| 全局代码注释            | 新增 `engineering/code-comments`                               | 注释准入、禁止叙述性注释、自检与密度对齐                                                                                   |
| 全局前端与 UI           | 合并到现有 `frontend/*`                                        | 复用/原生弹窗→组件与页面拆分；移动端缩放/字号→移动端与触屏交互；字体→样式规范；浮层→层级与 z-index；真实渲染→组件文档/测试 |
| 全局命令行与脚本        | 新增 `engineering/cli-script-execution`                        | 非交互、超时、常驻服务、进程清理、Windows PowerShell                                                                       |
| 全局安全与加密          | `security/credentials`、`安全基线`、`安全与签名`、`数据与隐私` | 纯 HTTP 密码学、加壳边界、签名私钥不下发、凭据不上行与本地测试日志边界                                                     |
| 全局审查与依据          | 新增 `engineering/review-evidence`                             | `basis/evidence`、P0/P1 证据等级、待补证边界                                                                               |
| 全局容器与反向代理      | 合并入 `release/ops`                                           | nginx 动态解析、变量 `proxy_pass` URI 语义、502 排查、容器/镜像命名                                                        |
| 全局构建与发布          | `release/ops`、`engineering/architecture`                      | 大文件上传超时/数据盘；仓库内相对软链                                                                                      |
| 全局测试与调试纪律      | 合并入 `testing/discipline`、`测试框架`                        | 去重后补隔离红线、幂等、串行、截图、Playwright 定位、清理与结束块                                                          |
| 全局版本控制与可回滚    | 新增 `engineering/version-control-rollback`                    | Git 基线、提交核对、回滚、破坏性操作留退路、产物与密钥不入库                                                               |
| 全局自动化与浏览器      | 新增 `testing/browser-automation`                              | 无头优先、禁用风控参数、CDP 复用、不 close、超时与条件轮询、点击校验、可中止循环                                           |
| 全局用户可见文案与日志  | 新增 `engineering/user-facing-copy-log`                        | 用户可见信息最小化、禁止调试细节上屏、确认后上报、诊断截图边界                                                             |
| 全局本机 MCP 规则       | 不进入公共规则                                                 | 个人路径保留全局/本机；仅抽象通用原则到通用文档                                                                            |
| 全局语言偏好/个人工作流 | 不进入公共规则                                                 | 保留全局本机偏好，不污染公共规则                                                                                           |

### 冲突裁定

- 凭据边界：公共规则统一为“不上行、不写远端/仓库/用户可见输出；本地测试日志/报告按项目规则允许，核心是不发远端”。
- 版本 tag：公共规则只要求按项目发布约定打不可变 tag 并绑定提交；`<name>@<version>` 留 Uilo custom/project。
- 复用阈值：前端 UI 第二复用场景立即提取；通用函数按现有函数规范区分场景，避免与前端规则混淆。
- 移动端缩放：禁止聚焦自动放大、手动缩放与文本自适应膨胀；不禁止用户系统字号和显式根字号适配。
- 现有公共规则中的 Uilo 产品/工具/路径细节逐步迁到 custom/项目文档；定制只写差异，不整段复制公共正文。

## 高内聚低耦合文档归档

- 顶层按生命周期分：规则 `docs/agents`、参考 `docs/reference`、手册 `docs/runbooks`、记录 `docs/records`、历史 `docs/archive`；二级按领域分。
- 单一事实源：同一知识只有一个主归属，其他文档只引用；依赖方向为非规则文档 → `relatedRules` → 规则，规则不硬编码记录/手册路径。
- 默认最小落位：一个经验先落一个主文档，反复发生、跨生命周期或触发条件明显独立时才拆成规则 + 手册 + 记录组合；`local` 与 `records` 为叶子。
- 归档可达：为 `docs/archive/**` 增加默认外置索引 source（`docs/archive/index.md`，生成物忽略），保证归档文档不成为孤儿。
- 共享与本机分离：本机路径/账号/状态放 `*.local`；共享文档不写本机专属事实。

## 默认配置与预算

- `defaultRules` 删除独立 `常驻公共规则` 源；`公共规则` 源保留 `optional: true`，直接配置 `inline: ['core/task-execution', 'core/knowledge-capture']`，不手写 exclude；`项目定制` 保持 `custom: true`，inline 由 target 同步。
- `optional` 源内联选择器未命中时跳过，非 optional 源仍报错，兼容旧规则仓缺少新 core 文档的情况。
- 默认增加 `docs/archive` 外置索引源并加入 `.gitignore`。
- 根仓当前正文预算约 16 KB、规则索引约 80 条，新增知识沉淀正文需精简并实测；验证根 `AGENTS.md` 同时输出两个 inline 规则且不进入按需索引。

## 实施阶段与验收

1. 写入本方案与执行文档。
2. 扩展 `@uilo/config` 默认源；扩展 `agents-md` 的 inline custom target 同步、optional 选择器跳过、自动排除与测试；更新类型/文档。
3. 新增 `core/knowledge-capture` 与全局规则吸收文档；合并更新现有主题规则；同步核心/配置/定制文档与 README/计数。
4. 补齐归档索引源与忽略规则，构建生成索引。
5. 验证：`@uilo/config` 测试与 typecheck、`@uilo/cli-agents-md` 测试、`pnpm rules:agents` / `rules:agents:check`、`pnpm test:rules`、`pnpm repo-check`、`pnpm agents:minimal:check`、隔离 CLI 场景验证。
6. 未授权项保留：公共规则父仓 engineering 主题独立仓库注册、公开多语言配对 PR、提交/发布、全局规则源修改。
