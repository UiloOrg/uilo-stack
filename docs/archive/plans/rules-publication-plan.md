---
name: archive-rules-publication-plan
description: 参考：追溯规则发布方案与历史执行记录时使用（历史归档，非现行依据）。
metadata:
  relatedRules: 'core/document-maintenance, release/publish'
---

# 规则拆分与公开方案（0.4.0 最终版）

> 状态：已实施（2026-12-23）；公开执行范围按 2026-12-24 收口，见 `docs/records/publication/open-source-publication-plan.md`
> 基准：`@uilo/cli-agents-md` 0.4.0+（含 `rules.custom` 与 `rules.limit`）、`@uilo/config` 0.2.21+ 的 `uilo.config.*` `rules` 配置模型
> 目标：通用规则按 9 个主题子仓公开，用户通过 submodule 接入；本项目使用「公开规则 + 私有定制」，规则效果不变
> 关联：`docs/agents/README.md`、`docs/agents/core/document-system.md`、`docs/agents/core/document-maintenance.md`
> 2026-12-30 更新：规则注册/挂载改为原生 `.gitmodules` 全量注册与 `update = none` 权限控制，通用 `uilo-subrepo` 负责权限探测、缓存、公开性告警与逐项初始化；规则软链、`rules:link`、`.rulesmodules` 方案均取消。以 `docs/reference/architecture/overview.md` §29 与 `docs/records/subrepo-manager-execution-plan.md` 为准。

## 0. 结论

工具 0.4.0 已把 `resident` / `skills` / `local` 标记收口为统一的 `sources` + `inline` / `always` 模型，旧方案里的 `custom` scope、entry manifest、生成器合并改造**不再需要**。

新方案：

- **公开侧**：9 个主题仓 + 1 个父仓，命名与当前一致；父仓 README 英文。
- **本项目侧**：挂载公开主题仓，再加 9 个私有定制主题仓（`docs/agents.custom/<theme>`）与私有规则仓（`docs/agents.custom/private`，当前仅 `private/core/github-mcp`）；公开侧不发布的内部规则仍在本项目作为普通规则源进入索引和加载，本地用法不受影响。
- **结合方式**：定制文件位于 `docs/agents.custom/`，与公共规则**同名同 ID**，全部进入按需索引，不做定制 inline；不同目录就是不同层级，`always` 按 ID 命中多个时全部写入必读门禁；不生成合并规则文件。
- **改动面**：`@uilo/config/rules` 默认源加 `项目定制`、`私有规则`、`项目规则定制`；`@uilo/cli-agents-md` 扩展 `custom` 配对/绑定校验、私有源扫描与 `docs/agents.custom` 挂载检查；不改 CLI 命令。

## 1. 工具现状（认知同步）

- **配置**：规则配置只从仓根 `uilo.config.*`（`.ts > .mjs > .js > .json`）的 `rules` 段读取，**不再读取 `rules.config.*`**；`@uilo/config/rules` 提供 `defaultRules` / `defaultRulesRepo`、域配置（`root` / `component` / `functions` / `cli` / `hub` / `shell` / `platform` / `aggregator`）、`defineRulesConfig` 与 `resolveDomain`；默认源修改用 `composeConfig` + `ops` / `customize`。
- **规则模型**：`rules` 包含 `always`、`outputs`、`sources`、`limit`、`totalLimit`、`indexLimit`、`purity`。
  - `always`：文档 ID 或仓库内路径选择器，只作用于规则文档；生成顶部必读门禁，输出绝对路径；未命中跳过。
  - `outputs`：`AGENTS.md` / `CLAUDE.md`，默认 `['AGENTS.md']`。
  - `sources`：`{ name, desc?, glob, exclude?, inline?, optional?, custom?, kind?, index? }`；`kind` 默认 `rule`，可设 `reference` / `runbook` / `record` 非规则源（必须 `desc` + 独立 `index`，禁止 `inline` / `custom`，不进入规则索引）；`inline: true` 整组内联，`inline: string[]` 按 ID／路径／glob 选择子集；`optional` 允许缺失；`custom` 标记项目定制层（仅规则源）。
  - 非规则文档必须用 `relatedRules`（已存在规则 ID）挂到规则条目下，可选 `questions` / `keywords` / `updated` / `source` / `verify`（`record` 必须有 `updated` 与 `verify`）；规则索引条目下只生成聚合关联指针，独立生成索引由 `build` 写入、`check --only agents` 校验，按需读取；不按 Skill 类型特判。
  - 文档 ID 是 `glob` 通配符匹配到的路径段（去 `.md`）；索引每组只写一次绝对基准目录；`always` 与 inline 文档不进索引。
  - `limit`：规则文档正文预算（UTF-8 字节，正整数，默认 `16384`）；`totalLimit`（默认 `32768`）限制生成总大小，`indexLimit`（默认 `120`）限制规则索引条目；`purity` 可选拒绝规则文档里的状态/记录标记；`build` 预检与 `check --only rules` 超限失败并列出各 inline 源字节，不截断。
- **已移除**：`resident`、`rules.skills`、`local` 字段与 `--no-local`；旧 `rules.config.*` 读取路径与旧命令兼容已移除。
- **CLI**：`uilo-agents-md` 已改用 commander；命令收口为 `build`（默认）与 `check`；`check` 支持 `--only` / `--skip` / `--categories` / `--strict` / `--workspace`，facets 为 `rules` / `agents` / `components` / `i18n` / `sub-components`；`--lang` 默认 `en-US`；`--json` 输出稳定 code；退出码 0/1/2。
- **当前体量**：根仓 `rules: root`，`always: ['core/document-system']`，正文约 10.3 KB；默认 `limit` 余量约 6 KB。

## 2. 目标仓库结构

### 2.1 公开侧（用户接入）

```text
UiloOrg/agent-rules                 # 公开父仓，README 英文，聚合 9 主题
├── core       -> agent-rules-core
├── testing    -> agent-rules-testing
├── frontend   -> agent-rules-frontend
├── security   -> agent-rules-security
├── identity   -> agent-rules-identity
├── release    -> agent-rules-release
├── desktop    -> agent-rules-desktop
├── api        -> agent-rules-api
└── workspace  -> agent-rules-workspace
```

用户接入：

```bash
# 整仓
git submodule add git@github.com:UiloOrg/agent-rules.git docs/agents
git submodule update --init --recursive

# 或只挂需要的主题
git submodule add git@github.com:UiloOrg/agent-rules-frontend.git docs/agents/frontend
```

### 2.2 本项目侧（公开 + 定制）

```text
UiloOrg/agent-rules-custom         # 私有父仓，聚合 9 个定制主题 + 私有规则
├── core       -> agent-rules-core-custom
├── testing    -> agent-rules-testing-custom
├── frontend   -> agent-rules-frontend-custom
├── security   -> agent-rules-security-custom
├── identity   -> agent-rules-identity-custom
├── release    -> agent-rules-release-custom
├── desktop    -> agent-rules-desktop-custom
├── api        -> agent-rules-api-custom
├── workspace  -> agent-rules-workspace-custom
└── private    -> agent-rules-private
```

本项目挂载：

```text
docs/agents/<theme>          <- 公开主题（用户也能用）
docs/agents.custom/<theme>   <- 私有定制差异（仅本项目）
docs/agents.custom/private   <- 私有完整规则（仅本项目；当前仅 github-mcp）
```

私有完整规则不进入公开仓，但在本项目通过普通规则源照常进入按需索引、按需读取与 `always` 门禁；本地使用效果与拆分前一致。`AGENTS.project.md` 与 `docs/agents.project/` 仍保留给单仓特有差异；定制层只放跨仓共享的 Uilo 差异。

### 2.3 命名与切换安全

公开仓要使用规范名（`agent-rules-<theme>`），与现有私有仓同名，必须按以下顺序迁移：

1. 私有主题仓重命名为 `agent-rules-<theme>-custom`；私有父仓重命名为 `agent-rules-custom`。
2. 把所有使用侧 `.gitmodules` 与本地 remote 改到 `-custom` URL，验证 clone/update 正常。
3. 再创建规范名的公开仓与公开父仓，写入通用内容。
4. 本项目切换挂载时，同时把 `docs/agents` 指向公开仓，并新增 `docs/agents.custom` 指向定制父仓。

GitHub 重命名会提供旧 URL 跳转，但**重新创建同名仓会让跳转失效**；因此第 2 步必须先于第 3 步完成。

## 3. 结合机制（基于 0.4.0）

### 3.1 默认：定制层按需索引，不做定制 inline

在 `@uilo/config/rules` 的 `defaultRules.sources` 中，紧跟「公共规则」增加：

```js
{
  name: '项目定制',
  custom: true, // 默认 target = '公共规则'
  glob: 'docs/agents.custom/**/*.md',
  exclude: ['**/README.md', '**/AGENTS.md', 'docs/agents.custom/private/**'],
  optional: true,
}
```

跟随「项目定制」增加私有完整规则源（非 custom，作为普通规则分组进入索引与加载）：

```js
{
  name: '私有规则',
  glob: 'docs/agents.custom/private/**/*.md',
  exclude: ['**/README.md', '**/AGENTS.md'],
  optional: true,
}
```

敏感 10 篇全部拆为「公开脱敏通用基线 + 私有同名同 ID 差异」（`docs/agents.custom/<theme>/...`）；`api/hub-api` 同样拆分。`docs/agents.custom/private/` 只保留无公开基座的完整私有规则（当前 `private/core/github-mcp`）。私有规则本地照常进入按需索引、按需读取与 `always` 门禁；不要求与公开规则同 ID，不写 `项目差异：` 模板。无该挂载目录的项目由 `optional: true` 跳过。

`custom` 是**项目定制的显式配置**（`RuleSource` 新增 `custom?: boolean | { target?: string }`，默认 `false`）：

- `custom: true`：默认对应 `公共规则`（target 缺省值 `'公共规则'`）。
- `custom: { target: '项目规则' }`：显式指定对应的规则分组（target = 非 custom、非 inline 的 source `name`）。

不靠组名、目录名或 ID 重复来猜；生成器与校验以 `custom.target` 识别定制层及其基础规则组。需针对项目规则做定制时增加第二个定制源：

```js
{
  name: '项目规则定制',
  custom: { target: '项目规则' },
  glob: 'docs/agents.project.custom/**/*.md',
  exclude: ['**/README.md', '**/AGENTS.md'],
  optional: true,
}
```

效果：

- 定制文件与 target 分组中的规则同名同 ID，全部进入按需索引；不做定制 inline（`custom` 与 `inline` 互斥，配置报错）。
- 公开/项目规则与定制规则各自按 `description` 读取；定制条目紧随对应基础分组；索引出现同名 ID 时由分组与 `description` 区分层级。
- 定制文件只写差异；frontmatter `description` 严格为 `项目差异：` + target 规则触发场景（不重复配对说明）；正文不写「建议先读」。
- 公开仓没有 `docs/agents.custom` 时 `optional: true` 不报错，公开用户零影响。
- 本项目 `rules: root` / `component` / `hub` 等域配置无需修改，自动获得默认公共定制索引；项目规则定制按仓配置 `custom: { target: '项目规则' }`。
- 不生成合并规则文件、不新增 scope、不增加定制 inline 预算；`always` 命中同名 ID 时 target 规则与定制一起进入必读门禁。
- 项目规则定制要求 ID 与项目规则一致：例如项目规则 `docs/agents.project/发布规范.md`（ID `发布规范`）对应定制 `docs/agents.project.custom/发布规范.md`（ID `发布规范`）。

### 3.2 通用 ↔ 定制的匹配约定

匹配以**主题路径键 + target 分组**为准；目录表示层级，不靠 ID 前缀：

| custom 配置                      | 目标分组 target | 基础文件                         | 定制文件                                                   |
| -------------------------------- | --------------- | -------------------------------- | ---------------------------------------------------------- |
| `custom: true`（默认）           | `公共规则`      | `docs/agents/<theme>/<topic>.md` | `docs/agents.custom/<theme>/<topic>.md`                    |
| `custom: { target: '项目规则' }` | `项目规则`      | `docs/agents.project/<path>.md`  | `docs/agents.project.custom/<path>.md`（或任意同 ID 路径） |

规则：

- 每个 `(target, ID)` 最多一个定制文件；定制必须有对应 target 条目（同 ID、非 custom 文档）；无 inline 定制变体。
- `custom` 配置标记层级并绑定 target：定制 source 与 target source 分组区分；跨 source 的同名 ID 是预期配对行为。
- target 必须是已配置的非 custom、非 inline source `name`，且该 source 有命中文档；默认 `'公共规则'` 不存在时配置报错，提示显式设置 `custom: { target: '...' }`。
- `always` 按 ID 匹配所有条目：若 target 与定制同名 ID，**两份文件全部写入必读门禁**，无需额外配对；`check` 不额外禁止跨 source 重复 ID。
- 同一 source 内的 ID 去重只是工具防御性兜底：单递归 glob 下 ID 即相对路径，不会重复；只有多 glob + 通配符后静态段才可能撞。
- 命名取舍：定制**不加 `-custom` 后缀**（`custom` 已标识层级，同名即同 ID，`always` 自动成对入禁门）。
- 定制文件 `description` 严格为 `项目差异：` + target 规则 `description`；正文直接写差异，不写「建议先读」；target 基础文件禁止引用定制文件。
- 配对只依赖 `custom.target` + 同 ID：**不使用组名、frontmatter `name` 或 H1 标题**；改标题、改 `name`、改组名都不影响配对，只有改文件名/路径会改 ID（由校验拦截）。
- 索引里定制组紧随对应 target 分组（默认源顺序中在「公共规则」之后）；不设组 `desc` 重复配对说明。
- 无运行时覆盖：target 规则是默认，定制只写增量；出现相反约束必须在定制文件单独写 `## 覆盖 <base id> / <节>`，否则校验失败。
- 优先级：定制 > 其 target 规则；目标为公共时 公共 < 公共定制 < 项目规则；目标为项目时 项目规则 < 项目规则定制；本机不得覆盖项目红线。

### 3.3 强制配对文本与校验

- **条件生成**：判断每个 `custom` 源是否有命中条目（无论条目最终进入必读门禁还是按需索引）；有则为每个「custom 源 → target 源」写入一行绑定文本，无定制、`optional` 源零匹配时不写。
- 写入位置：`## 按需索引` 的通用说明下方，使用 source 名生成强制绑定文本，示例：
  `规则绑定（强制）：「项目定制」↔「公共规则」：同名 ID 必须成对读取；命中其中任一条时必须同时读取该 ID 在两组下的全部条目（无论位于必读门禁还是按需索引），缺少任一视为未执行该规则。`
  目标为项目规则时：
  `规则绑定（强制）：「项目规则定制」↔「项目规则」：同名 ID 必须成对读取；命中其中任一条时必须同时读取该 ID 在两组下的全部条目（无论位于必读门禁还是按需索引），缺少任一视为未执行该规则。`
- 不再逐条目写「建议一起读」，也不在定制文件重复配对说明；每个有命中的 custom→target 对一行集中说明。
- 若某 target 主题本身在 `always` 中，同名定制（相同 ID）会被一并写入必读门禁，自动保证读取；绑定文本仍说明该分组配对。
- 在 README/规则文档中写明该约定；不新增定制 inline 配置，不改 `always` 配置集合。
- `uilo-agents-md check --only rules`：`custom` 为布尔值或 `{ target?: string }`，target 缺省 `'公共规则'`；target 必须存在、非 custom、非 inline 且该 source 有文档；`custom` 与 `inline` 互斥；定制文件 frontmatter、name 全局唯一、ID 与 target 条目同 ID、每个 `(target, ID)` 最多一个定制、target 条目非 custom、target 文件不得引用定制层；同一 source 内 ID 去重由工具负责。
- 触发一致：定制 `description` 必须严格为 `项目差异：` + 同 ID target 规则的 `description`；只改一边会校验失败，需两边同步；H1 标题、frontmatter `name`、source 组名可自由修改，不参与匹配与生成文本。
- `uilo-agents-md check --only agents`：`AGENTS.md` / `CLAUDE.md` 与配置一致；`--workspace` 覆盖嵌套仓。
- `uilo-agents-md check --only agents --workspace`：`docs/agents.custom/<theme>` 必须注册为 submodule；软链模式同样校验。
- 公开仓独立 clone：无 `docs/agents.custom` 时 `optional` 源跳过，`build` / `check` 通过。

## 4. 文件拆分规则

| 类型                | 处理                                                                                                      | 文件                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 纯通用              | 整文件迁公开仓，替换包名/路径/品牌                                                                        | 函数拆分、代码规范、测试框架、测试环境与纪律、覆盖率、页面拆分、workspace、文档体系、文档维护                       |
| 方法通用 + 项目落地 | 拆两份：公开 `<topic>.md` + 私有 `.custom/` 同名 `<topic>.md`                                             | 架构与仓库、版本与兼容、配置体系、前端样式、组件规范、国际化、组件文档、复合组件、z-index、移动端、统一状态、骨架屏 |
| 敏感且强耦合        | 公开通用脱敏基线 + 私有同名同 ID 差异；本地照常进索引与加载；协议细节、内部值、命令、配额/SLA/UX 全在差异 | 凭据与密钥、安全与签名、发布与更新、运维、发布前必测、身份权限、账号生命周期、隐私、桌面壳、安全基线                |
| 未验证（成熟度）    | `hub-api` 已拆为公开通用 API 客户端基线与私有同名差异；`github-mcp` 全内部留私有规则源                    | api/hub-api                                                                                                         |
| 全内部              | 不公开（本地私有规则源照常进索引与加载）                                                                  | private/core/github-mcp                                                                                             |

定制文件格式（文件路径 `docs/agents.custom/core/architecture.md`，与公共 `docs/agents/core/architecture.md` 同名，frontmatter `name` 全局唯一）：

```markdown
---
name: engineering-architecture-custom
description: '项目差异：在评审模块边界、依赖方向或新增目录时使用。'
---

# 架构与仓库（项目差异）

- 仓库拓扑与包职责：…
- 内部包、registry 与安装路径：…
```

约束：定制文件只写差异（建议 ≤5 条、≤120 行）；公开文件必须可独立执行；敏感协议、凭据、配额/SLA、未发布 UX 不拆成定制文件。

## 5. 改动清单

### 5.1 配置包 `@uilo/config/rules`

- `RuleSource` 新增 `custom?: boolean | { target?: string }`（默认 `false`）：显式标识项目定制层并指定对应规则分组 `target`；`custom: true` 等于 `{ target: '公共规则' }`；`target` 必须是已配置的非 custom、非 inline source `name`；与 `inline` 互斥。
- `defaultRules.sources` 增加「项目定制」「私有规则」「项目规则定制」source；位置与排除规则见第 3.1 节。`项目规则定制` 使用 `custom: { target: '项目规则' }`，`glob: 'docs/agents.project.custom/**/*.md'`、`optional: true`。
- `defaultRulesRepo` 不增加（规则源仓库没有定制层）。
- 更新类型/README/中英文文档与测试：默认源顺序、无目录跳过、私有规则进入按需索引与 `always` 门禁、同名定制进索引、同名 ID 在 `always` 时同时入禁门、`target` 缺省/解析/不存在报错、custom 源有命中条目时按「custom 名 ↔ target 名」生成强制绑定文本。

### 5.2 规则工具 `@uilo/cli-agents-md`

- `agents.mjs` / `rules-check.mjs`：`docs/agents.custom` 纳入 submodule 注册检查与 `--workspace` 发现；公开仓无该目录时跳过。
- 索引生成：收集分组时保留 `custom` 与解析后的 `target`；某 custom 源有命中条目（不论条目进索引还是 `always`）时，才在 `## 按需索引` 通用说明下方为该 custom→target 对写入一行强制绑定文本，用 source 名描述；无定制、`optional` 源零匹配时不生成。
- `check --only rules`：校验 `custom` 为布尔值或 `{ target?: string }`、target 缺省 `公共规则`、target 存在且非 custom/非 inline/有条目、`custom` 不与 `inline` 同用；定制文件 frontmatter、name 全局唯一、ID 与 target 条目同 ID、每个 `(target, ID)` 最多一份定制、target 条目非 custom、target 文件不得引用定制层、定制 `description` 严格等于 `项目差异：` + target `description`；保持 `build` / `check` 命令不变。
- 复用现有 commander、`--lang en-US`、`--json`、facets、退出码 0/1/2，不新增命令。

### 5.3 挂载与脚本

- `rules:link` / `rules:restore` / `rules:sync` 支持 `docs/agents.custom` 的软链、恢复与构建。
- `.gitmodules` 增加定制主题注册；`pnpm test:rules` 通过 `uilo-agents-md check --workspace` 覆盖。
- 迁移验收：确认无仓仍依赖已移除的 `rules.config.*`（工具已不读取），叶子仓规则指针一致。

### 5.4 文档

- `document-system.md` / `document-maintenance.md`：补充 `sources` 的 `custom` 标记（`true` 默认 `公共规则`，`{ target }` 可指向 `项目规则` 等非 custom source）、默认「项目定制」、定制文件规范、custom 源有命中条目时按 source 名写入强制绑定文本、`rules.limit` 计入规则。
- `docs/agents/README.md`：英文为默认，补充可选定制层接入示例；`README.zh-CN.md` 保留中文。
- `@uilo/config` / `@uilo/cli-agents-md` README 同步默认源与检查项。

## 6. 公开范围（沿用成熟度分级）

- **L3 实战验证 17 篇**（含新增 `engineering/config-system`）：公开首选；其中低敏感 4 篇（函数拆分、代码规范、测试框架、测试环境与纪律）直接公开，其余通用化后公开。
- **L2 局部验证 12 篇**：不进入公开脱敏通用基线；本地经公开基线 + 私有同名差异照常进入索引与加载；如公开展示仅放 `drafts/` 并标注实验性。
- **L1 未验证 4 篇**：运维部署/隐私/账号生命周期已随敏感 10 篇拆为「公开通用基线 + 私有差异」；`hub-api` 拆为公开 API 客户端基线 + 私有差异；不再整篇留私有。
- **敏感类 10 篇**：均拆为公开脱敏通用基线 + 私有同名同 ID 差异，本地照常进索引与加载；具体协议字段、配额/SLA、留存值、命令、路径、UI 参数只留差异文件。
- **全内部**：`private/core/github-mcp` 完整留私有规则源；本地照常进索引与加载。
- **项目规则**：38 个 `AGENTS.project.md` 与 `docs/agents.project/` 全部不公开。

## 7. 语言与 README

- 公开父仓 `README.md` 英文，主题仓 README 英文；`README.zh-CN.md` 可选。
- 规则正文 v1 中文；frontmatter `description` 建议补英文摘要；英文全文翻译后续评估。
- 本项目内部文档与定制规则保持中文。
- CLI 已默认 `en-US`，与公开侧语言策略一致。

## 8. 脱敏与合规

公开仓 CI 扫描并失败：

- 组织与仓库名：`UiloOrg`、内部仓清单、`uilo-*` 包名。
- 凭据：PAT、Keychain service、签名/证书、真实 `.env` 值。
- 内部基础设施：域名、端口、路径、Verdaccio、部署拓扑。
- 商业参数：配额、SLA、定价、审核时限。
- 未发布设计：产品 UX 尺寸、深链格式、API 契约、签名协议字段。
- 人员信息：提交身份、邮箱、个人账号。

公开仓需明确许可证与安全披露方式；安全类原则页发布前走安全评审。

## 9. 验收

1. **基线快照**：迁移前对每个仓记录 `uilo-agents-md build --dry-run` 与当前 `AGENTS.md`（门禁、inline 正文、索引分组/条目，绝对路径归一化）。
2. **等价 diff**：迁移后允许新增「项目定制」「私有规则」索引组与同名条目，`always` 同名时门禁新增对应定制路径；公开通用基线与私有同名差异成对出现，具体 Uilo 事实保留在差异文件中；`private/core/github-mcp` 保留在 `私有规则`；custom 源有命中条目时按「custom 名 ↔ target 名」新增强制绑定文本（含默认公共规则 target 与项目规则 target），无定制/`optional` 零匹配时不生成；不允许原有规则丢失或误删。
3. **工具校验**：`uilo-agents-md check --only rules --workspace`、`uilo-agents-md check --only agents --workspace`、`pnpm test:rules` 全绿；公开仓独立 clone 通过；target 不存在/custom/inline、ID 不对应 target 条目、描述不匹配模板、`custom+inline` 均失败。
4. **正文预算**：根仓当前 10.3 KB，`rules.limit` 默认 16 KB；定制与私有规则默认走索引、不计入正文预算；若某定制确需 inline，应作为独立配置决策评估预算，不纳入默认方案。
5. **行为抽样**：只喂生成后的 `AGENTS.md`，确认 agent 按索引下方针对各 target 的强制文本同时读取同名 target 规则与定制条目（分别覆盖公共规则 target 与项目规则 target）；同时确认 `私有规则` 索引中的敏感规则仍按 description 读取；定制文件 `description`/正文不出现「建议」类配对重复语。
6. **脱敏扫描**：第 8 节规则全部通过；公开仓不包含 `docs/agents.custom/private` 任何内容。

## 10. 迁移阶段

| 阶段      | 内容                                                                                                                                       | 产出               | 退出条件                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------------------------------------- |
| P0 清单   | 固化 33 篇成熟度与公开/私有分类                                                                                                            | 本方案附表         | 分类无争议                             |
| P1 基线   | 记录各仓 `AGENTS.md` 与 `uilo-agents-md check --workspace` 结果                                                                            | 基线报告           | 可重复生成                             |
| P2 工具   | 默认源加「项目定制」「私有规则」、`custom.target`（默认公共规则，可项目规则）、挂载/引用校验、发布 `@uilo/config` 与 `@uilo/cli-agents-md` | 新版本包           | 单测与全量规则测试通过                 |
| P3 改名   | 私有 9 主题 + 父仓改名为 `-custom`，更新使用侧 URL 与本地 remote                                                                           | `-custom` 仓库     | 所有仓 clone/update 正常               |
| P4 公开仓 | 创建 9 个规范名公开主题仓 + 英文 README 父仓，写入通用规则                                                                                 | 公开侧可独立校验   | 脱敏零命中、submodule 接入实测         |
| P5 定制层 | 建 9 个私有定制主题仓 + `agent-rules-private`，迁入差异与完整私有规则；挂载 `docs/agents.custom`（含 `private`）                           | 公开+定制+私有挂载 | 等价 diff、`rules.limit`、行为抽样通过 |
| P6 切换   | 使用侧改为公开主题 + 定制主题 + 私有规则，更新 111 仓指针                                                                                  | 全仓新挂载         | 全量 `test:rules` 通过                 |
| P7 治理   | 许可证、贡献流程、版本、英文全文翻译                                                                                                       | 公开仓治理文件     | 可持续维护                             |

回滚：每阶段前打 tag；P5 等价 diff 通过前不切换挂载；回滚恢复指针并移除 `docs/agents.custom`。

## 11. 风险

- **同名仓切换**：旧 URL 可能被新公开仓接管；必须先改完 `-custom` URL 再建公开仓。
- **定制漏读**：定制全走索引；custom 源有命中条目时，生成器在 `## 按需索引` 下按「custom 名 ↔ target 名」写入强制绑定文本；target 规则在 `always` 时同名定制自动入禁门兜底。不通过 inline 定制兜底。
- **同名 ID 可见性**：跨 source 同 ID 允许，索引按组名 + 基准目录区分，`always` 按 ID 全部命中；仅同一 source 内重复 ID 由工具报错。
- **公开默认源变化**：`defaultRules` 增加「项目定制」与「私有规则」对所有用户可见；需在 README 说明可移除/覆盖，公开仓无这些目录时 `optional` 跳过、无影响。
- **私有规则漏挂载**：`私有规则` 为 `optional`，缺少 `docs/agents.custom/private` 不会报错但会静默少掉 `private/core/github-mcp`；本项目必须在 `.gitmodules` 与挂载校验中确认该目录存在，验收按第 9 节等价 diff 核对。
- **target 配置错误**：`custom: true` 默认 target `公共规则`；用户重命名/移除该组时校验报错并要求显式 `{ target }`；target 不存在、是 custom 或 inline 一律失败。
- **项目定制挂载**：`项目规则定制` 已内置于默认源（`docs/agents.project.custom/**/*.md`，target 为 `项目规则`，`optional: true`），各仓可按需使用或覆盖。
- **双源漂移/标题改动**：定制文件只写差异；配对按 `custom.target` + 同 ID，H1/`name`/组名改名不影响；`description` 变更须按模板同步 target 规则，否则 `check --only rules` 失败。
- **工具版本联动**：`@uilo/config` 与 `@uilo/cli-agents-md` 需同批发布并更新 111 仓依赖/lockfile。
- **语言门槛**：规则正文中文限制海外采用；英文全文翻译单独评估。

## 12. 待定决策

1. 许可证：代码型规则建议 MIT/Apache-2.0；纯文档可考虑 CC BY 4.0。
2. 公开仓贡献模式：接受 PR 还是仅维护者提交。
3. 英文全文翻译的优先级与范围。
4. 定制默认不 inline；如未来确需常驻的定制，是否支持显式配置另行评估，不纳入首发方案。
5. 项目规则定制（`custom: { target: '项目规则' }`）已纳入默认源，统一目录为 `docs/agents.project.custom/`。

## 13. 治理调研结论（2026-12-24，待确认后落地）

### 13.1 许可证：规则文档 CC BY 4.0 + 代码/脚本 MIT 双许可

- **依据**：GitHub 官方 `github/docs` 仓采用双许可（文档/内容 CC BY 4.0，代码 MIT）；CC FAQ 不建议 CC 许可证用于软件本身，但明确可用于文档；MIT 是代码型规则/脚本的宽松选择。
- **不选 CC BY-SA**：ShareAlike 要求派生作品同许可，会与「公开基线 + 私有自定义差异」模式冲突，并使私有定制规则在分发时被迫公开；不选 CC BY-NC / BY-ND（限制商用/改编），不选 CC0（放弃署名与控制）。
- **落地**：中英文两套公开父仓与各 9 个公开主题仓根放 `LICENSE`（CC BY 4.0，适用于规则 Markdown/README）与 `LICENSE-CODE`（MIT，适用于脚本/配置/后续代码）；README 增加 License 小节、TASL 归属说明与语言切换链接；`@uilo/config` 等发布包维持自身 MIT 或已有许可声明；私有 `agent-rules-custom`、`agent-rules-<theme>-custom`、`agent-rules-private` 保持 `UNLICENSED`，不添加公开许可证。下游分发生成的 `AGENTS.md` 时保留来源与许可指引；CC BY 修改声明在 README/NOTICE 标注。

### 13.2 贡献模式：维护者主导 + PR + DCO 1.1，不设 CLA

- **依据**：GitHub Docs 推荐在 `CONTRIBUTING.md` 写贡献步骤、行为准则与沟通渠道；开源最佳实践建议以 DCO（`Signed-off-by`）确认贡献者有权按项目许可提交，避免 CLA 的额外法律摩擦；公开仓库应提供 `SECURITY.md` 并启用私密漏洞上报。
- **公开仓（中文 `-zh` 与英文规范名两套）**：由 UiloOrg 维护者负责合并与发版；接受中文仓库中文 Issue/PR、英文仓库英文 Issue/PR（补丁、通用化规则、错漏修正），但不接受内部项目事实、密钥、真实凭据、私有定制规则、未发布 UX 参数；所有外部提交需 `git commit -s`（DCO 1.1），PR 经 CI（`uilo-agents-md check`、规则测试、脱敏扫描）和至少 1 名维护者评审；中文仓配中文 `CONTRIBUTING.md`/`README.md`，英文仓配英文版本并互相链接；使用模板化 PR/Issue 与维护者变更记录；建议启用 GitHub private vulnerability reporting。
- **私有仓**：仅组织内维护者直接提交，不接受外部贡献；不公开 issue 模板或敏感漏洞细节。
- **配套文件**：两个公开父仓各自新增 `CONTRIBUTING.md`（中文/英文各自语言，含 DCO 文本/签署命令、规则格式与脱敏红线、评审/发版流程、公开规则变更均须同步提交全部支持语言的配对 PR 并配对评审）、`SECURITY.md`（私密上报，不在公开 issue 贴凭据/内部信息）、`CODE_OF_CONDUCT.md`（Contributor Covenant 2.1，或明确维护者治理条款）。

### 13.3 多语言发布：各语言仓均为协作入口 + 全语言配对 PR

- **多入口原则**：中文公开仓 `agent-rules-zh` / `agent-rules-<theme>-zh`、英文公开仓 `agent-rules` / `agent-rules-<theme>` 以及未来新增的语言公开仓都是协作入口，分别面向对应语言地区，都接受 Issue/PR；不再规定“中文是唯一编辑源”或“英文只读派生”。每个语言版本是本语言的权威文本，规则语义由全部语言版本的配对 PR 共同维护。
- **所有公开规则变更都必须配对**：新增/删除规则、改变阈值/步骤/验收/边界、改变规范语义，以及拼写、术语、表达清晰度、链接或格式等所有规则文件变更，都必须在**全部支持语言仓**提交对应 PR（同主题、同相对路径、同文档 ID 与 `name`），互相链接并接受配对评审；不允许任一语言仓单独合并。当前支持 `zh-CN` 与 `en-US` 两种语言，未来通过 locale 配置扩展更多语言；不写死只支持中英文。
- **纯表达/术语修订也需对侧 PR**：若某一语言的拼写/表达修订不改变规则含义，其他语言 PR 仍必须存在并明确记录“语义不变、无需改正文”或同步更新术语/翻译记忆，由对应语言评审确认后一起合入；不能因为不改变语义就豁免配对 PR 或单仓直接合并。
- **适用范围**：本流程只适用于公开规则仓中的公开规则；`docs/agents.custom`、`docs/agents.custom/private`、`docs/agents.project`、`docs/agents.local` 等私有/项目/本地规则不公开、不参与多语言 PR 配对、翻译与发布门禁，继续按各自本地规则源使用。
- **防遗漏不依赖单向生成**：同步机制负责按 locale 清单双向/多向对账、文件/ID 清单完整性、全语言配对 PR 状态检查、各语言译文草稿辅助和发布门禁；不把任一语言当作只读镜像，也不以自动生成替代人工多语言评审。具体防遗漏门禁见第 14 节。

## 14. 多语言公开仓同步方案（2026-12-24，设计稿）

### 14.1 仓库命名与职责

| 层                       | 仓库                                                                      | 可见性  | 写入规则                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 英文公开主仓（海外推广） | `UiloOrg/agent-rules`、`UiloOrg/agent-rules-<theme>`（9 个）              | public  | 海外主仓与英文协作入口；接受英文 Issue/PR；规则变更须配对全部其他语言 PR；`main` 受保护；英文 `README/LICENSE/CONTRIBUTING/SECURITY`                  |
| 中文公开主仓（国内推广） | `UiloOrg/agent-rules-zh`、`UiloOrg/agent-rules-<theme>-zh`（9 个）        | public  | 国内主仓与中文协作入口；接受中文 Issue/PR；规则变更须配对全部其他语言 PR；本地 Uilo 与国内用户 `docs/agents` 默认挂中文仓；中文 `README/CONTRIBUTING` |
| 未来语言公开仓（预留）   | 由 `locales.json` / locale manifest 映射（如 `<locale>` 仓名与父仓）      | public  | 增加语言时新增对应主题仓/父仓、README/治理文件与配对必需检查；默认与现有中英文仓同级，不改变协作模型                                                  |
| Uilo 私有差异            | `agent-rules-custom`、`agent-rules-<theme>-custom`、`agent-rules-private` | private | 保持不变，只与中文仓同 ID 配对                                                                                                                        |
| 同步编排                 | 私有 `agent-rules-sync`（或状态仓 + 各语言父仓 Actions）                  | private | 持有读取各语言仓、开/更新草稿 PR、设置配对状态检查与发布门禁的凭据；不自动合并规则 PR                                                                 |

- **英文仓不带 `-en`**：规范名 `agent-rules` / `agent-rules-<theme>` 永久归英文公开仓，面向海外搜索、README、GitHub Pages 与文档站；中文公开仓统一带 `-zh`，用于国内推广、中文文档与开发，避免与英文品牌争抢主仓名；未来语言按 locale manifest 约定命名，文档不写死列表。
- **多语言品牌**：各语言公开仓均采用相同双许可与治理规范；各自 README 面向对应语言用户，互相提供语言切换链接；国内如需 Gitee 等镜像，只做中文仓的只读同步镜像，不作为第二编辑入口。
- **规则归属与范围**：多语言公开规则发布与配对评审属于文档维护范围，且只适用于公开规则（私有/定制/本地规则不参与多语言配对发布）：通用原则写入公共 `core/document-maintenance`，Uilo 当前语言仓名、`locales.json`、PR 模板与门禁命令写入定制 `core/document-maintenance`；`frontend/i18n` 只承载文案、语言包与文档国际化同步，不重复承载规则发布治理。
- **本地行为不变**：项目 `docs/agents` 从英文仓改挂 `agent-rules-zh`（中文内容、ID、description 均不变）；`docs/agents.custom` 仍挂 `agent-rules-custom`，`项目差异：` 前缀与现有私有规则零改动；国内用户可直接安装中文仓，海外用户安装英文规范名仓。
- **不采用同仓多分支**：不同语言分支混合会被 default branch、shallow clone、submodule gitlink 与发布标签混用干扰；独立仓库边界更清晰。
- **同一 workspace 不双挂/不多挂**：中文用户只挂 `-zh`，海外用户只挂英文仓，未来用户只挂对应语言仓；禁止同一 workspace 同时挂多套规则，避免同 ID 重复索引。跨语言协作在仓库与 PR 层完成。

### 14.2 防遗漏同步架构

1. **全语言协作规则**：所有语言仓的 `main` 都禁止直接 push，也都接收 Issue/PR。任一公开规则文件变更必须在所有支持语言仓形成配对 PR 集合，通过 `Change-Id` / `Paired-With` 互链；不允许只提交一种语言 PR 或只合并一种语言。任何单侧合并后状态为 `pending`，其他语言 PR 缺失或未通过时发布门禁阻塞。
2. **中央清单 + 逐语言指纹**：同步状态仓维护 `locales.json`（locale 列表与仓库映射；当前 `zh-CN`、`en-US`）、`repos.json`、`glossary-<locale>.json`、`translation-memory.json` 与 `state/<theme>.json`：每条规则记录 `path`、`documentId`、`changeId`、`pairId`、`semanticHash` 与逐语言 `{ locale, repo, commit, sha256, prUrl, status, reviewers, reviewedAt }`；`status` 可为 `paired/pending/needs-review/approved/stale`。新增语言只需扩展 `locales.json` 与仓库映射，同步/评审/发布检查按 locale 维度循环；禁止把同步元数据塞进规则 frontmatter（违反 Agent Skill 字段约束）。
3. **权限与触发**：
   - 所有语言仓 `main` 都是写作入口，均配置分支保护；同步作业以 `schedule`（每 15–30 分钟）为主，`workflow_dispatch`、各语言仓的 `repository_dispatch`/webhook 为加速；**不以事件为唯一依据**，定时对账兜底 webhook 丢失。
   - 对账逐一读取 `locales.json` 配置的仓库实时默认分支（不只看父仓 submodule 指针）；核对各语言父仓主题仓的 submodule gitlink 是否落后于各自主题仓 main，若落后自动开该语言父仓指针 PR。
   - 对账比对全量文件清单而非只看 diff：每个规则 Markdown 必须在所有语言仓存在同相对路径、同文档 ID 与同 `name` 的对侧文件；多文件、少文件、ID 变化均判失败；README/AGENTS/非规则文件排除。
4. **翻译与评审**：
   - 任一语言变更后，机器人可按术语表为所有缺失/更新语言生成翻译草稿 PR；保留 Markdown 结构、代码块、命令、链接、frontmatter `name`（不变）并翻译 `description`；按 changeId 幂等更新，已有 PR 更新后旧批准失效；非语义的术语/表达修订同样生成或关联对应语言 PR 并记录同步说明。
   - 所有语言 PR 都须通过本语言 `uilo-agents-md check --only rules`、`rules.limit` 正文预算（各语言长度不同，超限必须拆分）、链接/ID/名称唯一与脱敏扫描；高敏感 10 篇每个语言至少 2 名评审（含双语/跨语言语义复核），其余每语言至少 1 名维护者评审；全语言配对未通过不得合入任一语言 `main`。
   - 配对 PR 集合被拒或超过 3 个工作日未齐：同步作业创建/更新 `l10n-drift` issue 并标红状态，周报汇总；禁止只提交单语言 PR 不跟踪。
   - 任一语言仓接受的 Issue/PR 由贡献者同步提交到所有其他语言仓；允许先用翻译工具生成各语言草稿并标注待校对，但所有语言 PR 必须互相链接、评审通过并语义一致后才能合并；同步机器人可以补草稿，不替代人工多语言评审。
5. **发布耦合门禁**：
   - 发布以「语言集合」为单位：任一语言发布 tag / release 前检查所有支持语言 `status=approved`、`changeId`/`pairId` 一致、逐语言 hash 与发布快照一致、各语言父仓 submodule 指针与主题仓一致；任一 locale 缺失或失败即发布失败。
   - 建议同一版本号 `vX.Y.Z` 同时标记所有语言父仓（或 release manifest 记录所有语言对应 SHA）；本地 Uilo 项目 pin 中文仓对应 SHA，海外用户 pin 英文 tag，未来语言用户 pin 对应语言 tag。
   - 发布报告输出 `@uilo/config`/规则测试、各语言 `AGENTS.md` 构建与 `rules-check`、文件数/字节预算、逐语言翻译与配对清单完整率（必须 100%）。

### 14.3 反遗漏闭环（四道检查）

- **多入口变更**：任一语言仓的 PR 或 `main` 变化被 sync 调度捕获（即使 webhook 丢失，15–30 分钟定时兜底）；识别变更类型并建立跨语言配对集合。
- **合并前**：所有语言仓 `main` 受保护，禁止直接 push；必需检查 `l10n/paired` 按 `locales.json` 校验其他所有语言 PR 均已关联、评审通过且 CI 通过；任一语言未配对则阻止合法合并。
- **发布前**：发布门禁强制检查全语言清单、各语言父仓指针、配对评审状态与各语言规则预算，缺任一语言即失败。
- **持续审计**：定时扫描 + 周报 + `l10n-drift` issue；任何 pending/stale 超过阈值都可见；可追加 `pnpm rules:l10n:status --strict` 到内部 CI。

### 14.4 迁移步骤（后续执行）

1. **冻结与改名中文公开仓**：为当前中文公开规则快照打 tag/备份；将现有 `agent-rules` 与 9 个公开主题仓改名为 `-zh` 并**保持 public**，创建 `agent-rules-zh` 父仓/主题指针；同步更新本地与 116 个业务仓 `docs/agents` 的 `.gitmodules` URL/分支到 `-zh`，确认本地规则行为等价；中文公开仓 README/CONTRIBUTING 面向国内推广并写明规则变更须配对全部其他语言 PR。
2. **建英文规范名公开仓**：在规范名 `agent-rules` / `agent-rules-<theme>` 建英文公开仓；写入英文 README/CONTRIBUTING，写明英文可直接提交 PR，但规则变更必须同步提交中文 PR（允许翻译草稿并由多语言评审）。
3. **初始化同步**：建立 `agent-rules-sync`、`locales.json`（当前 `zh-CN`、`en-US`）、术语表、多语言清单与首版英文翻译；首版英文可从中文基线初始化翻译并经人工双语复核（敏感 10 篇双评审），通过英文仓 `rules-check` 与 `rules.limit` 后发布首批英文 tag；启动后进入全语言配对协作流程，不再把英文字典视为只读镜像。
4. **常驻运行**：启用 schedule/webhook、各语言分支保护与必需检查、release 门禁、配对状态与 drift issue；本地/国内文档安装命令指向 `-zh`，海外文档指向英文规范名仓；各语言公开仓 README 互相链接并说明多语言配对 PR 规则。
5. **验收**：分别验证中文和英文入口提交规则变更 → 都必须关联其他语言配对 PR，未配对不能合入或发布；两侧或未来多语言评审通过并合入后配对 tag 发布；再验证 Webhook 关闭时定时对账仍能发现差异；各语言公开仓均可独立 clone 并通过规则校验；扩展 `locales.json` 增加一种模拟语言时同步检查无需改代码即可纳入配对和发布门禁。

### 14.5 待确认项

1. 中文公开仓国内分发：是否增加 Gitee 等只读镜像及中文文档站点；主源仍为 GitHub `agent-rules-zh`。
2. 英文初始发布节奏：32 篇全部评审完成后一次公开，还是按主题分批公开。
3. 翻译生成工具/术语表维护人，以及高敏感 10 篇的 2 名评审角色与响应时限。
4. 同步间隔（建议 15–30 分钟）与 drift 超时阈值（建议 3 个工作日）。
5. 多语言配对 PR 的合并时序：建议允许各语言 PR 先后合入但保持 `pending` 并阻止发布，直到全部语言齐全且通过评审。
6. 未来新增语言的仓库命名规则与 `locales.json` 字段规范；届时需同步更新所有语言仓的 PR 模板与分支保护。

## 15. 海外用户 PR 流程（2026-12-24，设计稿；按 locale manifest 扩展到多语言）

### 15.1 原则

- **所有语言仓开放接收 PR（仅限公开规则）**：海外用户可以使用英文提交 Issue/PR，不必先写中文；但**公开规则文件的所有变更都必须同步提交其他全部支持语言仓的对应 PR**（当前为中文 PR；未来语言加入后为该语言 PR 集合），并在 PR 中标注其他语言草稿/校对状态；不允许任一侧单独合并。
- **全语言配对**：公开规则中改变规则含义的语义改动与拼写、术语、表达、链接、格式等所有规则变更，都必须在全部语言仓存在对应 PR；彼此通过 `Change-Id`/`Paired-With` 互链并确认 `path`/文档 ID/`name` 对应。缺失任一语言 PR 时标记 `needs-paired-pr`，合并按钮受 `l10n/paired` 保护检查阻断。
- **表达修订同样配对**：纯英文表达修订即使不改变规则含义，仍需提供中文配对 PR（可记录“语义不变、无需改正文”并同步术语/翻译记忆）；未来其他语言同样需要对应 PR 或同步记录；由对应语言维护者确认后一起合入。
- **英文文档 PR 直通**：`README.md`、`CONTRIBUTING.md` 等非规则说明可由对应语言仓直接接收普通 PR；`LICENSE`/`LICENSE-CODE`/治理规则变更仅维护者处理。安全漏洞与密钥不得走公开 PR，按 `SECURITY.md` 私密上报；PR 误贴凭据时立即关闭并轮换。

### 15.2 PR 分类与处理路径

| PR 类型            | 示例                                                      | 落点                                                                                                                                           | 英文仓处理                                                                                                    | 评审                                                                 |
| ------------------ | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 规则语义改动       | 新增规则、修改阈值/步骤/验收、删除规则、扩大或收紧边界    | 同一变更在全部语言仓提交对应 PR（当前中文+英文；未来按 `locales.json` 全量），使用 `Change-Id` 与 `Paired-With` 互链；允许翻译草稿并标注待校对 | CI 要求 `l10n/paired` 校验全部语言 PR 已关联且通过；单侧时标 `needs-paired-pr` 并阻止合并；所有语言通过后合入 | 每个语言至少 1 名维护者；高敏感 10 篇每语言 2 名评审含跨语言语义复核 |
| 拼写/术语/表达修订 | 术语统一、英文更清晰、链接/格式修正，语义不变             | 同样在每个语言仓提交配对 PR；语义不变的语言 PR 可记录“无需改正文/已核验”并更新术语/翻译记忆，不得省略 PR                                       | 每个语言仓都有对应 PR 与配对评审后才可合并；不豁免配对检查                                                    | 每语言至少 1 名评审确认无语义变化；未来语言同样适用                  |
| 英文说明文档       | `README.md`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md` 措辞 | 对应语言仓直接合入；如改变其他语言版本的事实说明再按规则文档流程同步                                                                           | 不进入规则配对路径                                                                                            | 1 名维护者；不改变安装/命令事实需附验证                              |
| 新规则提案         | 先提 Issue `rule-proposal`，或直接开 draft PR             | 维护者判断通用性/去重/范围；接受后按全语言配对路径提交规则 PR                                                                                  | 未接受前不合入；拒绝时说明原因并可建议放项目 `docs/agents.custom` 私有层                                      | Issue 3 个工作日内分诊                                               |
| 项目专属/内部内容  | 公司路径、配额、内部服务、未发布 UX、真实凭据             | 不接受公开                                                                                                                                     | 关闭并提示不要公开敏感信息；确有需要走私有定制层                                                              | 维护者                                                               |
| 安全问题/泄密      | 漏洞、token、真实数据                                     | 不公开讨论                                                                                                                                     | 引导到 `SECURITY.md` 私密上报；已泄露立即轮换/撤销并清理                                                      | 安全维护者                                                           |

### 15.3 英文仓 PR 标准流程

1. **提交**：海外用户按对应语言仓 `PULL_REQUEST_TEMPLATE.md` 填写：目标规则路径/文档 ID、问题、修改建议、示例、变更类型（语义/表达/文档）、`Change-Id`、其他语言配对 PR 链接（当前中文 PR；未来全部语言 PR；可先建 draft 并允许翻译草稿标注待校对）、DCO `Signed-off-by`、无敏感信息确认；建议用 Issue 先讨论大改动。CI 自动运行：DCO 校验、Markdown/链接检查、`uilo-agents-md check --only rules`、规则 `rules.limit` 构建、内部信息扫描、文件路径/ID 唯一性校验。
2. **自动分类与全语言配对检查**：机器人按变更路径与内容打标签（`area:<theme>`、`change:semantic` / `change:copyedit` / `docs` / `security`）；`l10n/paired` 按 `locales.json` 校验所有语言 PR 存在、互链、路径/ID/`name` 对应且各语言 CI 与评审完成；缺失任一语言时标 `needs-paired-pr` 并阻止合并。
3. **分诊**：维护者在 3 个工作日内确认范围、通用性与变更类型；需要作者补充例子/边界时在 PR 评论。高敏感 10 篇相关改动要求每个语言至少 2 名维护者，其中一人复核安全/脱敏边界与跨语言语义一致性。
4. **多语言配对评审**：贡献者或双语/多语言维护者按同一语义更新各语言内容；允许先用翻译工具起草并标注待校对，但合并前必须确认各语言语义一致、无新增敏感信息；各语言 PR 保留贡献者致谢（PR 正文/发布说明 `Thanks @handle`；不强制公开邮箱）。若贡献者无法完成其他语言翻译，可在 PR 请求维护者协助，但所有语言 PR 评审通过前不得合入任一侧。
5. **同集合合并**：所有语言 PR 通过 CI 与评审后，使用同一 `Change-Id` 一起合并；可以按语言先后合入，但先合入的在其他语言 PR 合入前标 `pending` 且阻止发布；不允许在缺少任一语言 PR 时关闭配对检查或直接合入。纯表达修订同样要求所有语言 PR 存在并明确语义不变/同步核验。
6. **关闭与同步**：所有 PR 至少得到明确结论（合并、替换为配对集合后关闭、拒绝）；不得长期无回复；超过 3 个工作日未分诊或已接受但配对 PR 缺失/同步失败进入 `l10n-drift` 跟踪。合并/发布说明保留贡献者 GitHub 引用，不公开个人隐私信息。

### 15.4 权限、分支保护与文件

- **英文仓 `main`**：禁止直接 push；必需检查 = DCO + 英文规则构建/校验 + 脱敏扫描 + `l10n/paired`（按 `locales.json` 校验中文及全部其他语言配对 PR 已关联并通过）；至少 1 名维护者批准，高敏感路径需要 2 名；CODEOWNERS 将规则与 `SECURITY.md` 等交由维护者团队。
- **中文仓及未来各语言仓 `main`**：同样禁止直接 push、同样接受本语言 PR、同样执行 `l10n/paired` 要求全部其他语言 PR 存在并通过；任何语言都不是只读镜像。新增语言时扩展 `locales.json` 并同步更新各仓 PR 模板、必需检查与分支保护。
- 各语言仓需补对应语言 `PULL_REQUEST_TEMPLATE.md`（含语义/表达/文档类型、`Change-Id`、全部其他语言配对 PR 链接、DCO、敏感确认）、`.github/ISSUE_TEMPLATE/rule-proposal.yml`、`CONTRIBUTING.md`（明确“可直接用本语言提交；规则变更必须同步提交其他全部语言 PR，可先用翻译草稿并请求校对”）、`CODEOWNERS`、DCO 检查工作流、标签器与 `l10n` 配对状态检查；中文公开仓保留中文 PR 模板并链回英文仓及未来语言仓。
- 贡献默认 inbound=outbound：文档/规则 PR 按 CC BY 4.0、代码/脚本按 MIT；DCO 由提交者 `git commit -s` 签署，配对 PR 使用 `Change-Id`/`Paired-With`/`Ported-From` 记录来源与全部对应 PR，不要求 CLA。
- 同步机器人只负责按 `locales.json` 对账、生成各语言翻译草稿、补充配对 PR 与状态检查，不自动合并规则变更，也不以任一语言作为唯一编辑入口；全部语言正文都是对应语言的权威文本，合并前必须通过各语言评审与配对门禁。
