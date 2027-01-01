import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S01: LessonContent = {
  id: 's01',
  layer: 'L1',
  milestoneId: 's02',
  title: 'The Agent Loop',
  subtitle: '所有 Coding Agent 的心脏只有一个：不断把工具结果喂回模型，直到模型停止调用工具',
  motto: 'One loop is all you need — 模型调工具、回填结果、循环直到停止。',
  oneLineInsight:
    'Coding Agent 并没有神秘的规划魔法：核心只是一个 while 循环——只要模型还返回 ToolCall，就按参数级并发安全性（含流式预执行）跑完工具并把结果追加回 messages[]，直到模型返回 FinishReason::Stop 收口。',
  keySymbols: [
    'AgentLoop',
    'Tool',
    'ConcurrencyMode',
    'StreamingToolExecutor',
    'SteerQueue',
    'HookPhase',
    'RecoveryState',
    'AgentEvent',
    'TurnOutcome',
  ],
  coreSkeleton: `fn agent_loop(messages: &mut Vec<Message>, provider: &dyn LlmProvider) {
    loop {
        // 开启 streaming_tool_execution（默认 true）时，SSE 流生成期间
        // 会通过 StreamingToolExecutor 预派发连续开头的 is_concurrency_safe 调用
        let turn = collect_model_stream(provider, messages);
        if turn.tool_calls.is_empty() {
            break; // FinishReason::Stop，返回 TurnOutcome::Completed
        }

        let results = execute_batches(&turn.tool_calls); // 未预执行的按参数级并发度分批
        messages.extend(results);
        messages.extend(steer_queue.drain_all());
    }
}`,
  simulator: {
    title: 'Agent Loop 实时执行剧场',
    subtitle: '点击 Next 或 Auto-play，观察一轮教学示例的代码修复任务中 messages[] 如何生长并收口',
    stages: ['User 提问', '模型思考 & 调工具', '执行工具', '回填结果 & 再推理', '结束循环'],
    steps: [
      {
        id: 'loop-1',
        title: '1. 用户提出任务，初始化 messages[]',
        caption: '循环尚未开始，messages[] 里只有用户的一句话需求。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '帮我检查 Cargo.toml 里的 serde 版本并加上 derive feature。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Iter', value: 'Iter #0（准备启动）', tone: 'default' },
          { label: 'finish_reason', value: '—', tone: 'default' },
          { label: 'messages.len()', value: '1', tone: 'accent' },
        ],
        logLine: 'AgentLoop::run_turn(turn_id, messages, steer, events, cancel) started',
      },
      {
        id: 'loop-2',
        title: '2. 第 1 轮推理：模型请求调用 read 工具',
        caption: '模型没有直接猜文件内容，而是返回了一个 ToolCall 块（FinishReason::ToolCalls）。若开启流式预执行，JSON 闭合瞬间即可并发派发。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '帮我检查 Cargo.toml 里的 serde 版本并加上 derive feature。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: read(path = "Cargo.toml")',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Iter', value: 'Iter #1', tone: 'accent' },
          { label: 'finish_reason', value: 'FinishReason::ToolCalls（继续循环）', tone: 'warning' },
          { label: '并发判定', value: 'is_concurrency_safe(args) == true', tone: 'default' },
        ],
        logLine: 'provider.stream -> ToolCall { id: "call_01", name: "read" }',
      },
      {
        id: 'loop-3',
        title: '3. 执行工具并把 ToolResult 追加回 messages[]',
        caption: 'Harness 执行 read("Cargo.toml")，拿到真实文件内容并配对写入 tool_call_id = call_01 的结果。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '帮我检查 Cargo.toml 里的 serde 版本并加上 derive feature。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: read(path = "Cargo.toml")',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_01',
            content: '[dependencies]\nserde = "1.0"',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Iter', value: 'Iter #1（工具完成）', tone: 'default' },
          { label: 'SteerQueue', value: '0 条插话', tone: 'default' },
          { label: 'messages.len()', value: '3', tone: 'accent' },
        ],
        logLine: 'tool::read("Cargo.toml") -> ok（教学示例输出）',
      },
      {
        id: 'loop-4',
        title: '4. 第 2 轮推理：模型发起 edit 修改文件',
        caption: '带着真实文件内容回到循环开头，模型决定调用 edit 修改 Cargo.toml；edit 属于 ExclusiveSequential 屏障，串行执行并返回回执。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '帮我检查 Cargo.toml 里的 serde 版本并加上 derive feature。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: read(path = "Cargo.toml")',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_01',
            content: '[dependencies]\nserde = "1.0"',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_02: edit(path = "Cargo.toml")\n  old_text: serde = "1.0"\n  new_text: serde = { version = "1.0", features = ["derive"] }',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_02',
            content: 'edited `Cargo.toml` (1 hunk(s))',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Iter', value: 'Iter #2', tone: 'accent' },
          { label: '执行屏障', value: 'ExclusiveSequential', tone: 'warning' },
          { label: 'messages.len()', value: '5', tone: 'accent' },
        ],
        logLine: 'tool::edit("Cargo.toml") -> 1 hunk applied',
      },
      {
        id: 'loop-5',
        title: '5. 第 3 轮推理：无工具调用，优雅退出循环',
        caption: '模型看到 edit 成功回执后输出纯文本总结（FinishReason::Stop），while 循环自然 break 并返回 TurnOutcome::Completed。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '帮我检查 Cargo.toml 里的 serde 版本并加上 derive feature。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: read("Cargo.toml") -> [dependencies] serde = "1.0"',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_02: edit("Cargo.toml") -> edited (1 hunk(s))',
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: '已完成：已在 Cargo.toml 中为 serde = "1.0" 添加 features = ["derive"]。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Iter', value: 'Iter #3（示例完成）', tone: 'success' },
          { label: 'finish_reason', value: 'FinishReason::Stop（退出循环）', tone: 'success' },
          { label: '说明', value: '教学模拟 · 非实测基准', tone: 'default' },
        ],
        logLine: 'AgentLoop finished -> TurnOutcome::Completed',
      },
    ],
  },
  problem: {
    summary:
      '如果只调一次大模型 API，它只能“口头建议”你改哪几行代码；真正能自己读文件、改代码、跑测试的 Agent，靠的是把“思考 → 行动 → 观察”串成一个闭环：',
    painPoints: [
      '单次问答没有环境反馈：模型看不到真实报错和文件内容，只能凭训练记忆瞎猜。',
      '盲目并发或串行都走不通：单轮吐出多个只读调用时串行太慢；但把写操作和读操作一起乱序并发又会写坏文件。',
      '缺少边界保护容易失控：模型输出残缺 JSON、遭遇限流/529、被 max_tokens 截断、工具连续报错或方向跑偏时，没有有界自愈和中途插话通道就会无限空转。',
    ],
  },
  solution: {
    summary:
      '保持最外层 while 循环极致清晰，在主循环周围挂接正交的工程增强：',
    keyIdeas: [
      '参数级并发判定 + 流式预执行：Tool trait 静态默认 ExclusiveSequential，并支持覆写 is_concurrency_safe(&Value)；StreamingToolExecutor（默认开启）在 SSE 仍在生成后续块时提前并发派发连续开头的安全调用，遇屏障或解析错误立即 seal，取消/异常时协作停止并在 600ms 宽限期后硬 abort。',
      '多层有界自愈（RecoveryState + 工具熔断）：坏 JSON 最多自修 2 次；瞬态重试最多 5 次（指数退避 500ms→32s + 0~25% 抖动，`Retry-After` 上限钳制 60s），连续 3 次 HTTP 529 或非 529 重试耗尽且有备用模型时均会 SwitchToFallback；两段 max_tokens 恢复（先静默升至 65_536，再最多续写 3 次）配合流式 delta 扣留防半截泄漏；同一工具连续失败 3 次注入熔断引导消息。',
      '轮间插话（SteerQueue）、6 阶段 Hook 与结构化可观测事件：排空队列注入纠偏消息；HookPhase 覆盖 6 个生命周期点且 Allow 永不覆盖 Deny/ShortCircuit；AgentEvent 广播 PrefixDrifted / ContextCompacted 等事件，CompactionKind（Full / Micro / PtlTruncate）区分持久化策略。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 核心驱动与 StreamingToolExecutor 边下边执行',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        'AgentLoop::run_turn 保持“发请求 → 收集 ToolCall → 无工具退出、有工具分批执行并追加结果”的主干。当 LoopConfig::streaming_tool_execution 为 true（默认）时，collect_model_stream 边解析 SSE 边把已闭合 JSON 且通过 is_concurrency_safe 的连续前缀调用交给 StreamingToolExecutor 预派发；所有进度与异常均通过 11 种 AgentEvent 变体（含 PrefixDrifted、ContextCompacted）对外广播。',
      pitfall:
        '每轮必须受 LoopConfig::max_iterations（默认 25）约束；流式预执行在遭遇取消或流错误时必须调用 abort_all() 清理在途任务（宽限期 COOPERATIVE_ABORT_GRACE_MS = 600ms），避免泄漏后台写操作。',
    },
    {
      heading: '2. 参数级 is_concurrency_safe 替代纯静态二分',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        'ConcurrencyMode 仅包含 ReadOnlyParallel 与 ExclusiveSequential（默认后者）。但像 bash 这类工具不能简单一刀切，因此 Tool trait 提供 is_concurrency_safe(&self, args: &Value) -> bool（默认回退到 ConcurrencyMode），让 partition_tool_batches 与 StreamingToolExecutor 都能按调用参数决定是否并发。',
      pitfall:
        'ToolResult 必须严格按原来的 tool_call_id 顺序配对回填；只要前面出现一个非并发安全或参数非法的调用，流式预执行必须立即 seal，禁止越过屏障提前执行后续调用。',
    },
    {
      heading: '3. 分层恢复、fallback 可达性与 Retry-After 钳制',
      filePath: 'crates/orangeagent-core/src/recovery.rs',
      explanation:
        'RecoveryState::on_transient_error 在两条路径上返回 SwitchToFallback：① 连续 HTTP 529 达 overloaded_fallback_threshold（默认 3）；② 非 529 可重试错误耗尽 max_transient_retries（默认 5）且存在备用模型时。另有 on_non_retryable_fallback 处理 Auth 401/403 等不可重试错误直接切换。compute_backoff_ms 会把服务端 Retry-After 钳制到 max_retry_after_ms（默认 60_000ms）。面对 max_tokens 截断，loop_runner 先在未升级期间通过 buffer_deltas 扣留流式文本，执行 Stage-1 静默扩容（默认目标 65_536）后再走 Stage-2 最多 3 次续写；同一工具连续失败 3 次则触发工具熔断引导。',
      pitfall:
        '注意 LoopConfig::fallback_model 的旧注释仍只写了“连续 HTTP 529 触发”，排查线上切换行为时务必以 recovery.rs 与 loop_runner.rs 的实际分支为准；此外，持久化层（persist_turn_with_compaction）严格区分 CompactionKind::Full / Micro / PtlTruncate，防止 Micro 覆盖 Full 或丢失 PTL 截断边界。',
    },
    {
      heading: '4. 轮间非阻塞注入中途纠偏（SteerQueue）',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        'SteerQueue 内部用不跨越 .await 的 std::sync::Mutex 包装 VecDeque<String>。当用户在第 5 轮输入纠偏指令时，主循环只需在当前批次所有 ToolResult 追加完毕后调用 drain_all() 排空并追加到消息末尾即可。',
      pitfall:
        '插话消息一定要放在 ToolResult 之后再追加，切忌插在 ToolCall 和 ToolResult 中间。',
    },
  ],
  changesFromPrev: [
    '确立核心心智模型：Agent = 模型推理 + 工具执行的 while 循环。',
    '引入参数级 is_concurrency_safe、StreamingToolExecutor 流式预执行（含 600ms 取消宽限）、SteerQueue（drain_all）。',
    '落地分层恢复（529/重试耗尽双路径 fallback、Retry-After 60s 钳制、两段 max_tokens 恢复 + buffer_deltas 扣留、3 次失败工具熔断）、PrefixDrifted/ContextCompacted 事件及 CompactionKind 三态持久化区分。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行核心循环与恢复策略测试（含非 529 fallback、Retry-After 钳制与流式扣留回归测试）：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-core',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/codex_thread.rs',
      'codex-rs/core/src/session/mod.rs',
      'codex-rs/core/src/session/handlers.rs',
      'codex-rs/core/src/session/turn.rs',
      'codex-rs/protocol/src/protocol.rs',
    ],
    keySymbols: [
      'CodexThread',
      'SessionIo',
      'Submission',
      'submission_loop',
      'run_turn',
      'EventMsg',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/codex_thread.rs',
        url: codexBlobUrl('codex-rs/core/src/codex_thread.rs'),
      },
      {
        label: 'codex-rs/core/src/session/handlers.rs',
        url: codexBlobUrl('codex-rs/core/src/session/handlers.rs'),
      },
      {
        label: 'codex-rs/core/src/session/turn.rs',
        url: codexBlobUrl('codex-rs/core/src/session/turn.rs'),
      },
      {
        label: 'codex-rs/protocol/src/protocol.rs',
        url: codexBlobUrl('codex-rs/protocol/src/protocol.rs'),
      },
    ],
    howCodexWorks: [
      '在 OpenAI Codex (`codex-rs`) 中，主循环并不是一个直接由调用方 await 到结束的函数，而是一个常驻后台的 Actor 状态机（`SessionIo`）。外部 TUI 或 App Server 持有 `CodexThread` 句柄，只能通过 `submit(op)` 把操作包装成带 `id` 和追踪上下文的 `Submission` 塞进发送队列 `tx_sub`。',
      '后台常驻的 `submission_loop`（位于 `session/handlers.rs`）用 `tokio::select!` 同时监听三路信号：用户新提交的 `Submission`、多智能体邮箱消息以及停机信号。每收到一条 `UserTurn` 操作，就驱动 `run_turn` 执行 ReAct 循环，并把每一步产生的结果封装成带关联 `id` 的 `Event { id, msg: EventMsg }` 推回 `rx_event`，由前端调用 `next_event()` 消费渲染。',
      '相比之下，OrangeAgent 的 `AgentLoop::run_turn` 更像一个轻量的库函数：接收 `EventSink` 与无阻塞的 `SteerQueue`（`Arc<Mutex<VecDeque<String>>>`），在单轮工具批次结束后直接排空插话队列进入下一轮，省去了 Actor 邮箱协议的样板代码，让核心循环逻辑一屏可读。',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/codex_thread.rs & session/mod.rs',
      code: `pub struct CodexThread {
    pub(crate) session: Arc<Session>,
    pub(crate) io: SessionIo,
}

pub(crate) struct SessionIo {
    pub(crate) tx_sub: Sender<Box<Submission>>,
    pub(crate) rx_event: Receiver<Event>,
    pub(crate) agent_status: watch::Receiver<AgentStatus>,
    pub(crate) session_loop_termination: SessionLoopTermination,
}

// 调用方提交指令，后台 submission_loop 驱动 run_turn 后推回 Event
// CodexThread::submit(&self, op: Op) -> io.tx_sub.send(...)
// CodexThread::next_event(&self) -> io.rx_event.recv().await`,
    },
    architectureContrast: [
      {
        dimension: '循环拓扑模型',
        orangeAgent: '库函数式异步循环：AgentLoop::run_turn 直接在调用协程内推进（支持 StreamingToolExecutor 流式预派发）',
        codexCli: 'Actor 双通道模型：CodexThread 通过 SessionIo (tx_sub / rx_event) 与后台 submission_loop 解耦',
      },
      {
        dimension: '中途插话 / 取消',
        orangeAgent: 'SteerQueue (Arc<Mutex<VecDeque<String>>>, drain_all) 轮间排空 + CancellationToken',
        codexCli: '一切控制（输入、中断、审批）均统一封装为 Op -> Submission 入队，由 tokio::select! 多路复用',
      },
      {
        dimension: '事件关联性',
        orangeAgent: '广播 11 种强类型 AgentEvent（含 PrefixDrifted / ContextCompacted / RecoveryTriggered）给 EventSink',
        codexCli: '每条 Event 携带对应 Submission 的 id 与 EventMsg，天然支持多客户端与远程 App Server',
      },
    ],
    tradeOffs: [
      'Codex 的 SQ/EQ Actor 模型天生适配多客户端（TUI、VS Code 扩展、远程桌面端同时连接同一个后台 Session），但需要维护完整的 Submission/Event 协议枚举与生命周期管理；',
      'OrangeAgent 在早期核心层把循环收敛为轻量函数 + SteerQueue，让学习者先看清 ReAct 本质，到后续 Daemon/ACP 阶段再在外层包上多端传输协议。',
    ],
  },
  deepDive: {
    dataFlow: [
      '触发 BeforeTurn Hook 后进入 loop（上限 max_iterations，默认 25），调用 BeforeModelCall 并启动流式输出（未完成 max_tokens 升级时启用 buffer_deltas 扣留）。',
      'SSE 流生成期间，StreamingToolExecutor 预派发连续开头的 is_concurrency_safe 工具调用；流结束后若发生 max_tokens 截断则先静默扩容（默认 65_536）再走最多 3 次续写；若为无工具正常结束则触发 AfterTurn 并返回 TurnOutcome::Completed。',
      '其余未预执行 ToolCall 由 partition_tool_batches 按参数级 is_concurrency_safe 分批执行，经 BeforeToolUse / AfterToolUse Hook（Allow 永不覆盖 Deny/ShortCircuit）、3 次连续失败熔断检查与 SteerQueue::drain_all() 后进入下一轮；压缩状态按 CompactionKind（Full / Micro / PtlTruncate）持久化。',
    ],
    contracts: [
      {
        symbol: 'AgentLoop',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: '驱动 ReAct 多轮循环、分批与流式执行工具、分层恢复及广播 AgentEvent',
      },
      {
        symbol: 'StreamingToolExecutor',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/streaming_executor.rs',
        responsibility: '在 SSE 生成期间预派发连续开头的并发安全调用，异常或取消时协作终止（600ms 宽限）',
      },
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '定义工具 Schema、静态 ConcurrencyMode（ReadOnlyParallel / ExclusiveSequential）与参数级 is_concurrency_safe',
      },
      {
        symbol: 'SteerQueue',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: '跨线程无阻塞投递用户中途纠偏指令（push / drain_all / is_empty）',
      },
      {
        symbol: 'RecoveryState',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/recovery.rs',
        responsibility: '管控坏 JSON 自愈、指数退避与 Retry-After 钳制、529/耗尽双路径 fallback 及两段 max_tokens 恢复',
      },
      {
        symbol: 'AgentEvent',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/events.rs',
        responsibility: '11 种强类型运行时事件（含 PrefixDrifted、ContextCompacted、RecoveryTriggered）',
      },
      {
        symbol: 'TurnOutcome',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/outcome.rs',
        responsibility: '单轮终止结果：Completed / Interrupted / Failed',
      },
    ],
    decisions: [
      {
        question: '为什么不让模型自己决定哪些工具可以并发？',
        choice: '由工具声明静态 ConcurrencyMode（默认 ExclusiveSequential），并允许通过 is_concurrency_safe(&Value) 按参数 opt-in 并发',
        rationale: '减轻模型 Prompt 负担，同时在运行时层面保证写操作与非安全参数不会被并发踩踏。',
        tradeOff: '同一轮里如果“读-写-读”交错，会分成 3 个批次推进，且流式预执行会在遇到首个写屏障时 seal。',
      },
    ],
  },
};
