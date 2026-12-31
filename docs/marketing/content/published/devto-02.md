---
name: marketing-content-published-devto-02
description: 参考：Components（非规则）。
---

> Maintaining `CLAUDE.md` and `AGENTS.md` separately? You will forget to sync one of them — and then your agent follows last month's rules.

If you use Claude Code and Codex (or Cursor, Kilo Code) side by side, you have probably hit this: a rule updated in `CLAUDE.md` never made it into `AGENTS.md`. The fix is not another document to maintain — it is writing rules once and generating both standard entry files.

## 3 steps (10 minutes)

**1) Install**

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config
```

**2) Add a config**

```ts
// uilo.config.ts
import { defineUiloConfig } from '@uilo/config/docs';

export default defineUiloConfig({
  rules: {
    always: ['core/规则体系'],
    outputs: ['AGENTS.md', 'CLAUDE.md'],
    sources: [
      { name: 'Project notes', glob: 'AGENTS.project.md', inline: true },
      {
        name: 'Team rules',
        desc: 'Check relevance from the description first, then read the matching doc.',
        glob: 'docs/rules/**/*.md',
        exclude: ['**/README.md', '**/AGENTS.md'],
      },
    ],
  },
});
```

**3) Build and validate**

```bash
pnpm exec uilo-agents-md          # generate AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # read-only; CI-friendly
```

![One AGENTS.md entry shared across Claude Code and Codex](https://dev-to-uploads.s3.us-east-2.amazonaws.com/uploads/articles/2qbvdgh3321y3jo75w3f.png)

## A directory layout that stays small

```text
repo/
├─ AGENTS.project.md        # inline: project notes, always-on short rules
├─ uilo.config.ts
└─ docs/rules/
   ├─ core/rules-system.md   # always: required-reading gate (absolute paths)
   ├─ frontend/components.md # on-demand index entry
   └─ release/process.md
```

Each rule doc carries frontmatter:

```md
---
name: Components
description: 'Use when adding/modifying components, adjusting styles or reviewing implementation structure.'
---

# Components

...
```

The generated `AGENTS.md` starts with the required-reading gate, then the `inline` body, then an on-demand index formatted as `id — description`. The agent scans descriptions and opens only the relevant docs.

## Keep the entry under 16KB

The entry body has a default budget of 16,384 bytes (`rules.limit`), counting only the generated intro, the required-reading gate and `inline` content — the index does not count. Over budget, the build fails instead of quietly growing a wall of rules.

```bash
# read-only check for CI
pnpm exec uilo-agents-md check
```

## Three common mistakes

- Letting the entry grow: keep only "must know every time" content `inline`; move the rest into the on-demand index.
- Docs sink into `docs/` and get lost: always give a `desc` and a clear base directory.
- Two agents drifting apart: stop hand-editing `AGENTS.md` / `CLAUDE.md` (both gitignored by default); edit rule sources and regenerate.

## What it does not do

It does not distribute rules into native formats like `.cursor/rules` or `.claude/skills` — pair it with rulesync or Ruler if you need that. And it is not vector search: the index is deterministic and reviewable in code review.

`uilo-agents-md` is MIT licensed (`@uilo/cli-agents-md`). Docs and a 2-minute demo:

- Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
- Quick start: https://uiloorg.github.io/cli/zh-CN/guide/agents-md/
- GitHub: https://github.com/UiloOrg/cli-agents-md

How many rule files are you maintaining today? Let me know in the comments.
