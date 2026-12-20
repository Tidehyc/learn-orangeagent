import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E01: EvolutionTrack = {
  id: 'e01',
  layer: 'L1',
  title: 'Execution Loop & Resilience',
  subtitle: 'From serial stream-wait and single-layer retries to streaming dispatch, background watchdogs, and multi-stage failover',
  tagline: 'Per-argument concurrency, mid-stream tool dispatch, 45s shell stall watchdog, 429/529 auto-fallback, and two-stage MaxTokens recovery.',
  headlineMetric: 'SWE-bench Pass@1 34% → 46%',
  relatedLessons: ['s01', 's02', 's03'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-core/src/streaming_executor.rs',
    'crates/orangeagent-core/src/recovery.rs',
    'crates/orangeagent-core/src/loop_runner.rs',
    'crates/orangeagent-harness/src/tools/bash.rs',
  ],
  compareLinks: [
    {
      from: 's02',
      to: 's16',
      file: 'crates/orangeagent-core/src/loop_runner.rs',
      label: 'Compare loop_runner.rs (s02 → s16)',
    },
    {
      from: 's03',
      to: 's16',
      file: 'crates/orangeagent-harness/src/tools/bash.rs',
      label: 'Compare bash.rs (s03 → s16)',
    },
  ],
  keySymbols: [
    'StreamingToolExecutor',
    'Tool::is_concurrency_safe',
    'BashTaskRegistry',
    'RecoveryAction',
    'record_tool_circuit_breaker',
    'RoleRouter',
  ],
  baselineSummary:
    'The 0→1 baseline ReAct loop waited for the entire SSE stream to complete, batched tools strictly by static ConcurrencyMode, and only handled basic single-turn retries and overflow compaction.',
  baselinePoints: [
    'BashTool was marked Exclusive across the board, forcing read-only commands like git status and ls to run serially.',
    'Every tool call had to wait until the LLM finished streaming all remaining text and tool arguments.',
    '429 rate limits, 529 overloads, max_tokens truncation, and interactive shell hangs lacked a layered recovery state machine.',
    'EditTool accepted a polymorphic schema (old_text/new_text alongside edits), causing smaller/faster models to stall with empty arguments.',
  ],
  painPoints: [
    {
      title: 'Stacked Multi-Tool Latency',
      detail: 'Waiting for the full SSE response before starting the first read-only tool wastes hundreds of milliseconds to seconds per turn.',
    },
    {
      title: 'Long Builds & Interactive Prompts Freeze the Loop',
      detail: 'Running cargo test synchronously or hitting an interactive (y/n) stdin prompt stalls the entire main loop.',
    },
    {
      title: 'Cloud Overloads & Tool Schema Drift Abort Tasks',
      detail: 'Repeated 529s, truncated outputs, or consecutive empty-arg edit errors cannot recover without bounded fallback and circuit breaking.',
    },
  ],
  simulator: {
    title: 'Streaming Dispatch, Background Watchdog & Failover Theater',
    subtitle: 'Step through mid-stream tool dispatch, 45s interactive stall detection, and automatic 529 fallback routing in one turn',
    stages: ['Mid-Stream Dispatch', 'Per-Args Concurrency', '45s Watchdog', 'Failover & Recovery'],
    steps: [
      {
        id: 'e01-1',
        title: '1. StreamingToolExecutor dispatches the first read tool mid-stream',
        caption: 'As soon as the first tool_call JSON block finishes streaming and passes is_concurrency_safe(args), it executes concurrently with remaining token generation.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'assistant',
            label: 'SSE Stream (In-Flight)',
            content: 'Streaming: tool_call#1 read(src/loop_runner.rs) [complete] -> generating tool_call#2...',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'StreamingToolExecutor · Early Dispatch',
            content: 'Spawned read(src/loop_runner.rs) immediately while stream continues',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Stream Overlap', value: 'Tool #1 active early', tone: 'accent' },
          { label: 'Result Order', value: 'Strict call_idx ordering', tone: 'default' },
        ],
        logLine: 'StreamingToolExecutor: dispatched read early while stream active',
      },
      {
        id: 'e01-2',
        title: '2. Read-only bash whitelist batches safely in parallel',
        caption: 'bash("git status --short") matches the read-only whitelist with no redirects or writes, running alongside read; mutating commands stay serial.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'bash("git status --short")',
            content: 'is_concurrency_safe(args) == true (read-only whitelist, no redirect)',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'Ordered Results [call_1, call_2]',
            content: 'Both results appended in original call order with zero dangling tool_call_id',
          },
        ],
        metrics: [
          { label: 'Concurrency', value: 'ReadOnlyParallel (per-args)', tone: 'success' },
          { label: 'Write Safety', value: 'Mutating commands serialized', tone: 'default' },
        ],
        logLine: 'bash: per-args concurrency_safe=true -> parallel batch',
      },
      {
        id: 'e01-3',
        title: '3. Background bash_task with 45s interactive-stall watchdog',
        caption: 'run_in_background=true frees the main loop immediately; if a child stalls on a (y/n) prompt for 45s, the watchdog kills the PGID tree and injects <task_notification>.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'tool_use',
            label: 'bash(run_in_background=true)',
            content: 'cmd="cargo test --workspace" -> returned task_id=bg-01 immediately',
            isNew: true,
          },
          {
            role: 'system',
            label: 'SteerQueue · <task_notification>',
            content: 'Watchdog: 45s stall / interactive prompt detected -> PGID tree killed & status queued',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Watchdog', value: '45s silence / prompt check', tone: 'warning' },
          { label: 'Orphans', value: '0 (PGID cascade kill)', tone: 'success' },
        ],
        logLine: 'Watchdog: stalled task killed cleanly, <task_notification> queued',
      },
      {
        id: 'e01-4',
        title: '4. Exponential backoff, 3x 529 auto-fallback & MaxTokens recovery',
        caption: 'Three consecutive 529s trigger automatic fallback_model switching after jittered backoff; MaxTokens silently upgrades the token limit before bounded continuation.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Recovery & RoleRouter',
            content: '529 x3 (backoff 500ms..32s + jitter) -> switched to fallback_model; MaxTokens silent upgrade succeeded',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'SWE-bench Pass@1', value: '34% → 46% (+12 pp)', tone: 'success' },
          { label: 'Drift Convergence', value: '33.3% → 100% (n=6)', tone: 'success' },
        ],
        logLine: 'Recovery: switched to fallback after 3x 529, turn recovered',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Per-Argument Concurrency & StreamingToolExecutor',
      trigger: 'BashTool serialized all shell commands and waited for full SSE completion before dispatching any tool.',
      mechanism:
        'Added `Tool::is_concurrency_safe(&self, args: &Value) -> bool` with a strict read-only bash whitelist. `StreamingToolExecutor` dispatches concurrency-safe calls as soon as their arguments finish streaming, draining and ordering all `ToolResult`s by original `call_idx` even on cancellation.',
      filePath: 'crates/orangeagent-core/src/streaming_executor.rs',
      code: `if tool.is_concurrency_safe(&call.arguments) {
    executor.spawn_concurrent(idx, call, tool, ctx.clone());
} else {
    executor.enqueue_exclusive(idx, call, tool);
}`,
      pitfall: 'Dropping in-flight handles on stream cancellation leaves dangling tool_call_ids; all dispatched calls must be drained or paired with synthetic cancellation results.',
    },
    {
      heading: '2. Background Shell (run_in_background) & 45s Stall Watchdog',
      trigger: 'Long builds and interactive (y/n) prompts froze the ReAct loop.',
      mechanism:
        '`bash` gained `run_in_background: bool` paired with `bash_task` (`list`/`status`/`stop`). A 45-second stall and interactive-prompt watchdog cleans up via PGID and injects `<task_notification>` through `SteerQueue`.',
      filePath: 'crates/orangeagent-harness/src/tools/bash.rs',
      pitfall: 'Killing only the parent PID leaks grandchild processes; termination must target the process group (PGID).',
    },
    {
      heading: '3. Layered Recovery, Flat Edit Schema & Cross-Provider Role Routing',
      trigger: 'Rate limits, overloads, MaxTokens truncation, and polymorphic edit schemas broke long runs.',
      mechanism:
        'Wired `AiError::verdict()` with jittered exponential backoff (500ms–32s, honoring `Retry-After`), 3-strike `529` fallback switching, stream error holdback, and two-stage `MaxTokens` recovery. Simplified `EditTool` to a flat required schema with a 3-failure `AgentLoop` circuit breaker, and wired `explore`/`compactor`/`fallback` role routing plus layered `PricingCatalog`.',
      filePath: 'crates/orangeagent-core/src/recovery.rs',
      code: `match verdict {
    RecoveryAction::RetryWithBackoff { delay_ms } => sleep_or_cancel(delay_ms, cancel).await?,
    RecoveryAction::SwitchFallback { .. } if consecutive_529 >= 3 => router.switch_to_fallback(),
    RecoveryAction::UpgradeMaxTokens { next_limit } => retry_with_limit(next_limit),
}`,
    },
  ],
  metrics: [
    {
      label: 'SWE-bench_Verified Pass@1 (n=50, 15 turns)',
      before: '34.0% (17/50, polymorphic edit schema)',
      after: '46.0% (23/50, flat schema + circuit breaker)',
      delta: '+12.0 pp (23/23 patches passed, -26.2% reasoning tokens)',
      source: 'Official Docker eval (f8386fa)',
    },
    {
      label: 'Workspace Drift Convergence Rate (n=6)',
      before: '33.3% (2/6, empty-arg edit stall)',
      after: '100.0% (6/6, read-before-write)',
      delta: '+66.7 pp (0 blind writes)',
      source: 'Recovery Drift Suite (f8386fa)',
    },
  ],
  invariants: [
    {
      rule: 'Atomic tool_call / tool_result closure is never broken',
      enforcement: 'StreamingToolExecutor collects and emits ToolResults strictly in original call_idx order, even under mid-stream cancellation.',
    },
    {
      rule: 'Bounded MaxTokens and 529 recovery',
      enforcement: 'MaxTokens continuation is capped at 3 retries and 529 triggers fallback after 3 consecutive failures.',
    },
  ],
  decisions: [
    {
      question: 'Why compute concurrency safety per-argument on Tool instead of keeping static per-tool modes?',
      choice: 'Default to static ConcurrencyMode while allowing bash to inspect arguments against a read-only whitelist.',
      rationale: 'Read-only inspection commands parallelize safely, whereas writes and redirects remain strictly serialized.',
      tradeOff: 'Requires a conservative whitelist that falls back to serial execution on unrecognized flags or redirections.',
    },
  ],
};
