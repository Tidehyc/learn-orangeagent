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
    'Coding Agent 并没有神秘的规划魔法：核心只是一个 while 循环——只要模型还返回 tool_use，就执行工具并把结果追加回 messages[]，直到模型输出纯文本结束。',
  keySymbols: ['AgentLoop', 'Tool', 'ConcurrencyMode', 'SteerQueue', 'HookPhase'],
  coreSkeleton: `fn agent_loop(messages: &mut Vec<Message>, provider: &dyn LlmProvider) {
    loop {
        let reply = provider.stream(messages);
        messages.push(reply.assistant_message());

        if reply.tool_calls.is_empty() {
            break; // stop_reason == end_turn，任务收口
        }

        let results = execute_tools(&reply.tool_calls);
        messages.extend(results);
        messages.extend(steer_queue.drain_all());
    }
}`,
  simulator: {
    title: 'Agent Loop 实时执行剧场',
    subtitle: '点击 Next 或 Auto-play，观察一轮真实的代码修复任务中 messages[] 如何一步步生长并收口',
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
          { label: 'Loop Turn', value: 'Turn #0（准备启动）', tone: 'default' },
          { label: 'stop_reason', value: '—', tone: 'default' },
          { label: 'messages.len()', value: '1', tone: 'accent' },
        ],
        logLine: 'AgentLoop::run_turn(user_prompt) started',
      },
      {
        id: 'loop-2',
        title: '2. 第 1 轮推理：模型请求调用 read 工具',
        caption: '模型没有直接猜文件内容，而是返回了一个 tool_use 块（stop_reason = tool_calls）。循环继续！',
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
          { label: 'Loop Turn', value: 'Turn #1', tone: 'accent' },
          { label: 'stop_reason', value: 'tool_calls（继续循环）', tone: 'warning' },
          { label: '并发模式', value: 'ReadOnlyParallel', tone: 'default' },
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
          { label: 'Loop Turn', value: 'Turn #1（工具完成）', tone: 'default' },
          { label: 'SteerQueue', value: '0 条插话', tone: 'default' },
          { label: 'messages.len()', value: '3', tone: 'accent' },
        ],
        logLine: 'tool::read("Cargo.toml") -> ok (28 bytes)',
      },
      {
        id: 'loop-4',
        title: '4. 第 2 轮推理：模型发起 edit 修改文件',
        caption: '带着真实文件内容回到循环开头，模型决定调用 edit 修改 Cargo.toml，并拿到修改成功回执。',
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
            content: 'call_02: edit(path = "Cargo.toml")\n  old: serde = "1.0"\n  new: serde = { version = "1.0", features = ["derive"] }',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_02',
            content: 'Updated Cargo.toml (1 hunk applied)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Turn', value: 'Turn #2', tone: 'accent' },
          { label: '执行屏障', value: 'ExclusiveSequential', tone: 'warning' },
          { label: 'messages.len()', value: '5', tone: 'accent' },
        ],
        logLine: 'tool::edit("Cargo.toml") -> 1 hunk applied',
      },
      {
        id: 'loop-5',
        title: '5. 第 3 轮推理：无工具调用，优雅退出循环',
        caption: '模型看到 edit 成功回执后输出纯文本总结（stop_reason = stop），while 循环自然 break 并返回最终结果。',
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
            content: 'call_02: edit("Cargo.toml") -> Updated (1 hunk applied)',
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: '已完成：已在 Cargo.toml 中为 serde = "1.0" 添加 features = ["derive"]。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Turn', value: 'Turn #3（完成）', tone: 'success' },
          { label: 'stop_reason', value: 'FinishReason::Stop（退出循环）', tone: 'success' },
          { label: '总耗时', value: '3 turns · 零错误', tone: 'default' },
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
      '盲目并发或串行都走不通：单轮吐出多个 read 时串行太慢；但把 edit 和 read 一起乱序并发又会写坏文件。',
      '缺少边界保护容易失控：模型一旦输出残缺 JSON 参数、陷入死循环或长任务方向跑偏，没有有界自愈和中途插话通道就会无限空转。',
    ],
  },
  solution: {
    summary:
      '把 AgentLoop 收敛成“极简闭环 + 并发调度 + 边界保护”三层正交设计：',
    keyIdeas: [
      '极简 ReAct 主循环闭环：每轮发请求 → 收集 ToolCall → 执行工具并将 ToolResult 回填进 messages[]，直到无新工具调用才退出，让模型基于真实反馈持续迭代。',
      '只读并发、变更串行：工具声明自己是只读还是状态变更，主循环自动把连续只读工具合并并发执行（join_all），遇到写操作自动串行。',
      '有界自愈与中途纠偏：坏 JSON 参数包装成错误 ToolResult 喂回模型自修并严格限制最大重试次数，配合 max_iterations 防死循环，并通过 SteerQueue 在当前工具批次完成后无感注入用户纠偏（Hook 扩展点亦统一挂在轮次/工具边界）。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 核心驱动就是上面那十几行 loop',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        '在参考实现 OrangeAgent 中，AgentLoop 做的事情和上面展示的极简骨架一模一样：发请求 → 收集 ToolCall → 没工具就退出，有工具就执行并追加结果。所有日志、审批和 UI 渲染都通过事件流往外广播，绝不把业务耦合进循环体。',
      pitfall:
        '每轮必须严格设置 max_iterations 上限；否则当模型陷入“改错 → 测试失败 → 再改错”的死胡同时，账单会一直烧下去。',
    },
    {
      heading: '2. 连续只读并发，遇到写操作自动串行',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        '模型经常一轮同时请求 read 三个文件。主循环按工具声明的 ConcurrencyMode 把相邻的只读工具打包进 join_all 并发跑完，再串行执行 edit 或 bash，既快又不会踩踏工作区。',
      pitfall:
        'ToolResult 必须严格按原来的 tool_call_id 顺序配对回填，否则模型接口会直接报协议校验错误。',
    },
    {
      heading: '3. 轮间非阻塞注入中途纠偏（SteerQueue）',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        '当用户在 Agent 跑第 5 轮时输入“别改这个文件了，去查另一个”，主循环只需在所有 ToolResult 追加完毕后，把 SteerQueue 里的消息排空追加到末尾即可。',
      pitfall:
        '插话消息一定要放在 ToolResult 之后再追加，切忌插在 ToolCall 和 ToolResult 中间。',
    },
  ],
  changesFromPrev: [
    '确立全站第一课的核心心智模型：Agent = 模型推理 + 工具执行的 while 循环。',
    '打通并发只读分批、有界坏参数自愈与 SteerQueue 中途插话。',
  ],
  tryIt: {
    description: '在 OrangeAgent 参考仓库中运行核心循环测试，亲眼看一次多轮工具闭环：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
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
        orangeAgent: '库函数式异步循环：AgentLoop::run_turn 直接在调用协程内推进',
        codexCli: 'Actor 双通道模型：CodexThread 通过 SessionIo (tx_sub / rx_event) 与后台 submission_loop 解耦',
      },
      {
        dimension: '中途插话 / 取消',
        orangeAgent: 'SteerQueue (Arc<Mutex<VecDeque>>) 轮间排空 + CancellationToken',
        codexCli: '一切控制（输入、中断、审批）均统一封装为 Op -> Submission 入队，由 tokio::select! 多路复用',
      },
      {
        dimension: '事件关联性',
        orangeAgent: '广播轻量 AgentEvent 给当前 Turn 的 EventSink',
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
      '触发 BeforeTurn Hook 后进入 loop，调用 BeforeModelCall 并请求模型流式输出。',
      '若模型未返回 ToolCall，则触发 AfterTurn 并返回最终文本。',
      '若有 ToolCall，按只读并发/变更串行分批执行，收集 ToolResult 后排空 SteerQueue 进入下一轮。',
    ],
    contracts: [
      {
        symbol: 'AgentLoop',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: '驱动 ReAct 多轮循环、分批执行工具并广播 AgentEvent',
      },
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '定义工具 Schema、并发模式（ReadOnlyParallel / ExclusiveSequential）与执行入口',
      },
      {
        symbol: 'SteerQueue',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: '跨线程无阻塞投递用户中途纠偏指令',
      },
      {
        symbol: 'RecoveryState',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/recovery.rs',
        responsibility: '限制坏 JSON 自愈与瞬态重试次数，防止死循环',
      },
    ],
    decisions: [
      {
        question: '为什么不让模型自己决定哪些工具可以并发？',
        choice: '由每个工具静态声明 ConcurrencyMode，循环自动对相邻只读调用并发',
        rationale: '减轻模型 Prompt 负担，同时在运行时层面绝对保证写操作不会被并发踩踏。',
        tradeOff: '同一轮里如果“读-写-读”交错，会分成 3 个批次串行推进。',
      },
    ],
  },
};
