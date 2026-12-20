# Design Spec: Learn OrangeAgent · Harness Evolution Module (`e01`–`e06`)

**Date:** 2026-12-20  
**Status:** Approved  
**Target Repo:** `/home/tide/Projects/learn-orangeagent`  
**Source Repo:** `/home/tide/Projects/Agent/orangeagent` (pinned through `a916da3`, 2026-12-20)

---

## 1. Context & Intent

`learn-orangeagent` currently teaches how to build a production-grade Coding Agent from `0 → 1` across 13 progressive lessons (`s01`–`s13`) backed by 14 Git milestones (`s01`–`s14`, through `8e6b456`, 2026-12-02) and compared against `codex-rs`.

Since `8e6b456`, `orangeagent` has undergone 44 commits of production hardening, evaluation-driven refinement, resilience engineering, streaming concurrency, dual-track memory, fork subagents, and multi-round context compaction (`v5`) through commit `a916da3`. Rather than overloading `s01`–`s13` or organizing the new material by internal sprint/milestone labels (`M5`, `M5.5`, `Step 28–46`), this module presents the **1 → N production evolution** organized by **Agent Harness subsystem granularity (`e01`–`e06`)**.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Add a first-class bilingual (`zh` & `en`) **Harness Evolution (`演进 · Evolution`)** module with an overview page and 6 subsystem deep-dive pages (`e01`–`e06`).
- Reuse the site's strongest interactive patterns (`ExecutionSimulator`, Shiki-highlighted real Rust snapshots, `Compare` line-by-line diffs, Before/After metrics).
- Sync `extract-git-data.mjs` with 4 new chronological snapshots (`s15`–`s18`) up to `a916da3`, and add `?file=` deep-linking to `Compare`.
- Keep Home, Lesson backlinks, Timeline, Layers, Eval Lab (`v5`), metadata, and unit/E2E tests consistent.

### Non-Goals & Anti-Goals
- **Do not rewrite or bloat `s01`–`s13`**: Existing foundation lessons keep their clean 0→1 narrative and `codex-rs` comparisons.
- **No internal sprint labels in user-facing titles/headings**: Avoid `M5`, `M5.5`, `Step 28–46` in navigation, track titles, or section headings; use universal Harness component terminology instead (real Commit SHAs remain for provenance and diff links).
- **Zero private resume/interview coaching keywords**: Maintain existing content-integrity guardrails.

---

## 3. Approaches Considered

| Approach | Summary | Trade-off | Outcome |
| :--- | :--- | :--- | :--- |
| **A. Standalone Evolution Module (Selected)** | Top-level `Evolution` nav item + `/evolution/` overview + 6 `/evolution/e01..e06/` pages with Before→After narrative + backlinks from `s01–s13` | More new routes/components, cleanest separation between `0→1` and `1→N` | **Selected** |
| **B. Part II inside `Lessons`** | Append `e01–e06` to `LessonSidebar` and reuse `LessonPageView` | Minimal new UI, but `LessonPageView` is tailored to 0→1 concepts + `codex-rs` rather than Before→After evolution | Rejected |
| **C. Single-page 6-Tab Gallery** | Single `/evolution/` page with 6 tabs | Fast to ship, but cramped for deep code walkthroughs and lacks per-subsystem shareable URLs | Rejected |

---

## 4. Information Architecture & 6 Harness Subsystems

Routes (generated statically for both `zh` and `en`):
- `/{locale}/evolution/` — Overview contrasting `0→1` Foundation vs `1→N` Harness Evolution with 6 subsystem cards.
- `/{locale}/evolution/e01..e06/` — Individual subsystem evolution page featuring:
  1. Header with Layer badge, `Builds on s0X` foundation links, commit provenance (`a916da3`), and `Compare Baseline Diff` CTA (`?from=...&to=...&file=...`).
  2. **Before (0→1 Baseline) vs Production Failure Modes (暗礁)** side-by-side cards.
  3. **Interactive Evolution Simulator** (`ExecutionSimulator`).
  4. **3-Tab Deep Dive**: `Upgrades` (trigger → mechanism → code → pitfall), `Source` (live `s18.json` Rust files + Compare links), `Verification` (Before/After metrics, invariants, design decisions).

### Subsystem Mapping (`e01`–`e06`)
1. **`e01` · Execution Loop & Resilience** (`L1`, builds on `s01`, `s02`, `s03`): per-args `is_concurrency_safe`, `StreamingToolExecutor`, background `bash` + 45s watchdog, `429`/`529` backoff + 3×`529` fallback, `max_tokens` two-stage recovery, flat `EditTool` + 3-strike circuit breaker, cross-provider role routing + layered `PricingCatalog`.
2. **`e02` · Guardrails, Hooks & Sandbox Policy** (`L4`, builds on `s02`, `s08`, `s09`, `s12`): `maybe_spill` `read` exemption, `FILE_UNCHANGED_STUB` dedup, Hook invariants (`allow` cannot override `deny`/`ask`, `stopHookActive`, `updatedInput`, `preventContinuation`), 4 `--sandbox` profiles, headless fail-closed approval guard, `CommandGuard` bypass closure.
3. **`e03` · Prompt Cache & Context Compaction** (`L3`, builds on `s05`, `s07`): `SYSTEM_PROMPT_DYNAMIC_BOUNDARY`, `prompt_cache_key`, `PrefixDrifted`, 200 KB per-turn budget, 60-min `micro_compact`, `inspected_anchors`, DCP `compact(prune/reason)`, `FrozenSpanSummary` + Tier-2 rollup, `StickyConstraintLedger` + LLM auto-superseding (`6349d58`), `expand_span` via `SpanRecallSink`, L0–L4 overflow ladder (including 1 MB `read` L3 dehydration).
4. **`e04` · Dual-Track Memory & Persistent Planning** (`L2`, builds on `s04`, `s06`): conditional `Hybrid` query rewrite, zero-dependency CJK bigram FTS5, `.orangeagent/memory/*.md` + `MEMORY.md` + 4-layer gated `autoDream`, cross-session durable sticky constraint sync & retirement (`a916da3`), `todo_write` + `.tasks/*.json` DAG (`flock` double-lock).
5. **`e05` · Subagents & Worktree Isolation** (`L5`, builds on `s11`): `SubagentMode::Fork` (5-item prefix alignment, cloned `read_tracker`, approval bubbling), decoupled `enter_worktree`/`exit_worktree`, acquire-before-create Worktree Lease Lock.
6. **`e06` · Runtime Ops, MCP & Observability** (`L5`, builds on `s12`, `s13`): `OriginPools(6+2+2)` server default + idle lane reaper, runtime Cron tools (jitter + 7d expiry), MCP auto-reconnect + `tools/list_changed` refresh + graceful exit, `sessions` CLI, TUI `/rename` & adaptive `Theme::default()`, surfaced telemetry events, Release baseline (`13.88 MB`, `6.94 ms` P50).

---

## 5. Git Snapshot Pipeline & Cross-Site Sync

- `scripts/extract-git-data.mjs` retains `s01`–`s14` (`phase: 'foundation'`) and appends `s15` (`8490c91`), `s16` (`b4e46dc`), `s17` (`0519ee4`), `s18` (`a916da3`) with `phase: 'evolution'`.
- `HomePageView`, `LessonPageView`, `TimelinePageView`, `LayersPageView`, `CompareClient` (`?file=`), `EvalPageView` (`v5` + 2 KPIs + updated matrix), and `src/app/layout.tsx` are synchronized.
- Verified via `npm run typecheck`, `npm test`, `NEXT_PUBLIC_BASE_PATH=/learn-orangeagent npm run build`, and `npm run test:e2e`.
