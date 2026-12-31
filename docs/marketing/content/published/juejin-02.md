---
name: marketing-content-published-juejin-02
description: 参考：组件规范（非规则）。
---

> 一份规则，两个 Agent 各读各的版本——改一处忘一处，最后谁都不按你说的做。

如果你同时用 Claude Code 和 Codex（或者 Cursor、Kilo Code），大概率遇到过这种场面：`CLAUDE.md` 里写过的约束，`AGENTS.md` 里忘了同步；调了一次规则，另一个 Agent 还在按上个月的版本干活。

解法不是再多维护一份文档，而是让规则只写一份，工具生成两份标准入口：`AGENTS.md` 和 `CLAUDE.md`。

## 3 步接入（10 分钟）

**1）装依赖**

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config
```

**2）写配置**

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
        name: '团队规则',
        desc: '操作前先按 description 判断相关性，命中后再读对应文档。',
        glob: 'docs/rules/**/*.md',
        exclude: ['**/README.md', '**/AGENTS.md'],
      },
    ],
  },
});
```

**3）生成 + 校验**

```bash
pnpm exec uilo-agents-md          # 生成 AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # 只读校验，放 CI
```

## 目录怎么摆最省心

```text
repo/
├─ AGENTS.project.md        # inline 项目说明、必须常驻的短约束
├─ uilo.config.ts
└─ docs/rules/
   ├─ core/规则体系.md       # always 必读门禁（按绝对路径读）
   ├─ frontend/组件规范.md    # 按需索引条目
   └─ release/发布流程.md
```

每个规则文档带 frontmatter：

```md
---
name: 组件规范
description: '在新增/修改组件、调整样式或评审实现结构时使用。'
---

# 组件规范

...
```

生成的 `AGENTS.md` 顶部是必读门禁，下面是 `inline` 正文，再下面是按 `id — description` 排列的按需索引——Agent 先看描述，相关才去读正文。

## 把入口控制在 16KB

入口正文默认预算 16384 字节（`rules.limit` 可调），只算生成说明、必读门禁和 `inline` 内容，按需索引不计入。超预算构建直接失败，而不是默默写出一份越来越长的规则墙。

```bash
# CI 里跑只读校验，规则坏了直接红
pnpm exec uilo-agents-md check
```

## 三个常见坑

- 入口越写越长：把“每次都要知道”的写 `inline`，其余全部下沉到按需索引。
- 文档下沉后找不到：别漏写 `desc`，并且确保基准目录明确。
- 两个 Agent 规则不一致：只改 `uilo.config.ts` 与规则源，不再直接手改 `AGENTS.md` / `CLAUDE.md`（这两份默认 gitignore，换机器重新生成）。

## 它不做什么

不做各工具私有格式的分发（`.cursor/rules`、`.claude/skills` 交给 rulesync、Ruler 等；可以串起来用），也不做向量检索——索引是确定性的、可评审的，随代码一起走 review。

`uilo-agents-md` 是 MIT 开源（`@uilo/cli-agents-md`），完整文档与 2 分钟演示：

- 文档：https://uiloorg.github.io/cli/zh-CN/cli/cli-agents-md
- 快速开始：https://uiloorg.github.io/cli/zh-CN/guide/agents-md/
- GitHub：https://github.com/UiloOrg/cli-agents-md

你现在维护了几份规则文件？评论区聊聊。
