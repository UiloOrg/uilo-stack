---
name: marketing-plan
description: 参考：Uilo CLI / Kit 文档站推广长期规划（非规则）。
---

# Uilo CLI / Kit 文档站推广长期规划

> 目标站点：[CLI 文档站](https://uiloorg.github.io/cli/zh-CN/) · [Kit 文档站](https://uiloorg.github.io/kit/zh-CN/)
> 本期重点：`@uilo/cli-agents-md`（AGENTS.md Builder）
> 竞品与热度依据见 [research.md](./research.md)。

## 1. 一句话定位

- 中文：**把越来越长的 AGENTS.md 拆成三层：常驻约束、必读门禁、按需索引——16KB 预算内，Agent 需要时再读。**
- 英文：**Keep AGENTS.md under budget: inline red lines, a must-read gate, and a deterministic on-demand index the agent reads only when relevant.**
- 受众：同时使用 Claude Code / Codex / Cursor / Kilo Code 等的开发者、monorepo 团队、Tech Lead、写规则文档的维护者。
- 差异化：三层读取模型直接映射上下文预算；确定性索引（非向量检索，不建服务）；零配置默认源；`check` 只读可进 CI；与 rulesync / Ruler 互补（先收拢生成入口，再交给分发工具）。
- 统一入口链接（每条内容只放一个 CTA）：
  - 中文：`https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md`
  - 英文：`https://uiloorg.github.io/cli/cli/cli-agents-md`
  - 仓库 / npm：`https://github.com/UiloOrg/cli-agents-md` · `@uilo/cli-agents-md`
  - 视频：`https://uiloorg.github.io/cli/demos/uilo-agents-md-demo-zh-CN.mp4`（en-US 同名）

## 2. 目标与指标（基线 → 12 周）

| 指标                                       | 基线（2026-12-28） | 30 天               | 90 天  |
| ------------------------------------------ | ------------------ | ------------------- | ------ |
| GitHub `cli-agents-md` stars               | 0                  | 30+                 | 150+   |
| `@uilo/cli-agents-md` npm 月下载           | 383                | 800+                | 2,000+ |
| 高质量长文（每篇 3 平台分发）              | 0                  | 3 篇                | 8 篇   |
| 视频（横屏 + 竖屏）                        | 2（官网 demo）     | 6 支                | 14 支  |
| 外部社区收录（awesome 列表 / 讨论 / 转载） | 0                  | 2                   | 6      |
| 有效问题/issue 收集                        | 0                  | 3                   | 10     |
| 评论区价值互动（每周）                     | 0                  | 10–15 条有效评论/周 | 持续   |

> 评论区截流（价值互动）是发布之外的常规获客手段：在同领域高热度内容下用可执行回答/补充/纠错吸引目标用户；方法与红线见 [engagement.md](./engagement.md)，每天固定 15–30 分钟、先价值后品牌。

原则：不刷量、不买数据；数字只记录真实平台后台与 GitHub / npm 统计。

## 3. 内容支柱（按热度研究排序）

1. **痛点共鸣**：AGENTS.md 越写越长、上下文被稀释、规则下沉后找不到（对标 HN“too long”类高热讨论）。
2. **方法 / 实测**：三层读取模型、16KB 预算、`check` 只读门禁的实测对比（对标 “outperforms skills”“evals”）。
3. **上手 / 模板**：10 分钟从零到第一份 AGENTS.md，可抄的 `uilo.config.ts`、`AGENTS.project.md` 模板（对标收藏型内容）。
4. **对比 / 边界**：单文件 vs 三层索引；uilo-agents-md vs rulesync / Ruler / 向量检索（不贬低，只讲分工）。
5. **案例**：Uilo Kit 76 组件 monorepo 的规则系统、多子仓同步。
6. **更新 / 问答**：版本发布、FAQ、社区问题合集。

## 4. 渠道矩阵

| 区域   | 渠道                                                      | 角色                           | 形态                    | 频率               | 优先 |
| ------ | --------------------------------------------------------- | ------------------------------ | ----------------------- | ------------------ | ---- |
| 国内   | 掘金                                                      | 技术长文主阵地（1–3 万阅读池） | 长文 + 图 + 代码        | 2 篇/月            | P0   |
| 国内   | 知乎                                                      | 搜索沉淀 + 回答                | 回答 + 文章             | 2 篇/月            | P0   |
| 国内   | V2EX「分享创造」                                          | 开发者首发、真诚自荐           | 帖 + 链接               | 每次大版本 1 帖    | P0   |
| 国内   | 微信公众号                                                | 私域沉淀与转发                 | 长文                    | 2 篇/月            | P1   |
| 国内   | B 站                                                      | 视频主阵地                     | 横屏视频（可复用 demo） | 2 支/月            | P0   |
| 国内   | 抖音 / 快手 / 视频号                                      | 短视频扩散                     | 9:16 竖屏 30–60s        | 3 支/周            | P1   |
| 国内   | 小红书                                                    | 图文卡片 + 短视频              | 图文笔记                | 2 篇/周            | P1   |
| 国内   | CSDN / 开源中国 / SegmentFault / InfoQ 写作               | 长尾搜索                       | 同步改写                | 1 篇/月            | P2   |
| 国内   | 即刻 / 微博                                               | 动态与大 V 转发                | 短图文 / thread         | 2 条/周            | P2   |
| 海外   | Hacker News                                               | 观点帖 / Show HN               | 链接帖（英文标题）      | 每次大版本 1 次    | P0   |
| 海外   | Reddit（r/ClaudeAI、r/ChatGPTCoding、r/LLMOps 等）        | 深度讨论                       | 经验贴，先价值后链接    | 2 次/月            | P0   |
| 海外   | X / Twitter                                               | thread + 视频                  | 短图文/视频             | 2 条/周            | P0   |
| 海外   | Dev.to / Medium / Hashnode                                | SEO 与开发者长文               | 英文长文                | 1 篇/月            | P1   |
| 海外   | YouTube                                                   | 英文 demo 视频                 | 1m35s demo / Shorts     | 1 支/月            | P1   |
| 海外   | Product Hunt                                              | 发布日冲榜                     | 产品页 + 首评           | 一次（准备充分后） | P2   |
| GitHub | README / Release / Discussions / Topics / awesome list PR | 转化承接与外部收录             | —                       | 持续               | P0   |

各渠道账号状态、流程与注意事项见 [channels.md](./channels.md)。

## 5. 12 周路线图

### Week 0（准备周，D0–D7）

- 仓库基建：英文 description + homepage 指向文档站；topics（`agents-md`、`ai-agents`、`coding-agents`、`claude-code`、`codex`、`cursor`、`context-engineering`、`rules`、`documentation`）；Release + 演示视频链接；GitHub Discussions 开启；issue 模板。
- 物料：信息图 3 张（三层读取、膨胀前后、对比表）、横/竖屏封面、竖屏短视频 1 支（从已有 demo 裁剪）、教程截图。
- 账号：统一头像 / 名称 / 简介；“Uilo”署名与之一致。
- 完成后锁定链接并用 UTM / 平台后台记录来源。

### Week 1（Launch 周，中英同步）

- 周二：中文长文《AGENTS.md 越来越长，Agent 开始不听话：三层读取模型》→ 掘金 + 知乎 + 公众号；英文同题发 Dev.to。
- 周三：V2EX「分享创造」真诚首发（个人项目，求反馈）。
- 周四：Hacker News（观点标题，非 Show HN）+ X thread + Reddit（r/ClaudeAI）。
- 周五：B 站 / YouTube 发布 demo 视频；抖音 / 快手 / 视频号发竖屏剪辑；小红书图文。
- 周末：回复评论、收集 FAQ。

### Week 2–4（方法论与教程）

- W2：教程《Claude Code + Codex 共用一份规则：10 分钟接入（附模板）》→ 掘金 / 知乎 / 小红书图文 / Dev.to。
- W3：对比文《单文件、向量检索、三层索引：AGENTS.md 的三种治理方式》→ 掘金 / HN / X。
- W4：案例《76 个组件的 monorepo 怎么管规则：Uilo Kit 的 uilo.config》→ 掘金 / Reddit / Dev.to；月度复盘。

### Week 5–8（社区与长尾）

- 每周 1 长文 + 2 竖屏短视频 + 2 X/微博动态。
- 迁移指南（已有 AGENTS.md 的项目 10 分钟迁移）、FAQ、CI 门禁实战。
- 向 awesome 列表提 PR；在产品讨论串下以作者身份回答（先干货后链接）。
- 收集 issue 与用户案例，用户案例反哺内容。

### Week 9–12（冲榜与复盘）

- 新版本发布：Release Notes 图文 + 视频；Product Hunt 发布（英文，提前 2 周准备首评与素材）。
- 季度复盘：渠道转化排名、标题 A/B 结果、下季度选题；沉淀模板与素材库。

## 6. 每周固定节奏

- 周二：技术长文 / 教程（掘金、知乎、Dev.to 任选同步改写）。
- 周四：视频（B 站 + YouTube；抖音/快手/视频号/小红书裁竖屏）。
- 周六：图文经验 / 问题合集（小红书、V2EX、X、Reddit、微博）。
- 每次发布后 24h 内回评论；72h 后记录数据到周报。
- 每日：15–30 分钟评论区价值互动（截流）——选 1–2 个平台、按 `engagement.md` 关键词找高热度相关帖，写 2–3 条有价值评论并跟进回复；记录到 `engagement.md` 的记录表，周复盘有效角度。
- 每次发布前检查「语言一致」：英文内容用英文素材（`*-en.png` 封面/信息图/视频），中文内容用中文素材，禁止中英混排。

## 7. 物料生产清单

| 素材                                   | 状态              | 位置 / 说明                       |
| -------------------------------------- | ----------------- | --------------------------------- |
| 中文 / 英文 demo 视频（横屏 1440×896） | 已有              | `packages/cli/docs/public/demos/` |
| demo 封面 `poster.jpg`                 | 已有              | 同上                              |
| 站点分享图 `og-image.png`（中英）      | 已有              | 站点 `public/`                    |
| 信息图（三层读取 / 膨胀前后 / 对比表） | 待产出            | 见 `assets/`                      |
| 竖屏短视频（9:16，带标题）             | 待产出            | 见 `assets/`                      |
| 多平台文案                             | 首批见 `content/` | 按平台改写，不一稿群发            |

## 8. 合规与纪律

- 不刷量、不群发、不私信骚扰、不买评论；同一内容按平台改写，避免重复内容。
- 标题与数据必须能被产品事实或公开数据支撑，不夸大“替代某某”。
- 推荐位置上先给价值后放链接，遵守 HN / Reddit / V2EX / 知乎 / 小红书各自的自我推广规则。
- 不公开订阅 URL、token、手机号等敏感信息。

## 9. 执行分工

| 事项                                      | 我（自动完成）                       | 需要你                   |
| ----------------------------------------- | ------------------------------------ | ------------------------ |
| 文案、信息图、视频剪辑                    | 可全量产出                           | 审阅定稿                 |
| GitHub 仓库元数据 / Release / Discussions | 使用已授权凭据（见本机规则）执行     | 确认                     |
| 国内平台发布                              | PC 网页端可自动发布（需已登录）      | 账号注册 / 登录 / 验证码 |
| 海外平台发布                              | 独立浏览器可辅助，但需账号与邮箱验证 | 平台账号 / 验证码 / 邮箱 |
| 指标收集与周报                            | 自动汇总 GitHub / npm / 平台数据     | —                        |

## 10. 首个动作（本轮可立即执行）

1. 完成 GitHub 仓库基建（description、topics、homepage）。
2. 产出首批文案（见 `content/01-launch-zh.md`、`content/01-launch-en.md`）。
3. 生成信息图与竖屏素材。
4. 先发布已具备账号/环境的渠道，其余按渠道清单逐步解锁。
