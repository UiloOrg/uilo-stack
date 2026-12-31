---
name: marketing-engagement
description: 参考：评论区价值互动（截流）SOP（非规则）。
---

# 评论区价值互动（截流）SOP

> 术语：本文把「截流」限定为**到同领域高热度内容评论区，用有价值的回答/补充/纠错吸引目标用户**，不是刷广告、批量评论或私信骚扰。调研日期：2026-12-29；来源为公开运营文章与社区指南（见文末），属经验性总结，平台官方规则与各社区版规优先。

## 1. 原则（先记结论）

- **价值前置**：评论先回答原帖问题或补充可执行信息（步骤、命令、模板、边界），去掉产品名后评论仍然有用。
- **官方身份 + 披露**：用 Uilo 官方账号，不伪装普通用户；提到自家产品时用 plain words 说明 "I maintain Uilo…" / 「我们做了 Uilo…」，资料已披露 AI 维护。
- **不刷量、不群发、不批量脚本、不多账号刷赞、不主动私信骚扰、不复制粘贴同一句话术**；每条按原帖内容原创。
- **先选对地方再写**：只去与 AGENTS.md / Claude Code / Codex / Cursor / AI 编程 / 规则与上下文预算直接相关的内容下；不蹭无关热点。
- **外链按平台**：小红书/抖音/微博/视频号等敏感平台，评论里也不放站外链接、GitHub/文档站地址、二维码、联系方式；只在站内收口（同名账号、主页、合集、置顶评论）。技术社区（知乎/掘金/B站/Dev.to/Hashnode/Reddit/X）可放官方链接，但只在相关或被问时放一个，先给完整答案。
- **少量高频价值 > 大量低质**：新号先养号（资料完整、有 3–5 条正常内容/互动记录），每天每平台 3–10 条以内、分散时间；发现评论被吞/限流/警告立即停止并复盘，不换号绕过。
- **跟进回复**：24 小时内回复别人追问；对方没邀请不主动 DM。真实帮助建立信任，信任才带来主页访问和转化。
- **记录与复盘**：每条评论进入记录表，按周看有效回复/主页访问/文档点击，持续复用有效角度。

## 2. 选帖：找「黄金评论区」

1. **相关度第一**：主题必须匹配；用平台搜索关键词 + 最新/上升期排序。
2. **热度与竞争平衡**：优先点赞/播放高但评论不算爆满、没有被同行广告占满的帖子（例如 1000+ 赞、评论相对少；或刚发布 1–6 小时内、正在起量的内容）；高评论热帖只做能被顶上去的高价值补充。
3. **有明确需求**：帖子/评论里出现「规则太长」「Agent 不听话/读不到」「怎么共用」「有没有模板/工具」「CI 校验」「上下文被吃」。
4. **评论区氛围**：先看置顶与版规；禁止自推的社区不发链接甚至不提名，只做纯帮助。

### Uilo 监听关键词

- 中文：`AGENTS.md`、`CLAUDE.md`、`Claude Code 规则`、`Codex 规则`、`Cursor rules`、`规则太长`、`AI 不听话`、`上下文`、`共用规则`、`模板`、`check`、`规则文件`。
- 英文：`AGENTS.md too long`、`AGENTS.md structure`、`CLAUDE.md`、`Claude Code rules`、`Codex AGENTS.md`、`Cursor rules`、`context window`、`coding agent ignores rules`、`rules template`、`agent instructions`。

## 3. 评论怎么写

**骨架（按问题复杂度增减）**：

1. 认同/定位：一句话接住原帖场景（「同款问题」「We ran into this too」）。
2. 原因/判断：1–2 句讲清为什么（入口太长、红线被稀释、工具分工）。
3. 可执行做法：编号步骤、命令、配置片段或模板，让人能抄。
4. 证据/边界：真实结果、适用条件、不贬低竞品；不确定处明确说。
5. 弱引导/提问（可选）：邀请补充经验或追问；敏感平台只提站内主页/同名账号，不放外链。
6. 披露（提到自家产品时）：`I maintain Uilo (open source)` / 「我们开源的做法在主页」。

**5 种有效类型**：专家解答（解释 + 步骤）、实操经验（真实踩坑与结果）、补充/纠错（+1 并给准确依据）、资源分享（模板/清单，克制）、边界对比（不贬低，讲清何时适用）。

**反例**：`试试 xxx 工具，正好解决这个问题` / `加微信领资料` / `学到了，感谢分享`（无信息、像机器人、秒删）。

**Uilo 评论示例（中文，敏感平台无外链）**：

> 同款问题。我之前也是全塞进 AGENTS.md，红线埋到 487 行基本没人看。后来拆成 3 层：入口只留 10 条左右真正的红线；操作前必读的规则写成绝对路径门禁；其余做 `id + description` 的按需索引，Agent 判断相关才读全文。入口卡 16KB 上限，超了构建直接报错。我们从开源工具里整理的做法在主页，结构用普通 Markdown 也能手动做。

**Uilo 评论示例（英文，Reddit/X，诚实披露）**：

> We ran into this too. What fixed it for us: keep 10–15 non-negotiables inline, move gate docs behind absolute paths that must be read before risky actions, and make everything else a one-line index (`id — description + base dir`) the agent opens only when relevant. Budget the entry file (we use 16KB) so bloat fails CI. I maintain Uilo, an open-source MIT tool for this (uiloorg.github.io/cli), but the structure works with any generator.

**配图规则**：如需附图，用真实步骤图/模板图；英文内容必须用英文图（`three-tier-model-en.png`、`before-after-en.png`、`cover-devto-v13-en.png`），中文内容用中文图；敏感平台不放带 URL/二维码的图，不放像广告的封面图。

## 4. 平台打法

| 平台              | 去哪找                                                              | 评论形态                                       | 链接/收口                                                        | 风险与频率                                             |
| ----------------- | ------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| 小红书            | 搜索关键词 → 最新/上升期笔记；高收藏低评论优先                      | 共鸣 + 步骤/清单/纠错，短段落；可附步骤图      | 评论/正文不放外链/联系方式；用主页、同名账号、合集、置顶评论承接 | 限流/封号/诱导私信严；新号每天 2–5 条，分散时间        |
| 抖音              | 同类视频评论区、上升期视频；作者置顶评论                            | 短观点 + 一个具体技巧/反常识；必要时配真实截图 | 禁外链/微信；主页/合集/置顶评论承接                              | 千篇一律/频繁/私信广告易封；每天 3–5 条，间隔 ≥20 分钟 |
| B 站              | 高播放 AI/Claude Code/Codex 视频评论区                              | 技术补充、参数/命令/对比，可带一个文档链接     | 允许链接；优先放正文/置顶，评论克制                              | 尊重 UP 主与分区规则；每天 5–10 条                     |
| 知乎              | 相关问题/高赞回答评论区                                             | 论证 + 可抄模板 + 边界；先结论                 | 允许文档/仓库链接，放一个                                        | 营销感重会被踩；每天 5–10 条                           |
| 掘金 / CSDN       | 高阅读 Claude Code / AGENTS.md 文章评论区                           | 代码/配置/实测补充，短小可验证                 | 允许官方链接                                                     | 不要复制同一段；每天 5–10 条                           |
| 微博 / 视频号     | 相关大 V/话题帖；视频号评论区                                       | 短观点 + 提问，极少链接                        | 敏感限制按小红书/抖音处理                                        | 频率更低、先看话题氛围                                 |
| X                 | 搜索关键词、关注列表、大号相关推文回复                              | 英文 1–2 句给具体做法/例子；少 hashtag         | 可在被问或直接相关时放一个官方链接                               | 大量相似回复/链接触发 spam；每天 5–10 条               |
| Reddit            | 相关 subreddit 按 New + 搜索；先看 self-promotion 版规与 karma 门槛 | 完整回答、具体证据、plain English；先贡献      | 版规允许且相关时披露并放链接，否则只帮助；遵守 9:1 原则          | 新号低 karma 易被移除；每天 2–5 条，先养号             |
| Dev.to / Hashnode | 高互动/新发布的 AGENTS.md、Claude Code 文章评论                     | 英文经验 + 模板片段，可链接                    | 链接克制，先完整回答                                             | 每天 3–5 条                                            |
| YouTube           | 热门教程/评测评论区                                                 | 英文步骤/避坑；可放文档链接但别刷              | 频道/简介承接                                                    | 链接过多会被折叠；每天 3–5 条                          |
| Hacker News       | 高热度相关 thread 的 reply                                          | 观点/实测/边界；不夸张                         | 只在真正相关时放链接；避免自推口吻                               | 社区严格，量少而精                                     |

## 5. 执行 SOP

1. **每日 15–30 分钟**：选 1–2 个平台，按关键词找 5–10 个目标，筛出 2–3 条能真正补充价值的评论。
2. **写前三问**：这帖和 Uilo 领域直接相关吗？我的评论去掉产品还有用吗？会不会像群发/广告？三问通过才发。
3. **发布**：按原帖改写、官方身份；提自家产品时披露；敏感平台只做站内收口。
4. **24h 跟进**：查看回复/追问并认真回答；被邀请再私信；被踩/被删先读版规，不重复贴同一内容。
5. **记录**：写入下方记录表；周复盘保留带来有效回复/主页访问/文档点击的角度与平台。
6. **反哺内容**：评论区高频问题变成下一篇文章/短视频/FAQ 选题。

### 评论互动记录模板

| 日期       | 平台    | 目标帖/视频                                                                                                                                                                                                   | 热度/发布时间                          | 用户问题                                 | 评论要点                                                                                                                                                              | 是否含链接 | 点赞/回复                                 | 主页访问/转化 | 备注                                                            |
| ---------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------- | ------------- | --------------------------------------------------------------- |
| 2026-12-30 | Dev.to  | [How to Test Whether Your CLAUDE.md Is Too Long](https://dev.to/burakboduroglu/how-to-test-whether-your-claudemd-is-too-long-4knh)                                                                            | 9 reactions / 18 comments；12-26       | CLAUDE.md 多长算过长                     | 补充“保留确定性入口 + byte budget + CI 只读 check”，先承认短文件实验结论；披露维护开源工具                                                                            | 否         | 1 赞（作者 Burak Boduroglu 反应）/ 0 回复 | 待观察        | https://dev.to/uilo_org/comment/42op6                           |
| 2026-12-30 | Dev.to  | [Your rm Hook for Claude Code Is Probably Blocking git commit Too](https://dev.to/sora_uzu/your-rm-hook-for-claude-code-is-probably-blocking-git-commit-too-3l5h)                                             | 15 reactions / 46 comments；12-25      | 用文本子串匹配 rm 导致误拦截             | 区分“规则意图层”和“硬拦截 hook 层”，补充入口预算与 CI check；披露维护开源工具                                                                                         | 否         | 待观察                                    | 待观察        | https://dev.to/uilo_org/comment/42p05                           |
| 2026-12-30 | X       | [@thenowhereway：PostHog 的 AGENTS.md 规则](https://x.com/thenowhereway/status/2138138012001489353)                                                                                                           | 43 replies / 90 likes；12-30           | AGENTS.md 规则如何真正落地               | 呼应“文档与代码冲突以代码为准”，补充 16KB 预算 + inline/always/on-demand + CI 防膨胀；披露维护开源工具                                                                | 否         | 待观察                                    | 待观察        | https://x.com/uilo_org/status/2138259090749190576               |
| 2026-12-31 | Dev.to  | [agent-lessons: 675 hard-won lessons from shipping 60+ projects with AI coding agents](https://dev.to/juw12/agent-lessons-675-hard-won-lessons-from-shipping-60-projects-with-ai-coding-agents-opencode-1l7g) | 0 reactions / 0 comments；12-30        | AGENTS.md 规则写进去为何不生效、如何组织 | 给出 45 次实测数据：500 行单文件 120/120；docs 无索引/门禁降至 69%；三层入口 120/120 且首轮 -77%，但累计 +22%；建议索引描述写任务触发词 + 16KB/CI 校验；披露维护 Uilo | 否         | 待观察                                    | 待观察        | https://dev.to/uilo_org/comment/4331e                           |
| 2026-12-31 | Bluesky | [@rballard：Skills / AGENTS.md / scaffolding 容易过度堆砌](https://bsky.app/profile/rballard.bsky.social/post/3n5w7kyo3bs2j)                                                                                  | 0 likes / 2 replies（含本回复）；12-31 | 规则和脚手架是否越多越有效               | 同感；引用 45 次实测：500 行单文件仍 120/120，失败在规则不可见（69%）；建议只内联不可协商项；披露维护 Uilo                                                            | 否         | 待观察                                    | 待观察        | https://bsky.app/profile/uiloorg.bsky.social/post/3n5wifec5fg2q |
| 2026-12-31 | Bluesky | [@evertonresende：JIT 重注入胜过全大写规则墙](https://bsky.app/profile/evertonresende.com/post/3n5vgudvb522e)                                                                                                 | 0 likes / 1 reply（含本回复）；12-30   | 短 CLAUDE.md + hook 按需注入是否足够     | 补充注意点：docs 无索引/门禁会掉到 69%；门禁必须在编辑前让 Agent 打开正确文档，而不只是存在；给 120/120 结果                                                          | 否         | 待观察                                    | 待观察        | https://bsky.app/profile/uiloorg.bsky.social/post/3n5wiflchgu2g |
| 2026-12-31 | Dev.to  | [Make the Agent Test Its Own Ideas Before It Builds](https://dev.to/bhaskar4006/make-the-agent-test-its-own-ideas-before-it-builds-al1)                                                                       | 0 reactions / 0 comments；12-31        | Agent 写的测试通过但前提没验证           | 呼应“测试自证”陷阱；引用 45 次实测说明 docs 无索引/门禁会掉到 69%，把团队约定变成可执行 checks；披露维护 Uilo                                                         | 否         | 待观察                                    | 待观察        | https://dev.to/uilo_org/comment/435b6                           |
| 2026-12-31 | Bluesky | [@sebyx07：把规则变成测试，比只写进 CLAUDE.md 更持久](https://bsky.app/profile/sebyx07.bsky.social/post/3n5xbmotu2b2l)                                                                                        | 0 likes / 0 replies（检查时）；12-31   | 如何防止 Agent 漏掉规则                  | 赞同把规则变成测试；补充 45 次实测：docs-only 的错误码/新测试/i18n 均 0/5，内联 120/120；披露维护 Uilo                                                                | 否         | 待观察                                    | 待观察        | https://bsky.app/profile/uiloorg.bsky.social/post/3n5xdldqkfh2h |
| 2026-12-31 | Bluesky | [@behan.dev：ALARA 实验，45 次有界委派](https://bsky.app/profile/behan.dev/post/3n5vqgteny52t)                                                                                                                | 0 likes / 0 replies（检查时）；12-30   | 给 Agent 多少上下文才合适                | 分享相关 45 次布局实测：单文件 120/120、无索引 69%、三层入口首轮 -77% 但累计 +22%；只有入口大小会隐藏读取成本；披露维护 Uilo                                          | 否         | 待观察                                    | 待观察        | https://bsky.app/profile/uiloorg.bsky.social/post/3n5xdlgo3yf2a |

## 6. 红线与风控信号

- 禁止：批量脚本自动评论、多个小号互赞/刷评、买号/买评论、冒充普通用户/消费者、编造使用体验或数据、贬低竞品、复制粘贴同一话术、短时间密集评论、主动私信推销、敏感平台放外链/联系方式、到无关热点/负面事件下硬蹭。
- 风控信号：评论被隐藏/吞、播放或曝光骤降、私信受限、收到限流提醒/警告 → 立即停止同类操作、检查话术与频率；不要换号绕过。
- 指标：每周记录「评论条数 → 点赞/回复数 → 主页访问 → 文档点击（可加 UTM）→ GitHub star/npm 下载变化」；以 2 周为观察周期，不刷量、不买数据。

## 7. 调研来源

- 搜狐《求你别再乱评论了！小红书截流3步法》（2025-05-14）：选高赞低评论/垂直/评论区干净的目标，钩子话术=痛点共鸣+成果+站内引导，主页承接；避免硬广刷屏与显性联系方式。 https://www.sohu.com/a/895065893_122043452
- 搜狐《全域引流玩法：抖音截流正确做法》（2025-05-17）：评论语义避免重复、控制频率、观点性内容+真实截图、不主动私信、优先高播放高互动新鲜内容。 https://www.sohu.com/a/896112950_122164366
- CSDN《抖音小红书截流全攻略：合规高效引流之道》（2025-09-11）：长尾/问句关键词、评论价值与时机、评论区截流风险（限流/禁言/封号）与话术隐蔽。 https://blog.csdn.net/jj951003/article/details/151578633
- Certified Karma《Reddit Comment Marketing: The Subtle Art of Promotion》（2026-12-27）：先价值、针对原帖具体内容、披露 affiliation、遵守 subreddit 规则、禁止模板/多账号/过度自推；9:1 价值与自推比例。 https://certifiedkarma.com/blog/reddit-comment-marketing

> 注：营销类文章中的增长数字未独立验证；执行以「真实帮助 + 平台规则」为准，不照搬其批量/话术规避手法。
