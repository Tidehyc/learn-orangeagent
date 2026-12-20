import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E06: EvolutionTrack = {
  id: 'e06',
  layer: 'L5',
  title: 'Runtime Ops, MCP & Observability',
  subtitle: 'From baseline Daemon/ACP to elastic production pooling, jittered Cron, self-healing MCP, sessions CLI, and telemetry',
  tagline: 'Elastic(6+2+2) default pooling with idle lane reaping, runtime Cron jitter, MCP auto-reconnect + tools/list_changed, sessions CLI, and 13.88 MB / 6.94 ms baseline.',
  headlineMetric: '13.88 MB Binary · 6.94 ms Cold Start',
  relatedLessons: ['s12', 's13'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-cli/src/daemon.rs',
    'crates/orangeagent-cli/src/cron.rs',
    'crates/orangeagent-cli/src/sessions_cmd.rs',
    'crates/orangeagent-harness/src/mcp/transport.rs',
  ],
  compareLinks: [
    {
      from: 's14',
      to: 's17',
      file: 'crates/orangeagent-cli/src/daemon.rs',
      label: 'Compare daemon.rs (s14 → s17)',
    },
    {
      from: 's14',
      to: 's17',
      file: 'crates/orangeagent-cli/src/cron.rs',
      label: 'Compare cron.rs (s14 → s17)',
    },
  ],
  keySymbols: [
    'PoolConfig::server_default',
    'LaneReaper',
    'schedule_cron',
    'tools/list_changed',
    'sessions_cmd',
    'Theme::default',
  ],
  baselineSummary:
    'The 0→1 baseline delivered UDS+HTTP/SSE Daemon, ACP stdio, static --cron-config, and rmcp lazy discovery, but needed production defaults, self-healing transports, and operational observability.',
  baselinePoints: [
    'serve did not default to Elastic(6+2+2) and lacked an idle SessionLane reaper.',
    'Cron only loaded static startup configs without runtime scheduling tools, jitter, or expiry.',
    'MCP connections lacked auto-reconnect, tools/list_changed catalog refresh, and graceful shutdown.',
    'CLI lacked session/cost inspection commands and TUI lacked surfaced drift/compaction telemetry.',
  ],
  painPoints: [
    {
      title: 'Long-Running Daemon Resource Drift',
      detail: 'Idle session lanes, top-of-the-hour cron spikes, and zombie MCP subprocesses degrade daemon reliability.',
    },
    {
      title: 'Silent Prefix Drift & Compaction Blindness',
      detail: 'Without surfaced events and usage ledgers, users could not see when cache prefixes drifted or how much USD sessions cost.',
    },
  ],
  simulator: {
    title: 'Elastic Pooling, Jittered Cron, MCP Recovery & Telemetry',
    subtitle: 'Step through Elastic(6+2+2) isolation, anti-thundering-herd Cron jitter, MCP live refresh, and surfaced runtime telemetry',
    stages: ['Elastic 6+2+2', 'Cron Jitter', 'MCP Recovery', 'Telemetry & Sessions'],
    steps: [
      {
        id: 'e06-1',
        title: '1. serve defaults to OriginPools::elastic(6+2+2) + LaneReaper',
        caption: '6 foreground slots, 2 background slots, and 2 shared overflow slots cut foreground P95 by 69.6% and background P95 by 59.9%.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'OriginPools::server_default() + LaneReaper',
            content: 'Elastic(6+2+2) active | 27.56 lines/s | 104 MB peak RSS | idle lanes reaped automatically',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Background P95', value: '-59.9% (1,262.99ms)', tone: 'success' },
          { label: 'Foreground P95', value: '-69.6% (245.86ms)', tone: 'success' },
        ],
        logLine: 'Daemon: Elastic(6+2+2) & idle lane reaper active',
      },
      {
        id: 'e06-2',
        title: '2. Runtime Cron tools with deterministic jitter & 7-day expiry',
        caption: 'schedule_cron / list_crons / cancel_cron apply deterministic task-ID hash jitter (<=10% period, max 15m) and 7-day auto-expiry.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'schedule_cron("0 * * * *", "Check build status")',
            content: 'Jitter=+47s (deterministic hash) | TTL=7d auto-expiry | flock re-entrancy guard',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Thundering Herd', value: 'Deterministic hash jitter', tone: 'accent' },
          { label: 'Auto-Expiry', value: '7-day TTL', tone: 'default' },
        ],
        logLine: 'Cron: scheduled with deterministic jitter & 7d TTL',
      },
      {
        id: 'e06-3',
        title: '3. MCP 3-strike auto-reconnect + tools/list_changed refresh',
        caption: 'Catalog updates incrementally rebuild Bm25ToolIndex without mutating static tools[]; shutdown escalates SIGINT -> SIGTERM -> SIGKILL.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'MCP Transport & BM25 Catalog',
            content: 'tools/list_changed -> rebuilt Bm25ToolIndex (static tools[] untouched) | SIGINT->SIGTERM->SIGKILL',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Reconnect', value: 'Up to 3 terminal retries', tone: 'success' },
          { label: 'Shutdown', value: 'SIGINT->SIGTERM->SIGKILL', tone: 'default' },
        ],
        logLine: 'MCP: refreshed BM25 index on tools/list_changed',
      },
      {
        id: 'e06-4',
        title: '4. sessions CLI, TUI /rename, adaptive Theme & surfaced events',
        caption: 'orangeagent sessions queries/rebuilds SQLite ledgers; TUI surfaces PrefixDrifted and ContextCompacted on a 13.88 MB / 6.94 ms P50 binary.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'assistant',
            label: 'orangeagent sessions usage & TUI Telemetry',
            content: 'AgentEvent::ContextCompacted | AgentEvent::PrefixDrifted surfaced\nRelease Binary: 13.88 MB | Cold Start P50: 6.94 ms (P95 7.92 ms)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Release Binary', value: '13.88 MB (<20 MB)', tone: 'success' },
          { label: 'Cold Start P50', value: '6.94 ms (<10 ms)', tone: 'success' },
        ],
        logLine: 'Release baseline verified: 13.88 MB, 6.94 ms cold-start P50',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Elastic(6+2+2) Server Default & Idle Lane Reaper',
      trigger: 'Hard pool isolation starved background jobs under load, and idle lanes accumulated in memory.',
      mechanism:
        'Enabled `PoolConfig::server_default()` (`Elastic(6, 2, 2)`) in `serve` with CLI concurrency overrides, while keeping lightweight TUI defaults and adding `LaneReaper` in `scheduler.rs`.',
      filePath: 'crates/orangeagent-cli/src/daemon.rs',
    },
    {
      heading: '2. Runtime Cron, MCP Auto-Reconnect & Graceful Exit',
      trigger: 'Static cron lacked runtime control, and flaky MCP servers left stale catalogs or orphan processes.',
      mechanism:
        'Added runtime `schedule_cron`/`list_crons`/`cancel_cron` with deterministic jitter and 7-day expiry; added 3-error MCP reconnect, `tools/list_changed` BM25 refresh, and `SIGINT → SIGTERM → SIGKILL` shutdown.',
      filePath: 'crates/orangeagent-harness/src/mcp/transport.rs',
    },
    {
      heading: '3. sessions CLI, TUI /rename, Adaptive Theme & Telemetry',
      trigger: 'Operators lacked CLI ledger inspection and terminal visibility into cache drift or compaction.',
      mechanism:
        'Added `orangeagent sessions <list|show|usage|rename|rebuild>`, TUI `/rename` and `Theme::default()` (`NO_COLOR`/ANSI256/truecolor), and surfaced `AgentEvent::PrefixDrifted` & `AgentEvent::ContextCompacted`.',
      filePath: 'crates/orangeagent-cli/src/sessions_cmd.rs',
      code: `pub enum SessionsSubcommand {
    List,
    Show { session_id: String },
    Usage { session_id: Option<String> },
    Rename { session_id: String, title: String },
    Rebuild,
}`,
    },
  ],
  metrics: [
    {
      label: 'BurstGPT 2,000-Request Concurrency (10 slots)',
      before: 'Hard(8+2) bg P95 3,149.29 ms / Shared fg P95 809.67 ms',
      after: 'Elastic(6+2+2) fg 245.86 ms / bg 1,262.99 ms',
      delta: 'Foreground P95 -69.6% · Background P95 -59.9% (27.56 lines/s)',
      source: 'BurstGPT stress test (aba900f / f8386fa)',
    },
    {
      label: '3-Way VPS Concurrency Benchmark (1.5 vCPU / 6 GB)',
      before: 'OpenCode 3.20 lines/s (737 MB) / Pi 1.74 lines/s (1,285 MB)',
      after: 'OrangeAgent 27.56 lines/s (104 MB peak RSS)',
      delta: '8.6x – 15.8x throughput · -88.5% ~ -93.8% foreground P95',
      source: 'BurstGPT 2,000-row benchmark',
    },
    {
      label: 'Release Binary Size & Cold-Start Latency (n=20)',
      before: '12.74 MB / P50 8.64 ms (earlier baseline)',
      after: '13.88 MB / P50 6.94 ms (P95 7.92 ms)',
      delta: 'Faster cold start with +1.14 MB footprint across all new features',
      source: 'm4-eval --runs 20 (b79fa12)',
    },
  ],
  invariants: [
    {
      rule: 'MCP catalog refreshes never bloat the primary tools[] array',
      enforcement: 'tools/list_changed updates only the local Bm25ToolIndex, keeping main request tool bytes constant.',
    },
    {
      rule: 'Single-binary size & cold-start budgets',
      enforcement: 'Release binary stays < 20 MB and --help P50 cold start stays < 10 ms.',
    },
  ],
  decisions: [
    {
      question: 'Why refresh Bm25ToolIndex on tools/list_changed instead of injecting new MCP tools into tools[]?',
      choice: 'Keep fixed tool_search + tool_call schemas and update only the local BM25 index.',
      rationale: 'Anthropic and OpenAI prefix caches hash the tools[] array; mutating it mid-session breaks prompt caching.',
      tradeOff: 'The model issues one tool_search call to discover newly added tools, preserving continuous cache hits.',
    },
  ],
};
