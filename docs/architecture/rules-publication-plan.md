# 规则拆分与公开方案（0.4.0 最终版）

> 状态：已实施（2026-12-23）
> 基准：`@uilo/cli-rules` 0.4.0+（含 `rules.custom` 与 `rules.limit`）、`@uilo/config` 0.2.21+ 的 `uilo.config.*` `rules` 配置模型
> 目标：通用规则按 9 个主题子仓公开，用户通过 submodule 接入；本项目使用「公开规则 + 私有定制」，规则效果不变
> 关联：`docs/agents/README.md`、`docs/agents/core/规则体系.md`、`docs/agents/core/规则维护.md`

## 0. 结论

工具 0.4.0 已把 `resident` / `skills` / `local` 标记收口为统一的 `sources` + `inline` / `always` 模型，旧方案里的 `custom` scope、entry manifest、生成器合并改造**不再需要**。

新方案：

- **公开侧**：9 个主题仓 + 1 个父仓，命名与当前一致；父仓 README 英文。
- **本项目侧**：挂载公开主题仓，再加 9 个私有定制主题仓（`docs/agents.custom/<theme>`）与私有规则仓（`docs/agents.custom/private`，当前仅 `core/github-仓库与MCP`）；公开侧不发布的内部规则仍在本项目作为普通规则源进入索引和加载，本地用法不受影响。
- **结合方式**：定制文件位于 `docs/agents.custom/`，与公共规则**同名同 ID**，全部进入按需索引，不做定制 inline；不同目录就是不同层级，`always` 按 ID 命中多个时全部写入必读门禁；不生成合并规则文件。
- **改动面**：`@uilo/config/rules` 默认源加 `项目定制`、`私有规则`、`项目规则定制`；`@uilo/cli-rules` 扩展 `custom` 配对/绑定校验、私有源扫描与 `docs/agents.custom` 挂载检查；不改 CLI 命令。

## 1. 工具现状（认知同步）

- **配置**：规则配置只从仓根 `uilo.config.*`（`.ts > .mjs > .js > .json`）的 `rules` 段读取，**不再读取 `rules.config.*`**；`@uilo/config/rules` 提供 `defaultRules` / `defaultRulesRepo`、域配置（`root` / `component` / `functions` / `cli` / `hub` / `shell` / `platform` / `aggregator`）、`defineRulesConfig` 与 `resolveDomain`；默认源修改用 `composeConfig` + `ops` / `customize`。
- **规则模型**：`rules` 只有 `always`、`outputs`、`sources`、`limit`。
  - `always`：文档 ID 或仓库内路径选择器；生成顶部必读门禁，输出绝对路径；未命中跳过。
  - `outputs`：`AGENTS.md` / `CLAUDE.md`，默认 `['AGENTS.md']`。
  - `sources`：`{ name, desc?, glob, exclude?, inline?, optional?, custom? }`，统一处理规则、Skill 与其他 Markdown；`inline: true` 整组内联，`inline: string[]` 按 ID／路径／glob 选择子集；`optional` 允许缺失；`custom` 标记项目定制层（方案新增）。
  - 文档 ID 是 `glob` 通配符匹配到的路径段（去 `.md`）；索引每组只写一次绝对基准目录；`always` 与 inline 文档不进索引。
  - `limit`：规则文档正文预算（UTF-8 字节，正整数，默认 `16384`）；统计生成说明、必读门禁与全部 inline 正文，索引不计入；`build` 预检与 `check --only rules` 超限失败并列出各 inline 源字节，不截断。
- **已移除**：`resident`、`rules.skills`、`local` 字段与 `--no-local`；旧 `rules.config.*` 读取路径与旧命令兼容已移除。
- **CLI**：`uilo-rules` 已改用 commander；命令收口为 `build`（默认）与 `check`；`check` 支持 `--only` / `--skip` / `--categories` / `--strict` / `--workspace`，facets 为 `rules` / `agents` / `components` / `i18n` / `sub-components`；`--lang` 默认 `en-US`；`--json` 输出稳定 code；退出码 0/1/2。
- **当前体量**：根仓 `rules: root`，`always: ['core/规则体系']`，正文约 10.3 KB；默认 `limit` 余量约 6 KB。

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
docs/agents.custom/private   <- 私有完整规则（仅本项目；当前仅 github-仓库与MCP）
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

敏感 10 篇全部拆为「公开脱敏通用基线 + 私有同名同 ID 差异」（`docs/agents.custom/<theme>/...`）；`api/hub-api` 同样拆分。`docs/agents.custom/private/` 只保留无公开基座的完整私有规则（当前 `core/github-仓库与MCP`）。私有规则本地照常进入按需索引、按需读取与 `always` 门禁；不要求与公开规则同 ID，不写 `项目差异：` 模板。无该挂载目录的项目由 `optional: true` 跳过。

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
- `uilo-rules check --only rules`：`custom` 为布尔值或 `{ target?: string }`，target 缺省 `'公共规则'`；target 必须存在、非 custom、非 inline 且该 source 有文档；`custom` 与 `inline` 互斥；定制文件 frontmatter、name 全局唯一、ID 与 target 条目同 ID、每个 `(target, ID)` 最多一个定制、target 条目非 custom、target 文件不得引用定制层；同一 source 内 ID 去重由工具负责。
- 触发一致：定制 `description` 必须严格为 `项目差异：` + 同 ID target 规则的 `description`；只改一边会校验失败，需两边同步；H1 标题、frontmatter `name`、source 组名可自由修改，不参与匹配与生成文本。
- `uilo-rules check --only agents`：`AGENTS.md` / `CLAUDE.md` 与配置一致；`--workspace` 覆盖嵌套仓。
- `uilo-rules check --only agents --workspace`：`docs/agents.custom/<theme>` 必须注册为 submodule；软链模式同样校验。
- 公开仓独立 clone：无 `docs/agents.custom` 时 `optional` 源跳过，`build` / `check` 通过。

## 4. 文件拆分规则

| 类型                | 处理                                                                                                      | 文件                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 纯通用              | 整文件迁公开仓，替换包名/路径/品牌                                                                        | 函数拆分、代码规范、测试框架、测试环境与纪律、覆盖率、页面拆分、workspace、规则体系、规则维护                       |
| 方法通用 + 项目落地 | 拆两份：公开 `<topic>.md` + 私有 `.custom/` 同名 `<topic>.md`                                             | 架构与仓库、版本与兼容、配置体系、前端样式、组件规范、国际化、组件文档、复合组件、z-index、移动端、统一状态、骨架屏 |
| 敏感且强耦合        | 公开通用脱敏基线 + 私有同名同 ID 差异；本地照常进索引与加载；协议细节、内部值、命令、配额/SLA/UX 全在差异 | 凭据与密钥、安全与签名、发布与更新、运维、发布前必测、身份权限、账号生命周期、隐私、桌面壳、安全基线                |
| 未验证（成熟度）    | `hub-api` 已拆为公开通用 API 客户端基线与私有同名差异；`github-仓库与MCP` 全内部留私有规则源              | api/hub-api                                                                                                         |
| 全内部              | 不公开（本地私有规则源照常进索引与加载）                                                                  | core/github-仓库与MCP                                                                                               |

定制文件格式（文件路径 `docs/agents.custom/core/architecture.md`，与公共 `docs/agents/core/architecture.md` 同名，frontmatter `name` 全局唯一）：

```markdown
---
name: core-architecture-custom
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

### 5.2 规则工具 `@uilo/cli-rules`

- `agents.mjs` / `rules-check.mjs`：`docs/agents.custom` 纳入 submodule 注册检查与 `--workspace` 发现；公开仓无该目录时跳过。
- 索引生成：收集分组时保留 `custom` 与解析后的 `target`；某 custom 源有命中条目（不论条目进索引还是 `always`）时，才在 `## 按需索引` 通用说明下方为该 custom→target 对写入一行强制绑定文本，用 source 名描述；无定制、`optional` 源零匹配时不生成。
- `check --only rules`：校验 `custom` 为布尔值或 `{ target?: string }`、target 缺省 `公共规则`、target 存在且非 custom/非 inline/有条目、`custom` 不与 `inline` 同用；定制文件 frontmatter、name 全局唯一、ID 与 target 条目同 ID、每个 `(target, ID)` 最多一份定制、target 条目非 custom、target 文件不得引用定制层、定制 `description` 严格等于 `项目差异：` + target `description`；保持 `build` / `check` 命令不变。
- 复用现有 commander、`--lang en-US`、`--json`、facets、退出码 0/1/2，不新增命令。

### 5.3 挂载与脚本

- `rules:link` / `rules:restore` / `rules:sync` 支持 `docs/agents.custom` 的软链、恢复与构建。
- `.gitmodules` 增加定制主题注册；`pnpm test:rules` 通过 `uilo-rules check --workspace` 覆盖。
- 迁移验收：确认无仓仍依赖已移除的 `rules.config.*`（工具已不读取），叶子仓规则指针一致。

### 5.4 文档

- `规则体系.md` / `规则维护.md`：补充 `sources` 的 `custom` 标记（`true` 默认 `公共规则`，`{ target }` 可指向 `项目规则` 等非 custom source）、默认「项目定制」、定制文件规范、custom 源有命中条目时按 source 名写入强制绑定文本、`rules.limit` 计入规则。
- `docs/agents/README.md`：英文为默认，补充可选定制层接入示例；`README.zh-CN.md` 保留中文。
- `@uilo/config` / `@uilo/cli-rules` README 同步默认源与检查项。

## 6. 公开范围（沿用成熟度分级）

- **L3 实战验证 17 篇**（含新增 `core/配置体系`）：公开首选；其中低敏感 4 篇（函数拆分、代码规范、测试框架、测试环境与纪律）直接公开，其余通用化后公开。
- **L2 局部验证 12 篇**：不进入公开脱敏通用基线；本地经公开基线 + 私有同名差异照常进入索引与加载；如公开展示仅放 `drafts/` 并标注实验性。
- **L1 未验证 4 篇**：运维部署/隐私/账号生命周期已随敏感 10 篇拆为「公开通用基线 + 私有差异」；`hub-api` 拆为公开 API 客户端基线 + 私有差异；不再整篇留私有。
- **敏感类 10 篇**：均拆为公开脱敏通用基线 + 私有同名同 ID 差异，本地照常进索引与加载；具体协议字段、配额/SLA、留存值、命令、路径、UI 参数只留差异文件。
- **全内部**：`core/github-仓库与MCP` 完整留私有规则源；本地照常进索引与加载。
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

1. **基线快照**：迁移前对每个仓记录 `uilo-rules build --dry-run` 与当前 `AGENTS.md`（门禁、inline 正文、索引分组/条目，绝对路径归一化）。
2. **等价 diff**：迁移后允许新增「项目定制」「私有规则」索引组与同名条目，`always` 同名时门禁新增对应定制路径；公开通用基线与私有同名差异成对出现，具体 Uilo 事实保留在差异文件中；`core/github-仓库与MCP` 保留在 `私有规则`；custom 源有命中条目时按「custom 名 ↔ target 名」新增强制绑定文本（含默认公共规则 target 与项目规则 target），无定制/`optional` 零匹配时不生成；不允许原有规则丢失或误删。
3. **工具校验**：`uilo-rules check --only rules --workspace`、`uilo-rules check --only agents --workspace`、`pnpm test:rules` 全绿；公开仓独立 clone 通过；target 不存在/custom/inline、ID 不对应 target 条目、描述不匹配模板、`custom+inline` 均失败。
4. **正文预算**：根仓当前 10.3 KB，`rules.limit` 默认 16 KB；定制与私有规则默认走索引、不计入正文预算；若某定制确需 inline，应作为独立配置决策评估预算，不纳入默认方案。
5. **行为抽样**：只喂生成后的 `AGENTS.md`，确认 agent 按索引下方针对各 target 的强制文本同时读取同名 target 规则与定制条目（分别覆盖公共规则 target 与项目规则 target）；同时确认 `私有规则` 索引中的敏感规则仍按 description 读取；定制文件 `description`/正文不出现「建议」类配对重复语。
6. **脱敏扫描**：第 8 节规则全部通过；公开仓不包含 `docs/agents.custom/private` 任何内容。

## 10. 迁移阶段

| 阶段      | 内容                                                                                                                                   | 产出               | 退出条件                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------------------------------------- |
| P0 清单   | 固化 33 篇成熟度与公开/私有分类                                                                                                        | 本方案附表         | 分类无争议                             |
| P1 基线   | 记录各仓 `AGENTS.md` 与 `uilo-rules check --workspace` 结果                                                                            | 基线报告           | 可重复生成                             |
| P2 工具   | 默认源加「项目定制」「私有规则」、`custom.target`（默认公共规则，可项目规则）、挂载/引用校验、发布 `@uilo/config` 与 `@uilo/cli-rules` | 新版本包           | 单测与全量规则测试通过                 |
| P3 改名   | 私有 9 主题 + 父仓改名为 `-custom`，更新使用侧 URL 与本地 remote                                                                       | `-custom` 仓库     | 所有仓 clone/update 正常               |
| P4 公开仓 | 创建 9 个规范名公开主题仓 + 英文 README 父仓，写入通用规则                                                                             | 公开侧可独立校验   | 脱敏零命中、submodule 接入实测         |
| P5 定制层 | 建 9 个私有定制主题仓 + `agent-rules-private`，迁入差异与完整私有规则；挂载 `docs/agents.custom`（含 `private`）                       | 公开+定制+私有挂载 | 等价 diff、`rules.limit`、行为抽样通过 |
| P6 切换   | 使用侧改为公开主题 + 定制主题 + 私有规则，更新 111 仓指针                                                                              | 全仓新挂载         | 全量 `test:rules` 通过                 |
| P7 治理   | 许可证、贡献流程、版本、英文全文翻译                                                                                                   | 公开仓治理文件     | 可持续维护                             |

回滚：每阶段前打 tag；P5 等价 diff 通过前不切换挂载；回滚恢复指针并移除 `docs/agents.custom`。

## 11. 风险

- **同名仓切换**：旧 URL 可能被新公开仓接管；必须先改完 `-custom` URL 再建公开仓。
- **定制漏读**：定制全走索引；custom 源有命中条目时，生成器在 `## 按需索引` 下按「custom 名 ↔ target 名」写入强制绑定文本；target 规则在 `always` 时同名定制自动入禁门兜底。不通过 inline 定制兜底。
- **同名 ID 可见性**：跨 source 同 ID 允许，索引按组名 + 基准目录区分，`always` 按 ID 全部命中；仅同一 source 内重复 ID 由工具报错。
- **公开默认源变化**：`defaultRules` 增加「项目定制」与「私有规则」对所有用户可见；需在 README 说明可移除/覆盖，公开仓无这些目录时 `optional` 跳过、无影响。
- **私有规则漏挂载**：`私有规则` 为 `optional`，缺少 `docs/agents.custom/private` 不会报错但会静默少掉 `core/github-仓库与MCP`；本项目必须在 `.gitmodules` 与挂载校验中确认该目录存在，验收按第 9 节等价 diff 核对。
- **target 配置错误**：`custom: true` 默认 target `公共规则`；用户重命名/移除该组时校验报错并要求显式 `{ target }`；target 不存在、是 custom 或 inline 一律失败。
- **项目定制挂载**：`项目规则定制` 已内置于默认源（`docs/agents.project.custom/**/*.md`，target 为 `项目规则`，`optional: true`），各仓可按需使用或覆盖。
- **双源漂移/标题改动**：定制文件只写差异；配对按 `custom.target` + 同 ID，H1/`name`/组名改名不影响；`description` 变更须按模板同步 target 规则，否则 `check --only rules` 失败。
- **工具版本联动**：`@uilo/config` 与 `@uilo/cli-rules` 需同批发布并更新 111 仓依赖/lockfile。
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
- **公开仓（中文 `-zh` 与英文规范名两套）**：由 UiloOrg 维护者负责合并与发版；接受中文仓库中文 Issue/PR、英文仓库英文 Issue/PR（补丁、通用化规则、错漏修正），但不接受内部项目事实、密钥、真实凭据、私有定制规则、未发布 UX 参数；所有外部提交需 `git commit -s`（DCO 1.1），PR 经 CI（`uilo-rules check`、规则测试、脱敏扫描）和至少 1 名维护者评审；中文仓配中文 `CONTRIBUTING.md`/`README.md`，英文仓配英文版本并互相链接；使用模板化 PR/Issue 与维护者变更记录；建议启用 GitHub private vulnerability reporting。
- **私有仓**：仅组织内维护者直接提交，不接受外部贡献；不公开 issue 模板或敏感漏洞细节。
- **配套文件**：两个公开父仓各自新增 `CONTRIBUTING.md`（中文/英文各自语言，含 DCO 文本/签署命令、规则格式与脱敏红线、评审/发版流程、跨语言改动先改中文源）、`SECURITY.md`（私密上报，不在公开 issue 贴凭据/内部信息）、`CODE_OF_CONDUCT.md`（Contributor Covenant 2.1，或明确维护者治理条款）。

### 13.3 中英双语发布：中文公开源为唯一权威，英文公开仓自动派生 + 人工复核

- **依据**：Linux Kernel 要求英文为权威源、翻译不得成为 fork；GitHub Docs 以英文为源做专业本地化；GuideLLM / Mojaloop 采用权威源 + 人工复核 + 翻译滞后提示；Agent Skills 最佳实践指出 `description` 语言直接影响触发（用户请求语言与描述语言匹配）。
- **适配本项目需求**：国内推广需要中文公开源，因此中文公开仓 `agent-rules-zh`/`agent-rules-<theme>-zh` 公开且是唯一规则编辑源；本地 Uilo 与国内用户挂中文仓，`custom` 前缀与现有中文规则零变化。海外推广用不带 `-en` 的规范名英文公开仓 `agent-rules`/`agent-rules-<theme>`，由同步流水线生成 + 双语评审。
- **全文翻译策略**：不在同目录维护中英双份规则（避免重复索引与双源漂移）；英文仓与中文仓同路径、同文档 ID、同 frontmatter `name`，译文逐文件记录源提交哈希；机器初稿 + 术语表 + 人工双语复核，高敏感 10 篇两名评审；英文发现语义问题先回写中文源再重新同步，纯英文表达修订写入翻译记忆/术语表避免覆盖；具体防遗漏门禁见第 14 节。

## 14. 英文公开仓与中文源仓同步方案（2026-12-24，设计稿）

### 14.1 仓库命名与职责

| 层                                  | 仓库                                                                      | 可见性  | 写入规则                                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| 英文公开（海外主品牌）              | `UiloOrg/agent-rules`、`UiloOrg/agent-rules-<theme>`（9 个）              | public  | 规则正文由同步机器人生成并开 PR；`main` 受保护；英文 `README/LICENSE/CONTRIBUTING/SECURITY` 维护在英文仓                |
| 中文公开源（国内推广 + 唯一编辑源） | `UiloOrg/agent-rules-zh`、`UiloOrg/agent-rules-<theme>-zh`（9 个）        | public  | 维护者/内部 Agent/外部中文贡献者只改中文源；本地 Uilo 项目与国内用户 `docs/agents` 挂中文源；中文 `README/CONTRIBUTING` |
| Uilo 私有差异                       | `agent-rules-custom`、`agent-rules-<theme>-custom`、`agent-rules-private` | private | 保持不变，只与中文源同 ID 配对                                                                                          |
| 同步编排                            | 私有 `agent-rules-sync`（或中文父仓 Actions + 状态仓）                    | private | 持有读中文源、写英文仓、开/更新 PR、设置状态检查的凭据                                                                  |

- **英文仓不带 `-en`**：规范名 `agent-rules` / `agent-rules-<theme>` 永久归英文公开仓，面向海外搜索、README、GitHub Pages 与 npm 文档；中文公开源统一带 `-zh`，用于国内推广、中文文档与开发，避免与英文品牌争抢主仓名。
- **双语品牌**：中文 `-zh` 与英文规范名两套均为 public、均采用相同双许可与治理规范；中文仓 README 面向国内，英文仓 README 面向海外，两边提供语言切换链接；国内如需 Gitee 等镜像，只做中文仓的只读同步镜像，不作为第二编辑入口。
- **本地行为不变**：项目 `docs/agents` 从英文仓改挂 `agent-rules-zh`（中文内容、ID、description 均不变）；`docs/agents.custom` 仍挂 `agent-rules-custom`，`项目差异：` 前缀与现有私有规则零改动；国内用户可直接安装中文仓，海外用户安装英文规范名仓。
- **不采用同仓双分支**：chinese/english 分支混合会被 default branch、shallow clone、submodule gitlink 与发布标签混用干扰；独立仓库边界更清晰。
- **同一 workspace 不双挂**：中文用户只挂 `-zh`，海外用户只挂英文仓；禁止同一 workspace 同时挂中英文两套规则，避免同 ID 重复索引。

### 14.2 防遗漏同步架构

1. **单一写入源**：只允许在 `*-zh` 仓库 `main` 修改规则正文；英文仓受保护，仅允许同步机器人 PR 合并；英文仓 README 写明「rules are generated from the Chinese source; rule edits are ported to source first」。
2. **中央清单 + 逐文件指纹**：同步状态仓维护 `repos.json`（10 对源/目标仓）、`glossary-en.json`、`translation-memory.json` 与 `state/<theme>.json`：每条规则记录 `path`、`sourceCommit`、`sourceSha256`、`targetSha256`、`status`（pending/needs-review/approved/stale）、`reviewers`、`reviewedAt`、`targetCommit`。禁止把同步元数据塞进规则 frontmatter（违反 Agent Skill 字段约束）。
3. **权限与触发**：
   - 规则正文唯一入口为 `*-zh` main；同步作业以 `schedule`（每 15–30 分钟）为主，`workflow_dispatch`、源仓 `repository_dispatch`/webhook 为加速；**不以事件为唯一依据**，定时对账兜底 webhook 丢失。
   - 对账读取中文源 10 个仓的实时默认分支（不只看父仓 submodule 指针）；同时核对中文父仓 9 个 submodule gitlink 是否落后于各主题仓 main，若落后自动开中文父仓指针 PR。
   - 对账比对全量文件清单而非只看 diff：每个中文规则 Markdown 必须在英文仓存在同相对路径、同文档 ID；多文件、少文件、ID 变化均判失败；README/AGENTS/非规则文件排除。
4. **翻译与评审**：
   - 机器人只翻译发生变化的规则；先按英文术语表生成草案，保留 Markdown 结构、代码块、命令、链接、frontmatter `name`（不变）并翻译 `description`；同一 source SHA 只生成一次，已有 PR 则增补/重写并让旧批准失效。
   - 英文仓 PR 必须通过 `uilo-rules check --only rules`、英文规则 `rules.limit` 正文预算（英文通常更长，超限必须拆分）、链接/ID/名称唯一与脱敏扫描；高敏感 10 篇要求 2 名评审（内容 + 英文），其余至少 1 名双语维护者评审；未评审不得合入英文 main。
   - 英文 PR 被拒或超过 3 个工作日未合入：同步作业创建/更新 `l10n-drift` issue 并标红状态，周报汇总；禁止只发 PR 不跟踪。
   - 英文仓接受的 Issue/PR 由维护者先回写中文公开源（或术语/表达修订写入翻译记忆/术语表），再触发同步；英文仓直接改生成规则不会被合并，避免双源；中文仓的中文 Issue/PR 直接走中文公开 PR 流程，合并后由同步作业自动生成英文 PR。
5. **发布耦合门禁**：
   - 发布以「语言对」为单位：英文 tag / release 前检查 10 对仓 `status=approved`、`sourceSha256` 与中文源发布快照一致、英文父仓 9 个 submodule 指针与英文主题仓一致；任一不满足发布失败。
   - 建议同一版本号 `vX.Y.Z` 同时标记英文父仓与中文父仓（或中文 release manifest 记录 English 对应 SHA）；英文发布 PR 合入后再打 tag；本地 Uilo 项目 pin 中文对应 SHA，外部用户 pin 英文 tag。
   - 发布报告输出 `@uilo/config`/规则测试、英文 `AGENTS.md` 构建与 `rules-check`、文件数/字节预算、翻译清单完整率（必须 100%）。

### 14.3 反遗漏闭环（四道检查）

- **推送时**：中文源 main 变化被 sync 调度捕获（即使 webhook 丢失，15–30 分钟定时兜底）。
- **合并前**：英文仓 PR 受保护，禁止直接写 main；校验翻译后规则与 `sourceSha256` 一致；过期 PR 会被机器人更新并清除旧批准。
- **发布前**：语言对发布门禁强制检查全量清单、父仓指针、评审状态与英文预算，缺一即失败。
- **持续审计**：定时扫描 + 周报 + `l10n-drift` issue；任何 pending/stale 超过阈值都可见；可追加 `pnpm rules:l10n:status --strict` 到内部 CI。

### 14.4 迁移步骤（后续执行）

1. **冻结与改名**：为当前中文公开规则快照打 tag/备份；将现有 `agent-rules` 与 9 个公开主题仓改名为 `-zh` 并**保持 public**，创建 `agent-rules-zh` 父仓/主题指针；同步更新本地与 116 个业务仓 `docs/agents` 的 `.gitmodules` URL/分支到 `-zh`，确认本地规则行为等价；中文公开仓 README/CONTRIBUTING 面向国内推广。
2. **建英文规范名仓**：在规范名 `agent-rules` / `agent-rules-<theme>` 建英文仓（先 private 占位，首批英文审核完成后切 public，避免旧中文内容进入英文品牌）；写入英文 README/治理文件模板。
3. **初始化同步**：建立 `agent-rules-sync`、术语表与首版英文翻译；32 篇公开通用基线全部机翻草案 + 人工双语复核（敏感 10 篇双评审），通过英文仓 `rules-check` 与 `rules.limit` 后发布首批英文 tag。
4. **常驻运行**：启用 schedule/webhook、branch protection、required checks、release 门禁、drift issue；本地/国内文档安装命令指向 `-zh`，海外文档指向英文规范名仓；中文公开仓 README 与英文仓 README 互相链接语言版本。
5. **验收**：改一条中文规则 → 自动英文 PR 出现 → 未评审时发布门禁失败 → 评审合并后英文 `AGENTS.md` 与规则校验通过 → 配对 tag 发布；再验证 Webhook 关闭时定时对账仍能发现差异；中文公开仓可独立 clone 并通过规则校验。

### 14.5 待确认项

1. 中文公开仓国内分发：是否增加 Gitee 等只读镜像及中文文档站点；主源仍为 GitHub `agent-rules-zh`。
2. 英文初始发布节奏：32 篇全部评审完成后一次公开，还是按主题分批公开。
3. 翻译生成工具/术语表维护人，以及高敏感 10 篇的 2 名评审角色与响应时限。
4. 同步间隔（建议 15–30 分钟）与 drift 超时阈值（建议 3 个工作日）。

## 15. 英文仓海外用户 PR 流程（2026-12-24，设计稿）

### 15.1 原则

- **英文仓开放接收海外 PR**：海外用户不需要会中文，也不需要在中文仓重复提交；PR 统一提到英文公开仓 `UiloOrg/agent-rules` 或对应主题仓。
- **语义改动必须回中文源**：改变规则含义、新增/删除规则、调整行为边界的 PR，不允许直接合入英文 `main`（英文规则由中文源生成，直接合并会被覆盖并造成双源漂移）；由维护者把已接受的语义改动落到中文公开源，再由同步机器人生成英文同步 PR。
- **纯英文表达修订可直接合入英文仓**：语法、术语、可读性、链接等不改变规则含义的修订，经维护者审核后合入英文仓，并写入翻译记忆/同步状态；中文源未变时机器人不覆盖；中文源后续变更涉及该段落时重新生成并复审。
- **英文文档 PR 直通**：`README.md`、`CONTRIBUTING.md` 等英文说明由英文仓接收普通 PR；`LICENSE`/`LICENSE-CODE`/治理规则变更仅维护者处理。安全漏洞与密钥不得走公开 PR，按 `SECURITY.md` 私密上报；PR 误贴凭据时立即关闭并轮换。

### 15.2 PR 分类与处理路径

| PR 类型           | 示例                                                      | 落点                                                                                                                     | 英文仓处理                                                                                                             | 评审                                                                |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 语义规则改动      | 新增规则、修改阈值/步骤/验收、删除规则、扩大或收紧边界    | 维护者在中文公开源主题提交对应 PR/commit，记录 `Ported-From: <English PR URL>` 与致谢；中文合并后同步机器人开英文同步 PR | 原英文 PR 标 `needs-source-port`，由机器人/维护者关闭并链接中文源与英文同步 PR；最终英文内容由同步 PR 合入，不手工双写 | 中文源正常评审；高敏感主题 2 名评审；英文同步 PR 再由英文维护者复核 |
| 纯英文表达修订    | 拼写、术语统一、英文更清晰、链接/格式修正且不改变含义     | 英文仓合入；机器人记录 `sourceSha256` 未变 + `targetSha256`/reviewer 到同步状态，并写入翻译记忆（按源段落指纹）          | 可以合并原 PR；不触发中文源改动；中文源后续修改该段时旧译文失效，机器人重新生成英文 PR 并复审                          | 至少 1 名英文评审 + 1 名双语维护者确认无语义变化                    |
| 英文说明文档      | `README.md`、`CONTRIBUTING.md`、`CODE_OF_CONDUCT.md` 措辞 | 英文仓直接合入                                                                                                           | 不进入规则生成路径                                                                                                     | 1 名维护者；不改变安装/命令事实需附验证                             |
| 新规则提案        | 先提 Issue `rule-proposal`，或直接开 draft PR             | 维护者判断通用性/去重/范围；接受后走语义规则改动路径                                                                     | 未接受前不合入；拒绝时说明原因并可建议放项目 `docs/agents.custom` 私有层                                               | Issue 3 个工作日内分诊                                              |
| 项目专属/内部内容 | 公司路径、配额、内部服务、未发布 UX、真实凭据             | 不接受公开                                                                                                               | 关闭并提示不要公开敏感信息；确有需要走私有定制层                                                                       | 维护者                                                              |
| 安全问题/泄密     | 漏洞、token、真实数据                                     | 不公开讨论                                                                                                               | 引导到 `SECURITY.md` 私密上报；已泄露立即轮换/撤销并清理                                                               | 安全维护者                                                          |

### 15.3 英文仓 PR 标准流程

1. **提交**：海外用户按英文仓 `PULL_REQUEST_TEMPLATE.md` 填写：目标规则路径/文档 ID、问题、修改建议、示例、是否改变语义、DCO `Signed-off-by`、无敏感信息确认；建议用 Issue 先讨论大改动。CI 自动运行：DCO 校验、Markdown/链接检查、`uilo-rules check --only rules`、规则 `rules.limit` 构建、禁用内部信息扫描、文件路径/ID 唯一性校验。
2. **自动分类**：机器人按变更路径与内容打标签（`area:<theme>`、`change:semantic` / `change:copyedit` / `docs` / `security`）；规则文件改动且未确认类型时默认进入 `needs-source-port`，合并按钮受 `l10n/source-port` 状态检查保护，禁止绕过保护直接合并到英文 `main`。
3. **分诊**：维护者在 3 个工作日内确认范围、通用性与是否改变语义；需要作者补充例子/边界时在 PR 评论。高敏感 10 篇相关改动要求至少 2 名维护者，其中一人复核安全/脱敏边界。
4. **语义改动回写中文源**：维护者（或愿意写中文的贡献者）在中文源对应主题仓创建/更新 PR，提交中文规则、必要测试与 `Ported-From` 链接，保留英文 PR 作者致谢（PR 正文/发布说明 `Thanks @handle`；不强制公开邮箱）。中文源合并后，同步机器人按中文提交生成英文 PR；原英文 PR 关闭并在关闭评论中链接中文源 PR 与英文同步 PR，避免重复/冲突。若贡献者的英文措辞更清晰且不改变含义，维护者同时写入翻译记忆，供新英文 PR 复用。
5. **纯英文修订合并**：维护者确认无语义变化后打 `l10n/approved`，可合入原 PR；合并后同步机器人更新该文件 `sourceSha256`/`targetSha256` 与 `reviewedBy`，中文源不变时不覆盖。中文源后续改变该段时，翻译记忆失效并自动创建重译 PR，通知原评审人复核；不允许出现「英文手工版永久覆盖中文源」。
6. **关闭与同步**：所有英文 PR 至少得到明确结论（合并、替换为同步 PR 后关闭、拒绝）；不得长期无回复；超过 3 个工作日未分诊或已接受但同步失败进入 `l10n-drift` 跟踪。合并/发布说明保留贡献者 GitHub 引用，不公开个人隐私信息。

### 15.4 权限、分支保护与文件

- 英文仓 `main`：禁止直接 push；必需检查 = DCO + 英文规则构建/校验 + 脱敏扫描 + `l10n/approved`（语义改动为已关联中文源 + 同步 PR 合入）；至少 1 名维护者批准，高敏感路径需要 2 名；CODEOWNERS 将生成规则与 `SECURITY.md` 等交由维护者团队。
- 英文仓需补：`PULL_REQUEST_TEMPLATE.md`（含语义/纯表达二选一、是否走中文源、DCO、敏感确认）、`.github/ISSUE_TEMPLATE/rule-proposal.yml`、`CONTRIBUTING.md`（明确「不会中文也可以提交，语义改动由维护者回写中文源」）、`CODEOWNERS`、DCO 检查工作流、标签器与 `l10n` 状态检查；中文公开源保留对应中文 PR 模板并链回英文仓。
- 英文仓贡献默认 inbound=outbound：文档/规则 PR 按 CC BY 4.0、代码/脚本按 MIT；DCO 由提交者 `git commit -s` 签署，维护者回写中文源时在提交/PR 记录 `Ported-From`，不要求 CLA。
- 维护者回写中文源时仍是中文唯一编辑入口；同步机器人只基于中文源生成英文，不读取英文 PR 作为规则源；英文 PR 仅作为提案与人工审核输入。
