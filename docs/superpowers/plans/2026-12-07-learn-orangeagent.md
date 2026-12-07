# Learn OrangeAgent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Learn OrangeAgent**, a statically exported Next.js interactive Rust Coding Agent source-code learning website covering 14 chronological Git milestones (`s01`–`s14`) of `/home/tide/Projects/Agent/orangeagent`, paired with verified `openai/codex` (`codex-rs`) source comparisons, interactive architecture steppers, a real Unified/Split Git diff viewer, and an Evaluation-Driven Development (Eval Lab) dashboard.

**Architecture:** Next.js 15 App Router configured with `output: 'export'` and `trailingSlash: true`, styled with Tailwind CSS v4 and Light/Dark CSS variables. A build-time Node script (`scripts/extract-git-data.mjs`) extracts strictly monotonic metadata (`src/data/generated/manifest.json`) and per-lesson Rust file snapshots (`public/data/snapshots/s01.json`–`s14.json`) from `/home/tide/Projects/Agent/orangeagent` so CI deploys need no cross-repo access. All 14 lessons share a declarative SVG/state `<StepperShell>` engine, Shiki build-time highlighting for Code tabs, and client-side `diff` computation in `/zh/compare/`.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Build-Time Data Pipeline"
        REPO["/home/tide/Projects/Agent/orangeagent (Git)"] --> EXTRACT["scripts/extract-git-data.mjs"]
        EXTRACT --> MANIFEST["src/data/generated/manifest.json"]
        EXTRACT --> SNAPS["public/data/snapshots/s01..s14.json"]
        NOTES["/home/tide/Projects/Agent/orangeagent-notes"] -.-> CONTENT["src/content/zh/ (lessons + eval)"]
        CODEX["openai/codex (pinned commit SHA)"] -.-> CONTENT
    end

    subgraph "Next.js Static Export (output: export)"
        MANIFEST --> PAGES["App Router Pages (/zh, timeline, layers, eval, lessons/[slug])"]
        CONTENT --> PAGES
        PAGES --> STEPPER["StepperShell + CodeBlock (Shiki)"]
        SNAPS -->|on-demand fetch| COMPARE["/zh/compare/ (Unified/Split Diff)"]
    end
```

**Tech Stack:** Next.js 15 (App Router, `output: 'export'`), React 19, TypeScript 5, Tailwind CSS v4, `shiki`, `diff`, `lucide-react`, `vitest`.

**Spec:** `/home/tide/Projects/learn-orangeagent/docs/superpowers/specs/2026-12-07-learn-orangeagent-design.md`

## Global Constraints

- **Repo isolation**: All code, scripts, and generated JSON live strictly inside `/home/tide/Projects/learn-orangeagent`. Never modify `/home/tide/Projects/Agent/orangeagent` or `/home/tide/Projects/Agent/orangeagent-notes`.
- **Default repo path**: `scripts/extract-git-data.mjs` MUST default `ORANGEAGENT_REPO_PATH` to `process.env.ORANGEAGENT_REPO_PATH || '/home/tide/Projects/Agent/orangeagent'`.
- **Pure static export**: `next.config.ts` MUST set `output: 'export'`, `trailingSlash: true`, `images: { unoptimized: true }`. No runtime Node server, no API routes, no LLM calls.
- **Privacy / Anti-Goal**: NEVER read, copy, or reference `/home/tide/Projects/Agent/orangeagent-notes/简历与面试复盘.md` or any personal job-seeking/interview-script text.
- **Brand & visual identity**: Brand name `Learn OrangeAgent`; primary warm orange `#f97316` / `#ea580c`; 5 layer colors: L1 Blue, L2 Emerald, L3 Purple, L4 Amber, L5 Rose; Light/Dark theme toggle; macOS terminal window chrome for code blocks.
- **Data authenticity**: All LOC stats, code snapshots, and Eval Lab metrics come strictly from `/home/tide/Projects/Agent/orangeagent` Git history and `/home/tide/Projects/Agent/orangeagent-notes/评测/` + `03-架构选型与横向取舍.md`. All 14 `codexComparison` entries MUST pin a real verified `openai/codex` 40-char commit SHA with verified `codex-rs/...` paths and symbols.
- **Offline-safe fonts**: Do NOT use `next/font/google` (can fail in offline sandboxes). Use clean CSS font variables (`Inter`, `JetBrains Mono`, system CJK/monospace fallbacks).

## Review Focus

1. **`useSearchParams()` static export crash**: `/zh/compare/` reads `?a=s02&b=s08`; it MUST wrap the client component using `useSearchParams()` in `<Suspense>`, or `next build` fails under `output: 'export'`.
2. **Invalid or reversed Compare query params** (e.g. `?a=invalid&b=s99` or `?a=s08&b=s08`): Must safely fall back to valid defaults (`s01` / `s02`) and render a clean empty-diff state when `a === b`.
3. **Commit file path mismatch**: Actual repo paths are `crates/orangeagent-*/src/...` (not bare `orangeagent-*/src/...`, and note `session/jsonl.rs`, `session/sqlite.rs`, `memory_search.rs`, `transport/acp.rs`). Every `featuredFile` MUST be validated to exist in its commit.
4. **Dark mode FOUC / hydration mismatch**: ThemeProvider must handle SSR-safe default + inline `<script>` in `layout.tsx` reading `localStorage` before paint, with `suppressHydrationWarning` on `<html>`.
5. **Personal data leakage or fabricated Codex URLs**: Automated test in `tests/content-integrity.test.ts` must fail if any personal resume markers appear or if any `codexComparison` URL lacks the exact pinned 40-char SHA.

---

### Task 0: Save Plan & Initialize Git Repository

**Files:**
- Create: `docs/superpowers/plans/2026-12-07-learn-orangeagent.md`
- Create: `.gitignore`

- [x] **Step 1**: Write this full implementation plan to `/home/tide/Projects/learn-orangeagent/docs/superpowers/plans/2026-12-07-learn-orangeagent.md`.
- [ ] **Step 2**: Initialize git in `/home/tide/Projects/learn-orangeagent` (`git init`), create standard Next.js `.gitignore` (ignoring `node_modules/`, `.next/`, `out/`, `.DS_Store`, `*.tsbuildinfo`, while **NOT** ignoring `src/data/generated/` or `public/data/snapshots/`), and make an initial commit with `docs/` and `.gitignore`.

---

### Task 1: Project Scaffold, Theme System & Global Layout

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/zh/layout.tsx`
- Create: `src/lib/layers.ts`, `src/lib/i18n.ts`
- Create: `src/components/layout/ThemeProvider.tsx`, `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`
- Test: `tests/layers.test.ts`

---

### Task 2: Build-Time Git Snapshot Pipeline (`scripts/extract-git-data.mjs`)

**Files:**
- Create: `scripts/extract-git-data.mjs`
- Create (generated): `src/data/generated/manifest.json`
- Create (generated): `public/data/snapshots/s01.json` .. `public/data/snapshots/s14.json`
- Test: `tests/extract-git-data.test.ts`

---

### Task 3: Pin Real `openai/codex` Upstream Commit & Define Content Schemas

**Files:**
- Create: `src/content/codex-pinned.ts`
- Create: `src/types/lesson.ts`
- Create: `src/types/eval.ts`

---

### Task 4: Declarative Interactive Stepper Engine & Shiki Code Block

**Files:**
- Create: `src/components/stepper/StepperShell.tsx`
- Create: `src/components/stepper/stepper-utils.ts`
- Create: `src/components/code/CodeBlock.tsx`
- Create: `src/lib/shiki.ts`
- Test: `tests/stepper.test.ts`

---

### Task 5: Author Lesson Content & Steppers — L1 & L2 (`s01`–`s07`)

**Files:**
- Create: `src/content/zh/lessons/s01.ts` .. `src/content/zh/lessons/s07.ts`

---

### Task 6: Author Lesson Content & Steppers — L3, L4 & L5 (`s08`–`s14`) + Integrity Tests

**Files:**
- Create: `src/content/zh/lessons/s08.ts` .. `src/content/zh/lessons/s14.ts`
- Create: `src/content/zh/lessons/index.ts`
- Test: `tests/content-integrity.test.ts`

---

### Task 7: Lesson Detail Page (`/zh/lessons/[slug]/`) & Persistent Sidebar

**Files:**
- Create: `src/components/lesson/LessonSidebar.tsx`
- Create: `src/components/lesson/LessonHeader.tsx`
- Create: `src/components/lesson/CodexDrawer.tsx`
- Create: `src/components/lesson/LessonTabs.tsx`
- Create: `src/app/zh/lessons/[slug]/page.tsx`

---

### Task 8: Home, Timeline, Layers & Compare Pages

**Files:**
- Create: `src/lib/diff.ts`
- Create: `src/components/compare/CompareClient.tsx`
- Create: `src/app/zh/page.tsx`
- Create: `src/app/zh/timeline/page.tsx`
- Create: `src/app/zh/layers/page.tsx`
- Create: `src/app/zh/compare/page.tsx`
- Test: `tests/diff.test.ts`

---

### Task 9: Eval Lab (`/zh/eval/`) & Full Static Export Verification

**Files:**
- Create: `src/content/zh/eval.ts`
- Create: `src/components/eval/MetricComparisonChart.tsx`
- Create: `src/components/eval/TradeOffAccordion.tsx`
- Create: `src/app/zh/eval/page.tsx`
