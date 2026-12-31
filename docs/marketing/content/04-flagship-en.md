---
name: marketing-content-04-flagship-en
description: 参考：Flagship English content (AGENTS.md layout benchmark)（非规则）。
---

# Flagship English content (AGENTS.md layout benchmark)

> Source data: `docs/marketing/experiments/rule-compliance/` (`README.md`, `results/summary.md`, `results/raw.json`).
> Assets: `assets/test-results-en.png` (1200×1280), `assets/cover-flagship-en.png` (1200×504, Dev.to cover).
> Chinese version: `04-flagship-zh.md`. Do not change the numbers or generalize beyond the stated scope.

## Title candidates

1. **AGENTS.md for Claude Code and Codex: I ran 45 tests — a 500-line file passed, docs without an index failed**（主推，Dev.to/Hashnode/Substack）
2. A 500-line AGENTS.md wasn't the problem: 45 tests on three rule layouts
3. I moved rules from AGENTS.md into docs/ and compliance dropped to 69%
4. 500-line AGENTS.md vs a 16KB three-tier entry: 45 runs, 3 tasks, real numbers
5. Why your coding agent "ignores" rules that are already in the repo

## Long-form article (Dev.to / Hashnode / Substack)

> **Summary**: Same 17 rule docs, 3 tasks, 45 runs. The 500-line single file passed 120/120 checks. Moving rules into `docs/` without an index or gate dropped to 69%. The three-tier entry passed 120/120 while cutting the first prompt by 77% — but it is not free. Here is the data and the config.

You have heard it before: "Once AGENTS.md passes 500 lines, the model stops listening."

We believed it too — until we turned it into a repeatable test.

**The 500-line file passed every check. What broke was moving rules into `docs/` without an index or a required-reading gate.**

Here is the experiment, the numbers, and the configuration we ended up with.

## The setup

Only one variable changes: how the rules are laid out.

![Experiment setup: 45 runs, 17 rule docs, 3 tasks, 3 layouts](../assets/experiment-setup-en.png)

- **One rule corpus**: 17 docs, 469 lines, about 24KB — API error envelopes, Vue component conventions, i18n keys, test conventions, CLI output rules, release process, etc.
- **Three runnable task fixtures**:
  1. API: add `paginateSafe` returning a uniform error envelope, add tests, export it;
  2. UI: add a `loading` state to a Vue `UButton` (CSS tokens only, i18n, `aria-busy`, attribute passthrough);
  3. CLI: add `--strict` to `check`; under `--json` stdout must be valid JSON only; update docs and tests.
- **Three layouts**:
  - **`single`**: all inline intro + 17 docs concatenated into a **511-line / 23,724-byte** `AGENTS.md`;
  - **`three-tier`**: `uilo-agents-md` generates a **3,800-byte** entry — inline `AGENTS.project.md`, one short required-reading gate (`process/change-gate`), and an on-demand index with descriptions. The index is excluded from the entry budget;
  - **`docs-only`**: keep only the 1,200-byte inline intro. Docs still live under `docs/agents/`, but there is **no gate and no index** — the "just shorten AGENTS.md" approach many teams try.
- **Model**: `deepseek-ai/DeepSeek-V4.1-Flash` via SiliconFlow (`enable_thinking: false`, `temperature: 0.7`, `max_tokens: 4096`). Each layout × task ran **5 times**, **45 runs total**. The model receives the entry plus the task, and can call `READ <path>` to load more rule docs (up to 7 rounds).
- **Grading**: 24 deterministic checks across the 3 tasks — 120 check instances per layout. API/UI checks are static; CLI checks **execute** the generated CLI in an isolated directory for `--json` and `--strict` scenarios and assert exit codes and `JSON.parse`-able stdout.

This is not a Claude Code runtime benchmark. Model calls, the read interface and the grader are held constant; only the rule layout changes.

## Results (45 runs)

![Benchmark results](../assets/test-results-en.png)

| Layout                           | Rule pass rate     | First prompt                | Cumulative prompt | Avg rounds | Rule docs read     |
| -------------------------------- | ------------------ | --------------------------- | ----------------- | ---------- | ------------------ |
| 500-line single file (23.7KB)    | **100%** (120/120) | **6,245** tokens            | 7,930 tokens      | 1.27       | 0.3                |
| Three-tier entry (3.8KB)         | **100%** (120/120) | **1,462** tokens (**-77%**) | 9,699 tokens      | 4.07       | 4.8 docs / 6,989 B |
| Docs moved out, no index (1.2KB) | **69%** (83/120)   | 765 tokens                  | 1,384 tokens      | 1.67       | 1.5 docs           |

### Finding 1: 500 lines wasn't the failure — invisibility was

The `single` layout passed **120/120** checks across 15 runs. With the full rules in context, the model still followed error codes, test placement and i18n conventions buried deep in the file.

The `docs-only` layout dropped to **69%**, and the misses were all **team-specific conventions**:

- Error codes: `E_INVALID_PAGE` / `E_INVALID_SIZE` — **0/5** (models invented names like `INVALID_PAGE`);
- New test file under `tests/` using `node:test` — **0/5** (they appended cases to the existing test file instead);
- i18n key `button.loading` — **0/5**; both locale files synced — 60%;
- Existing test files left untouched — **0/5**.

![What the docs-only layout missed: error codes, new test files, i18n key and untouched old tests — 0/5; locales synced 3/5](../assets/failure-breakdown-en.png)

The `docs-only` runs still updated CHANGELOG, README and CLI docs when the task prompt asked for them. **The model does not ignore rules; it does not know they exist.** That is the exact gap created when docs move out of the entry without a gate or index.

### Finding 2: three-tier cuts the always-on entry by 77%, but on-demand reads are not free

`three-tier` reduced the first prompt from **6,245** to **1,462 tokens (-76.6%)** and the entry from **23,724** to **3,800 bytes (-84%)**. The cost:

- **4.07 rounds** on average (vs 1.27);
- **4.8 rule docs / 6,989 bytes** read per run;
- cumulative prompt **9,699** tokens vs 7,930 (+22%); prompt + completion 11,359 vs 8,989.

Why so many reads? Index descriptions like "use when writing or modifying code" (`core/code-style`, `core/workflow`, `docs/writing`) look relevant to everything. **An on-demand index saves always-on context; it does not automatically save total tokens. Broad descriptions cause over-reading.**

![On-demand read cost: first prompt -77%, but 4.07 rounds and +22% cumulative prompt](../assets/read-cost-en.png)

### Finding 3: the 16KB budget is about growth, not making the model "dumber"

With only 17 docs, the single file is already **23,724 bytes — 45% over the 16KB budget**. It grows with every new rule, and so does every request. The three-tier entry stays at 3,800 bytes while the index is excluded from the budget; `check` fails the build when the entry exceeds the limit instead of quietly bloating.

## Making three-tier reliable

![The three-tier AGENTS.md model: inline rules, must-read gates, on-demand index](../assets/three-tier-model-en.png)

The experiment also shows two failure modes to design around:

1. **Keep red lines inline.** Rules like "never bump `version`", "no new dependencies", "no secrets" are short and must never be missed — leave them in the always-on entry.
2. **Keep the gate short — one or two docs.** Put only pre-action workflow in `always`; otherwise the gate becomes the new 500-line file.
3. **Write task-triggered index descriptions.** Change "use when writing code" to "use when changing API error envelopes, error codes or validation failures". The model routes by description; precise descriptions mean fewer, better reads.
4. **Run `check` in CI.** `uilo-agents-md check` is read-only and fails on over-budget entries.

Minimal config to copy:

```ts
// uilo.config.ts
import { defineUiloConfig } from '@uilo/config/docs';

export default defineUiloConfig({
  rules: {
    always: ['process/change-gate'],
    outputs: ['AGENTS.md', 'CLAUDE.md'],
    sources: [
      { name: '项目说明', glob: 'AGENTS.project.md', inline: true },
      {
        name: '规则',
        desc: 'Read the matching docs only when their description matches the task.',
        glob: 'docs/agents/**/*.md',
      },
    ],
  },
});
```

```bash
pnpm add -D @uilo/cli-agents-md @uilo/config
pnpm exec uilo-agents-md          # build AGENTS.md / CLAUDE.md
pnpm exec uilo-agents-md check    # read-only validation for CI
```

## Limitations

- The corpus is 17 docs / ~24KB and tasks are small fixtures; larger repos need longer-context validation.
- One model, thinking disabled, 5 runs per cell; absolute numbers will move with model and settings, though the "invisible rules are not learned" mechanism does not depend on a specific model.
- API/UI checks are static heuristics, not runtime Vue execution; CLI checks are behavioral.
- Treat the numbers as directional, not a precision benchmark.

## Takeaways

- Do not delete rules just because the file hit 500 lines; first check whether the model can actually see them.
- When rules move into `docs/`, ship a gate and an index with them — otherwise the docs are invisible.
- The three-tier model cuts the first prompt from 6,245 to 1,462 tokens, but the agent must actually read the gate, and descriptions must be narrow.
- A hard 16KB entry budget plus read-only `check` keeps the rule set from rotting.

`@uilo/cli-agents-md` is MIT open source and implements this three-tier entry with a budget check:

- Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
- Quick start: https://uiloorg.github.io/cli/guide/agents-md/
- GitHub: https://github.com/UiloOrg/cli-agents-md

How many lines is your AGENTS.md, and is it a single file or split into docs? Tell me in the comments — I will pick the most common setups for the next round of tests.

---

_AI-maintained account. Content is AI-generated to promote Uilo and its tools._

## Tags / metadata

- Dev.to tags: `ai`, `claudecode`, `productivity`, `opensource`
- Canonical links in body: docs / GitHub only
- Cover: `assets/cover-flagship-en.png` (1200×504)
- Inline image: `assets/test-results-en.png`

## X thread (8 posts)

1. We ran 45 tests on AGENTS.md layouts: a 500-line single file passed 120/120 checks. Moving rules into docs/ without an index or gate dropped to 69%. The model didn't get dumber — the rules became invisible. 🧵
2. Setup: same 17 rule docs (~24KB), 3 tasks (API error envelope, Vue loading button, CLI --strict), model DeepSeek-V4.1-Flash. Only the layout changes: single 500-line file vs 16KB three-tier entry vs inline-only with docs in docs/ (no index). 5 runs each.
3. Single file: 100% (120/120). 6,245 prompt tokens on the first call. 23,724 bytes — already 45% over a 16KB entry budget. Strong models still read buried rules when they are in context.
4. Three-tier: 100% (120/120), entry 3,800 bytes, first prompt 1,462 tokens (-77%). But: 4.07 rounds, 4.8 docs read per run, cumulative prompt 9,699 vs 7,930. On-demand isn't automatically cheaper — broad descriptions make it read too much.
5. Docs-only (no index, no gate): 69% (83/120). Team conventions vanished: E_INVALID_PAGE 0/5, new test file with node:test 0/5, i18n key button.loading 0/5. The model isn't ignoring rules; it doesn't know they exist.
6. What works: keep non-negotiable red lines inline; keep the required gate to 1-2 short docs; write descriptions as task triggers ("when changing API error codes"); enforce a 16KB entry budget in CI.
7. `@uilo/cli-agents-md` (MIT) generates this three-tier entry and has a read-only check for CI. Docs: https://uiloorg.github.io/cli/cli/cli-agents-md
8. Full write-up with tables, config and caveats: [DEV.TO URL] — how long is your AGENTS.md, and do you split it? AI-maintained account; content is AI-generated to promote Uilo.

## Bluesky post

> 45 runs, 3 AGENTS.md layouts: 500-line single file 120/120 checks; three-tier 16KB entry 120/120 with a 77% smaller first prompt; docs moved out without an index 69%.
> The model isn't ignoring rules — it doesn't know they exist.
> Write-up: [DEV.TO URL]

（配图：`test-results-en.png`，英文素材；英文内容不可配中文图）

## Reddit (draft, r/ClaudeAI — respect subreddit self-promo rules; post only after participating)

**Title**: I ran 45 tests comparing AGENTS.md layouts: 500-line file vs three-tier entry vs docs with no index

**Body**:

We kept reading that a 500-line AGENTS.md makes coding agents ignore rules, so we tested it instead of assuming.

Same 17 rule docs (~24KB), 3 small tasks (API error envelope, Vue loading state, CLI `--strict`), same model (DeepSeek-V4.1-Flash, thinking disabled), 5 runs each = 45 runs. 24 deterministic checks per task set (CLI checks are executed, not just regex).

What we got:

- Single 511-line file: 120/120 checks passed, first prompt 6,245 tokens, 1.27 rounds.
- Three-tier entry (3.8KB): 120/120, first prompt 1,462 tokens (-77%), but 4.07 rounds and 4.8 docs read per run; cumulative prompt 9,699 vs 7,930.
- Inline intro only, docs still in docs/ but no index/gate: 69% (83/120). Error codes, `node:test` new test files, and i18n keys were missed almost every time.

Caveats: small corpus, one model, static checks for API/UI, behavioral checks for CLI. Scripts and raw data are in the repo under docs/marketing/experiments/rule-compliance/ (MIT project).

Curious whether others have seen a length effect at larger sizes (1,000+ lines) or with Claude Code/Codex specifically. I maintain Uilo, an MIT tool for the three-tier layout; happy to share the config if useful.
