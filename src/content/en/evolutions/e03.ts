import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E03: EvolutionTrack = {
  id: 'e03',
  layer: 'L3',
  title: 'Prompt Cache & Context Compaction',
  subtitle: 'From single-breakpoint flat compaction to dynamic boundaries, DCP pruning, span-frozen summaries, auto-superseded ledgers, and an L0–L4 overflow ladder',
  tagline: 'Zero low-watermark mutations for 89% cache hits, 0% multi-round constraint decay via span freezing + auto-supersede, and 1MB read L3 dehydration.',
  headlineMetric: '3-Round Constraint Survival 60% → 100%',
  relatedLessons: ['s05', 's07'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-context/src/compaction.rs',
    'crates/orangeagent-context/src/prefix.rs',
    'crates/orangeagent-harness/src/tools/compact.rs',
    'crates/orangeagent-harness/src/tools/expand_span.rs',
  ],
  compareLinks: [
    {
      from: 's08',
      to: 's18',
      file: 'crates/orangeagent-context/src/compaction.rs',
      label: 'Compare compaction.rs (s08 → s18)',
    },
    {
      from: 's08',
      to: 's18',
      file: 'crates/orangeagent-context/src/prefix.rs',
      label: 'Compare prefix.rs (s08 → s18)',
    },
  ],
  keySymbols: [
    'SYSTEM_PROMPT_DYNAMIC_BOUNDARY',
    'FrozenSpanSummary',
    'StickyConstraintLedger',
    'available_message_budget',
    'dehydrate_tail_group_for_ptl',
    'ExpandSpanTool',
  ],
  baselineSummary:
    'The 0→1 baseline established 4-breakpoint CachePlans, FNV-1a PrefixGuard, 30KB disk spills, and 75% atomic compaction, but multi-round compaction and extreme Prompt-Too-Long (PTL) cases exposed structural limits.',
  baselinePoints: [
    'Dynamic memory or environment updates invalidated the global cached system prompt prefix.',
    'Flat re-compaction fed prior [Compaction Summary] blocks back to the summarizer every round, eroding early constraints.',
    'PTL head truncation did not pin the leading summary and failed outright when a single atomic group (like an oversized read) exceeded the window.',
    'compact(reason) focus was dropped, selective call_id pruning did not exist, and frozen spans could not be recalled read-only.',
  ],
  painPoints: [
    {
      title: 'Multi-Round Compaction Decay',
      detail: 'After 3 consecutive flat compactions, Turn #0 hard constraints dropped to 60.0%–65.0% survival.',
    },
    {
      title: 'Four Blind Spots in Post-Compaction Overflow',
      detail: 'Static PTL targets ignored system+tools+output_reserve, did not shrink on fallback models, could overflow the summarizer itself, and died on oversized single tail groups.',
    },
    {
      title: 'Stale Conflicting Constraints',
      detail: 'Append-only constraint lists could keep obsolete rules alive after the user explicitly superseded them mid-session.',
    },
  ],
  simulator: {
    title: 'Dynamic Cache Boundary, Span Freezing & L0–L4 Overflow Ladder',
    subtitle: 'Step through static/dynamic prefix protection, DCP prune, 3-round span freezing + auto-supersede, 1MB L3 dehydration, and expand_span recall',
    stages: ['Dynamic Boundary', 'DCP Prune', 'Span Freeze & Supersede', 'L3 1MB Dehydration', 'Span Recall'],
    steps: [
      {
        id: 'e03-1',
        title: '1. SYSTEM_PROMPT_DYNAMIC_BOUNDARY locks the static prefix (89.0% hit)',
        caption: 'Static instructions stay cached while dynamic memory/env context sits after the boundary (cache_control: None); drift emits AgentEvent::PrefixDrifted.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix (Cached) | Dynamic Suffix (Uncached)',
            content: '[Cached: Core Rules + 6+2 Tools] <-- BOUNDARY --> [Dynamic: MEMORY.md summary + env]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Cache Hit Rate', value: '89.0% (cost -73.2%)', tone: 'success' },
          { label: 'Low-Watermark Edits', value: '0 mutations', tone: 'accent' },
        ],
        logLine: 'PrefixGuard: static prefix stable across dynamic memory update',
      },
      {
        id: 'e03-2',
        title: '2. Model invokes compact(mode="prune", prune_call_ids=[...])',
        caption: 'Obsolete exploration results are folded in-place into compact placeholders while preserving tool_call/tool_result closure and forwarding reason.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'compact(mode="prune", prune_call_ids=["call_03"])',
            content: 'reason="Old exploration failed; keep new API constraints"',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'Pruned Placeholder (Closure Preserved)',
            content: '[Pruned by compact(prune): Old exploration failed; keep new API constraints]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Closure Check', value: 'Ok(()) 0 dangling IDs', tone: 'success' },
          { label: 'Focus Forwarding', value: 'focus_reason active', tone: 'default' },
        ],
        logLine: 'CompactTool: pruned call_03 in-place, closure intact',
      },
      {
        id: 'e03-3',
        title: '3. 3-round Span Freezing + Sticky Ledger auto-superseding',
        caption: 'Frozen spans skip re-summarization (>4 triggers Tier-2 rollup); conflicting old rules are explicitly retired via superseded_constraints.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'StickyConstraintLedger (Immutable + Audited Supersede)',
            content: '[c-01 Active] Never change public Trait signatures\n[c-02 Superseded by c-04] 5s timeout -> retired, now 15s',
            isNew: true,
          },
          {
            role: 'system',
            label: 'FrozenSpans (span-1, span-2)',
            content: '<!-- orangeagent:span id=span-1 tier=1 --> skipped, summarizing only new tail',
          },
        ],
        metrics: [
          { label: '3-Round Survival', value: '40/40 (100.0%, 0 decay)', tone: 'success' },
          { label: 'Summarizer Input', value: '-53.4% (7,921 tokens)', tone: 'accent' },
        ],
        logLine: 'Compaction v5: 0 frozen span rewrites, conflict superseded cleanly',
      },
      {
        id: 'e03-4',
        title: '4. Single 1MB read group hits PTL -> L3 dehydrates to 798 tokens',
        caption: 'L0 Map-Reduce guards summarizer → L1 sheds anchors → L2 pins summary & drops groups[1..] → L3 spills oversized tail read in-place.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'L2 Summary-Pinned -> L3 In-Place Tail Dehydration',
            content: '1,048,576 bytes (349,637 tokens) -> spilled with head/tail preview -> 798 tokens (82.40ms)',
            isNew: true,
          },
        ],
        metrics: [
          { label: '1MB Payload', value: '349,637 → 798 tokens', tone: 'success' },
          { label: 'Summary/Sticky', value: '100% preserved', tone: 'success' },
        ],
        logLine: 'L3 Dehydration: 1MB read collapsed to 798 tokens in 82.40ms',
      },
      {
        id: 'e03-5',
        title: '5. Read-only expand_span recalls original JSONL slice on demand',
        caption: 'Decoupled via orangeagent-core::SpanRecallSink (zero harness→spine dependency), fetching exact span entries without mutating the cached prefix.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_use',
            label: 'expand_span(span_id="span-1")',
            content: 'SpanRecallSink -> retrieved original span-1 discussion & edge cases from JSONL',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Crate DAG', value: '0 harness→spine deps', tone: 'success' },
          { label: 'Recall Mode', value: 'On-demand read-only', tone: 'accent' },
        ],
        logLine: 'expand_span: recalled span-1 entries via SpanRecallSink',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Dynamic Prompt Boundary, Time-Triggered Micro-Compact & Anchors',
      trigger: 'Dynamic context busted static prefix caches, and forced compaction lost explored file paths.',
      mechanism:
        'Split static and dynamic system prompt segments at `SYSTEM_PROMPT_DYNAMIC_BOUNDARY`, wired session-derived `prompt_cache_key` for OpenAI Responses, and added `AgentEvent::PrefixDrifted`. Added a 200 KB per-turn tool output budget, 60-min cache-expiry `micro_compact`, 3-failure circuit breaker, and `inspected_anchors` recovery (lifting resume pass rate `39% → 70%`).',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
    },
    {
      heading: '2. DCP Compaction, Span Freezing & Auto-Superseded Sticky Ledger',
      trigger: 'Flat re-compaction caused 35–40 pp constraint decay over 3 rounds, and conflicting constraints could not be retired.',
      mechanism:
        'Forwarded `compact(reason)` focus and added `mode: "prune"` with `prune_call_ids`. Added `FrozenSpanSummary` (with Tier-2 rollup above 4 spans) and an external `StickyConstraintLedger` persisted via backward-compatible JSONL fields. LLM summarizers emit `superseded_constraints` validated by `apply_constraints_and_supersedes` guardrails (unknown ID, empty reason, same-turn self-supersede, anti-resurrection, and `next_id` watermark).',
      filePath: 'crates/orangeagent-context/src/compaction.rs',
      code: `let (ledger, frozen_spans) = parse_compaction_prefix(existing_prefix)?;
let new_span = summarize_tail_only(&unfrozen_messages, &ledger, opts).await?;
ledger.apply_constraints_and_supersedes(&new_span.summary, turn_idx);`,
      pitfall: 'Multi-line code fences inside summaries can confuse span marker parsing unless fence state is tracked strictly across newlines.',
    },
    {
      heading: '3. L0–L4 Overflow Safety Ladder & SpanRecallSink',
      trigger: 'Smaller fallback windows, summarizer PTL, and oversized tail groups previously caused unrecoverable turn failures.',
      mechanism:
        'Unified dynamic `available_message_budget` (deducting system/tools/output reserve and tracking fallback switches): **L0** Map-Reduce pre-summary guard → **L1** post-compact shedding (`snippets → anchors → min_groups=1`) → **L2** `pin_leading_summary` truncation from `groups[1]` → **L3** `dehydrate_tail_group_for_ptl` in-place tail dehydration (including oversized `read`s) → **L4** `ContextUnrecoverable` diagnostic fail-fast. Exposed `expand_span` via `SpanRecallSink`.',
      filePath: 'crates/orangeagent-harness/src/tools/expand_span.rs',
    },
  ],
  metrics: [
    {
      label: '3-Round Compaction Constraint Survival (12 cases / 40 rules)',
      before: '60.0% – 65.0% (v4 flat re-compaction)',
      after: '100.0% (40/40, v5 Span Freeze + Sticky)',
      delta: '+35.0 ~ +40.0 pp (0 decay · 0 frozen rewrites)',
      source: 'm5_5_compaction_v5 decay bench (b79fa12)',
    },
    {
      label: '3-Round Cumulative Summarizer Input Tokens',
      before: '16,647 – 16,984 tokens',
      after: '7,921 tokens',
      delta: '-52.4% ~ -53.4%',
      source: 'm5_5_compaction_v5 decay bench (b79fa12)',
    },
    {
      label: 'PTL Single-Group 1MB Read Dehydration (2,000-token budget)',
      before: '349,637 tokens (L2 returned None & failed)',
      after: '798 tokens (82.40 ms, closure Ok(()))',
      delta: '100% summary & Sticky retention',
      source: 'run_ptl_oversized_read_stress (b79fa12)',
    },
    {
      label: 'Release End-to-End Prompt Cache Hit Rate',
      before: 'No static/dynamic split',
      after: '89.0% (-73.2% input cost)',
      delta: '0 low-watermark prefix mutations',
      source: 'm4-eval Release billing (b79fa12)',
    },
  ],
  invariants: [
    {
      rule: 'Zero unconditional history mutations below high watermark',
      enforcement: 'PassThrough preserves exact message prefixes below dynamic high-watermark and 60-min cache expiry.',
    },
    {
      rule: 'Summarizers cannot silently drop Active constraints',
      enforcement: 'Active constraints only transition to Superseded via explicit validated IDs + reasons.',
    },
    {
      rule: 'Zero reverse dependency from harness to spine',
      enforcement: 'expand_span depends only on orangeagent-core::SpanRecallSink.',
    },
  ],
  decisions: [
    {
      question: 'Why choose Span Freezing + Sticky Ledger over per-turn vector RAG context assembly?',
      choice: 'PassThrough at low watermarks, incremental span freezing at high watermarks, and on-demand expand_span recall.',
      rationale: 'Re-ranking context via RAG before every turn invalidates KV caches on every step; span freezing preserves 89.0% cache hits.',
      tradeOff: 'Requires span boundary markers and backward-compatible JSONL fields, in exchange for zero decay and lossless auditability.',
    },
  ],
};
