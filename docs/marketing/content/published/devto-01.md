---
name: marketing-content-published-devto-01
description: 参考：devto-01（非规则）。
---

> We wrote 500 lines of AGENTS.md — and our coding agent started ignoring it. Not because the model got dumber, but because the entry file diluted the rules that matter.

Our `AGENTS.md` used to be 40 lines: build commands, test commands, commit conventions. Then came UI rules, release steps, security red lines, testing discipline, component conventions, and finally entire skill docs. At around 500 lines something broke: **the content was all there, but the agent stopped following it.**

The reason is simple. The entry document is loaded into context for every task. The longer it gets, the more diluted the attention becomes, and real red lines get buried in a wall of unrelated text. Move docs into `docs/` and you hit a second problem: the agent has no idea which documents exist, when to read them, or where the base directory is. Rules you moved out are rarely read again.

## Split the entry into three kinds of information

| Level           | Where it lives                                                  | When it enters context                                 | What belongs there                                                             |
| --------------- | --------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `inline`        | Written directly into `AGENTS.md` / `CLAUDE.md`                 | Loaded with the entry, highest priority                | Short always-on rules, red lines                                               |
| `always`        | Required-reading gate at the top + absolute paths               | Agent reads it before acting, as a tool result         | Workflow and rule-system docs that must be read before work, not kept resident |
| On-demand index | Grouped index `id — description` + one base directory per group | Agent reads only when the description matches the task | Many components, domain references, large docs                                 |

The entry body also gets a budget: 16,384 bytes by default (`rules.limit`, configurable), counting only the generated intro, the required-reading gate, and `inline` content — the index does not count. Blow the budget and the build fails before writing anything, instead of silently growing.

![Three-tier AGENTS.md model](https://dev-to-uploads.s3.us-east-2.amazonaws.com/uploads/articles/2qbvdgh3321y3jo75w3f.png)

![Before and after](https://dev-to-uploads.s3.us-east-2.amazonaws.com/uploads/articles/e65kf7927lyfscsxwqto.png)

## Configuration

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

## Install and run

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config

pnpm exec uilo-agents-md          # generate AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # read-only validation, CI-friendly
```

A few engineering details: document IDs only use wildcard path segments from `glob`; each group's base directory is written once; `build` is atomic and idempotent; `check` never modifies files; config errors, frontmatter problems, ID collisions, path traversal, unmatched sources and the body budget all fail before anything is written. `AGENTS.md` / `CLAUDE.md` are gitignored by default — commit the config and source docs, regenerate anywhere.

## What it does not do

- Not a rule distributor: writing `.cursor/rules`, `.claude/skills` or syncing multiple agent formats is the job of tools like rulesync and Ruler. This tool consolidates docs into a single source and generates a standard entry — you can chain the two together.
- Not vector search: the index is deterministic and static. No vector database, no chunk retrieval; every document is visible in the entry, reviewable, and travels through code review. Rules are small, precise and change with the code — this structure suits them; throw massive unstructured material at a retrieval tool.

`uilo-agents-md` is MIT licensed. Current version: `@uilo/cli-agents-md@1.0.1`. Our own multi-repo monorepo (hundreds of packages, dozens of rule docs) uses its `--workspace` mode to sync sub-repo indexes.

- Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
- Quick start: https://uiloorg.github.io/cli/zh-CN/guide/agents-md/
- GitHub: https://github.com/UiloOrg/cli-agents-md
- Demo video: https://uiloorg.github.io/cli/demos/uilo-agents-md-demo-en-US.mp4

Tell me how long your AGENTS.md is and what you keep inline — happy to compare notes in the comments.
