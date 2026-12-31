---
name: reference-iphone-rush
description: 参考：移植 iphone-rush 的发布、测试、规则做法时核对来源与取舍（非规则）。
metadata:
  relatedRules: 'release/publish'
---

# iphone-rush 参考（架构规划）

> 用途：移植 iphone-rush 的发布、测试、规则做法时的来源与取舍记录。
> 性质：架构规划参考，不是规则文件，不参与 `docs/agents/README.md` 登记与 `test:rules` 校验。
> 说明：下文出现的 `docs/agents/...` 是 iphone-rush 项目原始路径，保留原貌，不对应本仓规则目录。
> 结论：借鉴工程机制，不照搬 Apple 业务规则与「无远端明文」口径。
> 最后更新：2026-11-05

来源项目：`/Users/chujunyang/Code/personal/iphone-rush`（应用名「Uilo IPhone助手」）。
另有 `/Users/chujunyang/Code/personal/UiloProjects` 作为 superproject + submodule 参考。

## 版本发布

| 参考项         | 来源                                                            | 做法                                                                                                                                                                                  | Uilo 采纳                             |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 发布一键化     | `scripts/release.mjs`                                           | version → build → publish → tag，支持 `--dry` / `--no-*`                                                                                                                              | `@uilo/cli publish` 对齐              |
| 草稿/发布两态  | `docs/agents/版本发布流程.md`                                   | 新建默认草稿，发布后才可见                                                                                                                                                            | 采纳                                  |
| 发布后锁定     | 同上                                                            | 发布后禁止改，先下架                                                                                                                                                                  | 采纳                                  |
| 同版本覆盖重发 | 同上                                                            | 下架 → 替换 → 重发；`tag -f`                                                                                                                                                          | 采纳                                  |
| 内容指纹       | `server/src/lib/releases.js`                                    | 版本相同但 asar sha 不同也算更新                                                                                                                                                      | 采纳                                  |
| 增量补丁       | `server/src/lib/releases.js`、`client/main/lib/update-patch.js` | 服务端按 `from → to` 生成 RPAT2（文件级对齐 + 文件内 CDC），客户端只合成；机制支持任意组合，当前流程用 `sameMinor()` 与 `version === fromVersion` 限制同 `major.minor`；需保留旧 asar | 主选（日常 asar）；blockmap 仅兜底    |
| 整包护栏       | `scripts/release.mjs`                                           | 未 `--full` 清理 dist 并中止含整包                                                                                                                                                    | 采纳，区分 Launcher 包与 resources 包 |
| 下载可靠性     | `docs/agents/更新下载与续传.md`                                 | 超时、暂停继续、Range、sha 校验、坏包重下                                                                                                                                             | 采纳                                  |
| 独立更新器     | `docs/agents/更新器与上报.md`                                   | `ELECTRON_RUN_AS_NODE` 跑自身 exe、探活等退出、复制重试、唤起                                                                                                                         | 采纳                                  |
| 待应用与自愈   | 同上                                                            | `.new` / `.pending`、启动兜底、最多 2 次                                                                                                                                              | 采纳                                  |
| 失败上报队列   | 同上                                                            | 先落盘、下次启动补发、只报错误                                                                                                                                                        | 采纳                                  |
| 部署顺序与兼容 | `docs/agents/远程部署.md`                                       | 服务端先行 + 五项兼容确认 + 部署记录                                                                                                                                                  | 采纳                                  |

## 测试

| 参考项          | 来源                        | 做法                                                    | Uilo 采纳                    |
| --------------- | --------------------------- | ------------------------------------------------------- | ---------------------------- |
| 环境隔离        | `docs/agents/测试环境.md`   | 临时 `DATA_DIR`/`LOG_DIR`、独立 userData、独立 CDP/端口 | 采纳                         |
| 幂等            | `docs/agents/测试纪律.md`   | 自建前置，连续两次通过                                  | 采纳                         |
| 串行            | 同上                        | 同一时刻一个套件                                        | 采纳                         |
| 保留现场        | 同上                        | 失败保留浏览器/日志/截图                                | 采纳                         |
| 截图            | `docs/agents/测试截图.md`   | 固定视口、入口→过程→结果、只高亮可见控件                | 采纳，视口按 Uilo 视觉规范   |
| 真机 CDP        | `docs/agents/测试环境.md`   | 复用实例、不 close、收尾离屏                            | 采纳                         |
| 旧版本兼容测试  | `docs/agents/测试纪律.md`   | 改模型/契约必补旧数据兼容                               | 采纳                         |
| 规则校验        | `scripts/rules-check.mjs`   | 文件头、登记、死链、旧式引用                            | 直接移植                     |
| worktree 初始化 | `scripts/worktree-init.mjs` | 依赖/浏览器/指纹缓存相对软链 + 标记哈希                 | 采纳，适配多仓               |
| 必测清单        | `AGENTS.md` 第六节          | 发布前逐项任务                                          | 先搭框架，场景按 Uilo 重定义 |

## 项目规则

| 参考项            | 来源                     | 做法                                                     | Uilo 采纳 |
| ----------------- | ------------------------ | -------------------------------------------------------- | --------- |
| AGENTS.md 结构    | `AGENTS.md`              | 差异清单、架构原则、改动面矩阵、红线、提交门禁、文档维护 | 采纳      |
| 专题文件头        | `docs/agents/*.md`       | 适用 / 必读级别 / 关键结论 / 验证 / 最后更新             | 采纳      |
| README 登记       | `docs/agents/README.md`  | 必读 / 参考 / 转发，未登记视为缺失                       | 采纳      |
| 改动面矩阵        | `AGENTS.md`              | 改哪里 → 先读哪篇 → 必须跑哪条                           | 采纳      |
| 红线表            | `AGENTS.md`              | 违反即未完成                                             | 采纳      |
| 提交门禁          | `AGENTS.md`              | 语法/构建/真机/截图/规则校验                             | 采纳      |
| superproject 规则 | `UiloProjects/AGENTS.md` | 父仓只做索引，子仓各自 AGENTS，冲突以子仓为准            | 采纳      |

## 不照搬

- 无远端、测试账号明文不脱敏：Uilo 测试数据不明文入库。
- Apple 业务规则（541 冷却、会话预热、结账登录判定）：与 Uilo 无关。
- 固定 `1200×734` 截图：按 Uilo 视觉规范重定。
- 用户体系/权限模型：只参考分层思路，不复制角色。
