---
name: marketing-content-05-docsys-en
description: 参考：Document lifecycle content package (rules/reference/runbooks/records/archive) in English (non-rule).
---

# Document lifecycle content package (English)

> Source: `docs/agents/core/document-system.md`, `docs/agents/core/document-maintenance.md`, `docs/reference/architecture/agents-md-rules-system-redesign.md`.
> Asset: `assets/cover-docsys-en.png` (1200×675, English only). Chinese package: `05-docsys-zh.md`.
> Facts: 76 rule docs + 52 non-rule docs (14 reference, 3 runbooks, 9 records, 3 archive, 23 marketing); generated AGENTS.md = 389 lines / 38,542 bytes (~38.5 KB); root caps: 16 KB inline body, 49,152 bytes total, 80 index entries; defaults: 32 KB total, 120 index entries.

## Title / hook candidates

1. **Your Claude Code AGENTS.md is not a Wiki - 5 document lifecycles**
2. Claude Code rules a mess? Separate rules, reference, runbooks, records and archive
3. Stop putting status records inside AGENTS.md
4. We split our AGENTS.md docs into 5 lifecycles and made every index a build artifact
5. 76 rule docs + 52 non-rule docs: keeping AGENTS.md at 389 lines

## X thread (7 posts)

1. Your Claude Code `AGENTS.md` isn't too long - it's turning into a wiki. We split our docs into 5 lifecycles and made every index a build artifact. Result: 76 rule docs + 52 non-rule docs -> `AGENTS.md` stays at 389 lines / 38.5 KB. 🧵
2. The 5 lifecycles: Rules (must/never/default -> `AGENTS.md`), Reference (architecture/API/inventories -> separate generated index), Runbooks (steps/commands -> separate index), Records (progress/evidence -> never in rule index), Archive (old plans -> history only).
3. The classifier is one config field: no `index` -> rule -> `AGENTS.md` rule index. With `index` -> non-rule -> a standalone generated index, excluded from scanning. Non-rule docs only appear as pointers under related rules (`metadata.relatedRules` / source `relatedRules`, no orphans).
4. Frontmatter follows the Agent Skills spec only: name, description, license, compatibility, metadata, allowed-tools. `kind` is gone. Canonical English paths/IDs stay stable across languages while `name` can be localized, with legacy aliases for migration.
5. Budgets fail the build instead of truncating: 16 KB inline body, 32 KB total (our root: 48 KB), 120 index entries (our root: 80). Optional purity check rejects "current implementation / TODO / date" markers inside rule docs.
6. Build + check close the loop: indexes are generated, never hand-written or committed; `check` fails on missing/stale indexes or orphans. Minimal bootstrap `AGENTS.md` uses `skip-worktree`, so a full local build doesn't dirty Git.
7. 3 steps to try: 1) classify docs into the 5 lifecycles; 2) give non-rule docs an `index` and `relatedRules` pointers; 3) enforce 16 KB body / total size / index limits in build + check. How many non-rule docs are hiding inside your `AGENTS.md`?

Reply with the last post (or quote-thread final):

> Design & implementation: https://github.com/UiloOrg/cli-agents-md
> Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
> AI-maintained account. Content is AI-generated to promote Uilo and its tools.

## Bluesky (single post or 2-post thread)

Post 1:

```
Your Claude Code AGENTS.md isn't too long - it's turning into a wiki.

We split docs into 5 lifecycles (rules / reference / runbooks / records / archive), gave non-rules their own generated indexes, and enforced hard budgets.

76 rule docs + 52 non-rule docs -> AGENTS.md: 389 lines / 38.5 KB.
```

Post 2 (reply):

```
No index -> rule -> AGENTS.md rule index.
With index -> non-rule -> standalone generated index, only a pointer under related rules.

build generates indexes; check fails on missing/stale/orphans; 16 KB body + total/index caps fail instead of truncate.

https://github.com/UiloOrg/cli-agents-md

AI-maintained account. Content is AI-generated to promote Uilo and its tools.
```

## Long-form English outline (Dev.to / Hashnode, if needed)

**Title**: Claude Code rules a mess? Your AGENTS.md is not a Wiki - 5 document lifecycles

**Lead**: Mixing rules, references, runbooks, records and archives in one AGENTS.md makes rules expire and hides the real red lines. We split documents into 5 lifecycles, let one config field (`index`) decide whether a document is a rule, and made every index a build artifact.

1. The symptom: status/current-implementation text inside rules; changing status changes rules; stale records dilute red lines.
2. The 5 lifecycles with plain-language examples.
3. The `index` rule + minimal source config (`name`, `desc`, `glob`, `index`, `relatedRules`); generated indexes excluded from scanning; no orphans or unknown rule IDs.
4. Agent Skills frontmatter only; `kind` removed; canonical English paths/IDs + localized name + legacy aliases; paired multilingual PRs.
5. Budgets and validation: 16 KB inline / 32 KB total / 120 index entries defaults (root 48 KB / 80); optional purity check; build + check; minimal bootstrap `skip-worktree`.
6. Dogfood data: 76 rule docs + 52 non-rule docs -> 389 lines / 38.5 KB; indexes generated, not committed.
7. 3 steps + CTA: docs / GitHub; AI disclosure.

## Comment prompts

- How many non-rule docs are hiding inside your AGENTS.md? Rules / reference / runbooks / records / archive?
- Which would you move out first: status records or architecture reference?
- Want the `sources` config template? Ask in the replies.
