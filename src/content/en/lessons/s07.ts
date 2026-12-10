import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S07: LessonContent = {
  id: 's07',
  layer: 'L3',
  milestoneId: 's08',
  title: 'Context Compact',
  subtitle: '30KB ingress spill-to-disk pointers + 75% high-watermark atomic-group compaction: preserve Prompt Cache without ever splitting ToolCall/ToolResult pairs',
  motto: 'Spill early, compact atomically — spill oversized outputs at ingress, and compact at the high watermark along atomic group boundaries.',
  oneLineInsight:
    'Context compaction has two lines of defense: first, at ingress before tool results enter messages[], outputs exceeding 30KB/500 lines are spilled to disk leaving only a head/tail pointer (never mutated afterward, preserving 100% of prefix cache); second, when tokens reach the 75% high watermark, history is split along atomic "ToolCall + all paired ToolResults" boundaries, summarizing older history into a structured CompactionSummary while keeping the most recent 20% hot tail verbatim.',
  keySymbols: ['SpillConfig', 'spill_tool_output', 'CompactionConfig', 'CompactionSummary', 'DEFAULT_WATERMARK_RATIO'],
  coreSkeleton: `// Line of defense 1: 30KB / 500-line ingress spill pointer, never mutated after enqueue to preserve Prompt Cache
let outcome = spill_tool_output(artifacts_root, turn_id, call_id, &raw_output, &spill_config)?;

// Line of defense 2: at 75% high watermark, split on atomic group boundaries: old history -> CompactionSummary, recent 20% -> kept verbatim
if estimated_tokens >= config.high_watermark_tokens() {
    let split_idx = find_atomic_split_index(&messages, config.protected_tail_tokens());
    let summary = summarizer.summarize(&messages[..split_idx]).await?;
    compact_if_needed(&mut messages, split_idx, summary);
}`,
  simulator: {
    title: 'Two-Stage Context Compaction & Atomic Boundary Simulator',
    subtitle: 'Click Next to observe how a 120KB build log is kept out of context via ingress spilling, and how history is safely split at the 75% high watermark without breaking tool-call pairs',
    stages: ['Oversized Output Enqueued', '30KB Spill Pointer', 'Approaching 75% Watermark', 'Atomic Closure Split', 'Summary + 20% Hot Tail'],
    steps: [
      {
        id: 'cmp-1',
        title: '1. cargo test emits a 120KB log, triggering ingress Spill-to-Disk',
        caption: 'Stuffing a 120KB log directly into messages[] would burn 30,000+ tokens in a single turn. spill_tool_output intercepts it before enqueuing and atomically writes it to artifacts/turn_3/call_08.txt.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_08: bash(command = "cargo test --workspace")',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Spilled Pointer (80+80 lines)',
            content: '[Output spilled: 124,800 bytes / 2,410 lines -> artifacts/turn_3/call_08.txt]\n...head 80 lines...\n...tail 80 lines (FAILED test_sandbox)...',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Raw Size', value: '124.8 KB (2,410 lines)', tone: 'warning' },
          { label: 'Enqueued Size', value: '4.2 KB (96% saved)', tone: 'success' },
          { label: 'Cache Impact', value: 'Frozen on enqueue, 100% stable', tone: 'success' },
        ],
        logLine: 'spill_tool_output -> saved to artifacts/turn_3/call_08.txt',
      },
      {
        id: 'cmp-2',
        title: '2. After multiple turns, context approaches the 75% high watermark (150k / 200k)',
        caption: 'As more files are modified, estimated tokens on the active branch reach CompactionConfig::high_watermark_tokens() = 150,000 (75%).',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Watermark Monitor',
            content: 'estimated_tokens = 152,400 >= 150,000 (75% of 200k) -> triggering atomic compaction',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Context Usage', value: '152,400 / 200,000 (76.2%)', tone: 'danger' },
          { label: 'Trigger Threshold', value: 'DEFAULT_WATERMARK_RATIO = 0.75', tone: 'accent' },
          { label: 'Hot Tail Budget', value: '20% (40,000 tokens)', tone: 'default' },
        ],
        logLine: 'Compaction triggered at 152,400 tokens',
      },
      {
        id: 'cmp-3',
        title: '3. Find split point along "ToolCall + ToolResult" atomic closure boundaries',
        caption: 'Cutting by a fixed message count could slice right between an Assistant tool_use and its immediately following tool_result, causing the model API to reject with a 400 protocol error. The splitter aligns outward to a complete atomic group boundary.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Atomic Boundary Guard',
            content: 'Candidate split landed between tool_use and tool_result of call_19 -> shifted backward before call_19 to preserve hot-tail integrity.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Split Boundary', value: 'Atomic group boundary (no broken pairs)', tone: 'success' },
          { label: 'Old History', value: 'Turns 1..11 -> Summary', tone: 'default' },
          { label: 'Protected Tail', value: 'Turns 12..15 kept verbatim', tone: 'accent' },
        ],
        logLine: 'Atomic group boundary aligned before turn #12',
      },
      {
        id: 'cmp-4',
        title: '4. Generate structured CompactionSummary + preserve 20% hot tail',
        caption: 'Older history is condensed into a structured summary containing Current Goal / Modified Files / Key Decisions / Hard Constraints / Pending Errors, and persisted as a JSONL Compaction boundary entry.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'user',
            label: 'CompactionSummary (JSONL Compaction Entry)',
            content: '## Current Goal: Fix sandbox timeout\n## Modified Files: crates/orangeagent-sandbox/src/exec.rs\n## Key Decisions: Retain PGID process-group cleanup',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Protected Tail (Verbatim 20%)',
            content: 'Continue executing the recent complete workflow call_19..call_22; context drops to 38,000 tokens.',
          },
        ],
        metrics: [
          { label: 'Post-Compact Usage', value: '38,000 / 200,000 (19%)', tone: 'success' },
          { label: 'Tool Pair Validation', value: '100% valid', tone: 'success' },
          { label: 'JSONL Source of Truth', value: 'Old history still traceable/forkable', tone: 'default' },
        ],
        logLine: 'Compaction complete -> 152.4k -> 38.0k tokens',
      },
    ],
  },
  problem: {
    summary:
      'Long-running agent tasks past 30 turns inevitably hit two walls: a single massive tool output blowing up the window, or multi-turn conversation accumulating near the context limit. Naive truncation or retroactive message deletion causes disasters:',
    painPoints: [
      'Retroactively deleting or rewriting earlier ToolResults (so-called post-hoc micro-compaction) breaks prefix byte identity and invalidates the entire expensive Prompt Cache.',
      'Balancing when to compact vs. keeping recent context: waiting until ContextOverflow means the request has already failed, while compacting all history wipes out files just edited in recent turns.',
      'Hard-cutting history by message count or token count easily splits an Assistant tool_use from its subsequent tool_result, causing the model API to return 400 Invalid Request.',
      'Free-form prose summaries easily drop which files were already modified and what hard constraints the user set, causing the agent to repeat mistakes after compaction.',
    ],
  },
  solution: {
    summary:
      'In orangeagent-context, four targeted mechanisms solve each of these problems in order:',
    keyIdeas: [
      'Ingress Spill-to-Disk (30KB / 500-line threshold): oversized outputs are spilled to the artifacts directory before enqueuing; messages[] receives only the first 80 lines + last 80 lines + file path pointer, and is never modified afterward, protecting 100% of the cache.',
      '75% high watermark + 20% protected hot tail: compaction triggers proactively when estimated tokens reach 75%, accumulating roughly 20% of the window from the tail backward to keep verbatim.',
      'Atomic closure boundary splitting: split points strictly align to "User turn / complete ToolCall+ToolResult group" atomic closures so tool call/result pairs are never torn apart.',
      '7-section structured CompactionSummary: the summary enforces 7 fixed fields including Goal, Modified Files, Key Decisions, Hard Constraints, and Pending & Errors so critical engineering rules never evaporate.',
    ],
  },
  walkthrough: [
    {
      heading: '1. SpillConfig: blocking bloat at the door',
      filePath: 'crates/orangeagent-context/src/spill.rs',
      explanation:
        'spill_tool_output checks whether output exceeds 30KB (DEFAULT_MAX_INLINE_BYTES) or 500 lines (DEFAULT_MAX_INLINE_LINES). When exceeded, it atomically writes to `<artifacts_root>/<turn_id>/<call_id>.txt`, keeping only 80 head/tail lines and the full path hint inline—if the model genuinely needs a middle section, it can paginate with read.',
      pitfall:
        'Extremely long single lines (such as minified JS or single-line JSON) must also be truncated by byte budget (2KB head and 2KB tail), otherwise a "1-line, 5MB" output would bypass the line-count limit.',
    },
    {
      heading: '2. Atomic closure splitting and 7-section structured CompactionSummary',
      filePath: 'crates/orangeagent-context/src/compaction.rs',
      explanation:
        'CompactionSummary structurally defines goal, modified_files, key_decisions, hard_constraints, pending_and_errors, inspected_anchors, and recovered_snippets, ensuring critical engineering constraints never evaporate during summarization. Meanwhile, the Compaction record is persisted into the JSONL session tree so history is preserved while future restores align boundaries in milliseconds.',
      pitfall:
        'If consecutive overflows (ContextOverflow) occur because the hot tail itself exceeds the limit, a fallback strategy is needed to progressively shrink the protected tail ratio rather than looping infinitely in "still overflowing after compaction".',
    },
  ],
  changesFromPrev: [
    'Implemented 30KB/500-line ingress Spill-to-Disk mechanism in orangeagent-context (spill.rs).',
    'Implemented 75% high-watermark trigger, atomic group boundary protection, and 7-section structured CompactionSummary (compaction.rs).',
  ],
  tryIt: {
    description: 'Run the spill-pointer and atomic compaction boundary tests in orangeagent-context:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-context',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/compact.rs',
    ],
    keySymbols: [
      'build_compaction_replacement_history',
      'assemble_compaction_history',
      'run_inline_auto_compact_task',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/compact.rs',
        url: codexBlobUrl('codex-rs/core/src/compact.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs/core/src/compact.rs`) supports both local inline auto-compaction (`run_inline_auto_compact_task`) and server-side remote compaction via the OpenAI Responses API.',
      'After compaction completes, Codex does not simply drop a raw summary back into the message list; instead, it calls `build_compaction_replacement_history` to rebuild the entire replacement history: it first re-extracts the system prefix and current environment state (`WorldState`) via `build_initial_context_with_world_state`, then uses `assemble_compaction_history` to insert the environment context precisely before the last real user message or summary so the model retains up-to-date environment instructions.',
      'OrangeAgent emphasizes "ingress throttling + atomic group protection": using `spill_tool_output` to absorb 90%+ of large log spikes before enqueuing, then performing lossless boundary switching at the 75% high watermark via local structured `CompactionSummary` and JSONL `EntryKind::Compaction`.',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/compact.rs',
      code: `pub(crate) async fn build_compaction_replacement_history(
    sess: &Session,
    step_context: &StepContext,
    world_state: &WorldState,
    compacted_history: Vec<ResponseItemEnvelope>,
) -> (Vec<ResponseItemEnvelope>, WorldStateSnapshot) {
    let (updates, snapshot) = sess
        .build_initial_context_with_world_state(step_context, world_state)
        .await;
    let (prefix, context) = split_prefix_updates(updates);
    let context = merge_world_state_updates(context);
    (
        assemble_compaction_history(compacted_history, prefix, context),
        snapshot,
    )
}`,
    },
    architectureContrast: [
      {
        dimension: 'Large Output Handling',
        orangeAgent: 'Ingress 30KB/500-line Spill-to-Disk leaving head/tail pointers (append-only history preserves cache)',
        codexCli: 'General TruncationPolicy byte/token truncation utilities cap output size',
      },
      {
        dimension: 'Compaction Strategy',
        orangeAgent: '75% high watermark + 20% hot tail + atomic group boundary + 7-section CompactionSummary',
        codexCli: 'Supports local auto-compaction and remote server compaction, re-injecting WorldState prefix',
      },
      {
        dimension: 'Persistence Integration',
        orangeAgent: 'Writes JSONL EntryKind::Compaction boundary node with zero loss of original branch history',
        codexCli: 'Records compaction replacement history and syncs to the Rollout log',
      },
    ],
    tradeOffs: [
      'Codex re-injects `WorldState` after compaction and supports server-side remote compaction, leveraging OpenAI platform-native compact encrypted summary formats;',
      'OrangeAgent\'s ingress Spill-to-Disk + local structured 7-section summary has zero dependency on provider-specific compaction endpoints and works reliably across any OpenAI, Anthropic, or local model.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Before enqueuing, ToolOutput passes through spill_tool_output; anything over 30KB/500 lines is spilled to disk and replaced with a head/tail preview pointer.',
      'Before each turn request, tokens are estimated; if >= 75% high_watermark_tokens, the compaction pipeline triggers.',
      'The most recent 20% hot tail is preserved along complete ToolCall/ToolResult atomic group boundaries, while older history is turned into a CompactionSummary and recorded in JSONL.',
    ],
    contracts: [
      {
        symbol: 'SpillConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/spill.rs',
        responsibility: 'Controls the 30KB / 500-line ingress spill threshold and 80-line head/tail preview',
      },
      {
        symbol: 'CompactionConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: 'Defines the 75% high-watermark threshold and 20% protected hot-tail budget',
      },
      {
        symbol: 'CompactionSummary',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '7-section structured summary contract preventing key files and constraints from being lost after compaction',
      },
    ],
    decisions: [
      {
        question: 'Why spill tool outputs at ingress rather than deleting old ToolResults once context fills up?',
        choice: 'Spill and freeze content once at ingress, never retroactively modifying historical messages',
        rationale: 'Mutating any historical message invalidates the entire Prompt Cache from that position onward; ingress truncation keeps history append-only and maximizes cache hit rate.',
        tradeOff: 'If the model needs to inspect the middle of an oversized log in the same turn, it must make an extra read(path, offset, limit) call.',
      },
    ],
  },
};
