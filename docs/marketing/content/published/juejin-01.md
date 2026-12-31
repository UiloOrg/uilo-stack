---
name: marketing-content-published-juejin-01
description: 参考：juejin-01（非规则）。
---

> 规则不是越全越好。入口越长，真正的红线越容易被稀释。

项目里的 `AGENTS.md` 一开始只有几十行：构建命令、测试命令、提交规范。后来加了 UI 约定、发布流程、安全红线、测试纪律、组件规范，再把 Skill 和领域说明也搬了进来。文件写到五百行的时候我发现一个问题：**内容都在，但 Agent 越来越不按它做事。**

原因不复杂：入口文档每次任务都会进上下文，越长越稀释注意力；真正重要的红线混在大量无关内容里。把规则移到 `docs/` 能缩短入口，但马上出现第二个问题——Agent 不知道有哪些文档、什么时候该读、基准目录在哪，被下沉的规则往往就再也读不到了。

## 把入口拆成三类信息，对应三层读取

| 层级     | 生成位置                                   | 何时进入上下文                               | 适合放什么                   |
| -------- | ------------------------------------------ | -------------------------------------------- | ---------------------------- |
| `inline` | 直接写入 `AGENTS.md` / `CLAUDE.md` 正文    | 随入口进入系统提示，优先级最高               | 必须始终生效的短规则、红线   |
| `always` | 顶部必读门禁 + 绝对路径                    | Agent 按门禁主动读取，作为工具结果进入上下文 | 操作前必读、但不必常驻的流程 |
| 按需索引 | 分组索引 `id — description` + 每组基准目录 | Agent 按 description 判断相关才读取          | 大量组件、领域规则、参考资料 |

另外给入口正文加了预算：默认 16384 字节（`rules.limit` 可调），只计算生成说明、必读门禁和 `inline` 正文，按需索引不计入。入口超预算直接在构建前报错，而不是默默变长。

## 配置示例

```ts
// uilo.config.ts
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

## 安装与使用

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config

pnpm exec uilo-agents-md          # 生成 AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # 只读校验，可放进 CI
```

几个工程细节：文档 ID 只取 `glob` 通配符路径段；每组基准目录只写一次；`build` 原子写入且幂等；`check` 不修改任何文件；配置、frontmatter、ID 冲突、路径越界、未匹配源和正文预算都会在写盘前失败。`AGENTS.md` / `CLAUDE.md` 默认 gitignore，提交配置和源文档，换机器重新生成即可。

## 它不做什么

- 不做“多工具同步/分发”：把规则写到 `.cursor/rules`、`.claude/skills` 这类事交给 rulesync、Ruler 等工具；它负责把文档收拢成统一源并生成标准入口，两者可以串起来用。
- 不做向量检索：这里是确定性的静态索引，没有向量库和分块召回；每条文档在入口里可见、可审阅、随代码评审。体量可控、要求精确的规则更适合这种结构，海量非结构化资料再交给检索工具补充。

`uilo-agents-md` 是 MIT 开源的，当前版本 `@uilo/cli-agents-md@1.0.1`，我们自己的多子仓项目（上百个子包、几十份规则文档）正在用它的 `--workspace` 同步子仓索引。

- 中文文档：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md
- 快速开始：https://uiloorg.github.io/cli/zh-CN/guide/agents-md/
- GitHub：https://github.com/UiloOrg/cli-agents-md
- 演示视频：https://uiloorg.github.io/cli/demos/uilo-agents-md-demo-zh-CN.mp4

欢迎带着你的 AGENTS.md 问题来提 issue 或讨论。
