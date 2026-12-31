---
name: marketing-content-published-juejin-03
description: 参考：juejin-03（非规则）。
---

> 规则全塞进 AGENTS.md，Agent 记不住；拆进按需索引，Agent 还是读错文档？
> 大概率不是模型笨，是索引里的 `description` 写成了目录名。

这篇不讲大道理，直接给 5 个可以抄的 `description` 写法模板，以及一份真实的 `uilo-agents-md` 配置。

## 先对齐一件事：索引是路由，不是摘要

按需索引里，Agent 能看到的只有两样东西：`id` 和 `description`。它先扫描述，判断跟当前任务有没有关系，再决定要不要打开全文。

所以描述的任务不是「概括这篇文档写了什么」，而是回答一个问题：

**「什么情况下，应该来读我？」**

写成「组件规范」「发布说明」「配置指南」，Agent 只知道主题，不知道边界，结果要么不读，要么乱读。

## 5 个写法模板

### 01 触发场景前置

把「什么时候读」放在最前面，而不是标题复读。

- 差：`发布与更新`
- 好：`在改发布、补丁、回滚或更新清单时读；只改页面样式时不用读。`

### 02 写清对象和文件名

带上真实存在的文件名、命令或目录，让 Agent 能用当前任务里的关键词匹配上。

- 差：`配置体系`
- 好：`修改 uilo.config.* 的 rules 配置、ESLint / tsconfig / Vite 配置复用规则时读。`

### 03 明确「什么时候不读」

一条负向边界，比三条正向形容词更能减少误读。

- 差：`所有安全和权限相关内容`
- 好：`处理凭据存储、环境变量注入或读取账号密码时读；只改前端文案不用读。`

### 04 埋入搜索关键词

Agent 匹配往往依赖任务里的具体名词：文件名、命令、技术栈。把它们自然写进描述。

- 差：`骨架屏和加载态`
- 好：`新增页面骨架屏、改 build/check 生成 CLI 或测试覆盖时读。`

### 05 一句话只讲一个主题

20–40 字，单一主题。索引不是越长越保险，过长会稀释匹配信号，也占上下文。

- 差：`支付、订单、退款、风控、对账、报表、导出、通知全部相关的规则`
- 好：拆成两到三条，各自写清触发条件。

## 一组对照表

| 原 description | 问题                   | 改写                                                             |
| -------------- | ---------------------- | ---------------------------------------------------------------- |
| `规则体系`     | 只有主题，没有触发条件 | `启动任务前先读：规则分层、优先级与红线，任何改动前必读。`       |
| `测试框架`     | 太泛，无法判断是否命中 | `新增测试、选择 Vitest / Jest / Playwright 或配置测试环境时读。` |
| `发布与更新`   | 容易在普通构建时误触发 | `打补丁、发版、回滚或修改更新清单时读；日常本地构建不用读。`     |

## 真实配置长什么样

`uilo-agents-md` 里的 `sources` 不区分规则、Skill 还是普通文档，统一用 glob 扫描；`inline` 控制常驻，`always` 控制必读门禁，其余自动进入按需索引：

```ts
import { defineRulesConfig } from '@uilo/config/rules';

rules: defineRulesConfig({
  limit: 16 * 1024,
  always: ['core/rules'],
  sources: [
    { name: 'Project Notes', glob: 'AGENTS.project.md', inline: true },
    {
      name: 'Public Rules',
      desc: '按 description 判断与当前任务相关后再读对应 md 全文。',
      glob: 'docs/agents/**/*.md',
      exclude: ['**/README.md', '**/AGENTS.md'],
    },
    {
      name: 'Project Skills',
      desc: '按 description 判断相关后读取 <id>/SKILL.md 及其目录资源；不相关不读。',
      glob: 'skills/*/SKILL.md',
      exclude: ['skills/archive/**'],
    },
  ],
});
```

入口正文预算默认 16KB（`rules.limit`），超了 `build` 和 `check --only rules` 会直接报错；按需索引不计入正文预算，但它仍然会随入口进入上下文，所以条目数量和 `description` 长度依然要克制。

## 怎么验证 description 写得好不好

拿三个真实任务，只看索引，不看全文，试着选：

1. 「把 Button 的 hover 颜色改一下」——会命中组件规范吗？
2. 「给发布流程加一个回滚补丁检查」——会命中发布规则吗？
3. 「跑一下规则检查」——会命中规则体系吗？

如果人都要犹豫，Agent 大概率也会读错。把每条 description 改到「一眼能判断读不读」，比再加十条规则更有效。

## 最后

- 开源 MIT：https://github.com/UiloOrg/cli-agents-md
- 文档：https://uiloorg.github.io/cli/

你索引里最长的一条 `description` 有多少字？评论区报个数。
