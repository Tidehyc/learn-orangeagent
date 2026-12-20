import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E01: EvolutionTrack = {
  id: 'e01',
  layer: 'L1',
  title: '执行循环与韧性恢复',
  subtitle: '从“串行等全流 + 单点报错退出”演进到“流式边下边执行 + 后台看门狗 + 多级自愈路由”',
  tagline: '按参数拆并发、流式预派发工具、后台 Shell 45s 防卡死，并接通 429/529 自动降级与两段 MaxTokens 恢复。',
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
      label: '对比 loop_runner.rs 演进 (s02 → s16)',
    },
    {
      from: 's03',
      to: 's16',
      file: 'crates/orangeagent-harness/src/tools/bash.rs',
      label: '对比 bash.rs 演进 (s03 → s16)',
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
    '0→1 基线阶段的 ReAct 循环按“收完整个 SSE 流 → 按工具静态 ConcurrencyMode 分批 → 同步等所有工具返回”执行，只支持单次工具失败重试与上下文溢出压缩。',
  baselinePoints: [
    'bash 工具按工具名一刀切为 Exclusive 串行，连 git status / ls 这种只读命令也无法并行。',
    '必须等 LLM 把整段 SSE 响应（含思考与多个工具参数）全部吐完，才开始启动第一个工具。',
    '遇到 429 限流、529 过载、max_tokens 截断或交互式 Shell 卡死时，缺乏分层的自动恢复状态机。',
    'EditTool 多态 Schema（old_text/new_text 与 edits 并存）在中小模型上频繁触发空参死循环。',
  ],
  painPoints: [
    {
      title: '多工具回合端到端延迟叠加',
      detail: '模型同时输出 4 个只读调用或“思考 + 只读命令”时，串行等待完整 SSE 流结束再执行，白白浪费数百毫秒到数秒。',
    },
    {
      title: '长耗时或交互式命令拖死主循环',
      detail: '同步 bash 执行 cargo test 或遇到 rm -i / ssh 等等待 stdin 的命令时，主循环彻底阻塞，无法继续响应或及时止损。',
    },
    {
      title: '云端抖动与工具格式漂移直接导致失败',
      detail: '连续 529 过载、输出被 max_tokens 截断，或 edit 连续空参报错时，单层静态重试无法换路或降级。',
    },
  ],
  simulator: {
    title: '流式边下边执行、后台看门狗与韧性恢复剧场',
    subtitle: '观察单个回合内“流式解析即派发 → 后台长任务看门狗 → 529 连续过载自动切备模”的完整协同',
    stages: ['流式预派发', '参数级并发', '后台看门狗', '韧性自动切模'],
    steps: [
      {
        id: 'e01-1',
        title: '1. SSE 刚吐出第 1 个只读工具，StreamingToolExecutor 立即派发',
        caption: '模型正在继续生成后续文本与第 2 个 tool_call，但第 1 个 read 工具已经通过 is_concurrency_safe(args) 校验并提前在后台执行。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'assistant',
            label: 'SSE Stream (In-Flight)',
            content: '正在流式生成：tool_call#1 read(src/loop_runner.rs) [已完整] -> 继续生成 tool_call#2...',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'StreamingToolExecutor · Early Dispatch',
            content: '立即启动 read(src/loop_runner.rs)（与后续 LLM token 生成时间重叠）',
            isNew: true,
          },
        ],
        metrics: [
          { label: '流式重叠', value: 'Tool #1 已提前启动', tone: 'accent' },
          { label: '闭包顺序', value: '按 call_idx 严格保序回填', tone: 'default' },
        ],
        logLine: 'StreamingToolExecutor: dispatched read early while stream active',
      },
      {
        id: 'e01-2',
        title: '2. 只读 bash 白名单判定并发安全，多路并行执行',
        caption: '第 2 个调用是 bash("git status --short")，命中只读白名单且无重定向/写操作，与 read 同批并发；若含 cargo build 或 > 则切回串行。',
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
            content: '两路结果按原始调用顺序写回 messages[]，无悬空 tool_call_id',
          },
        ],
        metrics: [
          { label: '并发模式', value: 'ReadOnlyParallel (per-args)', tone: 'success' },
          { label: '写命令隔离', value: '自动退回串行独占批次', tone: 'default' },
        ],
        logLine: 'bash: per-args concurrency_safe=true -> parallel batch',
      },
      {
        id: 'e01-3',
        title: '3. 后台 bash_task 运行测试，45s 无输出看门狗拦截交互卡死',
        caption: '模型用 run_in_background=true 启动命令后主循环立即恢复；若子进程卡在 (y/n) 等待 stdin 达 45s，看门狗自动触发告警并支持 PGID 强杀回注。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'tool_use',
            label: 'bash(run_in_background=true)',
            content: 'cmd="cargo test --workspace" -> 立即返回 task_id=bg-01，不阻塞主对话',
            isNew: true,
          },
          {
            role: 'system',
            label: 'SteerQueue · <task_notification>',
            content: 'Watchdog: 45s stall / interactive prompt detected -> PGID 清理完成并回注状态通知',
            isNew: true,
          },
        ],
        metrics: [
          { label: '看门狗阈值', value: '45s 无输出/交互检测', tone: 'warning' },
          { label: '孤儿进程', value: '0 (PGID 级联强杀)', tone: 'success' },
        ],
        logLine: 'Watchdog: stalled task killed cleanly, <task_notification> queued',
      },
      {
        id: 'e01-4',
        title: '4. 遇到 429/529 退避、连续 3 次 529 自动切备模，MaxTokens 两段恢复',
        caption: '主模型连续 3 次返回 529 Overloaded 时，循环按指数退避+Jitter 后自动切至 Fallback 路由；若单次输出被 MaxTokens 截断，先静默升额再续写。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Recovery & RoleRouter',
            content: '529 x3 (backoff 500ms..32s + jitter) -> 自动切换 fallback_model 继续本轮；MaxTokens 静默升额恢复成功',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'SWE-bench Pass@1', value: '34% → 46% (+12 pp)', tone: 'success' },
          { label: '漂移收口率', value: '33.3% → 100% (n=6)', tone: 'success' },
        ],
        logLine: 'Recovery: switched to fallback after 3x 529, turn recovered',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. 参数级并发判定与 StreamingToolExecutor 流式执行',
      trigger: 'bash 按工具名一刀切串行，且必须等完整 SSE 流结束才能启动任何工具调用。',
      mechanism:
        '在 `Tool` Trait 新增 `is_concurrency_safe(&self, args: &Value) -> bool`，`BashTool` 对无重定向/写操作/子壳的只读白名单命令返回 `true`。`StreamingToolExecutor` 在 SSE 流解析出完整 `ToolCall` 时即刻派发并发安全调用，流中断或取消时等待已启动任务收尾并严格按原始调用顺序回填 `ToolResult`。',
      filePath: 'crates/orangeagent-core/src/streaming_executor.rs',
      code: `// SSE 流每吐出一个完整 ToolCall 即评估是否可提前并行派发
if tool.is_concurrency_safe(&call.arguments) {
    executor.spawn_concurrent(idx, call, tool, ctx.clone());
} else {
    executor.enqueue_exclusive(idx, call, tool);
}
// 最终严格按 idx 顺序收集 ToolResult，保证 0 悬空 tool_call_id`,
      pitfall: '流中途被取消时若直接丢弃已派发句柄，会产生孤立工具调用；必须 drain 已启动任务或注入取消结果补齐配对闭包。',
    },
    {
      heading: '2. 后台 Shell（run_in_background）与 45s 交互卡死看门狗',
      trigger: '长耗时构建或意外弹出 (y/n) 交互提示的命令会彻底冻结主循环。',
      mechanism:
        '`bash` 新增 `run_in_background: bool` 并配套 `bash_task`（`list`/`status`/`stop`）控制工具。后台进程附带 45 秒无输出与交互式提示检测看门狗，完成或异常终止后通过 `SteerQueue` 向主循环注入 `<task_notification>`。',
      filePath: 'crates/orangeagent-harness/src/tools/bash.rs',
      pitfall: '仅 kill 父进程 PID 会留下子进程孤儿；必须基于进程组（PGID）级联终止。',
    },
    {
      heading: '3. 分层韧性恢复、扁平 Edit Schema 熔断与跨 Provider 角色路由',
      trigger: '429/529 抖动、MaxTokens 截断以及 edit 多态 Schema 空参报错导致长任务中途中断。',
      mechanism:
        '接通 `AiError::verdict()`：实现指数退避+Jitter（500ms 起步、32s 封顶、`Retry-After` 优先）、连续 3 次 529 自动切换 `fallback_model`、流式可恢复错误扣留不误报，以及 `FinishReason::MaxTokens` 两段恢复（静默升额 + ≤3 次续写）。同时将 `EditTool` 收敛为单一扁平必填 Schema 并在 `AgentLoop` 增加连续 3 次失败熔断换路（`record_tool_circuit_breaker`），打通 `explore`/`compactor`/`fallback` 跨 Provider 角色路由与分层 `PricingCatalog`。',
      filePath: 'crates/orangeagent-core/src/recovery.rs',
      code: `match verdict {
    RecoveryAction::RetryWithBackoff { delay_ms } => sleep_or_cancel(delay_ms, cancel).await?,
    RecoveryAction::SwitchFallback { .. } if consecutive_529 >= 3 => router.switch_to_fallback(),
    RecoveryAction::UpgradeMaxTokens { next_limit } => retry_with_limit(next_limit),
    // ...
}`,
    },
  ],
  metrics: [
    {
      label: 'SWE-bench_Verified Pass@1 (n=50, 15 轮)',
      before: '34.0% (17/50, 多态 edit Schema)',
      after: '46.0% (23/50, 扁平 Schema + 熔断)',
      delta: '+12.0 pp（补丁 23/23 全过，推理 Token -26.2%）',
      source: 'Docker 官方评测复测 (f8386fa)',
    },
    {
      label: '工作区漂移场景收口率 (n=6)',
      before: '33.3% (2/6, 空参 edit 卡死)',
      after: '100.0% (6/6, 先重读后写)',
      delta: '+66.7 pp（盲写 0 次）',
      source: 'Recovery Drift Suite (f8386fa)',
    },
  ],
  invariants: [
    {
      rule: '工具调用与结果原子闭包零破坏',
      enforcement: '无论 StreamingToolExecutor 并发乱序完成还是流中途取消，最终写回 messages[] 严格按原 call_idx 保序配对。',
    },
    {
      rule: 'MaxTokens 与 529 恢复严格有界',
      enforcement: 'MaxTokens 续写上限 3 次、529 连续 3 次触发 Fallback 且单轮总重试有硬上限，防止无限烧钱死循环。',
    },
  ],
  decisions: [
    {
      question: '为什么在 Tool Trait 上做参数级 is_concurrency_safe，而不是只做工具级静态声明？',
      choice: '保留默认回退到静态 ConcurrencyMode，仅让 bash 等复合工具按入参白名单动态判定。',
      rationale: 'git status / ls / rg 等只读查询可安全并发，而 rm / mv / > 重定向必须串行，既榨干吞吐又不破坏写顺序。',
      tradeOff: '需要维护保守的只读命令白名单，遇到管道重定向或未知子命令默认保守降级为串行。',
    },
  ],
};
