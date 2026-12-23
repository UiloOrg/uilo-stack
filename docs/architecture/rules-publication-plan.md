# 规则拆分与公开方案（0.4.0 版）

> 状态：方案（2026-12-22），未实施
> 基准：`@uilo/cli-rules` 0.4.0、`@uilo/config` 0.2.x 的 `uilo.config.*` `rules` 配置模型
> 目标：通用规则按 9 个主题子仓公开，用户通过 submodule 接入；本项目使用「公开规则 + 私有定制」，规则效果不变
> 关联：`docs/agents/README.md`、`docs/agents/core/规则体系.md`、`docs/agents/core/规则维护.md`

## 0. 结论

工具 0.4.0 已把 `resident` / `skills` / `local` 标记收口为统一的 `sources` + `inline` / `always` 模型，旧方案里的 `custom` scope、entry manifest、生成器合并改造**不再需要**。

新方案：

- **公开侧**：9 个主题仓 + 1 个父仓，命名与当前一致；父仓 README 英文。
- **本项目侧**：挂载公开主题仓，再加 9 个私有定制主题仓（`docs/agents.custom/<theme>`）；定制作为独立 source 自动进入规则文档。
- **结合方式**：定制差异默认 `inline`（短小、始终可见），公共规则保持按需索引；不修改 `always`，不生成合并规则文件。
- **改动面**：`@uilo/config/rules` 默认源加一项 `项目定制`；`@uilo/cli-rules` 扩展 `docs/agents.custom` 挂载检查；不改 CLI 命令、解析与构建核心。

## 1. 工具现状（认知同步）

- **配置**：规则配置写在 `uilo.config.*` 的 `rules` 段，不再新建 `rules.config.*`；`@uilo/config/rules` 提供 `defaultRules` / `defaultRulesRepo`、域配置（`root` / `component` / `functions` / `cli` / `hub` / `shell` / `platform` / `aggregator`）、`defineRulesConfig` 与 `resolveDomain`；默认源修改用 `composeConfig` + `ops` / `customize`。
- **规则模型**：`rules` 只有 `always`、`outputs`、`sources`。
  - `always`：文档 ID 或仓库内路径选择器；生成顶部必读门禁，输出绝对路径；未命中跳过。
  - `outputs`：`AGENTS.md` / `CLAUDE.md`，默认 `['AGENTS.md']`。
  - `sources`：`{ name, desc?, glob, exclude?, inline?, optional? }`，统一处理规则、Skill 与其他 Markdown；`inline: true` 整组内联，`inline: string[]` 按 ID／路径／glob 选择子集；`optional` 允许缺失。
  - 文档 ID 是 `glob` 通配符匹配到的路径段（去 `.md`）；索引每组只写一次绝对基准目录；`always` 与 inline 文档不进索引。
  - 正文 16 KB 门禁统计生成说明、门禁与全部 inline 正文，索引不计入；超限 `check --only rules` 失败，不截断。
- **已移除**：`resident`、`rules.skills`、`local` 字段与 `--no-local`；旧 `rules.config.*` 仅迁移期兼容读取并告警。
- **CLI**：`uilo-rules` 已改用 commander；命令收口为 `build`（默认）与 `check`；`check` 支持 `--only` / `--skip` / `--categories` / `--strict` / `--workspace`，facets 为 `rules` / `agents` / `components` / `i18n` / `sub-components`；`--lang` 默认 `en-US`；`--json` 输出稳定 code。
- **当前体量**：根仓 `rules: root`，`always: ['core/规则体系']`，正文约 10.3 KB，16 KB 余量约 6 KB。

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
UiloOrg/agent-rules-custom         # 私有父仓，聚合 9 个定制主题
├── core       -> agent-rules-core-custom
├── testing    -> agent-rules-testing-custom
├── frontend   -> agent-rules-frontend-custom
├── security   -> agent-rules-security-custom
├── identity   -> agent-rules-identity-custom
├── release    -> agent-rules-release-custom
├── desktop    -> agent-rules-desktop-custom
├── api        -> agent-rules-api-custom
└── workspace  -> agent-rules-workspace-custom
```

本项目挂载：

```text
docs/agents/<theme>          <- 公开主题（用户也能用）
docs/agents.custom/<theme>   <- 私有定制差异（仅本项目）
```

`AGENTS.project.md` 与 `docs/agents.project/` 仍保留给单仓特有差异；定制层只放跨仓共享的 Uilo 差异。

### 2.3 命名与切换安全

公开仓要使用规范名（`agent-rules-<theme>`），与现有私有仓同名，必须按以下顺序迁移：

1. 私有主题仓重命名为 `agent-rules-<theme>-custom`；私有父仓重命名为 `agent-rules-custom`。
2. 把所有使用侧 `.gitmodules` 与本地 remote 改到 `-custom` URL，验证 clone/update 正常。
3. 再创建规范名的公开仓与公开父仓，写入通用内容。
4. 本项目切换挂载时，同时把 `docs/agents` 指向公开仓，并新增 `docs/agents.custom` 指向定制父仓。

GitHub 重命名会提供旧 URL 跳转，但**重新创建同名仓会让跳转失效**；因此第 2 步必须先于第 3 步完成。

## 3. 结合机制（基于 0.4.0）

### 3.1 默认：定制差异 inline，公共规则索引

在 `@uilo/config/rules` 的 `defaultRules.sources` 中，紧跟「公共规则」增加：

```js
{
  name: '项目定制',
  desc: '项目定制差异：与公共规则同 ID 的 `-custom` 条目必须一起读取。',
  glob: 'docs/agents.custom/**/*.md',
  exclude: ['**/README.md', '**/AGENTS.md'],
  inline: true,
  optional: true,
}
```

效果：

- 公开规则仍按需索引（ID 如 `core/架构与仓库`）；定制差异作为独立 inline source 输出正文，不进入索引。
- 每个定制文件只写差异，首行固定「先读 `<base id>`」；文件 frontmatter `description` 重复公共规则触发场景。
- 公开仓没有 `docs/agents.custom` 时 `optional: true` 不报错，公开用户零影响。
- 本项目 `rules: root` / `component` / `hub` 等域配置无需修改，自动获得定制层。
- 不修改 `always`、不生成合并规则文件、不新增 scope；16 KB 门禁约束 inline 总量。

### 3.2 定制较长时：选择性子集 inline

若某仓定制总量超过 16 KB，使用现有 `inline: string[]` 只内联关键定制，其余留在索引并靠 `desc` 提示配对：

```ts
import { composeConfig, ops, map } from '@uilo/config';
import { defaultRules, root } from '@uilo/config/rules';

rules: composeConfig(defaultRules, root, {
  sources: ops(
    map((source) =>
      source.name === '项目定制'
        ? { ...source, inline: ['core/架构与仓库-custom', 'security/安全基线-custom'] }
        : source,
    ),
  ),
});
```

- 索引中的定制条目紧随公共规则组之后；`desc` 与文件 `description` 负责提示「与同 ID 公共规则一起读」。
- 选择器支持 ID、仓库相对/绝对路径、glob；未匹配即报错。
- 不把定制改成 `always`，避免改变必读集合；确实必须全文注入时优先用 `inline`。

### 3.3 校验

- `uilo-rules check --only rules`：定制文件 frontmatter、name/ID 唯一、`-custom` 命名、引用公共 ID 存在、公开文件不得引用 `-custom` / `docs/agents.custom`、16 KB 总量。
- `uilo-rules check --only agents`：`AGENTS.md` / `CLAUDE.md` 与配置一致；`--workspace` 覆盖嵌套仓。
- `uilo-rules check --only agents --workspace`：`docs/agents.custom/<theme>` 必须注册为 submodule；软链模式同样校验。
- 公开仓独立 clone：无 `docs/agents.custom` 时 `optional` 源跳过，`build` / `check` 通过。

## 4. 文件拆分规则

| 类型                | 处理                                                 | 文件                                                                                                      |
| ------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 纯通用              | 整文件迁公开仓，替换包名/路径/品牌                   | 函数拆分、代码规范、测试框架、测试环境与纪律、覆盖率、页面拆分、workspace、规则体系、规则维护             |
| 方法通用 + 项目落地 | 拆两份：公开 `<topic>.md` + 私有 `<topic>-custom.md` | 架构与仓库、版本与兼容、前端样式、组件规范、国际化、组件文档、复合组件、z-index、移动端、统一状态、骨架屏 |
| 敏感且强耦合        | 整篇留私有；最多另写「原则页」，不进规则索引         | 凭据与密钥、安全与签名、发布与更新、运维、身份权限、账号生命周期、隐私、桌面壳、安全基线                  |
| 未验证              | 留私有，不进入公开仓                                 | hub-api、运维部署、隐私、账号生命周期                                                                     |
| 全内部              | 不公开                                               | github-仓库与MCP                                                                                          |

定制文件格式：

```markdown
---
name: core-architecture-custom
description: '项目差异：在评审模块边界、依赖方向或新增目录时使用；需与 core-architecture 一起读。'
---

# Uilo 定制：架构与仓库

先读 `core-architecture`；本文件只写差异，不重复通用内容。

- 仓库拓扑与包职责：…
- 内部包、registry 与安装路径：…
```

约束：定制文件只写差异（建议 ≤5 条、≤120 行）；公开文件必须可独立执行；敏感协议、凭据、配额/SLA、未发布 UX 不拆成定制文件。

## 5. 改动清单

### 5.1 配置包 `@uilo/config/rules`

- `defaultRules.sources` 增加「项目定制」source（位置在「公共规则」之后，`inline: true`、`optional: true`）。
- `defaultRulesRepo` 不增加（规则源仓库没有定制层）。
- 更新类型/README/中英文文档与测试：默认源顺序、无目录跳过、有目录内联、16 KB 计入。

### 5.2 规则工具 `@uilo/cli-rules`

- `agents.mjs` / `rules-check.mjs`：`docs/agents.custom` 纳入 submodule 注册检查与 `--workspace` 发现；公开仓无该目录时跳过。
- `check --only rules`：增加定制文件命名、引用、公开文件反向引用检查；保持 `build` / `check` 命令不变。
- 复用现有 commander、`--lang en-US`、`--json`、facets，不新增命令。

### 5.3 挂载与脚本

- `rules:link` / `rules:restore` / `rules:sync` 支持 `docs/agents.custom` 的软链、恢复与构建。
- `.gitmodules` 增加定制主题注册；`pnpm test:rules` 通过 `uilo-rules check --workspace` 覆盖。
- 清理会话遗留：旧 `rules.config.*` 兼容读取在版本节点移除；叶子仓规则指针一致性纳入迁移验收。

### 5.4 文档

- `规则体系.md` / `规则维护.md`：补充 `sources` 默认「项目定制」、定制文件规范、16 KB 计入规则。
- `docs/agents/README.md`：英文为默认，补充可选定制层接入示例；`README.zh-CN.md` 保留中文。
- `@uilo/config` / `@uilo/cli-rules` README 同步默认源与检查项。

## 6. 公开范围（沿用成熟度分级）

- **L3 实战验证 16 篇**：公开首选；其中低敏感 4 篇（函数拆分、代码规范、测试框架、测试环境与纪律）直接公开，其余通用化后公开。
- **L2 局部验证 12 篇**：不进入公开索引；如展示放 `drafts/` 并标注实验性。
- **L1 未验证 4 篇**：不进入公开仓。
- **敏感类**：只提炼原则页，不发布原文与协议细节。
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
2. **等价 diff**：迁移后允许新增「项目定制」inline 正文与对应索引变化，不允许原有规则丢失、ID/描述变化或门禁变化。
3. **工具校验**：`uilo-rules check --only rules --workspace`、`uilo-rules check --only agents --workspace`、`pnpm test:rules` 全绿；公开仓独立 clone 通过。
4. **16 KB**：根仓当前 10.3 KB；加入定制 inline 后必须仍 ≤16 KB，否则用 `inline: string[]` 收缩或精简。
5. **行为抽样**：只喂生成后的 `AGENTS.md`，确认 agent 同时命中公共规则与定制约束。
6. **脱敏扫描**：第 8 节规则全部通过。

## 10. 迁移阶段

| 阶段      | 内容                                                                          | 产出             | 退出条件                       |
| --------- | ----------------------------------------------------------------------------- | ---------------- | ------------------------------ |
| P0 清单   | 固化 32 篇成熟度与公开/私有分类                                               | 本方案附表       | 分类无争议                     |
| P1 基线   | 记录各仓 `AGENTS.md` 与 `uilo-rules check --workspace` 结果                   | 基线报告         | 可重复生成                     |
| P2 工具   | 默认源加「项目定制」、挂载/引用校验、发布 `@uilo/config` 与 `@uilo/cli-rules` | 新版本包         | 单测与全量规则测试通过         |
| P3 改名   | 私有 9 主题 + 父仓改名为 `-custom`，更新使用侧 URL 与本地 remote              | `-custom` 仓库   | 所有仓 clone/update 正常       |
| P4 公开仓 | 创建 9 个规范名公开主题仓 + 英文 README 父仓，写入通用规则                    | 公开侧可独立校验 | 脱敏零命中、submodule 接入实测 |
| P5 定制层 | 建 9 个私有定制主题仓，迁入差异；挂载 `docs/agents.custom`                    | 公开+定制挂载    | 等价 diff、16 KB、行为抽样通过 |
| P6 切换   | 使用侧改为公开主题 + 定制主题，更新 111 仓指针                                | 全仓新挂载       | 全量 `test:rules` 通过         |
| P7 治理   | 许可证、贡献流程、版本、英文全文翻译                                          | 公开仓治理文件   | 可持续维护                     |

回滚：每阶段前打 tag；P5 等价 diff 通过前不切换挂载；回滚恢复指针并移除 `docs/agents.custom`。

## 11. 风险

- **同名仓切换**：旧 URL 可能被新公开仓接管；必须先改完 `-custom` URL 再建公开仓。
- **16 KB 超限**：定制 inline 增加正文；用 `inline: string[]` 选择子集或精简，不放宽门禁。
- **公开默认源变化**：`defaultRules` 增加「项目定制」对所有用户可见；需在 README 说明可移除/覆盖，公开仓无目录时无影响。
- **双源漂移**：定制文件只写差异；`check --only rules` 校验引用与命名。
- **工具版本联动**：`@uilo/config` 与 `@uilo/cli-rules` 需同批发布并更新 111 仓依赖/lockfile。
- **语言门槛**：规则正文中文限制海外采用；英文全文翻译单独评估。

## 12. 待定决策

1. 许可证：代码型规则建议 MIT/Apache-2.0；纯文档可考虑 CC BY 4.0。
2. 公开仓贡献模式：接受 PR 还是仅维护者提交。
3. 英文全文翻译的优先级与范围。
4. 定制层默认 `inline: true` 还是默认索引 + 仅关键项 inline（取决于 16 KB 实测）。
