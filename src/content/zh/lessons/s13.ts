import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S13: LessonContent = {
  id: 's13',
  layer: 'L5',
  milestoneId: 's14',
  title: 'Concurrency & Daemon',
  subtitle: '会话串行 Lane、前后台隔离 OriginPools 与 Daemon/ACP 多端守护：既绝不互相踩踏，也绝不被后台任务饿死',
  motto: 'Isolate lanes per session, isolate pools by origin — 同会话串行保序，跨会话与前后台按池隔离。',
  oneLineInsight:
    '当多个终端、定时 Cron 和 IDE 插件同时向同一个本地 Agent 发起请求时，最大的风险是“同会话并发写坏 JSONL”以及“后台 Cron 任务把前台用户槽位占满”；用每会话一条串行 Lane 保证单会话内严格有序（并支持 Interrupt 抢占），再用前后台物理隔离的 OriginPools（6+2+2）调度多会话并发，就能稳稳撑起常驻 Daemon 与 ACP IDE 协议。',
  keySymbols: ['SessionLane', 'OriginPools', 'PoolConfig', 'TrackedWaiter', 'DaemonServer'],
  coreSkeleton: `// 默认服务端弹性隔离池：6 个前台用户槽 + 2 个后台 Cron/Subagent 槽 + 2 个弹性溢出槽
let config = PoolConfig::server_default(); // elastic(6, 2, 2)

// 单会话内严格经由 SessionLane 串行推进；支持 User 打断抢占与轮间 Inject 合并
let permit = origin_pools.acquire(origin, cancel).await?;
let receipt = spine_scheduler.submit(turn_request).await?;
// Daemon 通过 UDS / SSE 与 ACP (JSON-RPC) 同时服务 CLI、Cron 与 IDE 插件`,
  simulator: {
    title: '双池调度、Lane 串行与 Daemon 抢占剧场',
    subtitle: '点击 Next，观察后台 Cron 风暴如何被 OriginPools 隔离，以及前台用户在 SessionLane 上如何抢占正在运行的后台任务',
    stages: ['后台 Cron 满载', '前台用户直通', '同会话 Lane 排队', 'User 中途抢占', '优雅排空收口'],
    steps: [
      {
        id: 'dae-1',
        title: '1. 定时 Cron 瞬间拉起 4 个后台巡检任务',
        caption: 'Daemon 里的 Cron 调度器同时触发 4 个代码巡检，OriginPools(6+2+2) 只把它们放进后台 system_pool(2) + shared(2)，前台 6 个 user_pool 槽位纹丝不动。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'OriginPools · Background Burst',
            content: 'system_pool: 2/2 occupied | shared_pool: 2/2 occupied | user_pool: 0/6 (100% 保留给前台)',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前台保留槽', value: '6 / 6 可用（零饿死）', tone: 'success' },
          { label: '后台并发', value: '4 running (2+2)', tone: 'accent' },
          { label: '进程互斥', value: 'flock 防双开锁已持有', tone: 'default' },
        ],
        logLine: 'OriginPools: 4 background tasks isolated from user_pool',
      },
      {
        id: 'dae-2',
        title: '2. 开发者在 IDE (ACP) 发起新会话提问，0ms 秒进前台池',
        caption: '尽管后台正跑着 4 个重型巡检，IDE 通过 ACP 协议发来的前台请求直接拿到 user_pool 保留槽位，完全无需排队。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'IDE (ACP) -> user_pool #1',
            content: '帮我解释 crates/orangeagent-spine/src/lane.rs 的排空逻辑。',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Daemon -> ACP Stream',
            content: '立即响应中（user_pool 独占通道，延迟 < 5ms）...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前台响应', value: '立即调度（0 排队）', tone: 'success' },
          { label: '传输协议', value: 'ACP (JSON-RPC) / UDS+SSE', tone: 'accent' },
          { label: 'PoolStats', value: 'user: 1/6, sys: 4/4', tone: 'default' },
        ],
        logLine: 'ACP request acquired user_pool slot immediately',
      },
      {
        id: 'dae-3',
        title: '3. 同一个会话收到两条并发消息，SessionLane 串行护航',
        caption: '同一 session_id 下，后台提醒和用户新消息同时到达。SessionLane 保证单会话同一时刻只有一个 Turn 在改 JSONL，绝不并发踩踏。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'SessionLane · Single-Session Serialization',
            content: 'sess_01 正在执行 Turn A；新到达的 Inject 消息自动进入 SteerQueue 或排队等待 TrackedWaiter。',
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
        title: '4. 用户发送 Interrupt 抢占，随后 Daemon 优雅排空退出',
        caption: '当用户按下中断或发起更高优先级指令时，Lane 取消当前后台 Turn 并优先切换前台；收到 SIGTERM 时 TrackedWaiter 计数归零后 Notify 唤醒停机。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Daemon · Graceful Drain',
            content: 'is_interrupt=true 抢占成功 -> 停机信号到达 -> in_flight_work 归零 -> drain_notify 唤醒，零孤儿任务退出。',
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
      '当 Coding Agent 从单次 CLI 命令进化成常驻后台的 Daemon（同时服务 CLI、IDE 插件与定时 Cron）时，并发控制会暴露出三个致命问题：',
    painPoints: [
      '两个请求同时操作同一个 session_id，会并发写乱 JSONL 会话树，甚至让两个 Turn 互相覆盖工作区文件。',
      '共用一个全局信号量时，一次后台 Cron 或批量 Subagent 风暴会把所有并发槽位占满，导致前台用户发句话都要等几分钟（饿死）。',
      '服务重启或 Ctrl+C 停机时，如果直接 kill 进程，正在落盘的会话和等待结果的客户端会留下半截脏状态。',
    ],
  },
  solution: {
    summary:
      '在 orangeagent-spine 与 orangeagent-cli 中构建“Lane 会话串行 + OriginPools 前后台双池 + Daemon 多端协议”：',
    keyIdeas: [
      'SessionLane 单会话串行：每个活跃 session_id 拥有独立 Lane，保证单会话内严格串行执行，支持 Append（排队）、Inject（轮间注入）与 Interrupt（前台抢占）。',
      'OriginPools 双池隔离（6+2+2）：区分前台 User 与后台 System 来源，默认 6 个用户独占槽 + 2 个系统槽 + 2 个弹性共享槽，彻底杜绝后台任务饿死前台交互。',
      'TrackedWaiter 优雅排空：用 RAII Drop 计数追踪所有在途请求，确保停机前排空落盘、零脏状态（另配 flock 文件锁防 Daemon 双开，并对外统一提供 UDS/SSE 与 ACP IDE 协议）。',
    ],
  },
  walkthrough: [
    {
      heading: '1. PoolConfig::server_default() —— 6+2+2 弹性物理隔离',
      filePath: 'crates/orangeagent-spine/src/pools.rs',
      explanation:
        'OriginPools 为前台 User 保留 6 个专用 Semaphore 许可，为后台 Cron/Subagent 保留 2 个专用许可，外加 2 个谁先忙谁借用的弹性溢出许可。即使后台突发起 20 个任务，最多也只能占用 2+2=4 个槽位，前台的 6 个快速通道永远畅通。',
      pitfall:
        '如果把 shared_concurrency 设得过大而 reserved 过小，就又退化回全局共享池，失去了防饿死隔离意义。',
    },
    {
      heading: '2. TrackedWaiter：用 RAII 保证在途计数绝不泄露',
      filePath: 'crates/orangeagent-spine/src/lane.rs',
      explanation:
        '每个提交到 SessionLane 的请求都会生成一个 TrackedWaiter，构造时原子递增 `in_flight_work`，无论正常 resolve 还是因为超时/panic/取消被 Drop，都会在 Drop 里精确递减一次并在归零时触发 `drain_notify.notify_waiters()`。',
      pitfall:
        '千万不要只在正常返回路径手写 `in_flight_work.fetch_sub(1)`，Rust 异步任务随时可能被外层 `select!` 或 `timeout` 丢弃（cancel-drop）。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-spine 中落地 SessionLane（串行/注入/抢占）、OriginPools（6+2+2）、flock 文件锁以及 Daemon / ACP IDE 传输层。',
    '在 orangeagent-cli 中接通 Daemon 启动入口与 Cron 定时调度，达成 13 课完整架构闭环。',
  ],
  tryIt: {
    description: '运行 orangeagent-spine 的 Lane 抢占与 OriginPools 隔离测试：',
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
      'OpenAI Codex（`codex-rs/app-server/src/lib.rs`）通过常驻 `app-server` 对外提供多客户端接入（同时支持 stdio、WebSocket 与 control socket）。它把入站请求处理循环与非阻塞出站路由循环彻底拆开，并用 `OutboundControlEvent`（`Opened` / `Closed` / `DisconnectAll`）在两套循环之间协调连接状态，避免共享大锁。',
      '优雅停机层面，Codex 维护了 `ShutdownState`（`requested` / `forced` / `last_logged_running_turn_count`），在收到停机信号后等待活跃 Turn 收口或按超时强制退出。',
      'OrangeAgent 则把并发调度进一步下沉到 `orangeagent-spine` 层的 `SessionLane` + `OriginPools`（专门针对“前台用户 vs 后台 Cron/Subagent”做 6+2+2 池隔离）+ RAII `TrackedWaiter` 排空，使本地 CLI、Daemon 与 ACP IDE 复用同一套确定性调度内核。',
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
        orangeAgent: 'SessionLane 单会话串行 + OriginPools(6+2+2) 前后台双池物理隔离',
        codexCli: 'CodexThread SessionIo Actor + app-server 多连接读写分离循环',
      },
      {
        dimension: '优雅停机',
        orangeAgent: 'TrackedWaiter RAII Drop 计数归零 + drain_notify 唤醒',
        codexCli: 'ShutdownState 追踪运行中 Turn 数量与 DisconnectAll 控制事件',
      },
      {
        dimension: 'IDE / 多端协议',
        orangeAgent: '本地 UDS/SSE + ACP (JSON-RPC) + Cron 定时唤醒',
        codexCli: 'app-server 支持 stdio / WebSocket / control socket',
      },
    ],
    tradeOffs: [
      'Codex 的 `app-server` 连接与出站路由解耦非常适合高并发 IDE/WebSocket 广播场景；',
      'OrangeAgent 的 `OriginPools` + `SessionLane` 专门解决了本地常驻 Daemon 场景下“后台定时巡检与前台交互抢资源、踩文件”的核心痛点。',
    ],
  },
  deepDive: {
    dataFlow: [
      '外部请求（CLI / ACP / Cron）先经 OriginPools 按来源申请 User 或 System 并发槽位。',
      '拿到槽位后进入对应 session_id 的 SessionLane，按顺序或 Interrupt 抢占驱动 TurnExecutor。',
      'TrackedWaiter 通过 RAII Drop 维护在途计数，Daemon 停机时等待计数归零后安全释放 flock。',
    ],
    contracts: [
      {
        symbol: 'OriginPools',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/pools.rs',
        responsibility: '提供前台 User、后台 System 与弹性共享三池隔离调度',
      },
      {
        symbol: 'SessionLane',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: '保证单会话内 Turn 严格串行并支持 Steer 与 Interrupt 抢占',
      },
      {
        symbol: 'TrackedWaiter',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/lane.rs',
        responsibility: 'RAII 追踪在途请求数并在异步取消/异常时安全触发排空通知',
      },
    ],
    decisions: [
      {
        question: '为什么不给所有任务共用一个 tokio::sync::Semaphore，而要拆成 User / System / Shared 三池？',
        choice: '采用 6+2+2 的保留下限 + 弹性溢出双池架构',
        rationale: '后台 Cron 或 Subagent 爆发时如果能占满全部许可，前台用户在终端敲命令就会被无辜卡死；保留池从物理上杜绝饿死。',
        tradeOff: '当只有后台任务而前台完全空闲时，后台最多只能用到 2+2=4 个槽位（而非全部 10 个），用可控的峰值让渡换取前台 100% 响应性。',
      },
    ],
  },
};
