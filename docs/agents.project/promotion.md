---
name: promotion
description: '在做 CLI/Kit 文档站与 @uilo/cli-agents-md 的推广、内容制作、素材生成或对外发布时使用。'
---

# 推广

## 适用

制作、修改、发布 Uilo CLI / Kit 文档站与 `@uilo/cli-agents-md` 的推广内容时先读。

## 关键结论

推广是长期内容工作：选题基于同类热度分析，先痛点、方法、实测、模板，再引出工具；物料与规划唯一放在 `docs/marketing/`，发布纪律见下。

## 1. 位置与素材

- 规划、研究、渠道、文案、配图与脚本统一放在 `docs/marketing/`（`research.md`、`plan.md`、`channels.md`、`content/`、`assets/`）。
- 信息图、竖屏封面用 `node docs/marketing/assets/generate.mjs` 生成，不手改 PNG；竖屏视频由已有 demo 转制并在 `README.md` 记录命令。
- 已有官网素材（`packages/cli/docs/public/demos/` 横屏视频、poster、`og-image.png`）优先复用，不重复制作。
- 入库范围：`docs/marketing/` 的规划、文案、脚本与信息图 PNG；`assets/*.mp4` 不入库，按 `README.md` 的 ffmpeg 命令从已入库 demo 重建。
- 长期可复用的推广方法/平台经验沉淀为项目 skill（`.kilo/skills/`），先查找复用已有 skill，并在本规则引用执行；范例见 `.kilo/skills/promotion-copywriting/SKILL.md`。

## 2. 选题与文案

- 选题先看 `research.md` 的热度数据：优先痛点、方法、实测、模板、对比，不发纯工具公告。
- 内容吸引力优先：发布只是结果，先保证内容值得看（强钩子标题/前 3 秒、图片/截图/演示、可验证证据、可抄模板或明确收益）；纯文字无图、无证据、无钩子的内容不发布，宁可重做。
- 中文标题必须挂靠大词（Claude Code / Codex / Cursor / AI 编程），再带 AGENTS.md；一篇只讲一个点。
- 海外平台推广内容与账号资料使用英文（英文优先）。
- 对外简介、README、官网、GitHub 组织 Overview 只展示已发布产品与能力，不写入未发布产品、规划或未开源项目；文档站首页主推 AGENTS.md Builder 但不唯一，保留其他已发布工具/生态入口。
- 图文文章必须配图并选美观主题；演示视频必须用真实录屏片段（不得纯模拟/coding 画面代替），解说语音有情绪、音画时间线对齐，避免画面静止与语音空白，加入动效，按平台推荐尺寸（如抖音竖屏）。
- 文案按平台改写，禁止一稿原样群发；数据必须可核实，不编造、不夸大、不贬低竞品。
- 标题、封面与短视频脚本按 `.kilo/skills/promotion-copywriting/SKILL.md`：可用反差/悬念/损失等钩子结构，必须内容兑现，禁止虚假数据、绝对化用语与诱导互动。

## 3. 账号身份

- 所有渠道账号统一 Uilo 官方身份（覆盖全部 Uilo 产品，不只 CLI）：名称 `Uilo`，头像用 `docs/marketing/assets/avatar-uilo.png`，简介含产品范围与 `uiloorg.github.io`；海外平台账号资料用英文。
- 所有由我们维护的账号必须在资料中披露 AI 身份：中文简介含“本账号由 AI 维护，内容由 AI 生成，用于推广 Uilo 及旗下工具”；海外账号用英文 “AI-maintained account. Content is AI-generated to promote Uilo and its tools.”；已建账号逐一补齐。
- 新账号用专用手机当前手机号注册；发现绑定旧号的遗留账号则退出换新账号，绑定当前手机号的账号直接改官方资料。
- 实名信息、证件号、验证码按公共规则 `security/凭据与密钥` 与 `security/数据与隐私` 管理：只进本机 Keychain，不进仓库、文档、日志或对话；刷脸由本人操作。
- 公开文档不得出现推广手机号、账号 ID、绑定关系、登录状态、设备/代理环境与进度状态；这些只放在本机规则 `docs/agents.local/`（不入库），公开文档只引用路径。

## 4. 发布与合规（红线）

- 不刷量、不群发、不买评论；遵守各平台自荐与社区规则；先给价值后放链接。
- 对外内容禁止出现凭据、订阅 URL、token、手机号、内部路径或未发布素材。
- 链接只用文档站 / GitHub / npm 正式地址，发布前逐个验证可访问。
- 发布后 24 小时内回复评论，并把平台、链接、数据记入 `channels.md` 周报表。
- 发布前核对平台限制：话题数（抖音 ≤5，取 3–5 个强相关）、标题/简介字数、视频尺寸时长、封面；超限可能只弹 toast 且不跳转。
- 点击发布后必须回读页面/作品列表确认生效（toast 短暂，截图前可能消失）；失败按页面文本与录屏判断原因。
- 各平台优先 PC 网页端（可定时、可批量、省 token）；手机只用于注册与收验证码。

## 5. 验证

- 改动物料后运行 `node docs/marketing/assets/generate.mjs` 并核对图片尺寸。
- 规则改动运行 `node packages/cli/packages/agents-md/src/cli.mjs check --root .`。
- 链接可用性：`curl -s -o /dev/null -w "%{http_code}" <url>` 返回 200。
- 本机账号、专用手机与代理环境见本机规则 `docs/agents.local/promotion-env.md`（不入库）。

最后更新：2026-12-28
