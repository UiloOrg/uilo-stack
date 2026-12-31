---
name: marketing-content-published-social-copies
description: 参考：社交/视频平台发布文案归档（非规则）。
---

# 社交/视频平台发布文案归档

> 原始素材留档：以下为各平台**实际发布版本**的文案（含被删除/整改版本），供后续复用与复盘。
> 平台导流红线：小红书/抖音/微博/视频号等敏感平台的正文、标题、封面图、视频画面、简介不得出现站外链接、GitHub/文档站地址、二维码、联系方式；导流只用站内方式（评论区置顶/同名账号/站内话题）。

## 抖音

### v14（当前版，2026-12-29）

- 标题：我把 500 行规则塞给 AI，它只看了前 3 行？
- 封面：`assets/cover-v13-3x4.png`（无外链竖封面）
- 描述：

```
我把 500 行规则塞给 AI，它只看了前 3 行？
给新员工发 500 页手册，他只会翻到第 1 页。
3 层读取：inline 常驻红线 / always 必读门禁 / 按需索引；入口 16KB 硬预算。
开源 MIT，模板我放评论区了。
#AI编程 #ClaudeCode #AGENTSMD #Codex #开源工具
```

### v13（已删除，整改留档；含外链）

- 描述：

```
500 行规则，AI 只看了前 3 行？
给新员工发 500 页手册，他只会翻到第 1 页。
3 层读取：inline 常驻红线 / always 必读门禁 / 按需索引；入口 16KB 硬预算。
开源 MIT，模板直接抄：uiloorg.github.io/cli
#AI编程 #ClaudeCode #AGENTSMD #Codex #开源工具
```

### v12

- 描述：

```
写满 500 行 AGENTS.md，Agent 开始装瞎？不是它变笨，是你的红线被埋了！3 层读取砍回 16KB，入口超预算直接报错。开源 MIT，文档在评论区。 #ai编程 #claudecode #agentsmd #开源工具
```

### v11

- 描述：

```
AGENTS.md 太长，Agent 反而不听话 写了 500 行 AGENTS.md，Agent 还是不听话？不是模型变笨，是入口把红线稀释了！3 层读取：常驻约束、必读门禁、按需索引，入口 16KB 硬预算。开源 MIT，文档在评论区。
```

### 旧版（首条）

- 描述：

```
AGENTS.md 越写越长？把它拆成三层：常驻约束、必读门禁、按需索引。入口 16KB 硬预算，check 只读校验可进 CI。开源工具 uilo-agents-md，文档放评论区。 #ai编程 #claudecode #codex #c…
```

## 小红书

### 最终版（无外链，2026-12-29）

- 标题：`AGENTS.md 太长？3 层拆解`
- 配图：`assets/cover-v13-3x4.png`（首图）+ `assets/xiaohongshu-3layer.png`
- 声明：含 AI 合成内容
- 正文：

```
Claude Code 总失忆？先别怪模型，是你的 AGENTS.md 太长了。

给新员工发 500 页员工手册，他只会翻到第 1 页。
AI 也一样：红线埋到第 487 行，它根本看不到。

把它拆成 3 层：
01 inline：红线/短规则直接写进入口正文
02 always：操作前必读的门禁，绝对路径
03 按需索引：id + description，相关才读全文

入口 16KB 硬预算，超了直接报错；check 只读校验。
开源 MIT，模板直接抄，收藏起来照着改就行。

你的 AGENTS.md 现在多少行？评论区报个数。

#ClaudeCode #AI编程 #AGENTS #Codex #提示词工程 #开源工具 #编程效率 #AI提效
```

### 初版（已删除；因外链被限流留档）

- 标题与配图同上，封面/图底部含 `uiloorg.github.io/cli`。
- 正文比最终版多出两行（已导致「笔记存在外部平台信息或联系方式的内容」限流提醒）：

```
文档：uiloorg.github.io/cli
GitHub：UiloOrg/cli-agents-md
```

## B 站（首稿）

- 标题：`AGENTS.md 写满 500 行，Agent 开始装瞎？3 层读取砍回 16KB`
- 标签：`AI编程,Claude Code,AGENTS.md,开源,编程工具`
- 分区：科技数码；创作声明：含 AI 生成内容
- 封面：`assets/cover-bili-v11.png`（旧版，含官网地址）
- 简介骨架：三层读取（常驻/必读门禁/按需索引）+ 16KB 预算 + check 只读 + GitHub/文档链接 + 开源 MIT

## 技术文章

- 掘金：`published/juejin-01.md`、`juejin-02.md`、`juejin-03.md`
- Dev.to：`published/devto-01.md`、`devto-02.md`、`devto-03.md`
- Hashnode：`uilo.hashnode.dev` 首篇复用 `published/devto-03.md` 全文 + 英文版 `assets/cover-devto-v13-en.png` 与 `three-tier-model-en.png` / `before-after-en.png`；公开地址：https://uilo.hashnode.dev/your-agents-md-is-500-lines-your-coding-agent-only-reads-the-first-3
- 多平台改写模板：`../03-remix-zh.md`、`../03-remix-en.md`

## X（首帖，2026-12-29）

- 配图：`assets/cover-devto-v13-en.png`（英文版，已替换旧中文图重发）；发布地址：https://x.com/uilo_org/status/2137841043785801879

```
Your AGENTS.md is 500 lines. Your coding agent only reads the first 3.

We cut ours to a 16KB entry file with 3 read levels: inline red lines → always-read gates → on-demand index.

Open source, MIT: https://uiloorg.github.io/cli/

#AIagents #ClaudeCode
```

## 旗舰实测（2026-12-30）

- 源稿：`../04-flagship-zh.md`、`../04-flagship-en.md`；实验与数据：`../../experiments/rule-compliance/`。
- 实测结果图：`assets/test-results-zh.png` / `assets/test-results-en.png`（1200×1280）；封面：`assets/cover-flagship-zh.png`（1200×800）、`assets/cover-flagship-en.png`（1200×504）、`assets/cover-flagship-3x4-zh.png`（1080×1440）、`assets/cover-wechat-zh.png`（1080×460，公众号封面）。
- Dev.to：https://dev.to/uilo_org/agentsmd-for-claude-code-and-codex-45-tests-500-lines-passed-docs-without-an-index-failed-1ag0 （标题 `AGENTS.md for Claude Code and Codex: 45 tests — 500 lines passed, docs without an index failed`；tags `ai, claudecode, productivity, opensource`；AI 披露 Fully Autonomous；封面与正文 5 图均为英文素材：`test-results-en.png`、`experiment-setup-en.png`、`failure-breakdown-en.png`、`read-cost-en.png`、`three-tier-model-en.png`；全文归档 `devto-04.md`）。
- Hashnode：https://uilo.hashnode.dev/agents-md-for-claude-code-and-codex-i-ran-45-tests-a-500-line-file-passed-docs-without-an-index-failed （正文 5 张英文图；封面 `cover-hashnode-en.png` 1600×840）。
- Substack：https://uiloorg.substack.com/p/agentsmd-for-claude-code-and-codex （正文 5 张英文图；社交预览标题 `45 tests: 500-line AGENTS.md vs invisible rules`；16:9 社交封面 `cover-substack-og-en.png`，og:image 已核验）。
- X thread（8 条）：https://x.com/uilo_org/status/2138285073158008875 （首条带 `test-results-en.png`；后续 2–8 依次为：`/status/2138285544832733283`、`/status/2138285655621001539`、`/status/2138286126318461343`、`/status/2138286174641045593`、`/status/2138286223944994971`、`/status/2138286273140068466`、`/status/2138286324549652909`）。
- Bluesky：https://bsky.app/profile/uiloorg.bsky.social/post/3n5vg63jnex2f （279 字 + `test-results-en.png` 英文图 + Dev.to 链接 facet）。
- 微博（敏感平台无外链，带图版）：https://weibo.com/5826246093/RyoaHlRch （`test-results-zh.png`，1 图；文案见 `../04-flagship-zh.md` 微博段，含 AI 披露；0 链接）；4 图总结帖：https://weibo.com/5826246093/Ryue0FLyl （`experiment-setup-zh.png`、`failure-breakdown-zh.png`、`read-cost-zh.png`、`three-tier-model.png`）。头像已设为 `avatar-uilo.png`。
- 公众号：首篇纯文本版 https://mp.weixin.qq.com/s/Dc8-18-4R0-2csrgy_YbeA ；图文版 https://mp.weixin.qq.com/s/J4lsr_5X5e32sPUVsqsv5Q （2026-12-31 16:19，标题 `45 次 AGENTS.md 实测：4 张图看懂规则为什么失效`，正文 4 图：实验设置/失败项拆解/按需读取成本/三层模型，封面 `cover-wechat-zh.png`，无外链）。
- 小红书：首篇《AGENTS.md 怎么拆？实测》2 图（`cover-flagship-3x4-zh.png` + `test-results-zh.png`）；新发 4 图笔记《AGENTS.md 实测：4 张图看懂》（`experiment-setup-zh.png`、`failure-breakdown-zh.png`、`read-cost-zh.png`、`three-tier-model.png`，发布成功、无外链）。
- CSDN：已发布（审核中）：https://blog.csdn.net/uilo_org/article/details/173337149 （标题 `Claude Code 规则总丢？45 次实测 AGENTS.md：500 行不是元凶，把规则搬进 docs/ 才是`；标签 `AI编程`/`开源`/`人工智能`/`前端`；摘要 102 字；封面 `cover-flagship-zh.png`；正文 5 图已转存 CSDN 图床）；首次 GEO 检测评分 0（未收录/0 引用），待审核收录后复测。
- 掘金：登录需先完成字节滑块验证码（`#captcha_container` iframe，subtype=slide）才能获取短信；按规则不绕过验证码，未登录；中文长文已备好待用户完成滑块后发布。
- 知乎未注册；掘金滑块登录未完成；小红书/公众号图文补全待手机空闲后处理。
- 关键数据：500 行单文件 120/120；三层入口 120/120、首轮 prompt 6,245→1,462 tokens（-76.6%）；只拆文档无索引 69%（83/120）；详见 `../../experiments/rule-compliance/results/summary.md`。
