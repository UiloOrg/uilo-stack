---
name: marketing-content-01-launch-zh
description: 参考：首批中文内容（Launch）（非规则）。
---

# 首批中文内容（Launch）

> 使用方式：按平台选用对应部分，不要原样群发；发布前核对链接与最新版本号。

## 1. 长文（掘金 / 知乎 / 公众号，约 1500 字）

**标题候选**

1. AGENTS.md 越来越长后，Agent 反而更不听话：我把它拆成了三层
2. Claude Code 和 Codex 共用一份规则：把所有规则收进 16KB 入口
3. 不建向量库的规则索引：让 Agent 在需要时再读 AGENTS.md 背后的文档

**正文**

规则会随着项目一起长。

一开始 `AGENTS.md` 只有三十行：构建命令、测试命令、提交规范。后来加了 UI 约定、发布流程、安全红线、测试纪律、组件规范，再后来把 Skill 和领域说明也搬了进来。文件到五百行的时候，我发现一个问题：**内容都在，但 Agent 越来越不按它做事。**

原因不复杂：入口文档每次任务都会进上下文，越长越稀释注意力；真正重要的红线混在大量无关内容里。把规则移到 `docs/` 能缩短入口，但紧接着出现第二个问题——Agent 不知道有哪些文档、什么时候该读、基准目录在哪，被下沉的规则往往就再也读不到了。

我的做法是把入口拆成三类信息，对应三种读取层级：

| 层级     | 生成位置                                   | 何时进入上下文                               | 适合放什么                             |
| -------- | ------------------------------------------ | -------------------------------------------- | -------------------------------------- |
| `inline` | 直接写入 `AGENTS.md` / `CLAUDE.md` 正文    | 随入口进入系统提示，优先级最高               | 必须始终生效的短规则、项目说明、红线   |
| `always` | 顶部必读门禁 + 绝对路径                    | Agent 按门禁主动读取，作为工具结果进入上下文 | 操作前必读、但不必常驻的规则体系与流程 |
| 按需索引 | 分组索引 `id — description` + 每组基准目录 | Agent 根据 description 判断相关才读取        | 大量组件、领域规则、参考资料           |

另外给入口正文加了预算：默认 16384 字节（`rules.limit` 可调），只计算生成说明、必读门禁和 `inline` 正文，按需索引不计入。文件超过预算直接在构建前报错，而不是默默变长。

**配置长这样**（`uilo.config.ts`）：

```ts
import { defineUiloConfig } from '@uilo/config/docs';

export default defineUiloConfig({
  rules: {
    always: ['core/规则体系'],
    outputs: ['AGENTS.md', 'CLAUDE.md'],
    sources: [
      { name: '项目说明', glob: 'AGENTS.project.md', inline: true },
      {
        name: '公共规则',
        desc: '先按 description 判断相关性，命中后再读取基准目录下对应文档。',
        glob: 'docs/agents/**/*.md',
        exclude: ['**/README.md', '**/AGENTS.md'],
      },
    ],
  },
});
```

安装与使用：

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config

pnpm exec uilo-agents-md          # 生成 AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # 只读校验，可放进 CI
```

几个工程细节：文档 ID 只取 `glob` 通配符路径段；每组基准目录只写一次；`build` 原子写入且幂等；`check` 不修改任何文件；配置、frontmatter、ID 冲突、路径越界、未匹配源和正文预算都会在写盘前失败。`AGENTS.md` / `CLAUDE.md` 默认 gitignore，提交配置和源文档，换机器重新生成即可。

**它不做什么**

- 不做“多工具同步/分发”：把规则写到 `.cursor/rules`、`.claude/skills` 这类事交给 rulesync、Ruler 等工具；它负责把文档收拢成统一源并生成标准入口，两者可以串起来用。
- 不做向量检索：这里是确定性的静态索引，没有向量库和分块召回；每条文档在入口里可见、可审阅、随代码评审。体量可控、要求精确的规则更适合这种结构；海量非结构化资料再交给检索工具补充。

`uilo-agents-md` 是 MIT 开源的，当前版本 `@uilo/cli-agents-md@1.0.1`，我们自己的多子仓项目（上百个子包、几十份规则文档）正在用它的 `--workspace` 同步子仓索引。

- 中文文档：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md
- 快速开始：https://uiloorg.github.io/cli/zh-CN/guide/agents-md/
- 已有项目接入：https://uiloorg.github.io/cli/zh-CN/guide/agents-md/existing-project
- GitHub：https://github.com/UiloOrg/cli-agents-md
- 演示视频（约 2 分钟）：https://uiloorg.github.io/cli/demos/uilo-agents-md-demo-zh-CN.mp4

欢迎带着你的 AGENTS.md 问题来提 issue 或讨论。

## 2. V2EX（分享创造）

**标题**：做了个 AGENTS.md 构建器：把越来越长的规则拆成常驻 / 必读 / 按需索引三层

**正文**：

项目里 `AGENTS.md` 从几十行长到几百行之后，Agent 反而越来越不按规则来：每次任务都要先读一堆不相关的内容，真正重要的红线被稀释。把它们移到 `docs/` 又会出现“Agent 不知道有哪些文档”的断层。

所以写了一个小工具 `uilo-agents-md`（MIT 开源）：

- 三类信息三层读：`inline` 直接写进入口正文、`always` 生成顶部必读门禁、其余进入带 description 的按需索引
- 入口默认 16KB 预算，超了直接报错
- 零配置有默认文档源，也能按 `uilo.config.ts` 自定义
- `build` 幂等、原子写入；`check` 只读，可接到 CI
- 只生成标准 `AGENTS.md` / `CLAUDE.md`，不碰各工具私有格式（分发交给 rulesync / Ruler 之类即可）

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config
pnpm exec uilo-agents-md
pnpm exec uilo-agents-md check
```

文档和 2 分钟演示：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md

想听听大家的意见：你们的 AGENTS.md 现在多长？有没有遇到“下沉之后找不到”的情况？

## 3. 小红书（图文笔记）

**标题**：AGENTS.md 越写越长？试试三层读取法

**正文**：

用 Claude Code / Codex / Cursor 的应该都有体会：AGENTS.md 越写越长，Agent 反而越来越不听话 😵

我的做法：把入口拆成三层

1️⃣ inline：必须常驻的短规则、红线
2️⃣ always：必读门禁 + 文件路径（操作前读）
3️⃣ 按需索引：id + description + 基准目录，相关才读

再给入口一个 16KB 预算，超了构建前就报错。
配套开源工具 `uilo-agents-md`（MIT），零配置可用，也能接 CI 校验。

文档在主页/评论区自取～ 你的 AGENTS.md 现在多少行？

标签：#AI编程 #ClaudeCode #Codex #Cursor #开源工具 #开发效率 #AGENTSMD

## 4. 视频平台（B 站 / 抖音 / 快手 / 视频号）

- **B 站标题**：AGENTS.md 越来越长的解法：三层读取模型（开源工具演示）
- **B 站简介**：做一个 2 分钟演示：真实编码代理会话里，常驻约束、必读门禁、按需索引分别怎么工作。工具：`@uilo/cli-agents-md`（MIT 开源）。文档：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md
- **抖音 / 快手 / 视频号文案**：你的 AGENTS.md 多长了？规则越写越多，Agent 反而更不听话。试试“常驻+必读+按需索引”三层读取，入口 16KB 硬预算。#AI编程 #ClaudeCode #Codex #Cursor #开源
- **话题**：`#AI编程` `#ClaudeCode` `#Codex` `#Cursor` `#AGENTSMD` `#开源工具`

## 5. 微博 / 即刻（短动态）

> AGENTS.md 的“膨胀问题”：入口越写越长，Agent 反而不听。我们开源了 uilo-agents-md（MIT）：inline / always / 按需索引三层读取 + 16KB 预算 + 只读校验（可进 CI）。2 分钟演示与文档：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md
