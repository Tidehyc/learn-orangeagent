import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S13: LessonContent = {
  id: 's13',
  layer: 'L5',
  milestoneId: 's14',
  title: 'Concurrency & Daemon',
  subtitle: '会话串行 Lane、前后台隔离 OriginPools、会话级 ReadFileTracker 与 Daemon/Cron/ACP 多端守护',
  motto: 'Isolate lanes per session, isolate pools by origin, isolate read state per session — 同会话串行保序，前后台按池隔离，读状态按会话独立。',
  oneLineInsight:
    '当多个终端、定时 Cron 和 IDE 插件并发访问本地 Agent 时，风险不只是“同会话并发写坏 JSONL”和“后台 Cron 占满前台槽位”，还包括跨会话共享 `ReadFileTracker` 导致误返 `FILE_UNCHANGED_STUB` 或放行盲改。用每会话一条串行 `SessionLane` + 前后台隔离 `OriginPools`（`serve` 默认 `6+2+2`）+ `WorkspaceContext::for_new_session()` 独立读追踪器，才能稳健支撑常驻 Daemon、运行时 Cron 与 ACP。',
  keySymbols: ['SpineScheduler', 'OriginPools', 'PoolConfig', 'BusyPolicy', 'SessionLane', 'TrackedWaiter', 'ProcessFileLock', 'DaemonServer', 'CronScheduler', 'ReadFileTracker'],
  coreSkeleton: `// serve 模式默认弹性隔离池：6 个前台用户槽 + 2 个后台 Cron/Subagent 槽 + 2 个弹性溢出槽
// （注：acp stdio 子命令默认使用 PoolConfig::default() 即 4+4+0 硬隔离）
let config = SchedulerConfig::server_default(); // pools: PoolConfig::elastic(6, 2, 2)

// 正确顺序：先入对应 session_id 的 SessionLane 排队/注入/抢占，再由 lane worker 申请 OriginPools 槽位
let req = TurnRequest::user(session_id, prompt).with_busy_policy(BusyPolicy::Inject);
let receipt = scheduler.submit(req)?.wait().await?;

// Daemon 每会话独立 ReadFileTracker（共享 root 与 extra_read_roots）
let session_ws = runtime.workspace.for_new_session();`,
  simulator: {
    title: '双池调度、Lane 串行与 Daemon 抢占剧场',
    subtitle: '点击 Next，观察后台 Cron 风暴如何被 OriginPools 隔离，以及前台用户在 SessionLane 上如何抢占正在运行的后台任务（任务数量为教学模拟示意，非实测基准；标注 dd31013 的延迟为本地实测）',
    stages: ['后台 Cron 满载', '前台用户直通', '同会话 Lane 排队', 'User 中途抢占', '优雅排空收口'],
    steps: [
      {
        id: 'dae-1',
        title: '1. 定时 Cron 拉起后台巡检任务（教学模拟示意）',
        caption: 'CronScheduler 触发多任务（带 30s FNV-1a 防惊群 Jitter、7 天自动过期与 ProcessFileLock 防重入）；OriginPools(6+2+2) 最多允许后台占用 system(2) + shared(2) = 4 槽，前台 user_pool 仍保留 6 槽。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'OriginPools · Background Burst',
            content: 'system_pool: 2/2 occupied | shared_pool: 2/2 occupied | user_pool: 0/6（6 槽保留给前台，结构保证而非零延迟承诺）',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前台保留槽', value: '6 / 6 可用（后台不可借用）', tone: 'success' },
          { label: '后台并发', value: '4 running (2+2，教学模拟示意)', tone: 'accent' },
          { label: '进程互斥', value: 'flock 防双开锁已持有', tone: 'default' },
        ],
        logLine: 'OriginPools: background tasks isolated from user_pool',
      },
      {
        id: 'dae-2',
        title: '2. 开发者经 attach 向 serve 发起新会话提问，直通前台池',
        caption: '客户端通过 orangeagent attach（0o600 UDS / HTTP + SSE）向 serve 发起请求，无需等待后台释放槽位，直接尝试获取 user_pool 保留槽。dd31013 BurstGPT v2.0 6.0x 负载本地实测：Elastic(6+2+2) 前台 E2E P50 65.59ms / P95 240.87ms / P99 333.05ms，vs SharedPool(10) P50 361.00ms / P95 780.90ms / P99 866.06ms。注：orangeagent acp 运行在独立 stdio 进程，默认 4+4+0 硬隔离池，不与 serve 共享同一进程池。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'attach (UDS) -> user_pool #1',
            content: '帮我解释 crates/orangeagent-spine/src/lane.rs 的排空逻辑。',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Daemon -> SSE Stream',
            content: '已拿到 user_pool 保留槽开始响应（dd31013 本地实测 Elastic 前台 P95 240.87ms，非零延迟承诺）...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前台 E2E P95', value: '240.87ms（dd31013 本地实测，-69.2% vs 共享池）', tone: 'success' },
          { label: '传输协议', value: 'serve: 0o600 UDS / HTTP+SSE；acp: 独立 stdio JSON-RPC 2.0', tone: 'accent' },
          { label: 'PoolStats', value: 'user: 1/6, sys: 4/4（教学模拟示意）', tone: 'default' },
        ],
        logLine: 'attach request acquired user_pool reserved slot',
      },
      {
        id: 'dae-3',
        title: '3. 同一个会话收到两条并发消息，SessionLane 串行护航',
        caption: '同 session_id 请求先进入 SessionLane 串行化（BusyPolicy::{Append, Inject, Interrupt}），再由 lane worker 申请 OriginPools 槽位；ManagedSession::open 通过 for_new_session() 为每个会话分配独立的 ReadFileTracker，杜绝跨会话 FILE_UNCHANGED_STUB 串扰或放行盲改。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'SessionLane · Single-Session Serialization',
            content: 'sess_01 正在执行 Turn A；新到达的 Inject 消息进入 SteerQueue，未被消费时合并降级为 Append 防丢消息；每会话 ReadFileTracker 独立。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'JSONL 并发写', value: '0（Lane 串行保证）', tone: 'success' },
          { label: '等待追踪', value: 'TrackedWaiter RAII', tone: 'accent' },
          { label: '忙时策略', value: 'Append / Inject / Interrupt', tone: 'default' },
        ],
        logLine: 'SessionLane serialized concurrent submit on sess_01',
      },
      {
        id: 'dae-4',
        title: '4. 用户发送 Interrupt 中途抢占',
        caption: '发送 BusyPolicy::Interrupt 协作取消当前活跃后台/慢 turn，并插队至普通 pending 任务之前（is_interrupt = true）；抢占发生在占池之前，等待槽位期间也可被 cancel 中断。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'SessionLane · Interrupt',
            content: 'is_interrupt=true：取消活跃 turn，前台请求插队至普通 pending 任务之前。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '抢占策略', value: 'Interrupt（协作取消 + 插队）', tone: 'accent' },
          { label: '顺序保证', value: '先入 Lane 再占池', tone: 'success' },
          { label: '读状态隔离', value: 'ReadFileTracker 按会话独立', tone: 'default' },
        ],
        logLine: 'Interrupt preempted active turn on sess_01',
      },
      {
        id: 'dae-5',
        title: '5. Daemon 四阶段优雅排空退出',
        caption: 'SpineScheduler::shutdown 执行四阶段 Seal -> Drain -> Grace(5s) -> Cascade；TrackedWaiter RAII Drop 确保 in_flight_work 归零，随后取消 bg_bash_cancel、关闭 MCP（close_all）、清理 worktree 并释放 flock 与 UDS socket。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Daemon · Graceful Drain',
            content: 'Seal 拒绝新提交 -> Drain 等待 in_flight_work 归零（Grace 5s）-> 超时 Cascade 取消并清空挂起队列 -> 零孤儿任务退出。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '在途任务计数', value: 'in_flight_work = 0', tone: 'success' },
          { label: '锁清理', value: 'flock 释放，JSONL 完整', tone: 'success' },
          { label: '全栈演进', value: 's01 -> s13 闭环完成', tone: 'accent' },
        ],
        logLine: 'Daemon drained all TrackedWaiters -> clean shutdown',
      },
    ],
  },
  problem: {
    summary:
      '当 Coding Agent 进化为常驻 Daemon（同时服务多终端 `attach`、定时 Cron 与 IDE ACP）时，并发与状态隔离会暴露四个问题：',
    painPoints: [
      '同会话并发写乱 JSONL 会话树，甚至互相覆盖工作区文件。',
      '共用全局信号量时，后台 Cron/Subagent 风暴会占满槽位，拖慢前台交互（`dd31013` BurstGPT v2.0 `6.0x` 本地实测：User Queue P95 `768.18ms -> 120.33ms` [`8+2`] / `220.83ms` [`6+2+2`]）。',
      '多会话共用 `ReadFileTracker` 会导致 B 会话首读误命中 A 会话的 `FILE_UNCHANGED_STUB`，甚至绕过盲改拦截。',
      '直接 `kill` 进程会留下半截脏状态或泄露在途任务。',
    ],
  },
  solution: {
    summary:
      '在 `orangeagent-spine`、`orangeagent-harness` 与 `orangeagent-cli` 中构建四层保障：',
    keyIdeas: [
      '`SessionLane` 单会话串行 + `BusyPolicy::{Append, Inject, Interrupt}`：先入 lane 再占池，`Inject` 未被活跃 turn 消费时合并降级为 `Append` 防丢消息；默认 `lane_idle_ttl = 300s`，定期按 `(ttl/2).clamp(1s, 60s)` 回收空闲 lane。',
      '`OriginPools` 前后台隔离：`serve` 默认 `elastic(6, 2, 2)`，保留 6 个前台独占槽；`acp`（独立 stdio 进程）默认 `PoolConfig::default()` 即 `4+4+0` 硬隔离。',
      '会话级 `ReadFileTracker` 隔离：Daemon 在 `ManagedSession::open` 调用 `runtime.workspace.for_new_session()`，压缩 `clear_ranges()` 也严格限定在单会话内。',
      '四阶段优雅停机 + `flock` + 运行时 Cron / `doctor`：`Seal -> Drain -> Grace(5s) -> Cascade` 配合 `TrackedWaiter` RAII 与 OS `flock`；Daemon 监听 `0o600` UDS + 可选 TCP HTTP/SSE（`8 MiB` 请求体、`512` 条历史、`256` broadcast、`15s` 心跳）；提供 `schedule_cron`/`list_crons`/`cancel_cron`（`30s` Jitter + 7 天过期，内存态不写回 `cron.json`）；`orangeagent doctor` 支持 `--probe`（`15s` 超时）与 `--refresh-pricing`。',
    ],
  },
  walkthrough: [
    {
      heading: '1. PoolConfig::server_default() —— 6+2+2 弹性隔离（acp 为 4+4+0）',
      filePath: 'crates/orangeagent-spine/src/pools.rs',
      explanation:
        '对比 `elastic(6, 2, 2)` 与 `default() (4, 4, 0)` 及 `serve`/`acp` 各自选用策略：serve 保留 6 个前台专用许可、2 个后台专用许可与 2 个弹性溢出许可，后台最多占用 2+2=4 槽；acp 独立 stdio 进程默认硬隔离。dd31013 本地实测（BurstGPT v2.0，6.0x）：Elastic 前台 P95 240.87ms（-69.2%），仍有 13 条前台请求排队超过 240ms 饿死阈值，保留槽是结构保证而非零延迟承诺。',
      pitfall:
        '如果把 shared_concurrency 设得过大而 reserved 过小，就又退化回全局共享池，失去了防饿死隔离意义。',
    },
    {
      heading: '2. SpineScheduler::submit 与 SessionLane / TrackedWaiter：先入 lane 再占池',
      filePath: 'crates/orangeagent-spine/src/scheduler.rs',
      explanation:
        '请求先经 `SpineScheduler::submit` 进入对应 `session_id` 的 `SessionLane` 排队/注入/抢占，随后 lane worker 才申请 `OriginPools` 槽位；`Inject` 未消费时合并降级为 `Append`，空闲 lane 按 300s TTL 回收，停机走 `Seal -> Drain -> Grace(5s) -> Cascade` 四阶段。每个请求生成 `TrackedWaiter`，Drop 时精确递减 `in_flight_work` 并在归零时触发排空通知。',
      pitfall:
        '千万不要只在正常返回路径手写 `in_flight_work.fetch_sub(1)`，Rust 异步任务随时可能被外层 `select!` 或 `timeout` 丢弃（cancel-drop）。',
    },
    {
      heading: '3. ManagedSession::open 会话隔离 ReadFileTracker',
      filePath: 'crates/orangeagent-cli/src/daemon.rs',
      explanation:
        '`WorkspaceContext::for_new_session()` 保留相同 canonical `root` 与 `extra_read_roots`，但新建空的 `ReadFileTracker`；压缩 `clear_ranges()` 也绑定到单会话，杜绝跨会话 `FILE_UNCHANGED_STUB` 串扰与盲改放行。',
      pitfall:
        'Daemon 多会话绝不能共享 runtime 级 WorkspaceContext 的读追踪器，否则 B 会话首读会误命中 A 会话的未变更桩。',
    },
    {
      heading: '4. DaemonServer、CronScheduler 与 ACP',
      filePath: 'crates/orangeagent-spine/src/transport/daemon.rs',
      explanation:
        '`0o600` UDS、HTTP/SSE `after_seq` 重放（512 条历史、256 broadcast、15s 心跳）、运行时 Cron 的 FNV-1a 30s Jitter 与 7 天过期（内存态不写回 `cron.json`）、ACP JSON-RPC 2.0 的 `session/request_permission` 交互协商。',
      pitfall:
        '运行时新增的 cron 只存内存，进程重启后不会从 cron.json 恢复——不要把它当持久化定时任务。',
    },
    {
      heading: '5. doctor 健康诊断',
      filePath: 'crates/orangeagent-cli/src/doctor.rs',
      explanation:
        '本地环境/SQLite/沙箱/扩展检查，`--probe` 发送最小流式探测（15s 超时），`--refresh-pricing` 拉取并缓存远端定价表。',
      pitfall:
        '--probe 会真实调用模型 API，离线环境下应只跑本地检查项。',
    },
  ],
  changesFromPrev: [
    '在 `orangeagent-spine` 落地 `SpineScheduler`、`SessionLane`、`OriginPools`、`TrackedWaiter`、`ProcessFileLock`、UDS(`0o600`)/HTTP/SSE Daemon 与 ACP JSON-RPC 2.0 传输层。',
    '在 `orangeagent-cli` 与 `orangeagent-harness` 补齐 `ManagedSession` 按会话隔离 `ReadFileTracker`、运行时 Cron 工具（30s Jitter、7 天过期）、`attach` 与 `doctor --probe`/`--refresh-pricing`。',
  ],
  tryIt: {
    description: '在仓库根目录运行并发调度、锁、Cron、Daemon 会话隔离与 Doctor 测试：',
    commands: [
      'cd <orangeagent-repo>',
      'cargo test -p orangeagent-spine lane && cargo test -p orangeagent-spine pools && cargo test -p orangeagent-spine lock',
      'cargo test -p orangeagent-harness audit2_workspace_for_new_session_isolates_read_tracker',
      'cargo test -p orangeagent-cli audit2_daemon_sessions_isolate_read_file_tracker',
      'cargo test -p orangeagent-cli cron && cargo test -p orangeagent-cli doctor',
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
      'OpenAI Codex（`codex-rs/app-server/src/lib.rs`）通过常驻 `app-server` 对外提供多客户端接入（同时支持 stdio、WebSocket 与 control socket）。它把入站请求处理循环与非阻塞出站路由循环彻底拆开，并用 `OutboundControlEvent`（`Opened` / `Closed` / `DisconnectAll`）在两套循环之间协调连接状态，避免共享大锁。',
      '优雅停机层面，Codex 维护了 `ShutdownState`（`requested` / `forced` / `last_logged_running_turn_count`），在收到停机信号后等待活跃 Turn 收口或按超时强制退出。',
      'OrangeAgent 则把并发调度进一步下沉到 `orangeagent-spine` 层的 `SessionLane` + `OriginPools`（专门针对“前台用户 vs 后台 Cron/Subagent”做池隔离，serve 默认 6+2+2、acp 默认 4+4+0）+ 会话级 `ReadFileTracker` 隔离 + RAII `TrackedWaiter` 排空，使本地 CLI、Daemon 与 ACP IDE 复用同一套确定性调度内核。',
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
        dimension: '并发隔离模型',
        orangeAgent: '先入 `SessionLane` 单会话串行再申请 `OriginPools`（`serve` 默认 `6+2+2` 弹性隔离，`acp` 默认 `4+4+0` 硬隔离），且 Daemon 按会话隔离 `ReadFileTracker`',
        codexCli: 'CodexThread SessionIo Actor + app-server 多连接读写分离循环',
      },
      {
        dimension: '优雅停机',
        orangeAgent: '四阶段 `Seal -> Drain -> Grace(5s) -> Cascade` + `TrackedWaiter` RAII Drop 归零唤醒',
        codexCli: 'ShutdownState 追踪运行中 Turn 数量与 DisconnectAll 控制事件',
      },
      {
        dimension: 'IDE / 多端协议',
        orangeAgent: '`0o600` UDS/TCP HTTP+SSE（`attach`）+ 独立 stdio ACP（JSON-RPC 2.0）+ 运行时 Cron（30s Jitter / 7 天过期）+ `doctor --probe/--refresh-pricing`',
        codexCli: 'app-server 支持 stdio / WebSocket / control socket',
      },
    ],
    tradeOffs: [
      'Codex 的 `app-server` 连接与出站路由解耦非常适合高并发 IDE/WebSocket 广播场景；',
      'OrangeAgent 的 `OriginPools` + `SessionLane` + 会话级 `ReadFileTracker` 专门解决了本地常驻 Daemon 场景下“后台定时巡检与前台交互抢资源、踩文件、串读状态”的核心痛点。',
    ],
  },
  deepDive: {
    dataFlow: [
      '外部请求（CLI / attach / ACP / Cron）先入对应 session_id 的 SessionLane 排队/注入/抢占（BusyPolicy::{Append, Inject, Interrupt}）。',
      'lane worker 申请 OriginPools 槽位（serve 默认 6+2+2，acp 默认 4+4+0），再驱动 TurnExecutor（使用会话独立 WorkspaceContext/ReadFileTracker）。',
      'TrackedWaiter 通过 RAII Drop 维护在途计数，Daemon 停机走 Seal -> Drain -> Grace(5s) -> Cascade 四阶段，等待计数归零后释放 flock 与 UDS socket。',
    ],
    contracts: [
      {
        symbol: 'SpineScheduler',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/scheduler.rs',
        responsibility: 'submit 入口：先入 SessionLane 再占 OriginPools，空闲 lane 300s TTL 回收，四阶段优雅停机',
      },
      {
        symbol: 'OriginPools',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/pools.rs',
        responsibility: '提供前台 User、后台 System 与弹性共享三池隔离调度（serve 6+2+2 / acp 4+4+0）',
      },
      {
        symbol: 'SessionLane',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: '保证单会话内 Turn 严格串行并支持 Append / Inject / Interrupt',
      },
      {
        symbol: 'TrackedWaiter',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: 'RAII 追踪在途请求数并在异步取消/异常时安全触发排空通知',
      },
      {
        symbol: 'ProcessFileLock',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lock.rs',
        responsibility: 'OS flock 防 Daemon 双开与 Cron 多进程重入，争抢失败不破坏持有者 lease',
      },
      {
        symbol: 'DaemonServer',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/transport/daemon.rs',
        responsibility: '0o600 UDS + HTTP/SSE 传输（8 MiB 请求体、512 条历史、15s 心跳、after_seq 续传）',
      },
      {
        symbol: 'CronScheduler',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/cron.rs',
        responsibility: '运行时 Cron 工具（30s FNV-1a Jitter、7 天自动过期、内存态不写回 cron.json）',
      },
      {
        symbol: 'ReadFileTracker',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/workspace.rs',
        responsibility: '按会话隔离的读范围/摘要追踪（for_new_session 新建空实例），防 FILE_UNCHANGED_STUB 串扰与盲改放行',
      },
    ],
    decisions: [
      {
        question: '为什么不给所有任务共用一个 tokio::sync::Semaphore，而要拆成 User / System / Shared 三池？',
        choice: '采用 6+2+2 的保留下限 + 弹性溢出双池架构',
        rationale: '后台 Cron 或 Subagent 爆发时如果能占满全部许可，前台用户在终端敲命令就会被无辜卡死；保留池从结构上杜绝后台借用前台槽位。dd31013 本地实测（BurstGPT v2.0，6.0x）：Elastic(6+2+2) 前台 P95 240.87ms（-69.2% vs 共享池 780.90ms），但仍有 13 条前台请求排队超过 240ms——是结构保证，不是零延迟承诺。',
        tradeOff: '当只有后台任务而前台完全空闲时，后台最多只能用到 2+2=4 个槽位（而非全部 10 个），用可控的峰值让渡换取前台保留槽。',
      },
    ],
  },
};
