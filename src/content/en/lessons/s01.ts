import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S01: LessonContent = {
  id: 's01',
  layer: 'L1',
  milestoneId: 's02',
  title: 'The Agent Loop',
  subtitle: 'At the heart of every Coding Agent is a single loop: keep feeding tool results back to the model until it stops calling tools',
  motto: 'One loop is all you need — model calls tools, results flow back, repeat until done.',
  oneLineInsight:
    'There is no mysterious planning magic inside a Coding Agent: the core is just a while loop—as long as the model returns tool_use, execute the tools and append their results to messages[], until the model outputs plain text and exits.',
  keySymbols: ['AgentLoop', 'Tool', 'ConcurrencyMode', 'SteerQueue', 'HookPhase'],
  coreSkeleton: `fn agent_loop(messages: &mut Vec<Message>, provider: &dyn LlmProvider) {
    loop {
        let reply = provider.stream(messages);
        messages.push(reply.assistant_message());

        if reply.tool_calls.is_empty() {
            break; // stop_reason == end_turn, task complete
        }

        let results = execute_tools(&reply.tool_calls);
        messages.extend(results);
        messages.extend(steer_queue.drain_all());
    }
}`,
  simulator: {
    title: 'Agent Loop Live Execution Theater',
    subtitle: 'Click Next or Auto-play to watch how messages[] grows and converges during a real code-fix task',
    stages: ['User Prompt', 'Model Thinks & Calls Tool', 'Execute Tool', 'Feed Result & Re-reason', 'Exit Loop'],
    steps: [
      {
        id: 'loop-1',
        title: '1. User submits task; initialize messages[]',
        caption: 'Before the loop starts, messages[] contains only the user’s single-sentence request.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Check the serde version in Cargo.toml and add the derive feature.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Turn', value: 'Turn #0 (Ready)', tone: 'default' },
          { label: 'stop_reason', value: '—', tone: 'default' },
          { label: 'messages.len()', value: '1', tone: 'accent' },
        ],
        logLine: 'AgentLoop::run_turn(user_prompt) started',
      },
      {
        id: 'loop-2',
        title: '2. Turn 1 reasoning: model requests the read tool',
        caption: 'Instead of guessing file contents, the model emits a tool_use block (stop_reason = tool_calls). The loop continues!',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Check the serde version in Cargo.toml and add the derive feature.',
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
          { label: 'stop_reason', value: 'tool_calls (continue loop)', tone: 'warning' },
          { label: 'Concurrency Mode', value: 'ReadOnlyParallel', tone: 'default' },
        ],
        logLine: 'provider.stream -> ToolCall { id: "call_01", name: "read" }',
      },
      {
        id: 'loop-3',
        title: '3. Execute tool and append ToolResult to messages[]',
        caption: 'The harness runs read("Cargo.toml"), gets the real file contents, and pairs them with tool_call_id = call_01.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Check the serde version in Cargo.toml and add the derive feature.',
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
          { label: 'Loop Turn', value: 'Turn #1 (Tool done)', tone: 'default' },
          { label: 'SteerQueue', value: '0 steering msgs', tone: 'default' },
          { label: 'messages.len()', value: '3', tone: 'accent' },
        ],
        logLine: 'tool::read("Cargo.toml") -> ok (28 bytes)',
      },
      {
        id: 'loop-4',
        title: '4. Turn 2 reasoning: model invokes edit to update the file',
        caption: 'Back at the top of the loop with the real file contents, the model calls edit on Cargo.toml and receives a confirmation.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Check the serde version in Cargo.toml and add the derive feature.',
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
          { label: 'Execution Barrier', value: 'ExclusiveSequential', tone: 'warning' },
          { label: 'messages.len()', value: '5', tone: 'accent' },
        ],
        logLine: 'tool::edit("Cargo.toml") -> 1 hunk applied',
      },
      {
        id: 'loop-5',
        title: '5. Turn 3 reasoning: no tool calls, graceful loop exit',
        caption: 'Seeing the successful edit receipt, the model outputs a plain-text summary (stop_reason = stop); the while loop breaks cleanly and returns.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Check the serde version in Cargo.toml and add the derive feature.',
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
            content: 'Done: added features = ["derive"] to serde = "1.0" in Cargo.toml.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Loop Turn', value: 'Turn #3 (Completed)', tone: 'success' },
          { label: 'stop_reason', value: 'FinishReason::Stop (exit loop)', tone: 'success' },
          { label: 'Total Cost', value: '3 turns · 0 errors', tone: 'default' },
        ],
        logLine: 'AgentLoop finished -> TurnOutcome::Completed',
      },
    ],
  },
  problem: {
    summary:
      'A single LLM API call can only "verbally suggest" which lines to change. An Agent that actually reads files, edits code, and runs tests relies on chaining "Think → Act → Observe" into a closed loop:',
    painPoints: [
      'Single-turn Q&A has no environment feedback: the model cannot see real compiler errors or file contents and can only guess from training memory.',
      'Blind concurrency or pure serialization both fail: running multiple reads serially is too slow, while running edit and read concurrently out-of-order corrupts files.',
      'Lack of boundary guards leads to runaway loops: if the model emits malformed JSON args, gets stuck in a spin, or drifts off-course on a long task, missing bounded self-healing and mid-run steering causes infinite spinning.',
    ],
  },
  solution: {
    summary:
      'Converge AgentLoop onto three orthogonal layers: "minimal closed loop + concurrency scheduling + boundary guards":',
    keyIdeas: [
      'Minimal ReAct loop closure: each turn sends a request → collects ToolCalls → executes tools and appends ToolResults back into messages[], exiting only when no new tool calls remain so the model iterates on real feedback.',
      'Parallel reads, sequential mutations: tools declare whether they are read-only or state-mutating; the loop automatically batches contiguous read-only calls concurrently (join_all) and serializes writes.',
      'Bounded self-healing & mid-run steering: malformed JSON args are wrapped as error ToolResults for self-correction with strict max retries, paired with max_iterations to prevent infinite loops and SteerQueue to inject user corrections between turns (with Hook extension points attached cleanly at turn/tool boundaries).',
    ],
  },
  walkthrough: [
    {
      heading: '1. The core driver is literally those dozen lines of loop',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        'In the reference implementation OrangeAgent, AgentLoop does the exact same thing as the minimal skeleton above: send request → collect ToolCalls → exit if none, otherwise execute tools and append results. Logging, approvals, and UI rendering are broadcast outward via an event stream without coupling business logic into the loop.',
      pitfall:
        'Always enforce a strict max_iterations cap per run; otherwise, if the model gets stuck in an "edit bug → test fails → edit bug" cycle, your API bill will burn indefinitely.',
    },
    {
      heading: '2. Batch contiguous read-only calls, serialize writes',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        'Models often request reading three files in a single turn. The main loop groups adjacent read-only tools by their declared ConcurrencyMode into join_all, then executes edit or bash sequentially—fast without trashing the workspace.',
      pitfall:
        'ToolResult entries must be paired back in the exact original tool_call_id order, or the model API will reject the request with a protocol validation error.',
    },
    {
      heading: '3. Non-blocking inter-turn steering (SteerQueue)',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        'When a user types "stop editing this file, check the other one instead" on turn 5, the main loop simply drains SteerQueue and appends those messages after all ToolResults are recorded.',
      pitfall:
        'Steering messages must be appended after ToolResults—never insert them between a ToolCall and its corresponding ToolResult.',
    },
  ],
  changesFromPrev: [
    'Established the core mental model of Lesson 1: Agent = while loop over model reasoning + tool execution.',
    'Wired concurrent read-only batching, bounded bad-arg self-healing, and SteerQueue mid-run steering.',
  ],
  tryIt: {
    description: 'Run the core loop tests in the OrangeAgent reference repo to observe a multi-turn tool loop firsthand:',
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
      'In OpenAI Codex (`codex-rs`), the main loop is not a function awaited to completion by the caller, but a background Actor state machine (`SessionIo`). External TUI or App Server clients hold a `CodexThread` handle and can only push operations via `submit(op)`, wrapping them into a `Submission` with an `id` and trace context on `tx_sub`.',
      'The background `submission_loop` (in `session/handlers.rs`) uses `tokio::select!` to multiplex three signals simultaneously: newly submitted `Submission`s, multi-agent mailbox messages, and shutdown signals. Each `UserTurn` op drives `run_turn` to execute the ReAct loop, pushing each step’s result back as `Event { id, msg: EventMsg }` on `rx_event` for the frontend to consume via `next_event()`.',
      'By contrast, OrangeAgent’s `AgentLoop::run_turn` is a lightweight library function: it takes an `EventSink` and a non-blocking `SteerQueue` (`Arc<Mutex<VecDeque<String>>>`), draining steering messages directly after each tool batch—eliminating Actor mailbox boilerplate so the core loop fits on a single screen.',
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

// Caller submits an op; background submission_loop drives run_turn and pushes back Events
// CodexThread::submit(&self, op: Op) -> io.tx_sub.send(...)
// CodexThread::next_event(&self) -> io.rx_event.recv().await`,
    },
    architectureContrast: [
      {
        dimension: 'Loop Topology',
        orangeAgent: 'Library-style async loop: AgentLoop::run_turn advances directly in the caller coroutine',
        codexCli: 'Dual-channel Actor model: CodexThread decouples from background submission_loop via SessionIo (tx_sub / rx_event)',
      },
      {
        dimension: 'Mid-Run Steering / Cancel',
        orangeAgent: 'SteerQueue (Arc<Mutex<VecDeque>>) drained between turns + CancellationToken',
        codexCli: 'All controls (input, interrupt, approval) are unified as Op -> Submission queued and multiplexed by tokio::select!',
      },
      {
        dimension: 'Event Correlation',
        orangeAgent: 'Broadcasts lightweight AgentEvent to the current Turn’s EventSink',
        codexCli: 'Each Event carries the originating Submission id and EventMsg, natively supporting multi-client and remote App Server',
      },
    ],
    tradeOffs: [
      'Codex’s SQ/EQ Actor model natively fits multi-client setups (TUI, VS Code extension, and remote desktop connecting to the same background Session), at the cost of maintaining full Submission/Event protocol enums and lifecycle management;',
      'OrangeAgent keeps the early core layer as a lightweight function + SteerQueue so learners see the ReAct essence first, layering multi-client transport protocols outside at the later Daemon/ACP stage.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Fire BeforeTurn Hook, enter the loop, invoke BeforeModelCall, and request a streaming model response.',
      'If no ToolCalls are returned, fire AfterTurn and return the final text.',
      'If ToolCalls are present, batch them by read-only parallel / mutating sequential, collect ToolResults, drain SteerQueue, and start the next turn.',
    ],
    contracts: [
      {
        symbol: 'AgentLoop',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: 'Drives the multi-turn ReAct loop, schedules tool batches, and broadcasts AgentEvents',
      },
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: 'Defines tool schema, ConcurrencyMode (ReadOnlyParallel / ExclusiveSequential), and execution entry point',
      },
      {
        symbol: 'SteerQueue',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: 'Cross-thread non-blocking delivery of mid-run user steering instructions',
      },
      {
        symbol: 'RecoveryState',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/recovery.rs',
        responsibility: 'Caps malformed-JSON self-healing and transient retries to prevent infinite loops',
      },
    ],
    decisions: [
      {
        question: 'Why not let the model decide which tools can run concurrently?',
        choice: 'Each tool statically declares its ConcurrencyMode, and the loop automatically parallelizes adjacent read-only calls',
        rationale: 'Reduces prompt overhead on the model while guaranteeing at runtime that write operations never race concurrently.',
        tradeOff: 'An interleaved "read-write-read" sequence in a single turn splits into 3 sequential batches.',
      },
    ],
  },
};
