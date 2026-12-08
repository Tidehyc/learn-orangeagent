# Learn OrangeAgent Implementation Plan (Updated for `learn.shareai.run` V2 Standard)

> **Handoff Note for Fresh / Compacted Session:**
> Phases 1 & 2 (`s01: The Agent Loop` golden sample) are complete and approved at commit `f07f94d`. Resume directly at **Phase 3** below, strictly following every locked constraint and referencing `docs/codex-vs-orangeagent-reference.md`.

**Goal:** Build **Learn OrangeAgent**, a statically exported Next.js interactive Coding Agent tutorial website aligned with `learn.shareai.run`'s clean pedagogical structure, backed by 14 real chronological Rust Git milestones (`s01`–`s14` in `manifest.json`) of `/home/tide/Projects/Agent/orangeagent`, verified `openai/codex` (`codex-rs`) source comparisons, live `messages[]` execution simulators, a real Unified/Split Git diff viewer, and an Eval Lab dashboard.

**Tech Stack:** Next.js 15 (`output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`), React 19, TypeScript 5, Tailwind CSS v4, `shiki`, `diff`, `lucide-react`, `vitest`.

**Spec:** `/home/tide/Projects/learn-orangeagent/docs/superpowers/specs/2026-12-07-learn-orangeagent-design.md`  
**Codex Reference:** `/home/tide/Projects/learn-orangeagent/docs/codex-vs-orangeagent-reference.md`

---

## Locked Constraints & Style Rules (Must Follow in Phase 3 & 4)

1. **Always check `learn.shareai.run` before writing each `sXX`**:
   - Before authoring any lesson (`s02`–`s13`), look up the corresponding lesson on `learn.shareai.run` (`shareAI-lab/learn-claude-code`) via `search_web` to align its core mental model, motto, minimal skeleton style, and simulator progression.
2. **13-Lesson Universal Curriculum vs 14-Commit Git Timeline**:
   - Keep `LEARNING_STAGES` in `src/lib/layers.ts` (`s01`–`s13` concise universal titles).
   - Each lesson maps via `milestoneId` to `src/data/generated/manifest.json` (the 14 real chronological commits `0722a3d → 8e6b456`) for `LessonHeader`, `Code` tab, `/zh/timeline/`, and `/zh/compare/`.
3. **Approved `s01` Page & Component Standard**:
   - **Sidebar (`LessonSidebar.tsx`)**: Full-height `340px` left rail (`lg:w-[340px]`), `15px` items, no truncation.
   - **Simulator (`ExecutionSimulator.tsx`)**: Live growing `messages[]` array on the left + runtime metrics & plain-language explanation on the right (no static box-and-arrow SVG diagrams).
   - **Learn Tab (`LessonTabs.tsx`)**: 10–15 line `coreSkeleton` at top, relaxed `text-base leading-7` prose, **NO C++/Go analogies**, `Try It`, and default-open `CodexDrawer`.
   - **Codex Comparison (`CodexDrawer.tsx`)**: Must include `howCodexWorks` (2–3 concrete paragraphs), a Shiki-highlighted `codexSnippet` from `codex-rs` (all verified in `docs/codex-vs-orangeagent-reference.md` at pinned commit `474d0572d3bd0ae6f75a88d350a17180ca628e74`), `architectureContrast`, `tradeOffs`, and verified `githubLinks`.
4. **Repo Isolation & Privacy**:
   - `scripts/extract-git-data.mjs` defaults `ORANGEAGENT_REPO_PATH` to `/home/tide/Projects/Agent/orangeagent`. Never modify `../orangeagent` or `../orangeagent-notes`.
   - **NEVER** read, copy, or reference `/home/tide/Projects/Agent/orangeagent-notes/简历与面试复盘.md` or any personal job-seeking/interview-coaching content.
   - Do NOT use `next/font/google` (keep offline-safe CSS font variables).

---

## Completed State

- [x] **Phase 1 — Data Pipeline (`0183777`)**: `scripts/extract-git-data.mjs`, `src/data/generated/manifest.json` (14 commits, 1,934 → 41,589 Rust LOC), `public/data/snapshots/s01.json`–`s14.json` (48 tracked files).
- [x] **Phase 2 — Golden Sample `s01: The Agent Loop` (`f07f94d`)**:
  - Next.js 15 + Tailwind v4 + Light/Dark `ThemeProvider` + `Navbar` + `Footer`.
  - `src/content/codex-pinned.ts` (`474d0572d3bd0ae6f75a88d350a17180ca628e74`) + `docs/codex-vs-orangeagent-reference.md` (verified `codex-rs` paths, symbols, and excerpts for all 13 lessons).
  - `ExecutionSimulator.tsx`, `CodeBlock.tsx` (Shiki), `LessonSidebar.tsx` (`340px` rail), `CodexDrawer.tsx` (default-open + `codexSnippet`), `src/content/zh/lessons/s01.ts`.
  - Passing tests: `tests/layers.test.ts`, `tests/extract-git-data.test.ts`, `tests/stepper.test.ts` (7/7), `tsc --noEmit`, `next build`.

---

## Remaining Work

### Phase 3 — Author `s02`–`s13`, Integrity Tests & Navigation/Compare Pages
- [x] **Step 1**: Author `src/content/zh/lessons/s02.ts` .. `s13.ts` (checking `learn.shareai.run` for each topic and pulling verified `codex-rs` snippets/paths from `docs/codex-vs-orangeagent-reference.md` / `/tmp/codex-ref/codex-rs`), and export all 13 in `src/content/zh/lessons/index.ts`.
- [x] **Step 2**: Add `tests/content-integrity.test.ts` verifying all 13 lessons (`s01`–`s13`), `>= 4` simulator steps, non-empty `coreSkeleton` & `codexSnippet`, exact `CODEX_PINNED_COMMIT` URLs, and zero private resume/interview keywords.
- [x] **Step 3**: Implement `src/lib/diff.ts` (`tests/diff.test.ts`) and `/zh/compare/` (`CompareClient.tsx` wrapped in `<Suspense>`, Unified/Split Rust diff, safe query param fallback).
- [x] **Step 4**: Complete full `/zh/` Home page (Hero, Core Pattern, Live Message & Batch Visualizer, 13-lesson 4-stage grid, 5 Layers), `/zh/timeline/` (14 chronological Git commits), and `/zh/layers/` (`L1`–`L5` × 7 Crates).
- [x] **Step 5**: Run `npm test`, `npm run typecheck`, `npm run build` and commit.

### Phase 4 — Eval Lab (`/zh/eval/`) & Final Static Export Verification
- [ ] **Step 1**: Author `src/content/zh/eval.ts` from `/home/tide/Projects/Agent/orangeagent-notes/评测/11-评测驱动架构演进路线图与全周期账本.md` and `03-架构选型与横向取舍.md` (EDD `v0→v3→v4` timeline, verified KPI charts, 6-agent matrix, 6 trade-off cards — sanitized for public engineering readers).
- [ ] **Step 2**: Implement `src/components/eval/MetricComparisonChart.tsx`, `TradeOffAccordion.tsx`, and `src/app/zh/eval/page.tsx`.
- [ ] **Step 3**: Run `npm run sync-data`, `npm test`, `npm run typecheck`, `npm run build` and verify all routes in `out/`.
