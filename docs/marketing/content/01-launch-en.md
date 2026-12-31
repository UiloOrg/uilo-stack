---
name: marketing-content-01-launch-en
description: 参考：首批英文内容（Launch）（非规则）。
---

# 首批英文内容（Launch）

> Use per platform; do not copy-paste the same text everywhere. Verify links and version before posting.

## 1. Hacker News (link post, opinion framing)

- **Title**: `Keeping AGENTS.md under budget: inline rules, a must-read gate, and an on-demand index`
- **URL**: `https://uiloorg.github.io/cli/cli/cli-agents-md`
- **First comment (author, in thread)**:

  Author here. I built this after our own AGENTS.md grew from ~40 lines to several hundred. Everything was still in there, but the agent kept ignoring it: the entry was long enough that the important red lines were diluted, and moving docs into `docs/` created a new gap — the agent no longer knew what existed or where to read it.

  The model is three read levels:
  - `inline`: always-on, short rules written into AGENTS.md / CLAUDE.md
  - `always`: a required-reading gate with absolute paths (agent reads before acting)
  - on-demand index: `id — description` + one base dir per group; the agent reads only when the description matches

  The entry body has a 16KB budget (`rules.limit`, excludes the index) and build fails before writing if exceeded. `build` is atomic/idempotent; `check` is read-only for CI.

  Scope notes: it does not distribute rules into `.cursor/rules` or `.claude/skills` (rulesync / Ruler cover that; combine them), and it is not vector search — the index is deterministic and reviewable in code review. MIT licensed, v1.0.1. Docs and a 2-minute demo are on the linked page. Feedback welcome.

## 2. X / Twitter thread (8 posts)

1. Your AGENTS.md started at 40 lines. Now it's 400 and the agent ignores it. We hit the same wall and open-sourced our fix: a three-tier read model that keeps the entry under a 16KB budget. 🧵
2. The problem isn't that rules are missing. It's that every task starts by loading rules for unrelated work — and the red lines get diluted. Moving docs to `docs/` helps until the agent can't find them anymore.
3. Tier 1 — `inline`. Short, must-always-apply constraints written directly into AGENTS.md / CLAUDE.md. Highest priority, survives normal context compression.
4. Tier 2 — `always`. A required-reading gate at the top with absolute paths. The agent reads these when it needs to act, as tool results rather than permanent context.
5. Tier 3 — on-demand index. Each group has one base directory; entries are `id — description`. The agent reads a file only when the description matches the task.
6. The entry body has a hard 16KB budget (`rules.limit`, default 16384). Build fails before writing if exceeded. `build` is atomic and idempotent; `check` is read-only for CI.
7. Not a distributor: it doesn't write `.cursor/rules` or `.claude/skills` — pair it with rulesync / Ruler. Not vector search either: a deterministic, reviewable index, no services.
8. `uilo-agents-md` is MIT licensed (v1.0.1). Docs + 2-min demo: https://uiloorg.github.io/cli/cli/cli-agents-md
   GitHub: https://github.com/UiloOrg/cli-agents-md

## 3. Reddit (r/ClaudeAI — text post)

- **Title**: A three-tier read model for AGENTS.md when it gets too long (open-source tool)
- **Body**:

  Our AGENTS.md went from ~40 to several hundred lines. Everything was still documented, but the agent ignored more of it every week: too much unrelated text at the start of each task, and red lines buried in the middle.

  Moving docs into `docs/` shortened the entry but broke discovery — the agent didn't know what existed or where the base directory was. So I split the entry into three read levels:

  - `inline`: short always-on rules in AGENTS.md / CLAUDE.md
  - `always`: a must-read gate with absolute paths
  - on-demand index: `id — description` + a base dir per group, read only when relevant

  Entry body budget is 16KB by default (`rules.limit`), excludes the index. Build fails before writing when over budget; `check` is read-only for CI. `build` is atomic and idempotent.

  Not a replacement for rulesync / Ruler (they distribute to native formats) and not a vector DB (the index is deterministic and reviewable in PRs).

  Open source, MIT, v1.0.1: https://github.com/UiloOrg/cli-agents-md — docs + demo: https://uiloorg.github.io/cli/cli/cli-agents-md

  Curious: how long is your AGENTS.md, and what do you keep in the entry vs. move out?

## 4. Dev.to / Medium (long-form)

- **Title**: Your AGENTS.md is getting too long: a three-tier read model
- **Tags**: ai, claudecode, productivity, opensource
- **Summary**: Why growing AGENTS.md files hurt coding agents, and how inline / required-reading / on-demand index levels keep the entry under a 16KB budget with a deterministic, reviewable index.
- **Use**: the English long-form version of the Chinese article in `01-launch-zh.md` (same structure: symptom → three tiers table → config snippet → build/check → what it does not do → links).

## 5. YouTube

- **Title**: Keep AGENTS.md under 16KB — a three-tier read model for coding agents
- **Description**:

  A 2-minute walkthrough of `@uilo/cli-agents-md` (MIT): inline rules, a required-reading gate, and an on-demand index with a hard 16KB budget for the entry document, shown in a real coding-agent session.

  Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
  GitHub: https://github.com/UiloOrg/cli-agents-md
  Video source: https://uiloorg.github.io/cli/demos/uilo-agents-md-demo-en-US.mp4

## 6. GitHub Release / README blurb

- **Tagline**: Keep AGENTS.md under budget: inline red lines, a must-read gate, and a deterministic on-demand index.
- **Topics**: `agents-md`, `ai-agents`, `coding-agents`, `claude-code`, `codex`, `cursor`, `context-engineering`, `rules`, `documentation`, `cli`
- **Homepage**: https://uiloorg.github.io/cli/cli/cli-agents-md
