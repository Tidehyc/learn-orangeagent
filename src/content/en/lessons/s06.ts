import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S06: LessonContent = {
  id: 's06',
  layer: 'L2',
  milestoneId: 's07',
  title: 'Memory Search',
  subtitle: 'SQLite WAL + FTS5 derived index and on-demand memory_search tool: recall past decisions across sessions in milliseconds without polluting the static prefix',
  motto: 'Recall on demand, never stuff the prefix — memory is a tool queried when needed, not baggage permanently sitting in the prefix.',
  oneLineInsight:
    'Stuffing historical memory into the System Prompt immediately crowds out context and busts the Prompt Cache. Using SQLite WAL + FTS5 as a derived index rebuildable from JSONL in seconds, and exposing cross-session search as an on-demand memory_search tool (triggering hybrid synonym rewriting only on sparse queries), delivers both high recall and zero prefix pollution.',
  keySymbols: ['SqliteSessionIndex', 'MemorySearchTool', 'MemorySearchHit', 'should_trigger_hybrid_rewrite'],
  coreSkeleton: `// SQLite FTS5 serves only as a derived index, exposed as an on-demand Tool (zero Prompt Cache breakage)
async fn execute(&self, args: Value, ctx: &ToolContext) -> ToolOutput {
    let mut hits = self.index.search_memory(&args.query, limit)?;
    // Trigger lightweight LLM synonym rewrite and secondary search only when hits < 3 or for preference queries
    if should_trigger_hybrid_rewrite(&args.query, hits.len()) {
        let expanded = rewrite_query_with_llm(&args.query, ctx).await?;
        let rw_hits = self.index.search_memory(&expanded, limit)?;
        if !rw_hits.is_empty() {
            hits = rw_hits;
        }
    }
    ToolOutput::ok(format_hits(hits))
}`,
  simulator: {
    title: 'On-Demand Memory Search & Hybrid Rewrite Theater',
    subtitle: 'Click Next to watch exact symbol search return results with 0 LLM overhead, while sparse natural-language queries trigger conditional hybrid rewriting',
    stages: ['Cross-Session Query', 'Exact BM25 Search', 'Sparse Hit Check', 'Hybrid Synonym Rewrite', 'ToolResult Injection'],
    steps: [
      {
        id: 'mem-1',
        title: '1. User asks about an architectural decision made two weeks ago',
        caption: 'A new session starts with zero historical chat in the static System Prompt, keeping 100% cache stability. The model decides to call the memory_search tool.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Why did we decide to use SQLite FTS5 instead of a vector database for memory search?',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: memory_search(query = "why FTS5 instead of vector database")',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Static Prefix', value: 'Unchanged (0 cache bust)', tone: 'success' },
          { label: 'Tool Mode', value: 'ReadOnlyParallel', tone: 'accent' },
          { label: 'Index Engine', value: 'SQLite WAL + FTS5', tone: 'default' },
        ],
        logLine: 'MemorySearchTool::execute(query="why FTS5 instead of vector database")',
      },
      {
        id: 'mem-2',
        title: '2. First-pass FTS5 BM25 search returns only 1 hit (< 3 threshold)',
        caption: 'The user\'s phrasing "vector database" was written as "embedding / qdrant" in past sessions, so literal BM25 hits are sparse (hits = 1 < 3).',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'FTS5 · Base BM25',
            content: 'hits = 1 (< HYBRID_SPARSE_HIT_THRESHOLD = 3) -> should_trigger_hybrid_rewrite() = true',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'BM25 Initial Hits', value: '1 hit (sparse)', tone: 'warning' },
          { label: 'Identifier Fast-Path', value: 'No (not a code symbol)', tone: 'default' },
          { label: 'Trigger Hybrid Rewrite', value: 'true', tone: 'accent' },
        ],
        logLine: 'should_trigger_hybrid_rewrite -> true (base_hit_count=1 < 3)',
      },
      {
        id: 'mem-3',
        title: '3. Conditional Hybrid Query Rewrite expands synonym OR terms',
        caption: 'A lightweight model rewrites the query into 5-10 keywords (FTS5 OR BM25 OR embedding OR vector OR sqlite), and the second pass returns 4 relevant historical sessions.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Hybrid Rewrite · FTS5 OR',
            content: 'expanded: "FTS5 OR BM25 OR embedding OR vector OR sqlite OR derived index" -> hits = 4',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Rewritten Pass Hits', value: '4 hits', tone: 'success' },
          { label: 'Exact Identifier Contrast', value: 'Searching JsonlSessionStore -> 0 LLM direct hit', tone: 'default' },
          { label: 'Index Rebuildability', value: 'Full rebuild from JSONL in seconds', tone: 'accent' },
        ],
        logLine: 'FTS5 expanded query returned 4 hits',
      },
      {
        id: 'mem-4',
        title: '4. Appended at the tail as ToolResult; model answers accurately',
        caption: 'Matched historical snippets appear only as a ToolResult at the tail of the current turn, answering the cross-session question without breaking any prior Prompt Cache.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · call_01',
            content: '[sess_07 · 2026-11-28] Decision: Local single-machine CLI prefers zero-dependency SQLite FTS5; JSONL is the sole source of truth and any index corruption rebuilds in seconds.',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: 'In our Nov 28 session (sess_07), we chose SQLite FTS5 for zero external service dependencies, rock-solid exact matching on code identifiers, and instant rebuilds from JSONL if the index ever corrupts.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Prefix Cache Hit', value: '100% preserved', tone: 'success' },
          { label: 'Recall Latency', value: '< 15 ms (local SQLite)', tone: 'success' },
          { label: 'Source-of-Truth Safety', value: 'JSONL read-only', tone: 'default' },
        ],
        logLine: 'MemorySearchTool completed -> cited sess_07',
      },
    ],
  },
  problem: {
    summary:
      'As a project progresses, developers and Agents accumulate dozens or hundreds of historical sessions. Treating memory as "auto-inject into prompt at startup" or "heavyweight external vector DB" quickly hits three engineering pain points:',
    painPoints: [
      'Injecting historical summaries on startup bloats the static prefix, drags outdated decisions into unrelated tasks, wastes tokens, and busts the cache.',
      'Bundling a local Embedding model + vector database adds heavy binary size, cold-start latency, and index synchronization consistency headaches.',
      'Pure literal BM25 excels at code symbols (like JsonlSessionStore) but under-recalls colloquial preference questions ("how did we decide this before").',
    ],
  },
  solution: {
    summary:
      'Stick to "JSONL as the sole source of truth, SQLite WAL + FTS5 as a rebuildable derived index," and expose memory search as an on-demand tool:',
    keyIdeas: [
      'Zero-prefix-pollution on-demand tool: MemorySearchTool is declared as ReadOnlyParallel; the model invokes it only when it needs to recall, and results enter only the current turn\'s ToolResult.',
      'Disposable derived index: SqliteSessionIndex enables WAL mode and FTS5 full-text tables; even if you delete the database file, it can be incrementally or fully rebuilt from the JSONL directory in seconds.',
      'Conditional Hybrid Query Rewrite: when a query is an exact code identifier (containing _, ::, /, .) and has hits, return immediately with 0 LLM overhead; only expand with synonym OR terms when hits < 3 or the query expresses preference/recommendation intent.',
    ],
  },
  walkthrough: [
    {
      heading: '1. SqliteSessionIndex: WAL mode and FTS5 derived tables',
      filePath: 'crates/orangeagent-spine/src/session/sqlite.rs',
      explanation:
        'SQLite stores only session metadata and an FTS5 inverted index of message bodies. Sessions sync incrementally via index_session, and even deleting the entire .db file recovers in seconds via rebuild_from_jsonl_dir.',
      pitfall:
        'FTS5 query syntax is sensitive to hyphens (-) and colons (:); user input must be tokenized and quote-escaped before building queries, or SQLite will throw a syntax error.',
    },
    {
      heading: '2. should_trigger_hybrid_rewrite: avoiding over-rewriting',
      filePath: 'crates/orangeagent-spine/src/memory_search.rs',
      explanation:
        'When searching for exact paths or symbols like `crates/orangeagent-core/src/tool.rs` or `AgentLoop::run_turn`, BM25 typically hits accurately in 1-2 results; blindly calling an LLM to expand synonyms only adds noise. The function therefore detects exact identifiers and bypasses rewriting.',
      pitfall:
        'The rewrite prompt instructs the model to output only `OR`-joined keywords normalized by normalize_rewritten_or_query before querying FTS5; non-empty rewritten hits replace the sparse initial pass, otherwise the original hits are preserved.',
    },
  ],
  changesFromPrev: [
    'Added a SQLite WAL + FTS5 derived full-text index (SqliteSessionIndex) on top of the s04 tree-structured JSONL source of truth.',
    'Added the on-demand MemorySearchTool with conditional Hybrid Query Rewrite, balancing exact symbol precision and semantic preference recall.',
  ],
  tryIt: {
    description: 'Run orangeagent-spine FTS5 index rebuild and conditional hybrid search tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-spine memory_search',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/state/src/lib.rs',
      'codex-rs/core/src/context/memory.rs',
    ],
    keySymbols: [
      'StateRuntime',
      'MemoryStore',
      'MemoryContextFragment',
      'READ_INSTRUCTIONS_KIND',
    ],
    githubLinks: [
      {
        label: 'codex-rs/state/src/lib.rs',
        url: codexBlobUrl('codex-rs/state/src/lib.rs'),
      },
      {
        label: 'codex-rs/core/src/context/memory.rs',
        url: codexBlobUrl('codex-rs/core/src/context/memory.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) uses a **background distillation + proactive injection** memory pipeline: `codex-state` maintains `MemoryStore` and runs a two-stage background pipeline (`memory_stage1` extracts facts and user preferences from recent sessions, then a global consolidation stage merges and deduplicates them into memory files).',
      'During context assembly for each session, `codex-rs/core/src/context/memory.rs` wraps memory read instructions or extraction evidence into `MemoryContextFragment`, capping it strictly under 8,900 bytes via `truncate_text(..., TruncationPolicy::Bytes(8_900))` before injecting it as developer/user context.',
      'By contrast, OrangeAgent chooses **zero silent background rewriting and on-demand tool retrieval**: all memory indices live in local SQLite FTS5, and the model calls `memory_search` only when it needs to verify history, keeping token budgets and prefix cache stability at top priority.',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/context/memory.rs',
      code: `/// Memory-owned model context, capped below 10k tokens even for byte-heavy text.
pub enum MemoryContextFragment {
    ReadInstructions(String),
    ExtractionEvidence(String),
}

fn body(&self) -> ContentItem {
    let (Self::ReadInstructions(text) | Self::ExtractionEvidence(text)) = self;
    input_text(truncate_text(text, TruncationPolicy::Bytes(8_900)))
}`,
    },
    architectureContrast: [
      {
        dimension: 'Memory Recall Mode',
        orangeAgent: 'On-demand tool call (MemorySearchTool + conditional Hybrid rewrite)',
        codexCli: 'Two-stage background distillation + MemoryContextFragment injected at session start (8,900-byte cap)',
      },
      {
        dimension: 'Storage & Indexing',
        orangeAgent: 'JSONL as sole source of truth; SQLite WAL + FTS5 as seconds-rebuildable derived index',
        codexCli: 'codex-state persists MemoryStore and local memory documents',
      },
      {
        dimension: 'Prompt Cache Impact',
        orangeAgent: 'Zero impact (no historical memory injected into static prefix)',
        codexCli: 'Participates in context assembly as a fragment, bounded by an 8.9KB truncation cap',
      },
    ],
    tradeOffs: [
      'Codex\'s two-stage background distillation lets the model "know user habits right at session start" without spending an extra tool-call turn;',
      'OrangeAgent\'s FTS5 on-demand tool search incurs zero background LLM cost and zero prefix pollution, making it better suited to cost- and determinism-sensitive local dev workflows.',
    ],
  },
  deepDive: {
    dataFlow: [
      'After JsonlSessionStore appends a message, SqliteSessionIndex updates its FTS5 inverted table in sync.',
      'When the model invokes memory_search(query), literal BM25 search runs first.',
      'If not an exact identifier and hits < 3 (or preference intent is detected), a lightweight synonym OR rewrite runs a secondary search (replacing the sparse initial hits if non-empty).',
    ],
    contracts: [
      {
        symbol: 'SqliteSessionIndex',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/sqlite.rs',
        responsibility: 'Maintains the SQLite WAL + FTS5 full-text index rebuildable from JSONL',
      },
      {
        symbol: 'MemorySearchTool',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/memory_search.rs',
        responsibility: 'Exposes on-demand cross-session BM25 / Hybrid search to the model',
      },
      {
        symbol: 'should_trigger_hybrid_rewrite',
        kind: 'Fn',
        file: 'crates/orangeagent-spine/src/memory_search.rs',
        responsibility: 'Distinguishes exact code identifiers from sparse/preference queries to trigger synonym rewriting on demand',
      },
    ],
    decisions: [
      {
        question: 'Why not run an LLM query rewrite on every memory_search call by default?',
        choice: 'Skip rewriting for exact code identifiers with >= 1 hit; trigger only when hits < 3 or on preference questions',
        rationale: '90% of code lookups are exact symbols or filenames that BM25 resolves in milliseconds; skipping unnecessary small-model calls cuts latency significantly.',
        tradeOff: 'For cross-language conceptual queries (e.g., searching an English codebase in Chinese), an extra few-dozen-millisecond rewrite round-trip occurs when the first pass misses.',
      },
    ],
  },
};
