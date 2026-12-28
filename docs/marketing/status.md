# 推广执行状态

> 记录进度，避免会话中断后遗忘。更新时间：2026-12-28。
> 敏感信息（实名、证件号、密码、订阅 URL）不写入本文件。

## 账号状态

| 平台                                      | 账号                                             | 身份资料                                                                      | 发布状态                           | 备注                                                                              |
| ----------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| GitHub                                    | UiloOrg（cli-agents-md / cli / kit）             | description / homepage / topics 已更新                                        | —                                  | 已用 `gh` 完成                                                                    |
| 抖音                                      | 抖音号 85070377660（绑定当前手机号 132******92） | 已改为 Uilo 官方：昵称 `Uilo`、头像 `avatar-uilo.png`、简介覆盖全部 Uilo 产品 | 1 条竖屏视频草稿（描述与话题已填） | 账号未实名；App 发布页“发作品”点击无响应，改用 PC 创作者中心 `creator.douyin.com` |
| 微信                                      | 专用机已登录（文件传输助手可用）                 | 未改                                                                          | 未发布                             | 公众号/视频号需另行注册/登录                                                      |
| 掘金 / 知乎 / V2EX / 小红书 / 微博 / B 站 | 未注册或未登录                                   | —                                                                             | 未发布                             | 用当前手机号 + 短信验证码注册，统一 Uilo 官方资料                                 |
| HN / Reddit / X / Dev.to / YouTube        | 未登录                                           | —                                                                             | 未发布                             | 需项目邮箱；用浏览器 + Clash 访问                                                 |

## 实名认证

- 抖音实名认证页已确认需要：真实姓名 + 居民身份证号 + 勾选协议，之后可能刷脸。
- 姓名与证件号已由用户存入本机 Keychain（服务 `uilo-identity`，账号 `realname`、`id-number`）；已校验可读取，未写入任何文件或日志。
- 当前进度：待填表（App 前台被切到系统设置，需重新进入实名页）；刷脸需用户本人操作。

## 已完成的准备工作

- 规划与研究：`research.md`、`plan.md`、`channels.md`。
- 首批文案：`content/01-launch-zh.md`、`content/01-launch-en.md`。
- 物料：`assets/three-tier-model.png`、`before-after.png`、`comparison.png`、`cover-vertical.png`、`avatar-uilo.png`、`uilo-agents-md-vertical-zh.mp4`（视频不入库）。
- 凭据登记表：`docs/agents.local/credentials-registry.md`（本机规则，不入库；只记 service/account/用途与取用命令，不记值）。
- 规则：`docs/agents.project/promotion.md`（项目）、`docs/agents.local/promotion-env.md`（本机，不入库）。
- 公共规则已补（`docs/agents` 子仓，未提交）：`security/凭据与密钥.md` 新增多字段/实名条目、记录与代理使用、禁止项与验证；`security/数据与隐私.md` 新增 PII 一节；项目定制 `docs/agents.custom/security/` 同步描述与 `uilo-identity` 示例。

## 目前进展（2026-12-28 下午）

- 抖音作品已发布（用户操作；首次失败原因：话题 6 个超过抖音上限 5 个，toast 报错未截到图）；当前几乎无流量，复盘与优化见 `playbook.md`。
- security 公共规则已公开并挂载：`agent-rules-security-zh` 设为 public（commit 6276d55），`agent-rules-zh` 挂载 security 主题（3e27be6），主仓子模块指针已更新（cdf6c91）。
- 抖音 PC 创作者中心（creator.douyin.com）：短信登录触发「身份验证」，用手机抖音扫一扫相册扫描二维码不通过（相册二维码不被接受），需要手机相机实时扫屏幕二维码才能登录；暂未完成。
- PC 浏览器助手：`docs/marketing/tools/pc.mjs`（独立 Chrome profile `~/.uilo/marketing-chrome`，headless）。

## 下一步待办

1. 抖音实名认证填表与刷脸（本人）→ PC 创作者中心发布草稿视频并设置定时。
2. B 站 / 小红书 / 知乎 / 掘金 / V2EX 注册或登录，统一官方资料。
3. 海外：准备项目邮箱，登录 HN / Reddit / X / Dev.to / YouTube。
4. 设置定时推广节奏（周二长文 / 周四视频 / 周六图文）。
5. 每次发布后记录链接与数据到 `channels.md` 周报表。
