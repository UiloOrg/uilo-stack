# 规则拆分与公开方案

> 状态：方案（2026-12-11），未实施
> 目标：通用规则按主题子仓公开，用户通过 submodule 接入；本项目使用「公开规则 + 私有定制」，规则效果不变
> 关联：`docs/agents/README.md`、`docs/agents/core/规则体系.md`、`docs/agents/core/规则维护.md`、`docs/architecture.md` §25.1、`docs/architecture/docs-site-matrix-plan.md`
> 影响：实施时同步规则仓 README / 规则体系 / 规则维护、`docs/architecture.md` 规则拓扑、`AGENTS.project.md` 与 `uilo.config.ts` 的 `rules` 配置模型

## 0. 结论

可行，且保持现有主题子仓形态：

- **公开侧**：9 个主题仓 + 1 个父仓，命名与当前一致（`agent-rules-core` 等），根 README 英文。
- **本项目侧**：挂载公开主题仓，再加 9 个私有定制主题仓（只放 Uilo 差异）；生成器合并两层，`AGENTS.md` 效果与现在等价。
- **外部用户**：只挂公开父仓或单个主题仓，不需要私有定制层。

分两阶段：先发布公开仓（本项目仍用私有仓，零影响），再把本项目切到「公开 + 定制」并做快照等价验收。

## 1. 现状与约束

- 规则源是 9 个私有主题子仓，共 32 篇；使用侧只挂载、只更新指针。
- kit 及组件只挂载 `core` / `testing` / `frontend` / `workspace`；`security` / `identity` / `release` / `desktop` / `api` 未被 kit 子仓使用。
- 成熟度：L3 实战验证 16 篇、L2 局部验证 12 篇、L1 未验证 4 篇。
- 约束：单一事实源、主题子仓可独立 submodule、项目差异不进公共仓、`test:rules` 必须通过。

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
docs/agents/core                 <- agent-rules-core（公开）
docs/agents.custom/core          <- agent-rules-core-custom（私有差异）
```

生成顺序：`公开主题 → 私有定制 → 项目规则 → 本机规则`。定制层只写差异，不复制通用正文。

### 2.2.1 定制层与现有项目规则层的区别

- **定制层 = 本项目跨仓共享差异**：架构、Hub、Launcher、发布、安全等 Uilo 特有约束，被多个仓同时遵守，只维护一份。
- **项目规则层 = 单仓特有差异**：`AGENTS.project.md` 与 `docs/agents.project/`，只属于当前仓。
- 只有单个仓的项目可以把两者合并；Uilo 有 111 个仓，合并会造成 N 份副本、漂移，并破坏子仓独立 clone。
- 对外表述可用「项目共享层 / org overlay」；生成器 scope 名 `custom` 只是实现细节。

### 2.3 命名与切换安全

公开仓要使用规范名（`agent-rules-<theme>`），与现有私有仓同名，必须按以下顺序迁移，避免旧 URL 被新公开仓接管：

1. 私有主题仓重命名为 `agent-rules-<theme>-custom`；私有父仓重命名为 `agent-rules-custom`。
2. 把所有使用侧 `.gitmodules` 与本地 remote 改到 `-custom` URL，验证 clone/update 正常。
3. 再创建规范名的公开仓与公开父仓，写入通用内容。
4. 本项目切换挂载时，同时把 `docs/agents` 指向公开仓，并新增 `docs/agents.custom` 指向定制父仓。

若不愿承担 URL 切换风险，可退化为公开仓命名 `agent-rules-<theme>-public`；不建议长期使用。

GitHub 重命名会提供旧 URL 跳转，但**重新创建同名仓会让跳转失效**；因此第 2 步必须先于第 3 步完成。

## 3. 文件拆分规则

| 类型                | 处理                                                 | 文件                                                                                                      |
| ------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 纯通用              | 整文件迁公开仓，替换包名/路径/品牌                   | 函数拆分、代码规范、测试框架、测试环境与纪律、覆盖率、页面拆分、workspace、规则体系、规则维护             |
| 方法通用 + 项目落地 | 拆两份：公开 `<topic>.md` + 私有 `<topic>-custom.md` | 架构与仓库、版本与兼容、前端样式、组件规范、国际化、组件文档、复合组件、z-index、移动端、统一状态、骨架屏 |
| 敏感且强耦合        | 整篇留私有；最多另写「原则页」，不进规则索引         | 凭据与密钥、安全与签名、发布与更新、运维、身份权限、账号生命周期、隐私、桌面壳、安全基线                  |
| 未验证              | 留私有，不进入公开仓                                 | hub-api、运维部署、隐私、账号生命周期                                                                     |
| 全内部              | 不公开                                               | github-仓库与MCP                                                                                          |

私有定制文件格式：

```markdown
---
name: core-architecture-custom
description: '在改 Uilo 包结构、子仓边界或内部包发布时使用；需与 core-architecture 一起读。'
---

# Uilo 定制：架构与仓库

先读 `core-architecture`（公开方法）；本文件只写 Uilo 特有约束，不重复通用内容。

- 仓库拓扑与包职责：…
- 内部包、registry 与安装路径：…
```

约束：

- 定制文件只写差异，建议 ≤5 条、≤120 行；开头显式引用公开 id。
- 公开文件必须可独立执行，不依赖私有文件、内部路径或内部命名。
- 敏感协议、凭据、配额/SLA、未发布 UX 不拆成定制文件，整篇留私有。

## 4. 生成器与挂载改动

- `collectRules`：新增 `custom` scope（`docs/agents.custom`），与 `theme` / `project` / `local` 并列；同 id 冲突直接报错。
- 合并顺序：`theme`（公开）→ `custom`（私有差异）→ `project` → `local`；`AGENTS.md` 结构不变。
- `always` / `resident`：跨 scope 解析；关键主题的「公开 + 定制」成对写入 `always`。
- 索引：定制条目的 `description` 写同一触发场景，正文首句要求先读公开 id。
- `check --only rules`：校验定制文件引用的公开 id 存在、未复制通用正文、只在已挂载对应公开主题的仓出现。
- `rules-link` / `.gitmodules` / `uilo-rules check --only agents`：新增 `docs/agents.custom` 软链与 submodule 注册，按仓过滤实际挂载。
- 公开仓独立校验：`uilo-rules check`（可组合 `--only rules|agents`）可单独运行，不依赖本项目。

### 4.1 公开规则与定制规则的结合机制

原则：**不修改任何规则的必读/常驻状态，也不合并正文**；用「一个主题只有一个入口」在生成期保证配对。

**结构层**

- 规则单元是主题，不是文件：公开 `<theme>/<topic>`，定制 `<theme>/<topic>-custom`。
- 有定制时，生成器为该主题生成唯一的**读取入口**（entry manifest）：只列公开文件、定制文件与读取顺序，不复制正文；索引与门禁只暴露这个入口。
- 无定制时，入口就是公开文件本身；公开文件禁止引用定制文件。
- 挂载约束：挂定制主题必须先挂对应公开主题；只挂公开主题时规则完整可用。
- 单仓特有差异仍写 `AGENTS.project.md`，不进入定制仓。

**生成层**

- 每个主题只生成一条索引项，id 仍为 `<theme>/<topic>`；描述沿用公开 `description`，末尾追加「含项目差异，按入口顺序读取」。
- entry 固定内容：公开路径 → 定制路径 → 「必须按顺序读取全部文件」；entry 是引用清单，不是规则正文。
- `always` / `resident` 配置保持不变，只引用主题 id；有定制时该 id 解析到 entry，生成器不得新增、移除或改写必读/常驻集合。
- 生成物说明固定一条：`有项目差异的主题只有一个入口，必须按入口顺序读完全部文件`。

**语义层**

- 定制文件只写增量；出现相反约束时必须单列 `## 覆盖`，写明覆盖公开规则的哪一节；否则 `uilo-rules check --only rules` 视为非法覆盖。
- 公开规则保持独立、可执行；定制规则不复制通用正文，长度与标题结构受校验。
- 冲突优先级：`覆盖` > 定制增量 > 公开默认；单仓项目规则 > 定制；本机不得覆盖项目红线。

**验证层**

- `uilo-rules check --only rules`：每个定制文件必须被恰好一个 entry 引用；entry 必须覆盖该主题全部定制文件；定制不得单独出现在索引；entry 引用的文件存在；挂载矩阵正确；公开文件无 `-custom` 引用。
- 生成器单测：每主题一条索引、id 解析到 entry、`always` / `resident` 集合与迁移前逐项一致、entry 顺序稳定。
- 快照 diff：`always` / `resident` 集合、索引主题数、entry 覆盖关系逐项一致。
- 行为抽样：只喂 `AGENTS.md` 与 entry，断言 agent 同时读到公开方法与定制约束；缺一即视为方案失败。

**禁止**

- 禁止为配对新增、移除或改写 `always` / `resident`。
- 禁止把公开正文与定制正文合并成 effective 规则。
- 禁止定制规则单独作为索引项或门禁项。
- 以上任一出现，生成或校验直接失败，不做自动兜底。

**边界**

- entry 是引用清单，不是正文合成。如果连「生成入口」也不接受，唯一能保证效果的是反向方案：**私有仓保留合并后的规则源，公开仓由它脱敏抽取生成**；项目直接读私有源，公开仓只是派生产物，不再做双仓配对。

## 5. 公开范围

公开 v1 只收 L3 且低敏感：

- 必发：函数拆分、代码规范、测试框架、测试环境与纪律。
- 通用化后发：前端样式、组件规范、国际化、组件文档与示例、复合组件、z-index、移动端、统一状态、骨架屏、规则体系、规则维护。
- L2：不进入公开索引；如确需展示，放 `drafts/` 并标注实验性。
- L1：不进入公开仓。
- 敏感类：只提炼原则页，不发布原文与协议细节。

## 6. 语言与 README

- 公开父仓 `README.md` 英文，`README.zh-CN.md` 可选；主题仓 README 同样英文，保持对外一致。
- 规则正文 v1 保持中文，frontmatter `description` 建议补英文摘要；英文全文翻译列入后续阶段，不阻塞首发。
- 本项目内部文档与定制规则保持中文。
- 公开仓示例使用中性占位名（`demo-app`、`ui-kit`），不出现 Uilo 产品命名。

## 7. 脱敏与合规

公开仓 CI 必须扫描并失败：

- 组织与仓库名：`UiloOrg`、内部仓清单、`uilo-*` 包名。
- 凭据：PAT、Keychain service、签名/证书、真实 `.env` 值。
- 内部基础设施：域名、端口、路径、Verdaccio、部署拓扑。
- 商业参数：配额、SLA、定价、审核时限。
- 未发布设计：产品 UX 尺寸、深链格式、API 契约、签名协议字段。
- 人员信息：提交身份、邮箱、个人账号。

公开仓需明确许可证与安全披露方式；安全类原则页发布前走安全评审。

## 8. 验收（不影响效果的证明）

1. **快照等价**：迁移前后对每个仓导出 `AGENTS.md` 结构化快照（`always`、`resident`、索引 `id — description`、关键约束），逐项 diff；只允许路径/命名变化。
2. **规则校验**：根与抽样仓 `pnpm test:rules` 全绿；公开仓独立 clone 校验通过。
3. **行为抽样**：前端组件、发布、规则维护三类任务，只喂生成后的 `AGENTS.md` 给隔离 agent，确认命中关键约束。
4. **脱敏扫描**：第 7 节规则全部通过。
5. **防漂移**：公开仓为通用事实源；定制文件只引用不复制；每个阶段前打 tag。

## 9. 迁移阶段

| 阶段      | 内容                                                             | 产出             | 退出条件                       |
| --------- | ---------------------------------------------------------------- | ---------------- | ------------------------------ |
| P0 清单   | 固化 32 篇的 L3/L2/L1 与公开/私有分类                            | 本方案附表       | 分类无争议                     |
| P1 快照   | `rules-snapshot.mjs`，记录各仓 `AGENTS.md` 结构                  | 快照与 diff 报告 | 基线可重复生成                 |
| P2 改名   | 私有 9 主题 + 父仓改名为 `-custom`，更新使用侧 URL 与本地 remote | `-custom` 仓库   | 所有仓 clone/update 正常       |
| P3 公开仓 | 创建 9 个规范名公开主题仓 + 英文 README 父仓，写入通用规则       | 公开侧可独立校验 | 脱敏零命中、submodule 接入实测 |
| P4 定制层 | 建 9 个私有定制主题仓，迁入差异；新增 `custom` scope 与双挂载    | 生成器与定制仓   | 快照等价、抽样行为通过         |
| P5 切换   | 使用侧改为公开主题 + 定制主题，更新 111 仓指针                   | 全仓新挂载       | 全量 `test:rules` 通过         |
| P6 治理   | 许可证、贡献流程、版本、英文全文翻译                             | 公开仓治理文件   | 可持续维护                     |

回滚：每阶段前打 tag；P4 快照等价前不切换挂载；回滚恢复指针并移除 `docs/agents.custom`。

## 10. 风险

- **同名仓切换**：旧 URL 可能被新公开仓接管；必须先改完 `-custom` URL 再建公开仓。
- **拆分后只读一半**：靠 `always` 成对、定制文件首句引用、同场景 `description` 兜底。
- **双源漂移**：定制文件只写差异，`uilo-rules check --only rules` 校验引用与长度。
- **生成器复杂度**：新增 scope、合并、always 解析；用快照测试锁行为。
- **公开治理成本**：英文 README、许可证、PR 流程与安全评审需要持续投入。
- **语言门槛**：规则正文中文会限制海外采用；英文全文翻译需单独评估。

## 11. 待定决策

1. 许可证：代码型规则建议 MIT/Apache-2.0；纯文档可考虑 CC BY 4.0。
2. 公开仓贡献模式：接受 PR 还是仅维护者提交。
3. 英文全文翻译的优先级与范围。
4. 定制父仓是否单独存在，还是各仓只挂需要的定制主题仓。
