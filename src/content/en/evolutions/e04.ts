import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E04: EvolutionTrack = {
  id: 'e04',
  layer: 'L2',
  title: 'Dual-Track Memory & Persistent Planning',
  subtitle: 'From raw BM25 search to conditional Hybrid + CJK FTS5, structured autoDream memory, durable constraint sync, and .tasks DAGs',
  tagline: 'Close CJK & preference recall gaps, add .orangeagent/memory/ + 4-gate autoDream, sync durable Sticky constraints across sessions, and persist .tasks DAGs.',
  headlineMetric: 'Preference R@1 12.5% → 75.0%',
  relatedLessons: ['s04', 's06'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-spine/src/memory_dir.rs',
    'crates/orangeagent-spine/src/memory_search.rs',
    'crates/orangeagent-spine/src/tasks.rs',
    'crates/orangeagent-harness/src/tools/todo.rs',
  ],
  compareLinks: [
    {
      from: 's07',
      to: 's18',
      file: 'crates/orangeagent-spine/src/memory_search.rs',
      label: 'Compare memory_search.rs (s07 → s18)',
    },
    {
      from: 's14',
      to: 's18',
      file: 'crates/orangeagent-spine/src/memory_dir.rs',
      label: 'Inspect memory_dir.rs (s14 → s18)',
    },
  ],
  keySymbols: [
    'should_trigger_hybrid_rewrite',
    'MemoryDirStore',
    'sync_sticky_constraints',
    'is_durable_cross_session_constraint',
    'autoDream',
    'TaskStore',
  ],
  baselineSummary:
    'The 0→1 baseline paired append-only JSONL with an SQLite WAL FTS5 derived index, but lacked CJK tokenization, semantic query rewriting, distilled cross-session memory, and persistent task DAGs.',
  baselinePoints: [
    'SQLite unicode61 did not segment continuous CJK text.',
    'Pure BM25 scored only 12.5% R@1 on LongMemEval-S preference queries, while unconditional LLM rewriting hurt exact literal lookups.',
    'Only raw historical search existed; there was no structured .orangeagent/memory/ layer or automatic cross-session sync for durable constraints.',
    'Long tasks lacked todo_write and lock-safe .tasks/*.json DAG persistence across compaction.',
  ],
  painPoints: [
    {
      title: 'Preference & CJK Retrieval Blind Spots',
      detail: 'Abstract preference questions and CJK queries failed under pure literal BM25 matching.',
    },
    {
      title: 'Session-Scoped Constraints Vanished Across Sessions',
      detail: 'Even with 100% single-session Sticky survival, users had to restate architectural invariants in brand-new sessions.',
    },
    {
      title: 'Task Drift & Concurrent Claim Races',
      detail: 'Lockless task lists suffered TOCTOU races and lost dependency state after context compaction.',
    },
  ],
  simulator: {
    title: 'Dual-Track Memory, Constraint Sync & Task DAG Theater',
    subtitle: 'Observe conditional Hybrid + CJK search, flock-locked .tasks DAGs, post-turn constraint sync, and 4-layer gated autoDream',
    stages: ['Hybrid + CJK', 'Persistent Task DAG', 'Cross-Session Sync', '4-Gate autoDream'],
    steps: [
      {
        id: 'e04-1',
        title: '1. Conditional Hybrid Query Rewrite + zero-dependency CJK bigrams',
        caption: 'Exact literal queries skip LLM rewriting (saving 77.1% calls); sparse or preference queries trigger Hybrid expansion on top of CJK FTS5.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'memory_search("preferred error handling style")',
            content: 'should_trigger_hybrid_rewrite() == true -> expanded query terms',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Preference R@1', value: '12.5% → 75.0%', tone: 'success' },
          { label: 'CJK R@5 / R@1', value: '100% / >=87.5%', tone: 'success' },
        ],
        logLine: 'MemorySearchTool: conditional hybrid rewrite hit (77.1% saved)',
      },
      {
        id: 'e04-2',
        title: '2. todo_write & .tasks/*.json DAG with flock double-lock',
        caption: 'List-level + per-task flock and .highwatermark prevent TOCTOU races and ID reuse; unfinished tasks survive compaction.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'todo_write & .tasks/task-03.json',
            content: 'status=in_progress, blockedBy=["task-01", "task-02"], flock double-lock acquired',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Claim Races', value: '0 (flock double-lock)', tone: 'success' },
          { label: 'Compaction Safety', value: 'Open tasks preserved', tone: 'accent' },
        ],
        logLine: 'TaskStore: .tasks DAG persisted with flock + highwatermark',
      },
      {
        id: 'e04-3',
        title: '3. Post-turn sync promotes durable Sticky constraints & retires old ones',
        caption: 'is_durable_cross_session_constraint filters out transient line numbers/paths and atomically updates .orangeagent/memory/sticky-constraints.md.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'run_post_turn_memory_sync (CLI / Daemon / TUI)',
            content: 'Updated sticky-constraints.md:\n## Active\n- Never change public Trait signatures\n## Retired (Superseded)\n- [Superseded] Legacy 5s timeout',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Deduplication', value: 'Normalized fingerprint', tone: 'success' },
          { label: 'Dynamic Index', value: 'MEMORY.md 1-line summary', tone: 'default' },
        ],
        logLine: 'MemoryDirStore: synced durable sticky constraints & retired superseded',
      },
      {
        id: 'e04-4',
        title: '4. 4-layer gated autoDream consolidates without breaking cache',
        caption: 'Consolidation runs only when >=24h, scan throttle, >=5 new sessions, and 1h lock gates pass, updating only post-boundary dynamic context.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'autoDream (4-Layer Gated)',
            content: 'All 4 gates passed -> deduplicated & merged .orangeagent/memory/*.md',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Index Cap', value: '<= 200 lines / 25 KB', tone: 'default' },
          { label: 'Cache Impact', value: '0 (post-boundary)', tone: 'success' },
        ],
        logLine: 'autoDream: consolidated project memory under 4-layer gate',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Conditional Hybrid Rewrite & Zero-Dependency CJK FTS5',
      trigger: 'Pure BM25 missed preference queries (12.5% R@1) and unsegmented CJK text.',
      mechanism:
        'Added zero-dependency CJK bigram + unigram indexing in `sqlite.rs` and wired `should_trigger_hybrid_rewrite` into `MemorySearchTool` (invoking LLM query expansion only when non-exact hits < 3 or preference intent is detected).',
      filePath: 'crates/orangeagent-spine/src/memory_search.rs',
    },
    {
      heading: '2. Structured Memory Dir, autoDream & Durable Constraint Sync',
      trigger: 'Raw history lacked distilled project memory, and durable session constraints did not persist across sessions.',
      mechanism:
        'Added `.orangeagent/memory/*.md` + `MEMORY.md` index (≤200 lines / 25 KB), post-turn async extraction, and 4-layer gated `autoDream`. Added `is_durable_cross_session_constraint`, normalized fingerprinting, and `MemoryDirStore::sync_sticky_constraints` across CLI/Daemon/TUI to sync `Active` rules and retire `Superseded` ones into `sticky-constraints.md`.',
      filePath: 'crates/orangeagent-spine/src/memory_dir.rs',
      code: `pub fn sync_sticky_constraints(&self, ledger: &StickyConstraintLedger) -> io::Result<()> {
    // Filter transient noise, deduplicate by fingerprint,
    // write Active & Retired sections atomically, refresh MEMORY.md summary
}`,
    },
    {
      heading: '3. todo_write & Lock-Safe .tasks/*.json DAG',
      trigger: 'Multi-step tasks suffered drift across compaction and concurrent claim races.',
      mechanism:
        'Added `todo_write` (with multi-turn staleness nudges and `active_form`) plus `.tasks/*.json` DAG (`blockedBy`/`blocks`/`owner`) protected by list + per-task `flock` double-locking and `.highwatermark`.',
      filePath: 'crates/orangeagent-spine/src/tasks.rs',
      pitfall: 'Locking only individual task files leaves list-scan-then-claim open to TOCTOU races; both list and task locks are required.',
    },
  ],
  metrics: [
    {
      label: 'LongMemEval-S Preference Recall@1 (n=48)',
      before: '12.5% (pure BM25)',
      after: '75.0% (conditional Hybrid rewrite)',
      delta: '+62.5 pp (R@5 98.0%, MRR 0.9618, 77.1% fewer rewrites)',
      source: 'LongMemEval-S eval (f8386fa)',
    },
    {
      label: 'CJK Multi-Turn Memory Retrieval (8-session bench)',
      before: 'unicode61 without CJK segmentation',
      after: 'R@1 >= 87.5% · R@5 = 100.0%',
      delta: 'MRR >= 0.90 (zero external tokenizer deps)',
      source: 'sqlite.rs CJK bench (6f07a1a)',
    },
  ],
  invariants: [
    {
      rule: 'JSONL remains the single source of truth; SQLite is rebuildable',
      enforcement: 'Deleting index.sqlite can always be recovered via sessions rebuild from JSONL.',
    },
    {
      rule: 'Cross-session constraint sync is idempotent and atomic',
      enforcement: 'Fingerprint deduplication + temp-file atomic rename writes sticky-constraints.md; summary stays after the dynamic boundary.',
    },
  ],
  decisions: [
    {
      question: 'Why maintain both SQLite FTS5 search and .orangeagent/memory/ distilled files?',
      choice: 'Use on-demand memory_search for raw history and structured Markdown for durable conventions.',
      rationale: 'Raw FTS5 excels at finding last week’s exact error or flag, while distilled Markdown keeps project invariants stable across sessions.',
      tradeOff: 'Requires a durability filter so single-turn line numbers do not pollute long-term memory.',
    },
  ],
};
