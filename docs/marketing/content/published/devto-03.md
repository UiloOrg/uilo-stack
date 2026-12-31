---
name: marketing-content-published-devto-03
description: 参考：devto-03（非规则）。
---

Here's a story every team with an AGENTS.md knows too well.

You install Claude Code (or Codex, or Cursor). You add a rule. Something goes wrong, so you add another rule. Three months later your AGENTS.md is 500 lines long, and the agent still deletes the migration script.

**The model isn't dumb. Your entry file is too long.**

Think about it this way: you hand a new hire a 500-page employee handbook. They read page one, skim the table of contents, and get to work. Your agent does the same thing — the red line on line 487 never reaches the part of the context that matters.

![Three-tier AGENTS.md model](https://dev-to-uploads.s3.us-east-2.amazonaws.com/uploads/articles/2qbvdgh3321y3jo75w3f.png)

## What we changed

We stopped treating AGENTS.md as a document and started treating it as a **routing table** with three read levels:

1. **inline** — short, high-priority rules written directly into AGENTS.md / CLAUDE.md. Always present, never compressed away. This is for the 10–20 rules that must never be missed.
2. **always** — a short gate list with absolute paths. "Read this before touching release, migrations, or auth." The agent reads them as a tool result, before acting.
3. **on-demand index** — every other topic becomes one line: `id — description + base directory`. The agent scans descriptions, opens only what matches the current task.

The generated entry file has a hard budget: **16KB** (`rules.limit`). If it goes over, the build fails instead of silently truncating. A read-only `check` command makes it usable in CI.

![Before and after](https://dev-to-uploads.s3.us-east-2.amazonaws.com/uploads/articles/e65kf7927lyfscsxwqto.png)

## Minimal config

```bash
pnpm exec uilo-agents-md          # build AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # read-only validation for CI
```

## What it is not

- It is **not** a vector database. No embeddings, no similarity search. The index is a deterministic, reviewable file.
- It is **not** a replacement for rulesync or Ruler. Those fan rules out to each agent's native format; this tool fixes the _entry point_ and reads on demand. They compose fine.

## Try it

Open source, MIT: https://github.com/UiloOrg/cli-agents-md
Docs: https://uiloorg.github.io/cli/

How many lines is your AGENTS.md right now? Drop the number in the comments — I want to see who wins.
