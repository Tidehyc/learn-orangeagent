import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S13: LessonContent = {
  id: 's13',
  layer: 'L5',
  milestoneId: 's14',
  title: 'Concurrency & Daemon',
  subtitle: 'Per-session serial Lanes, foreground/background OriginPools, and Daemon/ACP multi-client serving: never corrupt state, never starve foreground users',
  motto: 'Isolate lanes per session, isolate pools by origin — serialize within each session, isolate across sessions and foreground/background origins.',
  oneLineInsight:
    'When multiple terminals, scheduled Cron jobs, and IDE plugins hit the same local agent concurrently, the biggest risks are "concurrent writes corrupting a session\'s JSONL" and "background Cron tasks exhausting foreground user slots." Using a serial SessionLane per session (supporting Interrupt preemption) paired with physically isolated OriginPools (6+2+2) cleanly powers a persistent Daemon and the ACP IDE protocol.',
  keySymbols: ['SessionLane', 'OriginPools', 'PoolConfig', 'TrackedWaiter', 'DaemonServer'],
  coreSkeleton: `// Default server elastic isolation pools: 6 foreground user slots + 2 background Cron/Subagent slots + 2 elastic overflow slots
let config = PoolConfig::server_default(); // elastic(6, 2, 2)

// Strictly serialized within a session via SessionLane; supports User interrupt preemption and between-turn Inject merging
let permit = origin_pools.acquire(origin, cancel).await?;
let receipt = session_lane.submit_or_steer(origin, prompt, cancel).await?;
// Daemon serves CLI, Cron, and IDE plugins simultaneously over UDS / SSE and ACP (JSON-RPC)`,
  simulator: {
    title: 'Dual-Pool Scheduling, Lane Serialization & Daemon Preemption Theater',
    subtitle: 'Click Next to observe how background Cron bursts are contained by OriginPools and how foreground users preempt background work on SessionLane',
    stages: ['Background Cron Burst', 'Foreground Fast-Path', 'Same-Session Lane Queue', 'User Preempts Task', 'Graceful Drain'],
    steps: [
      {
        id: 'dae-1',
        title: '1. Scheduled Cron spikes 4 background inspection tasks simultaneously',
        caption: 'The Daemon\'s Cron scheduler triggers 4 code inspections at once. OriginPools(6+2+2) confines them to system_pool(2) + shared(2), leaving all 6 foreground user_pool slots untouched.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'OriginPools · Background Burst',
            content: 'system_pool: 2/2 occupied | shared_pool: 2/2 occupied | user_pool: 0/6 (100% reserved for foreground)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Foreground Reserved', value: '6 / 6 free (zero starvation)', tone: 'success' },
          { label: 'Background Concurrency', value: '4 running (2+2)', tone: 'accent' },
          { label: 'Process Mutex', value: 'flock held against double-start', tone: 'default' },
        ],
        logLine: 'OriginPools: 4 background tasks isolated from user_pool',
      },
      {
        id: 'dae-2',
        title: '2. Developer asks a question from IDE (ACP), entering foreground pool in 0ms',
        caption: 'Even while 4 heavy inspections run in the background, the foreground request arriving over ACP immediately acquires a reserved user_pool slot with zero queuing.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'IDE (ACP) -> user_pool #1',
            content: 'Explain the drain logic in crates/orangeagent-spine/src/lane.rs.',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Daemon -> ACP Stream',
            content: 'Responding immediately (dedicated user_pool channel, latency < 5ms)...',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Foreground Response', value: 'Immediate (0 queuing)', tone: 'success' },
          { label: 'Transport Protocol', value: 'ACP (JSON-RPC) / UDS+SSE', tone: 'accent' },
          { label: 'PoolStats', value: 'user: 1/6, sys: 4/4', tone: 'default' },
        ],
        logLine: 'ACP request acquired user_pool slot immediately',
      },
      {
        id: 'dae-3',
        title: '3. Two concurrent messages hit the same session; SessionLane serializes them',
        caption: 'A background reminder and a new user prompt arrive for the same session_id. SessionLane ensures only one Turn mutates JSONL at a time, preventing races.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'SessionLane · Single-Session Serialization',
            content: 'sess_01 is executing Turn A; arriving Inject message enters SteerQueue or awaits TrackedWaiter.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Concurrent JSONL Writes', value: '0 (Lane-serialized)', tone: 'success' },
          { label: 'Waiter Tracking', value: 'TrackedWaiter RAII', tone: 'accent' },
          { label: 'Interjection Modes', value: 'Queue / Steer / Interrupt', tone: 'default' },
        ],
        logLine: 'SessionLane serialized concurrent submit on sess_01',
      },
      {
        id: 'dae-4',
        title: '4. User sends Interrupt preemption, then Daemon drains gracefully on shutdown',
        caption: 'When the user interrupts or issues a higher-priority command, the Lane cancels the background Turn and prioritizes foreground work; on SIGTERM, TrackedWaiter drops to zero and wakes Notify for clean exit.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Daemon · Graceful Drain',
            content: 'is_interrupt=true preempted -> shutdown signal -> in_flight_work reached 0 -> drain_notify fired, zero orphan tasks.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'In-Flight Count', value: 'in_flight_work = 0', tone: 'success' },
          { label: 'Lock Cleanup', value: 'flock released, JSONL intact', tone: 'success' },
          { label: 'Full-Stack Arc', value: 's01 -> s13 loop complete', tone: 'accent' },
        ],
        logLine: 'Daemon drained all TrackedWaiters -> clean shutdown',
      },
    ],
  },
  problem: {
    summary:
      'When a coding agent evolves from a one-shot CLI command into a persistent background Daemon serving CLI, IDE plugins, and scheduled Cron jobs, concurrency control exposes three fatal flaws:',
    painPoints: [
      'Two requests operating on the same session_id concurrently can corrupt the JSONL session tree or overwrite each other\'s workspace edits.',
      'Sharing a single global semaphore lets a background Cron or Subagent burst occupy every slot, starving foreground users for minutes.',
      'Killing the process directly on restart or Ctrl+C leaves in-flight sessions half-flushed and waiting clients hanging in dirty state.',
    ],
  },
  solution: {
    summary:
      'Build "Lane session serialization + OriginPools dual-pool isolation + Daemon multi-client protocols" across orangeagent-spine and orangeagent-cli:',
    keyIdeas: [
      'Per-session `SessionLane`: each active `session_id` owns an independent Lane enforcing strict serial execution, supporting `Queue`, `Steer` (between-turn injection), and `Interrupt` (foreground preemption).',
      '`OriginPools` dual-pool isolation (6+2+2): separates foreground `User` and background `System` origins with 6 dedicated user slots + 2 system slots + 2 elastic shared slots, eliminating background starvation.',
      '`TrackedWaiter` graceful drain & multi-client transport: RAII `Drop` counting tracks all in-flight requests for leak-free shutdown, paired with `flock` to prevent duplicate Daemons while serving UDS/SSE and ACP IDE protocols.',
    ],
  },
  walkthrough: [
    {
      heading: '1. PoolConfig::server_default() — 6+2+2 Elastic Physical Isolation',
      filePath: 'crates/orangeagent-spine/src/pools.rs',
      explanation:
        'OriginPools reserves 6 dedicated Semaphore permits for foreground Users, 2 for background Cron/Subagents, plus 2 elastic overflow permits borrowed on demand. Even if 20 background tasks burst at once, they can occupy at most 2+2=4 slots, leaving all 6 foreground fast-path lanes open.',
      pitfall:
        'Setting shared_concurrency too high while making reserved counts too small degenerates back into a global shared pool and loses anti-starvation isolation.',
    },
    {
      heading: '2. TrackedWaiter: Guaranteeing In-Flight Counts Never Leak via RAII',
      filePath: 'crates/orangeagent-spine/src/lane.rs',
      explanation:
        'Every request submitted to SessionLane constructs a TrackedWaiter that atomically increments `in_flight_work`. Whether it resolves normally or is dropped by timeout, panic, or cancellation, `Drop` decrements the counter exactly once and triggers `drain_notify.notify_waiters()` upon reaching zero.',
      pitfall:
        'Never manually call `in_flight_work.fetch_sub(1)` only on the happy-path return—async Rust futures can be cancel-dropped at any time by outer `select!` or `timeout`.',
    },
  ],
  changesFromPrev: [
    'Implemented SessionLane (serialization/steer/preemption), OriginPools (6+2+2), and flock file locking in orangeagent-spine.',
    'Completed the Daemon service, Cron scheduler, and ACP IDE transport in orangeagent-cli, closing the 13-lesson architectural arc.',
  ],
  tryIt: {
    description: 'Run orangeagent-spine Lane preemption and OriginPools isolation tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-spine lane && cargo test -p orangeagent-spine pools',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/app-server/src/lib.rs',
    ],
    keySymbols: [
      'OutboundControlEvent',
      'ShutdownState',
    ],
    githubLinks: [
      {
        label: 'codex-rs/app-server/src/lib.rs',
        url: codexBlobUrl('codex-rs/app-server/src/lib.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs/app-server/src/lib.rs`) serves multiple clients through a persistent `app-server` (supporting stdio, WebSocket, and control sockets). It decouples the inbound request loop from the non-blocking outbound routing loop, coordinating connection state via `OutboundControlEvent` (`Opened` / `Closed` / `DisconnectAll`) without sharing a coarse lock.',
      'For graceful shutdown, Codex maintains `ShutdownState` (`requested` / `forced` / `last_logged_running_turn_count`) to wait for active turns to finish or force-exit after a timeout.',
      'OrangeAgent pushes concurrency scheduling down into `orangeagent-spine` via `SessionLane` + `OriginPools` (6+2+2 isolation between foreground users and background Cron/Subagents) + RAII `TrackedWaiter` draining, so local CLI, Daemon, and ACP IDE share one deterministic scheduling kernel.',
    ],
    codexSnippet: {
      filename: 'codex-rs/app-server/src/lib.rs',
      code: `/// OutboundControlEvent keeps those loops coordinated without sharing mutable
/// connection state directly.
enum OutboundControlEvent {
    Opened { connection_id: ConnectionId, outbound: OutboundConnectionState },
    Closed { connection_id: ConnectionId },
    DisconnectAll,
}

#[derive(Default)]
struct ShutdownState {
    requested: bool,
    forced: bool,
    last_logged_running_turn_count: Option<usize>,
}`,
    },
    architectureContrast: [
      {
        dimension: 'Concurrency Isolation Model',
        orangeAgent: 'SessionLane per-session serialization + OriginPools(6+2+2) foreground/background isolation',
        codexCli: 'CodexThread SessionIo Actor + app-server decoupled read/write loops',
      },
      {
        dimension: 'Graceful Shutdown',
        orangeAgent: 'TrackedWaiter RAII Drop zero-count + drain_notify wakeup',
        codexCli: 'ShutdownState tracking running turn count + DisconnectAll control events',
      },
      {
        dimension: 'IDE / Multi-Client Protocol',
        orangeAgent: 'Local UDS/SSE + ACP (JSON-RPC) + Cron scheduled wakeups',
        codexCli: 'app-server supporting stdio / WebSocket / control socket',
      },
    ],
    tradeOffs: [
      'Codex\'s `app-server` connection/outbound decoupling excels at high-concurrency IDE/WebSocket broadcast scenarios;',
      'OrangeAgent\'s `OriginPools` + `SessionLane` directly solve the core local-Daemon hazards of background Cron inspections starving foreground interaction or racing on session files.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Incoming requests (CLI / ACP / Cron) first acquire a User or System concurrency permit from OriginPools by origin.',
      'With a permit held, the request enters the target session_id\'s SessionLane to drive TurnExecutor in order or via Interrupt preemption.',
      'TrackedWaiter maintains the in-flight count via RAII Drop; on Daemon shutdown it waits for zero before releasing flock.',
    ],
    contracts: [
      {
        symbol: 'OriginPools',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/pools.rs',
        responsibility: 'Provides isolated scheduling across foreground User, background System, and elastic Shared pools',
      },
      {
        symbol: 'SessionLane',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: 'Guarantees strict per-session Turn serialization with Steer and Interrupt preemption',
      },
      {
        symbol: 'TrackedWaiter',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: 'Tracks in-flight requests via RAII and safely triggers drain notification on cancel or error',
      },
    ],
    decisions: [
      {
        question: 'Why split into User / System / Shared pools instead of sharing one tokio::sync::Semaphore across all tasks?',
        choice: 'Adopt a 6+2+2 reserved-floor + elastic-overflow dual-pool architecture',
        rationale: 'If background Cron or Subagent bursts could consume all permits, foreground CLI users would freeze; reserved pools physically prevent starvation.',
        tradeOff: 'When only background tasks are active and foreground is idle, background work can use at most 2+2=4 slots (rather than all 10), trading peak background throughput for 100% foreground responsiveness.',
      },
    ],
  },
};
