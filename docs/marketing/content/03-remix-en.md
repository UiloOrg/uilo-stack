---
name: marketing-content-03-remix-en
description: 参考：v13 remix content pack (English)（非规则）。
---

# v13 remix content pack (English)

> Assets: `assets/cover-v13.png`, `assets/xiaohongshu-3layer.png`, `assets/three-tier-model.png`, `assets/before-after.png`, `assets/comparison.png`.
> Voice: casual, concrete, slightly irreverent. No fabricated stats, no absolute claims. Account bio discloses AI maintenance.

## 1. Dev.to article

**Title**: Your AGENTS.md is 500 lines. Your coding agent only reads the first 3.

**Tags**: `ai`, `opensource`, `claudecode`, `agentsmd`

**Excerpt**: A fun, practical 3-layer fix for the bloated AGENTS.md problem: inline red lines, always-read gates, and an on-demand index — with a hard 16KB budget.

**Body**:

````markdown
Here's a story every team with an AGENTS.md knows too well.

You install Claude Code (or Codex, or Cursor). You add a rule. Something goes wrong, so you add another rule. Three months later your AGENTS.md is 500 lines long, and the agent still deletes the migration script.

**The model isn't dumb. Your entry file is too long.**

Think about it this way: you hand a new hire a 500-page employee handbook. They read page one, skim the table of contents, and get to work. Your agent does the same thing — the red line on line 487 never reaches the part of the context that matters.

## What we changed

We stopped treating AGENTS.md as a document and started treating it as a **routing table** with three read levels:

1. **inline** — short, high-priority rules written directly into AGENTS.md / CLAUDE.md. Always present, never compressed away. This is for the 10-20 rules that must never be missed.
2. **always** — a short gate list with absolute paths. "Read this before touching release, migrations, or auth." The agent reads them as a tool result, before acting.
3. **on-demand index** — every other topic becomes one line: `id — description + base directory`. The agent scans descriptions, opens only what matches the current task.

The generated entry file has a hard budget: **16KB** (`rules.limit`). If it goes over, the build fails instead of silently truncating. A read-only `check` command makes it usable in CI.

## Minimal configuration

```ts
// uilo.config.ts (rules section)
rules: {
  limit: 16384,
}
```
````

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

```

**Cover image**: `cover-v13.png` (or crop to 3:4). Inline images: `three-tier-model.png`, `before-after.png`, `comparison.png`.

## 2. X / Twitter thread (7 posts)

1. Your AGENTS.md is 500 lines. Your coding agent reads the first 3. That's not a model problem — it's an entry-point problem.
2. Imagine handing a new hire a 500-page handbook. They read page 1 and skim the TOC. Same thing happens with your rules file. The red line on line 487 never lands.
3. The fix: stop writing a document, start writing a routing table. Three read levels: inline (always there), always (gates read before acting), on-demand index (description-matched).
4. inline = the 10–20 rules that must never be missed.
   always = "read this before touching migrations / releases / auth" with absolute paths.
   on-demand = every other topic as one line: id — description + base dir.
5. Add a hard 16KB budget for the entry file. If it grows past the limit, fail the build. No silent truncation. Run `check` in CI — it's read-only.
6. Not a vector DB. Not a rulesync/Ruler replacement. Deterministic static index, no extra service, composes with fan-out tools.
7. Open source, MIT. Docs: https://uiloorg.github.io/cli/ — how many lines is your AGENTS.md? Reply with the number.

## 3. Reddit (r/ClaudeAI or r/ChatGPTCoding — read subreddit rules first)

**Title**: We stopped bloating AGENTS.md: inline red lines, always-read gates, and an on-demand index (16KB budget)

**Body**: Start with the 500-page handbook analogy, then the concrete 3-layer setup + a copy-paste config. Mention open-source MIT and ask for feedback on the budget idea. Do not drop a bare link; include the method in the post.

## 4. Hacker News (Show HN, plain tone)

**Title**: Show HN: A 3-layer AGENTS.md builder with a 16KB entry budget

**First comment**: Explain the problem (entry files bloat, red lines get buried), the model (inline / always / on-demand index), what it is not (not a vector DB; complements rulesync/Ruler), limits, and the MIT repo link.
```
