---
name: marketing-content-05-docsys-zh
description: 参考：文档生命周期分类内容包（规则/参考/手册/记录/归档）（非规则）。
---

# 文档生命周期分类内容包（中文）

> 依据：`docs/agents/core/document-system.md`、`docs/agents/core/document-maintenance.md`、`docs/reference/architecture/agents-md-rules-system-redesign.md`。
> 配图：`assets/cover-docsys-zh.png`（1200×675，文章头图）；`assets/docsys-card-01-cover-zh.png` ~ `assets/docsys-card-08-action-zh.png`（1080×1440，3:4 轮播/配图，无外链）。英文版：`05-docsys-en.md`、`assets/cover-docsys-en.png`。
> 口径：以“规则、参考、手册、记录、归档分开；索引由脚本生成；预算硬限制”为一个核心点；不写成“新版 npm 已发布”，不编造数据；敏感平台不出现任何链接。

## 标题候选

1. **Claude Code 规则总乱？AGENTS.md 不是 Wiki**（封面主推）
2. Claude Code / Codex 规则越写越乱？先把 5 类文档分开
3. 别再往 AGENTS.md 塞记录了：规则、参考、手册、记录、归档要分开
4. AI 编程规则越加越乱？我们用 5 类文档 + 3 道上限管住了
5. Claude Code 规则总失控？76 份规则文档，如何让 AGENTS.md 只留 389 行
6. AGENTS.md 不是 Wiki：规则、手册、周报别贴同一个公告栏

## 大白话版（非技术/大众读者先看）

把 AGENTS.md 想成公司公告栏：

- **规则**是制度：什么必须做、什么绝对不能做；
- **参考**是资料：架构、接口、清单，用到再翻；
- **手册**是操作步骤：发布、排障照着做；
- **记录**是周报和工单：做到哪了、有什么证据；
- **归档**是旧档案：只用来追溯。

把周报贴进制度栏，制度就没人看了；把进度写进 AI 的规则，状态一改规则就过期。**一句话结论：不是规则太少，是文档没有分类。** 可以马上做 3 件事：① 给文档标上 5 类；② 规则进 AGENTS.md，其余文档各走独立索引，只在相关规则下挂指针；③ 用 build/check 守住 16KB 正文、总大小和索引条数上限。

## 核心事实（来自规则与参考文档）

- 文档生命周期分 5 类：规则 / 参考 / 手册 / 记录 / 归档；经验不单列，默认落一个主文档，反复发生或被指出后升级为规则与自动检查。
- 规则进 `AGENTS.md` 的 inline 或按需索引；非规则文档（参考/手册/记录/归档/营销）由外置索引源产生：source 配置 `index` 就自动生成独立索引、自动排除出扫描，不进入规则索引、不参与 `always`、不能作为 `custom` target。
- 非规则文档通过 `metadata.relatedRules`（或 source 级 `relatedRules`）关联规则 ID/name，必须无孤儿、无未知规则 ID；在对应规则条目下生成关联指针。
- `kind` 字段已移除：有没有 `index` 决定文档是不是非规则；frontmatter 只允许 Agent Skills 字段（`name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`）。
- 预算：正文默认 16KB（超限构建/校验直接失败，不截断）；总大小默认 32KB、索引条目默认 120；根仓覆写总大小 49,152 字节、索引 80 条；单文件建议不超过 25KB。
- 可选 `rules.purity: true`：规则文档出现“当前实现 / 待实现 / 待办 / 未接入 / 日期 / 最后更新”等状态词会失败（当前可选项）。
- 索引是构建产物：`build` 原子生成规则文档索引与非规则独立索引，`check --only agents` 校验缺失/过期；生成的 `index.md` 不提交、不参与扫描。
- 最小引导：`minimalBootstrap` 默认 `true`，对受控最小引导 `AGENTS.md` 设置 `skip-worktree`，本地生成完整规则但不污染 Git 状态；`check --only bootstrap` 校验。
- 多语言：公开规则统一英文规范文件名/路径派生的 ID，`name` 允许本地化；旧中文 ID 通过内置别名解析；多语言公开规则仓通过 `Change-Id` / `Paired-With` 配对 PR + CI 校验。
- 根仓库实测数据（2026-12-31）：76 份规则文档（公共 43 + 定制 32 + 项目 1） + 52 份非规则文档（参考 14 / 手册 3 / 记录 9 / 归档 3 / 营销 23）；生成的 `AGENTS.md` 389 行、38,542 字节（约 38.5KB）；根仓配置正文预算 16KB、totalLimit 49,152 字节、indexLimit 80 条。

## 小红书（图文轮播，敏感平台：无外链/无联系方式）

**标题（≤20 字）**：AI 编程规则总乱？AGENTS.md

**配图顺序（1080×1440）**：`docsys-card-01-cover-zh.png` → `docsys-card-02-analogy-zh.png` → `docsys-card-03-five-types-zh.png` → `docsys-card-04-index-zh.png` → `docsys-card-05-dogfood-zh.png` → `docsys-card-06-budget-zh.png` → `docsys-card-07-script-zh.png` → `docsys-card-08-action-zh.png`

**正文**：

```
用 Claude Code / Codex 写项目的人，先别急着继续加规则。

你的 AGENTS.md 可能正在变成 Wiki：
制度、手册、周报全塞一起——
状态一改就要改规则，Agent 每次读到的都是过期内容。

我们把文档分成 5 类：
01 规则：必须 / 禁止 / 默认 → 进 AGENTS.md
02 参考：架构 / 接口 / 清单 → 独立索引
03 手册：步骤 / 命令 / 排障 → 独立索引
04 记录：进度 / 证据 / 待办 → 不进规则索引
05 归档：旧方案 / 调研 / 评审 → 只做追溯

工具只认一件事：有没有 index。
有 index = 非规则，自动生成独立索引，只在相关规则下挂一个指针；
没 index = 规则，才进 AGENTS.md。

我们自己的仓库：
76 份规则 + 52 份非规则文档 → 生成的 AGENTS.md 389 行 / 38.5KB。
索引不手写：build 生成，check 验缺失 / 过期；
正文 16KB、总大小、索引条数都有硬上限，超了直接失败。

你的 AGENTS.md 里混进了哪类文档？
评论区说说，收藏起来，改 AGENTS.md 前照着分一遍。
```

**标签**：`#ClaudeCode #Codex #AI编程 #AGENTS.md #AI工具 #编程效率 #开源`

## 微博（短图文，敏感平台：无外链）

**正文**：

```
Claude Code 规则总乱？你可能把 AGENTS.md 当 Wiki 用了。

规则（制度）、手册、记录（周报）全塞一个文件：状态一改就要改规则，Agent 每次读到的都是过期内容。

我们把文档分成 5 类：规则 / 参考 / 手册 / 记录 / 归档。
只有规则进 AGENTS.md 的规则索引；其余文档各走独立索引，只在相关规则下挂一个指针。

我们自己的仓库：76 份规则 + 52 份非规则文档，生成的 AGENTS.md 389 行 / 38.5KB。
索引不手写，build 生成、check 验缺失/过期。

你的 AGENTS.md 里混进了哪类文档？评论区聊聊。
```

**标签**：`#AI编程# #ClaudeCode# #Codex# #AGENTS.md#`

**配图**：8 张 `docsys-card-*.png`，首图 `docsys-card-01-cover-zh.png`。

## 知乎（文章 / 回答，可放官方链接）

**标题**：`Claude Code 规则越写越乱？我们把 AGENTS.md 的文档分成了 5 类`

**开头 3 企**：

```
结论先说：AGENTS.md 越写越乱，通常不是规则太少，而是把规则、参考、手册、记录、归档全塞进了同一个地方。

把周报贴进制度栏，制度就没人看了；把进度写进 AI 的规则，状态一改规则就过期。

我们的做法是：只让“规则”进 AGENTS.md，其余文档各走独立索引；索引和预算全部交给脚本检查。
```

**正文骨架**：

1. **场景**：项目里的 AGENTS.md 同时承担规则、说明、进度、操作步骤、接口清单；每次状态变化都要改规则，Agent 读到的是过期的“当前实现/待办”，红线反而被稀释。
2. **大白话**：公告栏比喻；一句话结论“不是规则太少，是文档没有分类”。
3. **5 类文档**（配 `docsys-card-03-five-types-zh.png`）：规则/参考/手册/记录/归档；说明经验默认只落一个主文档，反复发生再升级为规则 + 自动检查。
4. **判定规则**（配 `docsys-card-04-index-zh.png`）：有没有 `index` 决定是否非规则；`index` 自动生成独立索引并排除扫描；非规则文档用 `metadata.relatedRules` / source `relatedRules` 关联规则，无孤儿、无未知 ID；只在对应规则条目下挂一个指针。
5. **真实数据**（配 `docsys-card-05-dogfood-zh.png`）：我们自己的规则仓库 76 份规则 + 52 份非规则（14 参考 / 3 手册 / 9 记录 / 3 归档 / 23 营销），生成的 AGENTS.md 389 行 / 38.5KB。
6. **防膨胀**（配 `docsys-card-06-budget-zh.png`）：正文 16KB（不截断，超限直接失败）；总大小默认 32KB、索引默认 120 条（根仓覆写 48KB / 80 条）；可选纯度检查禁止“当前实现/待实现/待办/日期”等状态词。
7. **自动化**（配 `docsys-card-07-script-zh.png`）：build 生成索引，check 验缺失/过期/孤儿；最小引导 `AGENTS.md` 用 `skip-worktree`；英文规范文件名 + 中文 `name` + 旧 ID 别名；多语言配对 PR CI。
8. **3 步抄作业**（配 `docsys-card-08-action-zh.png`）：先分类 → 非规则加 `index` + 关联指针 → 规则上锁（预算 + check）。
9. **收口**：你的 AGENTS.md 里混进了哪类文档？欢迎在评论区说；设计与开源实现见官方仓库（发布前核对链接 200）。

**配图**：头图 `assets/cover-docsys-zh.png`；正文可插 `docsys-card-03/04/05/06/07/08`。

**官方链接（技术社区允许；发布前已验证 200）**：

- 文档站：`https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md`
- GitHub：`https://github.com/UiloOrg/cli-agents-md`

**话题**：`AI 编程`、`Claude Code`、`AGENTS.md`、`开发者工具`

## 掘金 / CSDN（技术长文，可放官方链接）

**标题**：`Claude Code / Codex 规则越写越乱？AGENTS.md 不是 Wiki：5 类文档 + 3 道预算`

**摘要**：把规则、参考、手册、记录、归档分开；非规则文档走独立索引；正文 16KB / 总大小 / 索引条数硬上限交给 build + check。附我们自己的仓库数据。

**开头**：

```
用 Claude Code 或 Codex 写大项目，AGENTS.md 迟早会膨胀。
但比“太长”更早出问题的是：里面混进了大量根本不是规则的东西——当前实现、待办、操作步骤、接口清单、旧方案。

我们把文档分成 5 类，并让工具只认一个字段：有没有 index。
```

**正文结构**：

1. 现象：规则里混入状态/记录/参考的后果（改状态就要改规则、Agent 读到过期内容）。
2. 5 类生命周期表 + 例子（规则/参考/手册/记录/归档）。
3. 模型与配置：无 `index` → 规则索引；有 `index` → 非规则独立索引；示例配置（`name`、`desc`、`glob`、`index`、`relatedRules`）；说明 `kind` 已移除、frontmatter 仅 Agent Skills 字段。
4. 预算与校验：16KB 正文 / 32KB 总大小（根仓 48KB）/ 120 条索引（根仓 80 条）；`rules.purity` 可选；`build` 生成索引、`check` 验缺失/过期；`minimalBootstrap` + `skip-worktree`；多语言 canonical 文件名与配对 CI。
5. 我们的仓库数据：76 规则 + 52 非规则；AGENTS.md 389 行 / 38.5KB；生成索引不手写不提交。
6. 3 步落地 + CTA 官方链接（文档站 / GitHub）。

**标签**：`AI编程`、`Claude Code`、`AGENTS.md`、`Codex`、`开源`

## 公众号（长文/图文，可放阅读原文链接）

**标题**：`Claude Code 规则越写越乱？AGENTS.md 不是 Wiki：5 类文档分开管`

**摘要**：规则是制度，手册是书架，记录是档案柜——别再全贴公告栏。5 类文档 + 3 道硬上限，索引交给脚本。

**配图**：封面 `cover-docsys-zh.png`（或公众号 2.35:1 按平台实际展示比例单独生成），正文用 `docsys-card-02/03/05/08`。

**正文**：先大白话版（公告栏比喻 + 一句话结论 + 3 个动作），再展开 5 类表、`index` 判定、预算与 build/check 闭环、仓库数据；文末“阅读原文”放文档站链接，评论区提问“你的 AGENTS.md 里混进了哪类文档？”。

## 评论区引导（各平台通用）

- 你的 AGENTS.md 里混进了哪类文档？规则 / 参考 / 手册 / 记录 / 归档，评论区报一个。
- 你更想先删记录，还是先给非规则文档加独立索引？
- 想看配置模板的，评论区说“模板”，下一条拆 `sources` 怎么配。
