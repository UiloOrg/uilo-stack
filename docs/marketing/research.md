---
name: marketing-research
description: 参考：推广竞品与内容热度研究（非规则）。
---

# 推广竞品与内容热度研究

> 数据采集时间：2026-12-28。来源：HN Algolia API、GitHub Search API、掘金搜索 API、sov2ex（V2EX 搜索）、npm downloads API。
> 结论只用于选题与标题策略，禁止在对外内容中编造或引用未经核实的数字。

## 一、同类对象基线

| 对象                                                          | 热度                         | 来源         |
| ------------------------------------------------------------- | ---------------------------- | ------------ |
| `agentsmd/agents.md`（AGENTS.md 开放格式）                    | 26,244 stars                 | GitHub API   |
| `intellectronica/ruler`（规则分发给多个 agent）               | 3,031 stars                  | GitHub API   |
| `dyoshikawa/rulesync`（多 agent 规则同步 CLI）                | 1,777 stars                  | GitHub API   |
| `multica-ai/andrej-karpathy-skills`（单文件 CLAUDE.md 技巧）  | 243,479 stars                | GitHub API   |
| `drona23/claude-token-efficient`（单文件 CLAUDE.md 压缩输出） | 6,380 stars                  | GitHub API   |
| `@uilo/cli-agents-md` 自身基线                                | 仓库 stars 0；npm 月下载 383 | GitHub / npm |

hn 最近一年 AGENTS.md 相关高热故事（points / comments）：

| 热度      | 标题                                                                        | 类型                   |
| --------- | --------------------------------------------------------------------------- | ---------------------- |
| 837 / 382 | AGENTS.md – Open format for guiding coding agents                           | 规范发布               |
| 741 / 285 | Claude Code now reads AGENTS.md if there is no Claude.md                    | 生态大事件             |
| 524 / 196 | AGENTS.md outperforms skills in our agent evals                             | 评测 / 观点            |
| 486 / 284 | Claude Code reads AGENTS.md only when telemetry is on [fixed]               | 争议 / 踩坑            |
| 415 / 176 | My agent.md to improve LLM-assisted code quality                            | 个人实践               |
| 379 / 219 | Feature Request: Support AGENTS.md                                          | 生态诉求               |
| 232 / 161 | Evaluating AGENTS.md: are they helpful for coding agents?                   | 评测                   |
| 142 / 43  | A good AGENTS.md is a model upgrade. A bad one is worse than no docs at all | 方法论                 |
| 26 / 34   | Your AGENTS.md file doesn't do anything                                     | 反方观点               |
| 14 / 1    | Your Agents.md is probably too long                                         | 痛点（直接对应本产品） |
| 16 / 2    | Show HN: Agentseed – Generate Agents.md from a Codebase                     | 工具发布               |
| 1–4 / 0–1 | 各类 "Show HN: rulesync…"                                                   | 工具发布               |

掘金搜索样本（阅读 / 点赞 / 收藏）：

| 标题                                                                       | 阅读   | 点赞 | 收藏 |
| -------------------------------------------------------------------------- | ------ | ---- | ---- |
| 各位用起来！Claude Code 太强了～ 附上国内如何使用和安装 Claude Code 的教程 | 27,611 | 36   | 116  |
| Claude Code 生态爆发：5个必知的新工具                                      | 18,765 | 239  | 443  |
| DeepSeek V4+Claude Code 一手实战！夯爆了还是拉完了？                       | 14,548 | 83   | 126  |
| Windows 也能用 Claude Code 了！安装教程 + 避坑指南                         | 15,156 | 5    | 12   |
| Claude Code 使用心得 - 从尝鲜到日常的进阶之路                              | 10,946 | 98   | 183  |
| 装了太多 Skill 后 AI 开始「装瞎」？实测技能清单预算机制                    | 1,042  | 2    | 4    |
| 40 分不是判决：AGENTS.md 检查器的 5 个误判                                 | 235    | 0    | 1    |

V2EX（sov2ex）：搜 `AGENTS.md` 的帖子回复普遍 0–5 条，主题集中在“怎么管理 / 团队怎么定义 / 多 Agent 冲突 / 分享我的 AGENTS.md”；`Claude Code` 相关帖回复个位数。V2EX 适合开发者首发与搜索沉淀，不适合期待高互动。

## 二、爆款原因拆解

1. **话题 > 工具**：全部高热内容都是“AGENTS.md 是什么 / 有没有用 / 怎么写 / 生态动向”，工具类 `Show HN` 只有 1–16 points。用户先为观点和评测买账，工具只在答案里出现。
2. **强立场 + 可验证证据**：`outperforms skills`、`worse than no docs`、`doesn't do anything`、`too long` 都自带争议和结论；`evals`/`评测`/`实测` 提供信任。
3. **收藏驱动**：GitHub 上“单文件 CLAUDE.md 技巧”拿到 24 万 stars、掘金教程/生态清单收藏 100–443，而纯工具发布几乎无互动。可抄的模板、清单、命令、避坑表比功能介绍传播力高一个量级。
4. **关键词挂靠**：国内搜 `AGENTS.md` 量很小（掘金仅数百阅读），但 `Claude Code / Codex / Cursor / AI 编程` 是万级流量词。标题必须挂钩大词，`AGENTS.md` 作次级关键词。
5. **痛点共鸣已成公共语言**：`too long`、`bloat`、`context`、`我的 AGENTS.md 分享`、`多 Agent 冲突`、`团队规则` 是反复出现的句式，可直接沿用其表达结构（不复制原文）。
6. **发布时机与社区规则**：HN 需在工作日美东上午发、以观点/评测而非工具口吻；V2EX“分享创造”接受自荐但要真诚讲清取舍；Reddit/知乎对营销内容敏感，先给价值后放链接，最好以作者身份说明“开源、MIT、免费”。

## 三、可复用内容模型（模仿结构，不模仿造假）

- 标题公式：`冲突结论 + 具体对象 + 数字/结果`，例如“AGENTS.md 不是越长越好：把 16KB 入口拆成三层之后”“Claude Code 和 Codex 共用一份规则：10 分钟接入 + 配置模板”。
- 首屏：3 行内说清“谁会遇到什么问题 → 我怎么做 → 结果/证据”，不铺垫。
- 正文骨架：问题证据（真实例子/实测）→ 方法（图）→ 可复制命令/配置 → 边界与对比（不贬低同类）→ 一条 CTA。
- 形态优先级：可抄模板/清单 > 实测对比图 > 短视频演示 > 纯工具介绍。
- 配图：架构图、前后对比、终端截图、2 分钟内演示视频（现成横屏视频可直接用于 B 站/YouTube/X/知乎；竖屏短视频需单独制作）。
- 视觉：沿用官网品牌色与 `og-image.png` 风格，统一封面版式。
- 节奏：一次只打一个点；同题内容按平台改写，禁止一稿原文群发。
- 合规：不刷量、不群发、不虚构数据、不贬低竞品、注明开源与 MIT 许可、遵守各平台自荐规则。

## 四、针对 uilo-agents-md 的选题优先级

| 优先级 | 选题                                                                          | 形态                    | 目标平台                              |
| ------ | ----------------------------------------------------------------------------- | ----------------------- | ------------------------------------- |
| P0     | “AGENTS.md 越来越长”的痛点与三层读取模型（inline / always / on-demand index） | 长文 + 架构图           | HN / Reddit / 掘金 / 知乎 / 公众号    |
| P0     | Claude Code + Codex 共用一份规则：10 分钟接入 + 模板                          | 教程 + 命令 + 模板仓库  | 掘金 / 知乎 / V2EX / Dev.to / YouTube |
| P0     | 演示视频（真实编码代理会话 + 三段读取）                                       | 现有 demo 视频（中/英） | B 站 / YouTube / X / 知乎 / 微博      |
| P1     | 与 rulesync / Ruler / 向量检索的边界对比表                                    | 对比图文                | HN comment / Reddit / 掘金 / 知乎     |
| P1     | 76 组件 monorepo 规则索引案例（Uilo Kit 自身）                                | 案例 + 截图             | 掘金 / 知乎 / Dev.to / Reddit         |
| P1     | 16KB 预算与 `check` 只读门禁：把规则变成 CI 门禁                              | 图文                    | V2EX / HN / Dev.to                    |
| P2     | 版本更新、FAQ、用户问题合集                                                   | 短文/thread             | X / 微博 / 小红书                     |

## 五、抖音流量与同类技术账号经验（2026-12-28 补充）

> 来源：公开运营文章/问答搜索（百度检索结果摘要），属经验性结论，未逐条实测；仅用于优化方向。

- **话题上限**：单条作品最多 5 个话题（实测超出会 toast 报错导致发布停在当前页）；建议 3–5 个且与内容强相关，第一个用领域大词（如 `#AI编程`），不要堆无关泛标签。
- **0 播放常见原因**（先排查再改内容）：① 仍在校验/审核中；② 违规或疑似搬运、硬广导流（联系方式/外链）；③ 隐私/可见范围设置不当；④ 新号冷启动期权重低（多在 5–7 天内以低流量试探）；⑤ 内容过短/过长或前几秒无吸引力导致完播差。
- **技术类账号经验**：搜索流量占比高（有复盘称 41% 新粉来自搜索），选题可直接用抖音搜索下拉词（"Claude Code""AI 编程""AGENTS.md" 等）；标题/口播前 3 秒给冲突或收益；注重完播与互动；合集/系列化；固定频率更新；同一视频多平台分发。
- **发布设置**：选择合规公开可见；封面可用自定义竖图；发布时间参考 12:00–14:00 / 18:00–22:00；发布后 30 分钟内引导评论（提问式结尾），置顶评论补充链接。
