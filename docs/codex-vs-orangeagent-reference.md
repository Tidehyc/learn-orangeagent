# OpenAI Codex (`codex-rs`) vs OrangeAgent — 13 课实仓架构对照参考

- **Codex 锁定 Commit**：`474d0572d3bd0ae6f75a88d350a17180ca628e74`（`codex-rs/`）
- **OrangeAgent 参考源**：`public/data/snapshots/s14.json`

---

## `s01`: The Agent Loop
- **Codex (`codex-rs`)**：
  - `codex-rs/core/src/codex_thread.rs`：`CodexThread`、`CodexThread::submit`、`CodexThread::submit_with_trace`、`CodexThread::next_event`
  - `codex-rs/core/src/session/mod.rs`：`SessionIo`（`tx_sub`、`rx_event`、`agent_status`、`session_loop_termination`）
  - `codex-rs/core/src/session/submission.rs`：`Submission`、`SubmissionOp`
  - `codex-rs/core/src/session/handlers.rs`：`submission_loop`
  - `codex-rs/core/src/session/turn.rs`：`run_turn`
  - `codex-rs/protocol/src/protocol.rs`：`Op`、`Event`、`EventMsg`
- **OrangeAgent**：`crates/orangeagent-core/src/loop_runner.rs`（`AgentLoop::run_turn`、`LoopConfig`、`SteerQueue`）

```rust
// codex-rs/core/src/codex_thread.rs & codex-rs/core/src/session/mod.rs
pub struct CodexThread {
    pub(crate) session: Arc<Session>,
    pub(crate) io: SessionIo,
}
pub(crate) struct SessionIo {
    pub(crate) tx_sub: Sender<Box<Submission>>,
    pub(crate) rx_event: Receiver<Event>,
    pub(crate) agent_status: watch::Receiver<AgentStatus>,
    pub(crate) session_loop_termination: SessionLoopTermination,
}
// CodexThread::submit(&self, op: Op) -> submit_with_trace(...) -> io.tx_sub
// CodexThread::next_event(&self) -> self.io.rx_event.recv()
```

**机制对照**：Codex 采用 Actor 式的双向通道（`SessionIo`）：调用方通过 `CodexThread::submit` 将 `Op` 包装成携带 `id` 与追踪上下文的 `Submission` 塞入 `tx_sub`；后台常驻的 `submission_loop` 通过 `tokio::select!` 多路复用请求、邮箱消息与停机信号并驱动 `run_turn`，再把带关联 `id` 的 `Event { id, msg: EventMsg }` 通过 `rx_event` 流式推回给调用方。OrangeAgent 的 `AgentLoop::run_turn` 则直接是一个接收 `EventSink` 与 `SteerQueue` 的异步方法，把循环做成轻量库函数而非长生命周期 Actor。

---

## `s02`: Tool Use
- **Codex (`codex-rs`)**：
  - `codex-rs/core/src/tools/router.rs`：`ToolRouter`、`ToolCall`、`ToolCallSource`
  - `codex-rs/core/src/tools/parallel.rs`：`ToolCallRuntime`、`handle_tool_call_with_source`
  - `codex-rs/apply-patch/src/lib.rs`：`ApplyPatchArgs`、`ApplyPatchFileChange`、`ApplyPatchError`
- **OrangeAgent**：`crates/orangeagent-core/src/tool.rs`（`Tool`、`ConcurrencyMode`）与 `crates/orangeagent-harness/src/tools/`

```rust
// codex-rs/core/src/tools/parallel.rs
let supports_parallel = router.tool_supports_parallel(&call);
let lock = Arc::clone(&self.parallel_execution);
let guard = if supports_parallel {
    Either::Left(lock.read().instrument(trace_span!("tool_dispatch.parallel_lock")).await)
} else {
    Either::Right(lock.write().instrument(trace_span!("tool_dispatch.exclusive_lock")).await)
};
```

**机制对照**：Codex 在 `ToolCallRuntime` 内用 `tokio::sync::RwLock<()>` 控制并发准入——支持并行的工具拿 `.read()` 共享锁，变更工具拿 `.write()` 独占锁；修改代码则通过专门的 `apply-patch` crate 一次应用多文件 diff。OrangeAgent 让每个 `Tool` 静态声明 `ConcurrencyMode`，主循环按连续只读批次用 `join_all` 并发执行，配合 `ReadFileTracker` 强制先读后写。

---

## `s03`: Streaming & Replay
- **Codex (`codex-rs`)**：`codex-rs/codex-client/src/sse.rs`（`sse_stream`）、`codex-rs/codex-api/src/sse/responses.rs`（`spawn_response_stream`、`ResponseCompletedUsage`）
- **OrangeAgent**：`crates/orangeagent-ai/src/providers/openai_chat.rs`（`SseLineDecoder`）、`anthropic.rs`、`vcr.rs`（`VcrProvider`、`VcrErrorKind`）

**机制对照**：Codex 派生独立 Tokio 任务运行 `sse_stream`（基于 `eventsource_stream` + 分块 `idle_timeout`），提取响应头（`x-codex-turn-state` 等）并往 `mpsc` 推送 `ResponseEvent`。OrangeAgent 手写字节级 `SseLineDecoder`（先按 `\n` 切行再解码 UTF-8），并内置 `VcrProvider` 支持 FNV-1a 确定性回放与 429/Overflow 故障注入。

---

## `s04`: Session Tree
- **Codex (`codex-rs`)**：`codex-rs/rollout/src/lib.rs`（`RolloutItem`、`RolloutLine`）、`codex-rs/rollout/src/recorder.rs`（`RolloutRecorder`、`RolloutCmd`）
- **OrangeAgent**：`crates/orangeagent-spine/src/session/jsonl.rs`（`JsonlSessionStore`、`EntryKind`）

**机制对照**：Codex 通过异步 Actor `RolloutRecorder` 向后台 `RolloutWriterTask` 发送 `RolloutCmd` 写入 JSONL Rollout 日志，分叉/回退时生成新的 `RolloutId` 文件。OrangeAgent 在单文件内用 `parent_id` 构建有向无环树（含环路检测），支持直接 `/branch` 切换与尾行崩溃自愈。

---

## `s05`: Prompt Cache
- **Codex (`codex-rs`)**：`codex-rs/core/src/client.rs`（`ModelClient`、`prompt_cache_key`、`session_derived_cache_key`）
- **OrangeAgent**：`crates/orangeagent-ai/src/cache.rs`（`CachePlan`、`CacheBreakpointSlot`）、`crates/orangeagent-context/src/prefix.rs`（`StaticPrefixSpec`）

**机制对照**：Codex 面向 OpenAI Responses API，通过 `prompt_cache_key`（子智能体用 `"{source}:{parent_thread_id}"`）与 `x-codex-turn-state` 粘性路由命中缓存。OrangeAgent 额外实现 Anthropic 显式 4 断点 `cache_control` 计划与 FNV-1a 静态前缀校验。

---

## `s06`: Memory Search
- **Codex (`codex-rs`)**：`codex-rs/state/src/lib.rs`（`StateRuntime`、`MemoryStore`）、`codex-rs/core/src/context/memory.rs`（`MemoryContextFragment`）
- **OrangeAgent**：`crates/orangeagent-spine/src/session/sqlite.rs`（`SqliteSessionIndex`）、`memory_search.rs`

**机制对照**：Codex 运行两阶段后台记忆流水线（`memory_stage1` 提取 + 全局整合）并将截断至 `8,900` 字节的 `MemoryContextFragment` 注入提示词。OrangeAgent 把 SQLite WAL + FTS5 定位为从 JSONL 秒级重建的派生索引，暴露为按需调用的 `memory_search` 工具以零破坏前缀缓存。

---

## `s07`: Context Compact
- **Codex (`codex-rs`)**：`codex-rs/core/src/compact.rs`（`build_compaction_replacement_history`、`run_inline_auto_compact_task`）
- **OrangeAgent**：`crates/orangeagent-context/src/compaction.rs`（`CompactionConfig`、`DEFAULT_WATERMARK_RATIO = 0.75`）、`spill.rs`

**机制对照**：Codex 同时支持本地自动摘要和服务端远程压缩，并在重建历史时重新注入 `WorldState` 前缀。OrangeAgent 采用“30KB 入口落盘指针 + 75% 高水位原子闭包压缩（不劈断 ToolCall/ToolResult）”，保留 20% 热尾。

---

## `s08`: OS Sandbox
- **Codex (`codex-rs`)**：`codex-rs/linux-sandbox/src/bwrap.rs`、`seccomp.rs`（`apply_sandbox_policies_to_current_thread`）、`core/src/sandboxing/mod.rs`
- **OrangeAgent**：`crates/orangeagent-sandbox/src/linux.rs`、`macos.rs`、`bin/orangeagent_sandbox_exec.rs`

**机制对照**：Codex 在 Linux 上结合 `bubblewrap`、`PR_SET_NO_NEW_PRIVS`、`seccompiler` BPF 禁网过滤与 Landlock 降权。OrangeAgent 把所有系统调用隔离到单线程跳板二进制 `orangeagent_sandbox_exec`（`TrampolineMode::{Exec, SelfProbe}`），主仓保持 `#![forbid(unsafe_code)]`。

---

## `s09`: Approvals
- **Codex (`codex-rs`)**：`codex-rs/execpolicy/src/lib.rs`（`Policy`、`PrefixRule`）、`codex-rs/core/src/tools/approvals.rs`（`ApprovalContext`、`GuardianReviewContext`）
- **OrangeAgent**：`crates/orangeagent-sandbox/src/approval.rs`（`ApprovalBroker`、`ApprovalDecision`）

**机制对照**：Codex 结合规则引擎 `execpolicy` 与 `ApprovalContext`，可分发给人工审批或自动化 LLM `Guardian` 审查。OrangeAgent 采用极简三态 `ApprovalBroker`（`ApproveOnce` / `ApproveForSession` / `Deny`）配合 `oneshot` 通道与确定性 `CommandGuard`。

---

## `s10`: Time Machine
- **Codex (`codex-rs`)**：`codex-rs/core/src/turn_diff_tracker.rs`（`TurnDiffTracker`）、`codex-rs/git-utils/src/baseline.rs`
- **OrangeAgent**：`crates/orangeagent-harness/src/shadow_git.rs`（`ShadowGit`）、`crates/orangeagent-cli/src/tui/time_machine.rs`

**机制对照**：Codex 在内存中通过 `TurnDiffTracker` 追踪本轮 `apply_patch` 变更并结合 `git-utils` 幽灵基线与 Rollout 回退。OrangeAgent 在旁路 `shadow-git` 仓库中直接把 `checkpoint_sha` 绑定到 JSONL 会话节点，实现对话与工作区代码同步回滚。

---

## `s11`: Subagent & Worktree
- **Codex (`codex-rs`)**：`codex-rs/core/src/codex_delegate.rs`（`run_codex_thread_interactive`）、`codex-rs/git-utils/src/worktree.rs`
- **OrangeAgent**：`crates/orangeagent-harness/src/tools/subagent.rs`（`SubagentMode`）、`worktree.rs`（`WorktreeManager`）

**机制对照**：Codex 通过 `run_codex_thread_interactive` 派生完整子 `Session`（强制 `AskForApproval::Never`）并支持多 Agent 邮箱通信。OrangeAgent 区分只读探索（`ReadOnly`）与写隔离（`Write` + 独立 `WorktreeLease`），兼顾探索降本与并行写安全。

---

## `s12`: Skills, Hooks & MCP
- **Codex (`codex-rs`)**：`codex-rs/skills/src/loading.rs`、`codex-rs/hooks/src/lib.rs`（14 个事件）、`codex-rs/rmcp-client/src/rmcp_client.rs`（`RmcpClient`）
- **OrangeAgent**：`crates/orangeagent-harness/src/skills.rs`、`hooks.rs`、`mcp/bm25.rs`（`Bm25ToolIndex`）

**机制对照**：Codex 支持 14 种 Hook 事件、`SKILL.md` 根目录缓存与带 OAuth 的 `RmcpClient`。OrangeAgent 采用 `SKILL.md` 元数据渐进披露、外部 Shell/HTTP Hooks（FailOpen/FailClosed）与 `Bm25ToolIndex` 懒加载防破缓存。

---

## `s13`: Concurrency & Daemon
- **Codex (`codex-rs`)**：`codex-rs/app-server/src/lib.rs`（`OutboundControlEvent`、`ShutdownState`）
- **OrangeAgent**：`crates/orangeagent-spine/src/lane.rs`、`pools.rs`（`OriginPools`）、`crates/orangeagent-cli/src/daemon.rs`

**机制对照**：Codex 的 `app-server` 将请求处理循环与非阻塞出站路由循环（stdio / WebSocket / control socket）分离。OrangeAgent 通过会话串行 `Lane` + 前后台隔离 `OriginPools` 服务本地 UDS/SSE 与 ACP IDE 协议。
