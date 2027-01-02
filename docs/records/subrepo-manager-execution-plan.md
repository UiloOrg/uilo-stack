---
name: record-subrepo-manager-execution-plan
description: 记录：查看子仓管理器方案执行进度、待办与验收状态时使用（非规则，执行前核实）。
metadata:
  relatedRules: 'core/document-maintenance, engineering/architecture'
---

# 子仓库管理与规则挂载统合执行计划（2026-12-30）

> 状态：已实施（历史执行计划与验收清单；最终实现见 `docs/reference/architecture/overview.md` §29）
> 2027-01-01 注：其中纯 gitlink 直推、`ci:local`/`ci:public`、根 `release-gate`、旧 release-main 流程已由统一 CI/PR/Release 方案替代，见 `docs/runbooks/ci-pr-release.md` 与 `docs/records/ci-pr-release-migration.md`；旧条目仅作历史记录。
> 依据：`docs/reference/architecture/overview.md` §29（子仓库管理与规则挂载方案）
> 范围：通用 `@uilo/cli-subrepo-manager`、`.gitmodules` 子仓库管理、规则挂载、`BOOTSTRAP.md` 与 `AGENTS.md` 初始化、软链迁移清理、发布/hook/CI 门禁
> 约束：本次实施不自动 commit / push / publish；接入 PR + main 自动发布/部署流水线后，由受保护 main PR 合并且校验通过自动触发（首次接入前仍按人工指令）；并行会话改动与本机文件不得删除或覆盖

## 1. 目标与边界

- **统一子仓库管理**：`@uilo/cli-subrepo-manager`（CLI `uilo-subrepo`）是面向所有 submodule 的通用管理工具，管理公开、私有、代码与规则子仓库，不是“私有子仓库管理工具”。
- **继续使用原生 submodule**：全部规则与非规则子仓库继续在 `.gitmodules` 注册，保留 gitlink、`.git/modules` 和标准 Git submodule 结构；不引入 `.rulesmodules`。
- **权限控制**：私有/可选子仓库通过 `.gitmodules` 的 `update = none` 交给管理器按当前 Git 用户权限逐项初始化；未设置 `update = none` 但实际非公开的子仓库也要做权限判断并告警。
- **根仓唯一规则源**：`uilo-stack` 是完整 workspace 的唯一规则源；子仓在母仓内不初始化、不复制规则，也不保留规则软链。
- **职责分离**：通用子仓库管理负责同步、权限、缓存与 Git 操作；`uilo-agents-md` 只负责规则 `build` 与只读 `check`，不访问网络、不做权限判断、不 clone submodule。
- **真实目录与凭据边界**：所有 submodule 使用真实目录，禁止相对软链、目录软链和 JSON junction；私有仓库 URL、路径及 gitlink 允许入库，token、SSH 私钥、cookie、账号密码等凭据禁止入库或输出。
- **显式操作**：预留 `update`/`add`/`remove` 等生命周期命令，但 `sync` 不自动移动父仓 gitlink，不自动 commit/push，不自动删除或 reset 本地改动。
- **每仓一行脚本**：各仓统一配置 `"subrepo:sync": "uilo-subrepo sync"`，不复制通用脚本；规则仓按需在之后调用 `uilo-agents-md build`。
- **父仓初始化脚本**：根仓/聚合父仓保留受跟踪的初始化子仓脚本（改造 `scripts/init-workspace.mjs` 等，移除软链逻辑），用于初始化直接子仓；不把该脚本复制到每个子仓。BOOTSTRAP 保持 `pnpm install` 优先，后续按仓库类型调用父仓脚本或 `subrepo:sync`。
- **公开/私有规则策略**：公开规则保持标准 `.gitmodules` checkout；仅私有/定制规则设置 `update = none`。根仓/CI 使用 `--recursive` 并精确排除代码子仓的规则路径；原生递归 clone 可能拉取子仓公开规则（已确认接受）。

## 2. 前置审计历史记录

> 迁移已完成；以下为历史审计背景，现行状态见 `docs/reference/architecture/overview.md` §29。

- [ ] 记录当前 git 状态、分支与各仓未提交改动，识别并行会话文件。
- [ ] 枚举 `docs/agents`、`docs/agents.custom`、`docs/agents.project` 等路径下的剩余软链。
- [ ] 枚举已恢复的真实 submodule、gitlink、迁移脚本创建的复制目录。
- [ ] 核对当前迁移进度：旧记录为 793 条中处理约 475 条、恢复约 133 个真实 submodule，需以现场审计结果为准。
- [ ] 核对各仓 `.gitmodules` 条目与索引 gitlink 是否一致，确认公开/私有父仓及主题仓结构。
- [ ] 使用 `git status --ignore-submodules=none` 核对被本地 `.git/config` 的 `submodule.*.ignore=all` 隐藏的状态；记录本地 URL 与 `.gitmodules` 不一致、陈旧 submodule 配置、`.git/info/exclude` 规则条目；确认 `.gitmodules` 作为 URL/update 唯一真源。
- [ ] 核对根仓/子仓当前 `.gitmodules` 与 `.git/config` 的 URL 漂移、SSH/HTTPS 混用及本地规则链接配置，制定清理/`git submodule sync` 清单。
- [ ] 确认 `docs/agents` 下未公开主题 `api`、`desktop`、`identity` 当前是本地嵌套真实 Git 仓库（远端分别为私有 `agent-rules-api-zh` / `agent-rules-desktop-zh` / `agent-rules-identity-zh`），未写入 `docs/agents/.gitmodules`、无 gitlink，并由 `.git/modules/docs/agents/info/exclude` 隐藏；当前存在未提交文档改动，必须保留后迁移为 `update = none` 的私有 submodule。
- [ ] 检查已发布包/提交状态，不回滚、不改写已发布历史。
- [ ] 确认必须保留的本机文件：`docs/agents.local/credentials-registry.md`、`docs/agents.local/promotion-status.md` 及 `docs/*.local/` 本机目录；已有 frontmatter 与正文保持原样。
- [ ] 输出可回滚清理清单后再执行任何删除或替换。

## 3. `@uilo/cli-subrepo-manager` 功能设计

### 3.1 包与命令总览

- 包名：`@uilo/cli-subrepo-manager`，位于 `packages/cli/packages/subrepo-manager`。
- CLI：`uilo-subrepo`。
- 通用的退出码：`0` 完成且无致命错误；`1` 校验/初始化/网络/dirty 等错误；`2` 参数或用法错误。
- 人类可读输出遵循 CLI 国际化规范；`--json` 输出稳定英文状态码与原因码，不输出凭据。

```text
uilo-subrepo sync          初始化并同步全部/指定子仓库到父仓 gitlink
uilo-subrepo update        显式更新子仓库到远端分支最新提交（可选 stage）
uilo-subrepo status        查看子仓库本地状态与权限缓存状态
uilo-subrepo check         校验 .gitmodules、gitlink、路径与缓存规范
uilo-subrepo add           注册新子仓库（可标记权限控制）
uilo-subrepo remove        安全移除子仓库
uilo-subrepo permissions   权限缓存管理：list / refresh / clear
```

### 3.2 `sync`

```bash
uilo-subrepo sync [paths...]
```

- 默认处理当前仓库 `.gitmodules` 中的**全部子仓库**，不是只处理私有或 `update = none` 的条目。
- 以 `.gitmodules` 为 URL、path、branch、update 的 URL 真源；若本地 `.git/config` 存在 URL 漂移或陈旧配置，先通过 `git submodule sync` 或显式 `-c` 覆盖，禁止静默按旧本地 URL 探测/检出；`check` 要报告本地漂移。
- 支持路径过滤、`--recursive`（默认关闭；根仓/CI 及需要嵌套的父仓显式传入）、`--exclude <path>`（路径/glob，可重复，精确限定递归范围）、`--refresh-permissions`、`--cache-file <path>`、`--dry-run`、`--timeout <seconds>`、`--json`、`--verbose`、`--no-color`。
- 本地状态优先：
  - 已初始化且 HEAD 等于父仓 gitlink、工作区干净：`up-to-date`；普通条目不再做 Git 写入，但未设 `update = none` 的条目仍按可见性缓存/过期结果检查并告警；
  - 未初始化或 HEAD 不一致：准备初始化/对齐；
  - 有未提交修改：`dirty`，拒绝覆盖，不自动 reset；
  - 目标为软链、非空非 Git 目录或路径越界：`invalid`，不修改。
- 公开规则与普通有权限条目：使用原生 Git submodule 初始化并检出 gitlink 固定提交，保持标准 `.git/modules` 结构；公开规则保持标准 checkout，不设为 `update = none`。
- `update = none` 条目（仅私有/定制规则及按需私有子仓）：
  - 先做当前 Git 用户权限判断；
  - 有权限：初始化并检出 gitlink；
  - 明确无权限：跳过，`skipped-denied`，不视为致命错误；
  - 网络/服务异常：`error`，不得误判为无权限。
- 未设置 `update = none` 的条目也必须检查公开性：
  - 公开：按普通 submodule 正常处理，不告警；公开结果可缓存并设置 TTL；
  - 非公开：执行当前 Git 用户权限判断并输出告警；
    - 有权限：初始化，同时告警 `NON_PUBLIC_SUBMODULE_WITHOUT_UPDATE_NONE`；
    - 无权限：告警 `NON_PUBLIC_SUBMODULE_NO_PERMISSION`，跳过并按错误返回非零，因为该条未声明为可选；
  - 公开性检测：
    - HTTP(S)：使用无凭据、无交互、带超时的匿名只读探测；匿名探测必须隔离 credential helper、extraHeader、askpass、insteadOf 等认证来源，避免被 CI token 污染；匿名不可读但当前用户可读，判定为非公开；
    - SSH 或其他无法匿名探测的协议：执行当前用户权限检测，记录 `visibility = unknown`；未设置 `update = none` 时输出 `SUBMODULE_VISIBILITY_UNKNOWN` 告警；`sync` 告警但可继续，`check --online` 对该情形返回非零；
    - 初始化时遇到认证/权限失败也触发权限探测并输出缺少 `update = none` 的告警；
    - 401/403/仓库不存在类明确拒绝归 `denied`；429/5xx、DNS、TLS、超时等临时异常归 `error`，不得判定为私有，不作为无权限缓存。
- 覆盖 `update = none` 策略时优先使用原生 `git submodule update --init --checkout -- <path>`（或经测试的等效显式 checkout/`-c` 覆盖方式，兼容 name 与 path 不一致），不手写 `git clone` 绕过 submodule 配置。
- 递归处理：
  - `--recursive` 时，父仓初始化后解析其内部 `.gitmodules` 并继续处理；相对 URL 按 Git 规则正确解析；
  - 根仓/CI 显式递归规则父仓并精确排除 `packages/**` 等代码子仓的规则路径，避免管理器在母仓内误初始化子仓规则；
  - 公开规则保持标准 checkout 时，原生递归 clone 可能拉取子仓公开规则，按用户决定接受；私有/定制规则仍为 `update = none`。
- `--dry-run` 只输出计划，不修改工作树、不写缓存；可做只读缓存/探测但不落盘。
- `--refresh-permissions` 强制不读缓存，重新探测全部被选中条目的权限与可见性并覆盖写回。

### 3.3 权限探测与公开性判断

- 使用当前 Git 用户配置的 credential helper / SSH 凭证执行只读探测，例如 `git ls-remote`。
- 禁用交互提示（如 `GIT_TERMINAL_PROMPT=0`），设置超时，不触发认证弹窗或交互输入。
- 匿名公开性探测必须隔离认证环境：清空/禁用 credential helper、askpass、`http.<url>.extraheader`、GitHub Actions token 等来源，确保“匿名失败但当前用户成功”真实反映非公开；测试需注入假 credential helper/假 header 验证不会污染匿名结果。
- 权限结果分类：
  - `allowed`：可读取；
  - `denied`：明确认证/权限拒绝、仓库不可访问；
  - `error`：网络、DNS、TLS、超时、429/5xx 服务异常或未知错误。
- 只缓存 `allowed`/`denied`；`error` 永远不缓存为无权限。
- 公开性结果与权限结果关联存储；缓存结果允许但目前实际初始化失败时，重新探测并更新缓存。
- 不保存 token、密码、cookie、私钥或完整认证响应；日志输出前对 URL 凭据脱敏。

### 3.4 本地权限缓存

默认路径：`.uilo/subrepo-manager.cache.json`（加入 `.gitignore`，不提交；支持 `--cache-file <path>`）。递归处理时缓存集中写入顶层仓库/显式 `--cache-file`，避免在每个嵌套仓库生成未忽略的 `.uilo/` 导致工作区变脏。

```json
{
  "version": 1,
  "entries": {
    "<cache-key>": {
      "url": "https://github.com/UiloOrg/private-repo.git",
      "result": "allowed",
      "visibility": "restricted",
      "method": "git-ls-remote",
      "reason": "ok",
      "checkedAt": "2026-12-30T00:00:00.000Z",
      "expiresAt": "2026-12-31T00:00:00.000Z"
    }
  }
}
```

- 缓存键包含保留协议的规范化 URL 与本地用户身份指纹哈希（不存原始邮箱等敏感标识；隔离不同系统用户），HTTPS/SSH 不合并；允许 TTL 配置，默认建议 24 小时。
- 缓存保存 `public`/`restricted`/`unknown` 可见性结果，随权限结果过期/强制刷新重测。
- 缓存文件损坏或版本不匹配时自动忽略并重建；写入使用临时文件 + 原子替换，必要时加进程锁，避免并发损坏；文件权限限制为当前用户。
- `--refresh-permissions`、`permissions refresh` 必须完全绕过缓存读取并覆盖写回；`--cache-file` 指向非本工具/符号链接路径时拒绝清理或写入，避免误删。

### 3.5 `status`

```bash
uilo-subrepo status [paths...] [--recursive] [--json]
```

- 只读、不联网、不修改缓存。
- 展示全部或指定子仓库：path、URL、branch、update 策略、gitlink SHA、当前 HEAD、本地状态（`up-to-date` / `outdated` / `missing` / `dirty` / `invalid`）、dirty/untracked 情况、缓存权限状态（`allowed` / `denied` / `unknown` / `expired`）与可选嵌套状态。

### 3.6 `check`

```bash
uilo-subrepo check [--recursive] [--online] [--json]
```

- 默认只读、不联网；`--online` 才执行公开性/权限检查。
- 校验 `.gitmodules` 语法、重复路径/名称、空字段、非法 URL、URL 内嵌凭据、路径越界/祖先软链、条目与索引 gitlink（mode `160000`）一一对应、无孤立/缺失 gitlink、目标路径不合法、name 与 path 可不一致、缓存文件未被追踪；区分合法未初始化（`update = none` 缺失可跳过提示）与普通条目缺失错误。
- 检查本地 `.git/config` 的 URL 漂移、`submodule.*.ignore=all`、陈旧 submodule 配置与 `.git/info/exclude` 规则残留，并输出修复建议（不自动改配置）。
- `--online` 检查未设置 `update = none` 的公开性：非公开或 `visibility = unknown` 时返回非零并输出与 `sync` 对应的告警；CI 可用 `--online` 阻止公开仓混入非受管/非公开子仓库。

### 3.7 `update`、`add`、`remove`

- `uilo-subrepo update [paths...]`：显式将子仓库工作树更新到远端分支最新提交；默认不更新父仓指针，`--stage` 时才暂存父仓新 gitlink；不自动 commit；dirty 默认拒绝；`update = none` 无权限条目跳过/告警规则与 `sync` 一致；未初始化条目先按 `sync` 初始化。
- `uilo-subrepo add <url> <path>`：校验后执行 `git submodule add`，支持 `--branch`、`--permission-gated`（注册并设置 `update = none`，先做权限判断）；非 `--permission-gated` 遇到非公开 URL 告警；不自动 commit；失败回滚 `.gitmodules`、索引、工作区与 `.git/modules`，并说明暂存状态。
- `uilo-subrepo remove <path>`：默认拒绝 dirty 子仓库；`--force` 才强制，但检查未推送提交、本地分支、stash，存在时拒绝或先归档备份；默认保留 `.git/modules`，只有显式 `--purge` 才清理；执行 deinit、移除父仓 gitlink/工作区目录并明确删除结果 stage 状态；不自动 commit、不删除远端。
- 首期优先保证 `sync`/`status`/`check`/`permissions` 稳定；`update`/`add`/`remove` 在同一包内按测试覆盖后启用，禁止绕过 dirty/数据保护。

### 3.8 `permissions`

```bash
uilo-subrepo permissions list [--json]
uilo-subrepo permissions refresh [paths...] [--all]
uilo-subrepo permissions clear [paths...] [--all]
```

- `list`：查看缓存条目、权限/公开性结果、检测/过期时间；不显示凭据。
- `refresh`：绕过缓存重新探测并写回，不执行 checkout；默认覆盖权限控制条目，`--all` 覆盖全部条目。
- `clear`：清空指定或全部缓存条目。

### 3.9 输出、告警与退出码

统一结构：

```json
{
  "ok": true,
  "actions": [
    {
      "path": "packages/runtime/launcher",
      "status": "initialized",
      "permission": "allowed",
      "visibility": "restricted",
      "warning": "NON_PUBLIC_SUBMODULE_WITHOUT_UPDATE_NONE",
      "reason": "ok"
    }
  ],
  "summary": {
    "total": 12,
    "upToDate": 10,
    "initialized": 1,
    "skippedDenied": 0,
    "dirty": 0,
    "invalid": 0,
    "error": 0
  }
}
```

告警原因码至少包括：

- `NON_PUBLIC_SUBMODULE_WITHOUT_UPDATE_NONE`
- `NON_PUBLIC_SUBMODULE_NO_PERMISSION`
- `SUBMODULE_VISIBILITY_UNKNOWN`
- `SUBMODULE_DIRTY` / `SUBMODULE_INVALID`

对非公开但缺少 `update = none` 的条目，输出修复建议但不自动改文件：

```bash
git config -f .gitmodules submodule.<name>.update none
uilo-subrepo sync
```

### 3.10 安全约束

- 不覆盖 dirty 子仓库、不自动 reset、不自动删除本地提交。
- 不通过软链读写目标路径；目标非空且不是合法 Git 仓库时报错。
- 不修改全局 Git 配置、不自动 commit/push/tag、不保存凭据。
- 多个条目独立报告结果；单条无权限不阻断其他可访问条目的初始化；结构校验先完整预检再写入。
- 网络异常和结构校验错误需返回非零，保证 pre-commit/CI 可阻断。
- 退出码补充：`sync` 对未设置 `update = none` 的非公开/未知条目按上述规则告警/非零；`update = none` 无权限跳过为 0；`check --online` 对未设 `update = none` 的非公开或 `visibility = unknown` 条目返回非零；`status` 本身只读报告，只有配置/使用错误返回非零；dirty/invalid/结构错误/初始化失败返回非零。

## 4. `.gitmodules` 与 workspace 迁移

- [ ] 根仓恢复并保持 `docs/agents`、`docs/agents.custom` 为真实规则仓检出；全部继续使用 `.gitmodules` 与 gitlink，不创建 `.rulesmodules`。
- [ ] 仅私有/定制规则与按需私有 submodule 在 `.gitmodules` 设置 `update = none`；公开规则及其他公开条目保持标准 checkout。非公开但未设置 `update = none` 的条目由 `sync` 权限判断并告警，迁移中应补齐配置。
- [ ] `docs/agents` 下本地未公开主题 `api`、`desktop`、`identity` 迁移为私有规则 submodule：在 `.gitmodules` 声明私有 URL、提交 gitlink 并设置 `update = none`，由权限控制同步；迁移前保留现有本地目录，若缺少私有远端先补远端，禁止仅靠本地隐藏目录作为最终态。
- [ ] 根仓/规则父仓/叶子子仓统一检查 `.gitmodules`、路径、URL 与 gitlink，迁移 `docs/agents*` 软链与复制目录到真实 submodule。
- [ ] 清理本地 `.git/config` 与 `.git/info/exclude` 漂移：`submodule.*.ignore=all`、与 `.gitmodules` 不一致的 URL、陈旧 submodule 配置、软链残留；使用 `git submodule sync`/显式 `-c` 保证 `.gitmodules` 为真源；保留本机敏感排除项。
- [x] 子仓清理规则软链与迁移复制目录；保留原生 `.gitmodules` 声明和 gitlink；母仓内不初始化规则工作树。
- [ ] 各仓 `package.json` 增加一行 `"subrepo:sync": "uilo-subrepo sync"` 并配置对应依赖/workspace 引用策略。
- [ ] 保留并改造父仓初始化子仓脚本（`scripts/init-workspace.mjs` 或等价脚本）：移除软链逻辑，负责初始化直接子仓，不复制到子仓；BOOTSTRAP 保持 `pnpm install` 优先，真实全新 clone 必须按 BOOTSTRAP 顺序验证通过，若 workspace 依赖导致 install 失败，调整父仓依赖/脚本解决，不引入每仓 shim。
- [ ] 各仓 `.gitignore` 继续忽略 `.uilo/` 缓存与 `/AGENTS.md`（避免生成物被误提交）；最小 `AGENTS.md` 通过 `git add -f AGENTS.md` 作为受跟踪初始引导提交，clone 后存在该最小文件；`AGENTS.md` 被构建覆盖后由 `pre-commit`/`repo-check` 校验暂存内容仍为最小引导模板，禁止提交生成后的完整规则；`BOOTSTRAP.md` 正常受跟踪。
- [ ] 清理或改造旧软链方案：`scripts/rules-link.mjs`、`pnpm rules:link` 与依赖其的初始化逻辑；改造 `scripts/repo-check.mjs` 检查软链、`.gitmodules`、本地 `.git/config` 漂移、缓存、生成物、凭据和越界路径。
- [ ] 修改 gitlink 使用安全方式（如 `git update-index --cacheinfo 160000,...` 或明确 submodule 操作），禁止用 `git add -A` 将 gitlink 误转为软链。
- [ ] 根仓/CI 使用 `--recursive` 并精确排除 `packages/**` 等代码子仓规则路径；公开规则保持标准 checkout，原生递归 clone 可能拉取子仓公开规则（已接受）；子仓私有/定制规则保持 `update = none`。

## 5. 规则改造、`BOOTSTRAP.md` 与 `AGENTS.md` 初始化

### 5.1 文件职责与覆盖规则

- **最小 `AGENTS.md`（受跟踪、需要提交）**：根仓与各子仓都提交最小 `AGENTS.md`，只做一件事：声明必须先完整阅读 `BOOTSTRAP.md` 并给出链接，让 Agent 在初始化前强制进入引导文档；不写规则正文、不重复触发矩阵。
- **`BOOTSTRAP.md`（受跟踪、固定不被构建覆盖）**：根仓与各子仓刚被克隆时使用的最基础初始化引导，只给安装依赖、同步子仓库、构建规则与建议切换新会话使新 `AGENTS.md` 生效的最短步骤；不做当前位置判断或长流程说明；内容模板见 §5.2。
- **生成后的 `AGENTS.md`（构建覆盖工作区版本、不提交）**：运行 `uilo-agents-md build` 后，`AGENTS.md` 被生成的完整规则覆盖（根仓为 workspace 统一入口，子仓独立构建为本仓入口）；生成内容中的必读门禁按规则来源指向下方规则文档与按需索引。生成后的完整版本禁止提交、禁止手改；提交的始终是 §5.2 的最小引导版本。
- **不再使用 `AGENTS.generated.md`**：初始化说明由受跟踪最小 `AGENTS.md` 指向受跟踪 `BOOTSTRAP.md`，完整规则在构建后覆盖同路径 `AGENTS.md`。
- 根仓与子仓 `.uilo/` 缓存与 `/AGENTS.md` 继续加入 `.gitignore`；最小 `AGENTS.md` 通过强制添加受跟踪并随 clone 存在（`.gitignore` 主要避免未跟踪生成物/新生成物入库，Git 对已跟踪文件的生成修改仍需门禁拦截）；`BOOTSTRAP.md` 正常受跟踪；`repo-check`/pre-commit 阻断提交生成后的完整 `AGENTS.md`。
- 根仓/子仓 README、仓库模板与协作入口同步指向 `BOOTSTRAP.md` / 最小 `AGENTS.md`，保证新会话或独立 clone 可先发现初始化说明。
- `BOOTSTRAP.md` 完成基础初始化后指向本仓生成的 `AGENTS.md`（按其必读门禁与按需索引继续），不复制规则正文，不新增第二触发矩阵。

### 5.2 最小 `AGENTS.md` 与 `BOOTSTRAP.md` 内容模板

根仓与子仓提交的最小 `AGENTS.md`：

```md
# 必读

必须先完整阅读 [BOOTSTRAP.md](./BOOTSTRAP.md)，按其中流程完成子仓库同步与规则构建后再开始工作。

> 本文件是受版本控制的初始化引导。运行 `uilo-agents-md build` 后会被完整规则覆盖；生成结果不提交，禁止手改。
```

按**仓库角色**（根仓 / 父仓 / 叶子仓）与**项目类型**（pnpm/Node、Rust/Cargo、纯规则仓等）维护受跟踪 `BOOTSTRAP.md` 模板；均保持刚克隆时使用、无当前位置判断、`pnpm install`（或对应类型安装命令）优先。

#### 根仓模板（workspace 根）

````md
# 初始化引导（BOOTSTRAP）

新克隆根仓后，在仓库根目录执行：

```bash
pnpm install
pnpm subrepo:sync
pnpm exec uilo-agents-md build
```

`pnpm subrepo:sync` 由根仓保留的初始化脚本执行，递归同步根仓规则与代码子仓，并排除代码子仓内规则路径。

完成后建议开启新会话，使新生成的 `AGENTS.md` 生效，再开始工作。
````

#### 父仓模板（聚合仓/组件父仓）

````md
# 初始化引导（BOOTSTRAP）

新克隆父仓后，在仓库根目录执行：

```bash
pnpm install
pnpm subrepo:sync
pnpm exec uilo-agents-md build
```

`pnpm subrepo:sync` 使用 `--recursive` 同步本仓子仓库/submodule，并遵守 `.gitmodules` 中的 `update = none` 权限策略。

完成后建议开启新会话，使新生成的 `AGENTS.md` 生效，再开始工作。
````

#### 叶子仓模板（独立库/组件仓）

````md
# 初始化引导（BOOTSTRAP）

新克隆仓库后，在仓库根目录执行：

```bash
pnpm install
pnpm subrepo:sync
pnpm exec uilo-agents-md build
```

完成后建议开启新会话，使新生成的 `AGENTS.md` 生效，再开始工作。
````

#### 项目类型模板差异

- **pnpm/Node（JS/TS/Vue）**：使用上述对应角色的三步模板。
- **Rust/Cargo（如 shell）**：使用该仓实际安装/初始化的极简命令（如 `cargo fetch`），不套用无效 pnpm 命令；若仓库提供规则同步/构建工具，再执行对应命令；无规则初始化步骤时仅保留实际需要的命令。
- **纯规则主题仓（无 package/Cargo）**：写“无需初始化”，直接读取规则；若作为规则父子仓由外层同步，则在模板中仅说明由外层 `subrepo:sync` 管理。
- **父仓通用约束**：父仓初始化脚本受跟踪并保留，不复制到每个子仓；若真实全新 clone 验证发现安装步骤因依赖缺失失败，应调整父仓依赖/脚本使 install 优先成立，不得通过每仓 shim 规避。

### 5.3 规则注册与权限

- 公开、定制、私有规则全部使用原生 `.gitmodules`；仅私有/定制父仓与主题设置 `update = none`，公开规则保持标准 checkout；原生递归 clone 可能拉取子仓公开规则（已确认接受）。
- 规则父仓/主题子仓的 `.gitmodules` 与嵌套关系保持原生结构；根仓 `docs/agents`、`docs/agents.custom` 作为规则父仓管理，子仓独立 clone 按自身 `.gitmodules` 管理所需主题；根仓/CI 同步时显式递归规则父仓并精确排除代码子仓规则路径。
- `docs/agents` 下未公开的 `api`、`desktop`、`identity` 主题不在最终态保持本地隐藏目录：为它们建立/绑定私有远端后作为 `.gitmodules` 私有条目并设置 `update = none`，由权限控制同步；迁移时先保留本地内容。
- 删除本地 `.git/config` 漂移与 `.git/info/exclude` 规则残留，`git submodule sync`/显式 `-c` 确保 `.gitmodules` 为 URL 真源；保留受保护的本机排除项。
- 不存在 `.rulesmodules`；已写入架构草稿的 `.rulesmodules`/`uilo-agents-md bootstrap` 方案已取消。
- 无权限用户执行公开子仓的独立 clone：公开规则正常同步，`update = none` 私有/定制条目跳过；非公开未设 `update = none` 条目被检测并告警。
- 根仓与规则使用仓将关键公共/项目规则源设为 `optional: false`（必需），私有/定制源保持可选；必需规则缺失时 `uilo-agents-md build/check` 直接失败并提示执行 `pnpm subrepo:sync`。同步需更新相应 `uilo.config.*`、`@uilo/config` 默认源或规则配置测试。

### 5.4 命令衔接

- 所有 pnpm 仓初始化流程为 `pnpm install` → `pnpm subrepo:sync` → `pnpm exec uilo-agents-md build`；根仓 `subrepo:sync` 调用根仓初始化脚本（递归并精确排除代码子仓规则路径），父仓脚本调用 `uilo-subrepo sync --recursive` 同步本仓子仓，叶子仓直接调用 `uilo-subrepo sync --recursive`；BOOTSTRAP 模板按根仓/父仓/叶子仓及项目类型分开维护；不再保留未定义的 `rules:bootstrap` 组合脚本。
- 初始提交最小 `AGENTS.md` → 读取 `BOOTSTRAP.md` → 初始化并构建后 `AGENTS.md` 被完整规则覆盖（仅工作区结果，不提交）；`BOOTSTRAP.md` 不被构建写入或覆盖。
- 最小 `AGENTS.md` 提交策略：生成的完整内容保留在工作区供 Agent/新会话读取；`pre-commit` 校验暂存区 `AGENTS.md` 必须等于最小模板，否则拒绝暂存生成版；提供显式 `restore-min` 方法恢复最小模板；`release` 的干净检查豁免/临时恢复该文件；规则校验在生成态执行，避免最小态 `check` 误报。
- `uilo-agents-md` 保持纯 `build` / 只读 `check` / `--workspace`，不访问网络、不 clone、不做权限判断、不调用子仓库管理工具。
- `uilo-agents-md check` 保持只读；规则文档缺失时仅提示先执行父仓初始化脚本/通用子仓库同步或读取 `BOOTSTRAP.md`。
- 母仓内子仓不运行规则同步；workspace 根统一使用根仓规则；`--workspace` 规则发现不得把空 `docs/agents` 目录误判为已初始化规则根，相关发现逻辑与测试需同步调整。
- `uilo-agents-md build` 的生成标题/必读门禁应明确“生成物、构建会覆盖”，不得把静态初始化说明写进生成物；静态初始化内容只来自 `BOOTSTRAP.md`。

### 5.5 规则与文档同步

- 公共规则与项目定制规则成对更新：
  - `core/document-system`：`.gitmodules`、`update = none`、通用子仓库管理与权限缓存、非公开未标记告警；
  - `engineering/architecture`：根仓唯一规则源、母仓子仓不挂载、真实 submodule、禁止软链、独立 clone 流程；
  - `core/document-maintenance`：URL 可提交、凭据禁止入库、缓存/生成物忽略、原生 submodule 约定；
  - `release/publish`：发布顺序、非 patch 原因、`prepublishOnly`；
  - `testing/pre-release` 与测试规则：补足子仓库权限/告警、独立 clone 和 AGENTS 初始化验收。
- 删除或标记旧规则软链双模式说明为已废止；明确改写与新方案冲突的现行规则：定制/私有不得进入公开 `.gitmodules`/gitlink、只用软链挂载等约束；在实施规则/仓库迁移前先完成对应规则文档的过渡说明，避免实施过程违反当前规则。
- 文档体系内除 README/AGENTS 外所有文档必须有合法 frontmatter，校验失败即阻断；非规则文档通过 `index` 标识并保持 `relatedRules` 关联基线回归。
- 保留并核对并行 USB 会话生成的 `docs/agents.local/credentials-registry.md`、`promotion-status.md` 正文与 frontmatter，不删除、不移动、不提交其敏感内容。

## 6. Git Hook、npm Hook、CI/CD 与发布方案（适配私有/未发布依赖）

### 6.1 行业成熟实践与当前架构取舍

成熟开源项目通常采用分层门禁，避免所有检查压在单一 hook：

- `pre-commit`：快速、确定性、只处理暂存内容（格式化、lint-staged、密钥扫描、`AGENTS.md` 最小模板检查）。
- `commit-msg`：提交信息规范/项目要求的变更说明校验（如非 patch 原因字段）。
- `pre-push`：受影响包测试、typecheck、规则/仓库检查等中等成本校验。
- CI：完整 lint、typecheck、test、build、规则校验、文档构建、发布前门禁、跨平台/集成测试；PR 快速反馈，main/tag 执行发布门禁。
- npm hooks：`prepare` 安装本地 hooks/必要时构建；`prepack` 构建发布产物；`prepublishOnly` 做最终发布前校验；避免旧 `prepublish` 和重副作用 `postinstall`。
- 私有/未发布依赖不进入公开 PR 的硬依赖：采用“公开安全 CI + 受信任完整 CI + 本地/内网预检”分层，未发布包先在受信任流水线打 tarball/发布内网 registry，再运行依赖它们的集成/发布任务。

当前项目适配约束：

- 根仓与 120+ 子仓为多仓库/多 submodule workspace，包含公开与私有规则/代码子仓；本地与远端 CI 可见范围不同。
- 私有规则通过 `.gitmodules` 的 `update = none` 和 `uilo-subrepo sync` 按权限获取；公开 CI 无私有 token。
- 多个包尚未发布或仍依赖 workspace 内部包（`workspace:^`），公开远端 CI 不能假设 npm 可安装全部依赖。
- 最小 `AGENTS.md` 受跟踪且被 `.gitignore` 覆盖；构建会覆盖工作区版本但禁止提交生成版。
- 目标流程为 PR 合并到受保护 main 且校验通过后自动发布/部署；首次接入前仍按人工指令，不允许绕过 PR/checks 直接发布。

### 6.2 Git Hook 方案（simple-git-hooks，保留不换 Husky）

- 根仓及各可独立提交子仓统一 `prepare: simple-git-hooks` 安装 hooks；不将 hook 安装依赖 `postinstall` 副作用。
- `pre-commit`（提交门禁）：
  1. 仅检查暂存文件：format/lint-staged、必要配置/文档检查；
  2. 最小 `AGENTS.md` 检查：暂存内容必须是模板（拒绝构建生成的完整规则），`BOOTSTRAP.md` 不得缺失/被忽略；
  3. `.gitmodules`/规则注册轻量检查：无软链、无凭据 URL、私有/定制条目 `update = none`、无未登记规则目录；
  4. 根仓/受规则约束仓执行 `uilo-agents-md check`（生成态）；子仓执行自身 `check`。
- `pre-push`（本地全量门禁）：
  1. 运行 `uilo-subrepo check --online`（当前环境有权限时）与 `repo-check`；
  2. 运行受影响包/规则/文档测试与 typecheck/build；
  3. 根仓可运行 `ci:local`；需要完整私有依赖/未发布 workspace 依赖时只在本机或受信任环境执行。
- 可选的 `commit-msg`：校验非 patch 版本变更的发布原因字段或项目约定提交格式；不强制引入未采用的历史/git 约定。
- 当前用户要求“提交前校验”的严格模式：将 `ci:local` 作为根/关键仓 `pre-commit` 的显式全量门禁（可接受耗时），但允许用 `UILO_HOOK_MODE=fast` 在开发期只跑暂存门禁；合并/发布前必须跑 `pre-push`/CI 全量。默认必须在最终提交前完成全量门禁，不得通过跳过 hook 规避。
- `uilo-subrepo check` 与最小 `AGENTS.md` 检查必须纳入所有拥有规则挂载 repos 的 hook 或等价 CI 任务，避免只在根仓生效。
- 禁止 hook 自动修改用户未暂存文件、自动提交或在失败时静默清理；失败保留现场并输出修复命令。

### 6.3 npm Hook 方案

- 所有可发布包统一生命周期：
  - `prepare`：仅安装本地 hooks/必要的本地开发准备；不在 prepare 中访问网络或接入私有 submodule 权限逻辑；
  - `prepack`：执行构建（仅生成发布所需 `dist`/产物）；
  - `prepublishOnly`：执行该包 tests、typecheck、lint、规则校验/必要的 `npm pack --dry-run` 检查；不得再调用外部发布或自动 commit；
  - 不使用已废弃的 `prepublish`。
- 根仓：`prepare` 只运行 `simple-git-hooks`；`postinstall` 不再承担重规则/子仓初始化副作用（子仓同步由显式 BOOTSTRAP/`subrepo:sync` 完成，避免安装阶段隐式网络/权限行为）。
- 发布包清单统一校验 `files`、`bin`、`exports`、`publishConfig`、`prepublishOnly`/`prepack`；发布前 `npm pack` 复现并修复已知 `@uilo/cli-agents-md` bin 警告。
- 版本语义：修复/重发 patch、新功能 minor、破坏性 major；非 patch 必须在 CHANGELOG/发布提交说明写原因。
- 已发布 `@uilo/config@1.1.0`、`@uilo/cli-agents-md@1.1.0` 不回滚、不改写 tag；`@uilo/i18n`、`@uilo/kit-i18n` 现有包名与 `uilo-i18n` bin 保留。
- 发布顺序固定：检查目标代码/文档已提交（最小 `AGENTS.md` 生成态豁免）→ 测试/typecheck/lint/规则校验/构建 → 重建并更新 CHANGELOG、README/文档/版本文件 → 提交这些文件 → 打 tag → 正式发布 → 发布后校验版本、tag、registry 与 `npm view`。
- 新包 `@uilo/cli-subrepo-manager` 按新流程首次发布；首次自举可在接入 main 自动发布前人工执行，后续随 main PR 合并自动发布；未发布前以 workspace/本机 tarball 验证，不要求公开 CI 可安装。

### 6.4 CI/CD 分层方案（适配未发布与私有依赖）

将门禁拆为三层脚本/工作流，公开远端 CI 不依赖未发布包或私有 token：

1. **`ci:public`（公开安全，GitHub 托管 runner，PR/主分支）**
   - 仅执行不依赖私有/未发布包的静态与测试：`format:check`、根 lint、规则/仓库/文档检查、公开 packages 单元测试、文档站构建；
   - checkout 不持久化 token；只拉公开规则/代码；不要求 `UILO_RULES_TOKEN`；
   - 对缺失的私有/未发布项目输出明确 `SKIPPED reason=private-or-unpublished` 报告，不伪装成通过；
   - workflow paths 纳入 `packages/**`、`docs/**`、`.gitmodules`、`AGENTS.md`、`BOOTSTRAP.md`、`package.json`、lockfile、workspace 配置与 workflows。
2. **`ci:full`（受信任/自托管 runner 或受保护分支 + secrets）**
   - 使用 `UILO_RULES_TOKEN`/内部凭证按权限执行 `uilo-subrepo sync --recursive`（根部精确排除代码子仓规则路径）；用临时隔离 credential 配置，避免 CI token 污染匿名公开性探测；
   - 执行完整 lint/typecheck/test/build、`uilo-subrepo check --online`、非公开告警验收、私有规则与私有代码子仓集成测试、文档站部署；
   - 无权限/无 token 的 PR 分支走 `ci:public`，不阻塞公开贡献者；私有仓库内部 PR 可在受信任 runner 跑完整流程。
3. **`ci:local`（本地/发布前完整门禁）**
   - 与受信任 CI 共用同一脚本清单但允许本机凭证、真实 workspace 与 isolate 临时缓存；
   - `pre-push`/发布前必须通过或明确记录跳过项与原因；`ci:local --json` 输出机器可读汇总用于 Agent/发布报告。
   - 提供 `ci:matrix` 声明哪些 job 依赖：`public` / `private-token` / `unpublished-workspace` / `self-hosted`，工作流只运行当前条件可执行的 job。

### 6.5 未发布依赖与私有仓库的处理

- **workspace 内部包**：CI 内使用 `pnpm install --frozen-lockfile` + workspace 链接；未发布包依赖通过 workspace 拓扑构建，不要求先发公网 npm。
- **尚未发布但需独立安装验证的包**：在受信任 CI/本地 `publish:internal` 阶段先 `pnpm pack` 生成 tarball 并发布到内网 registry（现有 `publish:internal`/`registry:*` 脚本）再验证；公开 CI 仅验证可公开的打包元数据与单元测试，标记 `unpublished`。
- **私有依赖/私有规则**：默认用 `update = none`，由 `uilo-subrepo sync` 按权限初始化；无权限时跳过并报告；关键私有依赖只进入受信任 job，不放宽公开 job 断言。
- **GitHub Actions 安全**：
  - public job 用 `persist-credentials: false`，不使用私有 tokens；私有 job 使用环境级 secrets 与最小权限；
  - 匿名公开性探测隔离 CI 注入的 auth header/credential helper；`check --online` 仅在受信任 job 阻断；
  - PR from fork 不读取 secrets，不触发发布；main 自动发布仅在 PR/required checks 通过后由受保护 workflow 执行，结合受保护 environment、受信任 runner 与最小权限 secrets；
  - 文档站 Pages 与 CLI 文档站部署保留独立 workflow，成功提交后验证 HTTP 状态。
- **发布工作流阶段**：`prepare/build/test → changelog+生成文档提交（人工/受控 bot）→ tag → publish（prepublishOnly 再验证）→ verify registry/tag → docs deploy`；失败不重试覆盖已发布版本，按新 patch 版本重走流程。
- **依赖发布顺序**：私有/内部 registry 先发 `@uilo/config` 基础包，再发依赖它的 CLI/publish/agents-md/subrepo-manager，最后发消费包；发布矩阵按 workspace 拓扑排序，禁止并行发布存在依赖关系的包。

### 6.6 验证与验收

- 新增/更新脚本：`ci:public`、`ci:full`、`ci:local`、`ci:matrix`（或等价 `local-ci.mjs` 参数），并各自有失败/跳过语义说明。
- 模拟三种环境验收：无 token 公开环境（public 通过、私有/未发布显式跳过）、有 token 受信任环境（full 通过、权限/告警正确）、无权限开发机（可选规则跳过、关键源失败提示）。
- 验证 hooks：pre-commit 暂存违规失败、最小 `AGENTS.md` 违规被拒、pre-push 全量失败阻断；`prepare` 不产生网络/自动提交副作用。
- 验证 npm hooks：`prepack` 生成产物、`prepublishOnly` 执行校验且不重复发布、`npm pack --dry-run` 清单正确。
- 验证发布脚本顺序、非 patch 原因、生成文档提交、tag/publish 后校验与失败恢复策略。
- workflow paths 覆盖规则/子仓/文档变更；公开 CI 无 secrets 泄漏；私有 job 的 token 不输出、不污染匿名探测。

### 6.7 分支管理与 PR 流程

- **主干策略**：`main` 为唯一受保护主干，不设长期 `develop`；功能/修复分支短生命周期：
  - `feat/<scope>-<desc>`、`fix/<scope>-<desc>`、`chore/<scope>-<desc>`、`docs/<scope>-<desc>`、`release/<pkg>-<version>`、`hotfix/<scope>-<desc>`。
  - PR 合并后删除分支；禁止直接向 `main` 推送（仅受控自动发布 bot 可创建 tag/release，不得绕过 PR 修改业务代码）。
- **GitHub 组织/仓库规则集（Rulesets）**：
  - `main` 要求 PR 合并、至少 1 个 review（关键区域 CODEOWNERS 审批）、Conversation resolution、禁止 force-push/删除分支、要求分支为最新或启用 merge queue 时更新；
  - 必需检查至少包含 `ci:public`（公开安全集）与适用时的 `rules/docs` 检查；私有完整检查作为受信任分支/环境门禁；
  - 管理员或发布 app 的绕过范围显式列出并定期审计；启用 secret scanning、push protection、Dependabot/Renovate 依赖与 Actions 更新。
- **PR 模板与元数据**：
  - `.github/PULL_REQUEST_TEMPLATE.md`：变更摘要、影响范围（根/子仓/规则/文档/发布）、测试与证据、是否修改 `.gitmodules`/子仓指针、是否更新 `AGENTS.md` 最小模板/`BOOTSTRAP.md`、CHANGELOG 与版本影响（patch/minor/major；非 patch 必须写原因）、权限/私有依赖影响、回滚方案。
  - PR 标题/提交遵循约定式摘要（如 `feat(scope): ...`、`fix(scope): ...`），但 release 版本由仓库版本字段/CHANGELOG 决定，不依赖标题猜测；
  - 标签建议：`release:patch|minor|major`、`needs-private-ci`、`docs`、`rules`、`skip-release`；标签仅辅助识别，最终必须通过脚本校验版本与 CHANGELOG 一致性。
- **CODEOWNERS 与受影响检查**：
  - `.github/CODEOWNERS` 覆盖根脚本/发布/CI、`packages/cli/packages/publish`、规则 `docs/agents*`、平台/runtime/kit 关键路径；子仓各自维护 CODEOWNERS 或在组织级自动继承；
  - PR CI 使用路径过滤 + 受影响包检测（Turbo/workspace）运行相应 lint/typecheck/test/build 与规则/文档检查，根/公共脚本变更触发根全面检查。
- **子仓与父仓协作流程（gitlink 不走 PR）**：
  - 子仓改动先在其独立仓完成分支/PR/合并；父仓只更新 submodule gitlink 指针，**不为纯 gitlink 更新创建 PR**。
  - 纯 gitlink 更新通过专用自动化/GitHub App 直接推送 `main`（ruleset 仅对专用 App 配置绕过，人类业务/规则/文档/CI 改动仍须 PR）；推送前校验 diff 只包含 `160000` gitlink 条目，禁止夹带普通文件、`.gitmodules` 配置或 `.gitignore` 修改；推送后 `verify-gitlink-commit` workflow 再次校验并通知异常，违规则停止后续发布/告警。也可由本机维护者使用受控脚本执行同一校验后直接推送。
  - 同一变更跨多仓时列明顺序：规则/基础包仓 PR → 发布/内部版本 → 父仓 gitlink 直接更新；gitlink 推送触发 main 校验并邮件通知结果。
  - 自动依赖 PR（Dependabot/Renovate）走同类 PR 检查；仅低风险依赖可在 required checks 通过后自动合并，涉及发布脚本/权限/规则/CI 不自动合并，也不绕过人工审查要求。
- **PR 检查与人工审查通知**：
  - PR 提交/更新（opened、synchronize、reopened、ready_for_review）触发 required checks；检查全部通过后自动发送邮件给配置的审查人（`REVIEW_EMAIL`/SMTP secrets 或 GitHub 原生通知），内容包含 PR 链接、提交 SHA、检查结果、变更包/规则/文档范围、gitlink/私有依赖影响与风险提示。
  - 邮件只做通知，不自动合并/不自动发布；PR 必须由用户人工审查、批准并手动合并（或按人工操作合并）；检查失败不发送“通过”邮件，保留失败详情与重跑入口。
  - 邮件通过受保护 secrets（SMTP/API）+ environment 发送，不记录 token/收件人敏感信息到日志；fork PR 只在可信 workflow_run 中通知，不在 fork 代码中读取 secrets。
  - 邮箱配置复用 `iphone-rush/server/.env` 的 `SMTP_HOST`、`SMTP_PORT`、`SMTP_SECURE`、`SMTP_USER`、`SMTP_PASS`、`SMTP_FROM`（已配置为仓库加密 secrets，`REVIEW_EMAIL` 同现有通知邮箱）；凭据不写入仓库或日志。
  - npm 发布使用 GitHub Actions OIDC trusted publishing（`id-token: write`，`NPM_CONFIG_PROVENANCE=true`，不再依赖 `NPM_TOKEN`）；需在 npm 包 Trusted Publisher 配置中填写 GitHub 组织 `UiloOrg`、仓库 `uilo-stack`、workflow `release-main.yml`、environment `release-confirm`（各发布包分别配置或通过 npm 组织策略统一配置）。
  - GitHub `main` 规则集推荐：要求 PR、review、必需 checks、禁止强推/删除；绕过 actor 仅保留仓库管理员（应急/gitlink）与专用 GitHub App `uilo-automation`（Contents read/write）；Actions 默认 GITHUB_TOKEN 不加入绕过。GitHub App 以短时 token 供 release/gitlink 自动推送，secrets 使用 `AUTOMATION_APP_ID` + `AUTOMATION_APP_PRIVATE_KEY`，避免长期 PAT；配置后再启用自动直推绕过。
- **PR 检查与合并**：
  - PR 阶段不读取 secrets、不触发 npm publish；允许受信任 PR 在 `ci:internal` job 使用只读私有 tokens 做完整验证；
  - 合并策略建议默认 Squash merge（保持主干可读、每 PR 一条可追溯记录）；发布提交/tag 由发布流程产生并记录对应 PR 编号；merge queue 可选启用，避免多个发布 PR 竞争；
  - 部署预览：文档站 PR 可生成预览构建（无 secrets），main 正式部署须在发布确认流程通过后执行（或按明确的文档-only 人工确认策略）。

### 6.8 `main` 自动发布与部署流水线

- **触发链路**：
  - `pull_request`：执行 `ci:public`（以及受信任内部 PR 的 `ci:internal`/full 校验），不发布；检查通过后发送人工审查邮件，等待人工审查/合并。
  - `push: main`：包括已合并 PR 与受控的纯 gitlink 自动推送；先运行/等待必需校验成功，随后自动触发 `release-main` workflow；使用 `concurrency: release-main` 且 `cancel-in-progress: false`，保证发布串行。
  - **发布前人工确认门禁**：`release-main` 在完成发布计划与校验后暂停，发送邮件给配置的确认人（含 release plan、包版本、CHANGELOG、非 patch 原因、tag 计划、检查结果、gitlink/私有/未发布依赖状态、发布链接/审批入口），并配合 GitHub protected environment 人工审批；未收到明确确认不得 tag/publish/deploy。可邮件提供批准/拒绝入口或链接到受保护审批页；确认人身份仅通过受保护 secrets/environment 配置，邮件不泄漏 token。
  - 所有自动发布必须源于受保护 main 且版本/CHANGELOG 已准备或由受控 bot 在确认前提交；禁止忽略失败检查或绕过人工确认发布。
- **发布计划计算**：
  - 对比上次发布 tag/版本与当前 `main`，识别发生变更且声明可发布的包；校验 `package.json` 版本、CHANGELOG 条目、非 patch 原因、内部依赖版本范围与 workspace 依赖发布顺序；
  - 版本决策规则：修复/重发仅 patch、新功能 minor、破坏性 major；非 patch 原因缺失则 release gate 失败并报告，不自动猜测版本；
  - 未发布/私有包：公开 workflow 跳过并标记 `unpublished/private`；受信任内部 workflow 按拓扑先 `pnpm pack`/`publish:internal`（必要时内网 registry），验证依赖安装后再按顺序发布公开包。
  - 无可发布包的 main 提交只部署受影响文档/制品；无变化的包不重复发布，已存在同名版本/tag 视为幂等成功并校验内容一致而非覆盖。
- **自动发布步骤**：
  1. 获取并校验 main 提交与上次 release 状态；
  2. 运行对应包完整测试、typecheck、lint、规则校验、build 与 `prepublishOnly`/`npm pack --dry-run`；
  3. 生成 release plan 并发送发布前确认邮件，等待 protected environment/人工审批；未确认保持等待/超时可安全取消，不发布；
  4. 审批通过后，如发布需要更新 CHANGELOG/生成 README/文档/版本元数据，由受控 bot 仅在 main 以 `release: ...` 提交（幂等防重复触发），随后创建 tag；
  5. 按依赖拓扑发布到 registry（公开包 npm，私有包内部 registry），记录 provenance/版本/tag；
  6. 发布后校验 `npm view`/registry、tag 指向 main 提交、`npm pack` 清单与关键 bin/exports；任一失败标记失败并停止后续依赖包发布，提供人工重试（从首个未发布包继续，不覆盖已发布版本）；
  7. 确认后部署文档站（根文档站与 CLI 文档站）：自动构建并部署 GitHub Pages（受影响站点），部署后验证目标 URL 200 与关键页面；失败不回滚代码但标记部署失败并告警。
- **工作流实现建议**：
  - `.github/workflows/ci.yml`：PR + push main 校验（public/internal 分 job，路径过滤、无 secrets 泄漏）；PR 检查通过邮件通知人工审查；
  - `.github/workflows/verify-gitlink-commit.yml`：校验纯 gitlink 自动推送仅含 `160000` 变更，异常告警/阻断后续发布；
  - `.github/workflows/release-main.yml`：main 成功后生成发布计划、发送人工确认邮件、protected environment 审批，确认后 tag、npm/publish-internal、GitHub Release、校验与文档站部署；使用 environment `release-confirm`/`npm-production`/`npm-internal`；
  - `.github/workflows/pages.yml`（已有根/CLI Pages）：在 release 确认通过后自动部署（或按文档-only 确认规则）；
  - `.github/workflows/nightly.yml`：定期完整/矩阵补充检查；`release-gate.yml` 保留手动预检/回滚辅助；
  - 可复用 workflow（centralized in `.github`/org 或各包仓模板）供独立包仓和子仓复用相同 PR 检查/发布逻辑；规则主题仓仅跑规则校验，不配置 npm 发布。
- **安全与幂等**：
  - fork PR 无 secrets；受信任发布 job 使用 environment 审批或受保护分支限制，token 最小权限且不持久化到 git 配置；
  - PR 检查通知与发布前确认邮件使用受保护 SMTP/API secrets，邮件只发送必要摘要与链接，不包含 token；确认邮件发送/审批动作留审计记录；
  - 纯 gitlink 自动推送只允许专用 GitHub App 绕过规则集合并校验仅 gitlink 变更，人类直接推送 main 仍禁止；异常推送告警并可自动中止发布；
  - tag/发布以受保护 main SHA 为唯一来源；防重复发布、防覆盖既有版本，发布失败保留日志与可重试状态；
  - 所有自动生成提交（CHANGELOG/README/版本）必须经过校验且不让 `AGENTS.md` 生成版入库；发布完成后工作区保持干净。

## 7. 测试与验收

### 7.1 通用子仓库管理测试

- 使用隔离临时仓库/桩，不使用真实用户凭据、不读取用户真实数据；每个测试隔离 `HOME`、`GIT_CONFIG_GLOBAL`/`GIT_CONFIG_SYSTEM`、`SSH_AUTH_SOCK`、`GIT_ASKPASS`、`GIT_SSH_COMMAND`、credential helper 与缓存路径，禁止读取真实 `~/.gitconfig`/`~/.ssh`/Keychain；公开性测试使用本地假 HTTP/git 远端并注入假 credential helper/extraHeader 验证匿名探测隔离；`uilo-subrepo` 测试显式 `--cache-file` 临时路径；跨平台覆盖 Windows junction/原子替换/锁超时。
- 覆盖：
  - 默认处理全部子仓库；路径过滤、`--exclude`、`--recursive`、相对 URL；公开规则标准 checkout、私有/定制 `update = none`；
  - 本地 `.git/config` URL 漂移/`ignore=all`/陈旧配置被 check 报告，sync 以 `.gitmodules` 为真源并正确处理 name 与 path 不一致；
  - `update = none` 条目权限允许/拒绝/网络异常分类；
  - 非公开未设 `update = none`：有权限初始化并告警；无权限告警并跳过且非零；公开无告警；SSH 等 `visibility = unknown` 在 sync 告警可继续、`check --online` 非零；初始化认证失败触发的告警；
  - 默认读缓存、未命中探测、`--refresh-permissions` 与 `permissions refresh` 不读缓存、网络失败不写无权限缓存、缓存允许但初始化失败后刷新；公开性/权限缓存过期、跨用户/跨协议不复用、原子写与损坏重建；
  - dirty 保护、软链/越界路径拒绝、隔离目录、结构预检先于写入、`add`/`remove` 回滚与保留 `.git/modules`/未推送提交保护；
  - `status` / `check` / `check --online` / `update` / `add` / `remove` / `permissions` 行为与退出码；
  - 原生 `git submodule status`、gitlink、`.git/modules` 结构正常。

### 7.2 规则与 workspace 验收

- 根仓与子仓无规则软链、无规则复制目录；规则继续在 `.gitmodules` 注册，公开规则标准 checkout、私有/定制规则正确设置 `update = none`；未公开主题 `api`/`desktop`/`identity` 已迁移为 `update = none` 私有 submodule，本地内容未丢失。
- 公开子仓独立 clone 无私有权限可按 BOOTSTRAP 成功初始化（含父仓保留初始化子仓脚本、`pnpm install` 优先的真实验证）；有权限环境可同步私有规则与代码子仓库；子仓私有规则缺失时关键源 `optional: false` 使构建/校验失败。
- 根仓/CI 的 `--recursive` + 精确排除生效；母仓内子仓不初始化私有规则；原生递归 clone 拉取公开子仓规则的已接受行为有说明。
- 根仓 workspace 内子仓不初始化规则；根仓生成的 `AGENTS.md` 覆盖全部规则，并在每次构建被覆盖更新。
- 根仓与子仓均提交最小 `AGENTS.md`，内容指向并强制阅读受跟踪 `BOOTSTRAP.md`；`BOOTSTRAP.md` 按仓库类型（pnpm 父仓/leaf、Rust/纯规则）提供极简模板，不被 `.gitignore` 忽略或构建覆盖。
- 子仓独立 clone：先由最小 `AGENTS.md` 指向 `BOOTSTRAP.md`，按流程同步子仓库并构建后，读取被完整规则覆盖的 `AGENTS.md`；新会话验证生成版生效；生成的完整版本不提交。
- 验证最小/生成 `AGENTS.md` 状态机：构建后工作区为生成版、pre-commit 拒绝暂存生成版、规则校验在生成态通过、release 干净检查按约定豁免/恢复最小版；仓库最终提交内容是最小 `AGENTS.md` 与 `BOOTSTRAP.md`，不存在 `AGENTS.generated.md` 旧方案。
- `uilo-agents-md build`、`uilo-agents-md check --only rules`、相关 agents 校验通过；`uilo-agents-md` 不触发网络/clone；workspace 发现逻辑正确处理空 `docs/agents` 目录。
- 根仓/父仓 `scripts/init-workspace.mjs` 等父仓初始化脚本保留并去除软链逻辑，清理本地 `.git/config` 漂移与陈旧规则配置；规则 frontmatter、定制配对、非规则索引与文档校验通过。
- 既有规则/非规则文档分类（`index/relatedRules`）基线回归通过；使用隔离环境中的真实 kilo-cli 验证 Agent 可按最小 `AGENTS.md` → `BOOTSTRAP.md` → 生成 `AGENTS.md` → 按需索引读取并执行规则（不读取用户真实数据/凭据，结果留档）。

### 7.4 执行完成后的全量文档同步

代码、仓库配置、规则挂载与 `BOOTSTRAP.md`/`AGENTS.md` 流程完成后，必须同步所有受影响文档；文档同步是完成条件，不得只改代码和架构 §29 即收尾。

- **架构与规划文档**：
  - `docs/reference/architecture/overview.md`：将 §29 状态从“待实施”更新为实际结果，记录最终命令/行为/告警与迁移实况；清理或归档已废止的旧软链、`AGENTS.generated.md`、`.rulesmodules`、旧 `uilo-agents-md bootstrap` 描述；
  - `docs/reference/architecture/`、`docs/records/`、`docs/archive/` 与 `docs/runbooks/` 下所有相关文档：`implementation-status.md`、`rules-cli-design-research.md`、`rules-publication-plan.md`、`open-source-publication-plan.md` 等中涉及规则挂载、软链、私有 submodule、包名、发布流程的段落全部同步；
  - `docs/records/execution-plan.md` 与实施状态记录中的规则/仓库/CI/发布项同步更新；执行本文档时按实际勾选进度并保留最终状态。
- **项目与包文档**：
  - 根 README、各包 README、CLI 文档站指南、安装/独立 clone 说明同步新增包 `@uilo/cli-subrepo-manager`、脚本 `subrepo:sync`、权限缓存与 `BOOTSTRAP.md` 流程；
  - README 等生成物通过 `uilo-press` 等对应生成器重建，不手改生成物；
  - 根仓及各仓受跟踪最小 `AGENTS.md`、`BOOTSTRAP.md` 与 README 中的初始化入口保持一致；`AGENTS.md` 初始化后由 `uilo-agents-md build` 覆盖重建而非手改，提交内容始终为最小引导版本；
  - `docs/reference`、`docs/runbooks`、`docs/records` 及对应 `.local` 非规则文档按需同步，重新生成索引；共享文档不写入本机专属内容。
- **规则文档（公共 + 项目定制成对）**：
  - `core/document-system`：规则入口、`.gitmodules`、`update = none`、权限控制/告警、`BOOTSTRAP.md` 与 `AGENTS.md` 边界；
  - `engineering/architecture`：子仓库管理、根仓唯一规则源、母仓子仓不挂载、原生 submodule、独立 clone 流程、禁止软链；
  - `core/document-maintenance`：规则源注册、URL/凭据边界、缓存/生成物忽略、frontmatter 与规则仓同步；
  - `release/publish`：发布顺序、非 patch 原因、`prepublishOnly`、hook/CI/文档站；
  - `testing/pre-release`、`testing/discipline` 等涉及子仓库同步、权限告警与独立 clone 的验收条目；
  - 如新增独立规则主题（例如子仓库管理专题），必须同时完成公共/定制成对文档、frontmatter 与校验；
  - `AGENTS.project.md`、`docs/agents.project/**`、私有规则按需同步；保留并保护 `docs/agents.local/credentials-registry.md`、`promotion-status.md` 等本机敏感文件，不删除、不覆盖、不提交敏感内容。
- **旧方案清理与一致性检查**：
  - 全局搜索并处理过时表述：`rules:link`、`rules-link`、规则软链、`AGENTS.generated.md`、`.rulesmodules`、`uilo-agents-md bootstrap`、`@uilo/submodule-bootstrap`、`submodule-bootstrap`、私有专用定位、旧“仅私有/可选”范围描述；历史记录可保留但必须明确标记已废止；
  - 核对所有文档中的包名 `@uilo/cli-subrepo-manager`、CLI `uilo-subrepo`、脚本 `subrepo:sync`、缓存文件 `.uilo/subrepo-manager.cache.json`、`BOOTSTRAP.md` 一致；
  - 核对最小 `AGENTS.md` 指向 `BOOTSTRAP.md` 并保持受跟踪；生成的完整 `AGENTS.md` 不提交；`BOOTSTRAP.md` 被跟踪且不在忽略列表。
- **文档校验**：
  - 规则文档：`uilo-agents-md check --only rules`、`--only agents`、根 `pnpm test:rules` 通过；
  - 文档/README：运行 `pnpm test:docs`、生成器检查、`pnpm format:check`、链接检查；规则/文档站构建通过；
  - 文档站 Pages 部署后在允许/已批准时验证页面与链接 200；
  - 差异审查看确保未混入并行会话与本机敏感文件；文档同步完成后再按子仓 → 父仓提交。
- **顺序**：先更新规则源文档（子仓）→ 更新架构/项目/包文档（父仓/根仓）→ 重建生成文档/README/索引 → 全量文档校验 → 提交（需明确指令）。

### 7.3 发布与收尾

- 发布脚本顺序测试、非 patch 原因校验、生成文档/版本文件一并提交、`prepublishOnly`/`prepack`、pre-commit 全量门禁均通过。
- 清理临时脚本与隔离测试夹具；保留失败现场仅用于排障，不提交。
- 最终按子仓 → 父仓整理改动；本次实施不自动 commit / push / publish；接入后由 main PR 合并自动发布/部署。

## 9. 风险与处理

| 风险                                                             | 处理                                                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 非公开仓库未设 `update = none` 导致无权限递归 clone 失败         | `sync` 检查公开性并做权限判断、输出告警与修复命令；`check --online` 纳入 CI                                 |
| `git clone --recurse-submodules` 不自动拉取 `update = none` 条目 | README、子仓入口与 CI 提示执行 `pnpm subrepo:sync`；公开规则保持标准 checkout，原生递归拉子仓公开规则已接受 |
| 本地 `.git/config` URL/`ignore=all` 漂移覆盖 `.gitmodules`       | check 报告漂移；sync 前 `git submodule sync`/显式 `-c` 以 `.gitmodules` 为准；迁移清理陈旧配置              |
| 受跟踪最小 `AGENTS.md` 与 build 覆盖导致工作区 dirty             | 暂存只允许最小版；pre-commit 拒绝生成版；提供 restore-min；release 干净检查豁免/恢复；规则校验在生成态执行  |
| 全新 clone install 优先但 workspace 子模块依赖缺失               | 父仓保留初始化子仓脚本并验证 install-first；调整父仓依赖/脚本满足顺序，不引入每仓 shim                      |
| 关键规则源未同步但校验仍通过                                     | 根仓/规则使用仓关键源 `optional: false`，私有/定制保持可选；CI 验证缺失失败                                 |
| 未公开主题保留为本地隐藏目录被误删/未纳入权限管理                | 迁移为私有 `.gitmodules` 条目 + `update = none`，先保留本地内容并绑定私有远端                               |
| SSH 无法判断公开性造成告警噪音                                   | sync 提醒可继续，`check --online` 对未设 `update = none` 的 unknown 非零；推动 HTTPS 或显式设置 none        |
| 权限缓存过期或授权变化                                           | 默认过期；`--refresh-permissions`/`permissions refresh` 强制刷新；失败时重新探测                            |
| 网络异常误判为无权限                                             | 仅明确拒绝才缓存无权限；临时错误单独分类并重试/提示                                                         |
| 匿名探测被 CI token/credential helper 污染                       | 匿名探测隔离并清空 helper/extraHeader/askpass，测试注入假凭据验证                                           |
| workspace 递归误初始化子仓规则                                   | 根仓/CI 显式 `--recursive` + 精确排除；母仓内子仓不运行规则同步                                             |
| 旧软链迁移/remove 误删并行改动、本机文件或本地提交               | 先只读审计、输出清单；remove 默认保留 `.git/modules`，检查未推送提交/分支/stash，`--purge` 才清理           |
| gitlink 被误写为软链                                             | 使用 `git update-index --cacheinfo 160000,...` 或明确 submodule 操作；`check`/CI 校验                       |
| 私有 URL 暴露与凭据边界                                          | 允许 URL/gitlink 入库；严禁 token/私钥/密码入库、日志与缓存                                                 |
| 误把子仓库管理当作私有专用工具                                   | 默认处理全部 `.gitmodules` 子仓库；权限逻辑仅对受控/非公开条目生效                                          |

## 10. 实施顺序与完成定义

0. 先按规则变更流程更新现行规则中与新方案冲突的约束（如 `.gitmodules` 禁止私有、软链挂载等），并保留并行会话/本机文件内容。
1. 审计当前迁移状态、本地 `.git/config` 漂移、未公开主题和保留清单。
2. 实现并测试 `@uilo/cli-subrepo-manager`。
3. 迁移 `.gitmodules`、未公开主题为 `update = none` 私有 submodule、父仓保留初始化子仓脚本、清理软链/复制目录与旧脚本/本地配置。
4. 改造规则入口：提交最小 `AGENTS.md`（指向 `BOOTSTRAP.md`）、按仓库类型提供极简 `BOOTSTRAP.md`、构建覆盖生成的 `AGENTS.md`、最小/生成态提交门禁与独立 clone 流程。
5. 设置根仓/规则使用仓关键规则源 `optional: false`，更新配置与测试。
6. 改造发布脚本（生成物一并提交、CHANGELOG/tag/publish 顺序）、`prepublishOnly`、pre-commit 与 CI。
7. 全量同步文档：规则文档成对更新、架构/其他项目文档、README/生成文档、`BOOTSTRAP.md`/生成 `AGENTS.md` 与索引重建（按 §7.4 清单）。
8. 全量验证文档与实现（含隔离真实 kilo-cli 验收）；按子仓 → 父仓整理提交；接入 PR + main 自动发布/部署流水线，合并后自动发布与部署。

完成定义：

- 通用子仓库管理工具独立发布，支持全量 submodule、权限判断/缓存/强制刷新及非公开未标记告警。
- 根仓与独立子仓均可通过真实 submodule 完成开发与规则初始化，无规则软链；公开规则标准 checkout，私有/定制规则 `update = none`，未公开主题已按 `update = none` 私有 submodule 迁移。
- 最小 `AGENTS.md` 指向 `BOOTSTRAP.md` 且受跟踪；`BOOTSTRAP.md` 按仓库类型保持极简、无当前位置判断；初始化后 `AGENTS.md` 被完整规则覆盖且生成结果不提交；最小/生成态提交与发布门禁验证通过；规则文档、发布门禁、hook 与 CI 全部验证通过。
- 架构设计、其他相关文档、包/根 README、规则文档与生成索引全部同步并通过文档校验，无过时软链/旧方案冲突描述。
