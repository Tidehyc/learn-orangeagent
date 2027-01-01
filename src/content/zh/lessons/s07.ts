import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S07: LessonContent = {
  id: 's07',
  layer: 'L3',
  milestoneId: 's08',
  title: 'Context Compact',
  subtitle: '入口 30KB 落盘 + 200KB 单轮总预算 + 75% 原子闭包与 Span/Ledger 分层压缩 + L0–L4 五级溢出兜底',
  motto: 'Spill early, freeze spans, fail safe — 大输出入口先落盘，热缓存零改写，过期/溢出错峰降级且绝不劈断 ToolCall/ToolResult 配对。',
  oneLineInsight:
    '上下文治理已从单一“落盘 + 摘要”升级为多层缓存友好管线：入口处用 30KB / 500 行单条落盘与 200KB 单轮总预算（豁免 read）把大日志挡在外面；常规低水位透传保缓存，60 分钟缓存过期后才触发零 LLM micro_compact；达 75% 高水位（或接近 window - output_reserve）时按“ToolCall + 全部 ToolResult”原子组切分，将旧历史冻结为 Tier-1/Tier-2 Span 摘要并外置不可衰减的 StickyConstraintLedger，配合 DCP compact 工具、expand_span 只读回查、3 次熔断器及 L0–L4 五级溢出保底阶梯与 CompactionKind 持久化区分。',
  keySymbols: [
    'estimate_text_tokens',
    'available_message_budget',
    'SpillConfig',
    'spill_tool_output',
    'enforce_turn_tool_result_budget',
    'CompactionConfig',
    'CompactionSummary',
    'CompactionKind',
    'StickyConstraintLedger',
    'FrozenSpanSummary',
    'ContextAssembler',
    'CompactTool',
    'ExpandSpanTool',
    'SpanRecallSink',
    'ContextError::UnrecoverableBudget',
  ],
  coreSkeleton: `// 防线 1：入口 30KB / 500 行落盘 + 200KB 单轮总预算（read 豁免）
let outcome = spill_tool_output(artifacts_root, turn_id, call_id, &raw_output, &spill_cfg)?;
enforce_turn_tool_result_budget(artifacts_root, turn_id, &mut items, 200 * 1024, &spill_cfg)?;

// 防线 2：CJK 感知 Token 估算与动态消息预算（扣除 system/tools/output_reserve）
let msg_budget = available_message_budget(window, sys_tokens, tools_tokens, output_reserve);

// 防线 3：缓存过期 (>=60m) 零 LLM micro_compact，或高水位按原子组切分 + FrozenSpan/Ledger
// 若遇 Context Overflow，依次进入 L0 Map-Reduce -> L1 Shed -> L2 PTL 头部截断 -> L3 尾组脱水 -> L4 UnrecoverableBudget
let assembled = assembler
    .assemble_with_now_and_options(system, tools, messages, last_input, force, summarizer, opts, cancel, now)
    .await?`,
  simulator: {
    title: '两级上下文压缩与原子边界剧场',
    subtitle: '点击 Next，观察大构建日志如何被入口落盘挡在上下文之外，以及 75% 满水位时如何安全切分历史而不劈断工具调用对（本剧场单条数值为教学模拟示意，非实测基准；真实总体见 dd31013 OpenHands 15 轨迹实测）',
    stages: ['巨型输出入队', '30KB 落盘指针', '逼近 75% 高水位', '原子闭包切分', 'FrozenSpan + Ledger + 20% 热尾'],
    steps: [
      {
        id: 'cmp-1',
        title: '1. cargo test 吐出巨型日志（教学示例），触发入口 Spill-to-Disk',
        caption: '教学模拟示意（非实测基准）：若把示例中的 120KB 日志直接塞进 messages[]，一轮就能吃掉大量 tokens。spill_tool_output 在入队前拦截落盘；单轮工具输出总字节再受 200KB 总预算约束（read 豁免）。真实轨迹总体：dd31013 OpenHands 15 轨迹 14 次超限 spill 将工具内联字节从 1,270,224 B 降至 987,830 B（-22.2%）。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_08: bash(command = "cargo test --workspace")',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Spilled Pointer (80+80 lines)',
            content: '[Full output saved to artifacts/turn_3/call_08.txt, use read/grep to inspect]\n...head 80 lines...\n...tail 80 lines (FAILED test_sandbox)...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '原始体积', value: '124.8 KB / 2,410 lines（教学模拟示意）', tone: 'warning' },
          { label: '入队体积', value: '4.2 KB（单条示例省 96%，教学模拟示意，非实测基准）', tone: 'success' },
          { label: '缓存影响', value: '入队即冻结，热缓存零改写（命中率【待真API测】）', tone: 'success' },
        ],
        logLine: 'spill_tool_output -> saved to artifacts/turn_3/call_08.txt',
      },
      {
        id: 'cmp-2',
        title: '2. 持续多轮工作后，上下文逼近 75% 高水位（150k / 200k）',
        caption: '随着修改文件越来越多，当前分支估算 Token 达到触发阈值：取 75% 高水位与 window - output_reserve 两者较小者，并以 last_known_input_tokens 与启发式估算的较大者判断（本步数字为教学模拟示意）。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Watermark Monitor',
            content: 'estimated_tokens = 152,400 >= 150,000 (75% of 200k) -> 触发原子压缩',
            isNew: true,
          },
        ],
        metrics: [
          { label: '上下文占用', value: '152,400 / 200,000 (76.2%，教学模拟示意)', tone: 'danger' },
          { label: '触发阈值', value: 'DEFAULT_WATERMARK_RATIO = 0.75', tone: 'accent' },
          { label: '热尾预算', value: '20% (40,000 tokens)', tone: 'default' },
        ],
        logLine: 'Compaction triggered at 152,400 tokens',
      },
      {
        id: 'cmp-3',
        title: '3. 按“ToolCall + ToolResult”原子闭包寻找切分点',
        caption: '如果按固定条数硬切，恰好把 Assistant 的 tool_use 和紧跟的 tool_result 劈成两半，模型 API 会直接报 400 协议错误！切分器向外对齐到完整原子组边界。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Atomic Boundary Guard',
            content: '候选切分点落在了 call_19 的 tool_use 与 tool_result 之间 -> 自动前移到 call_19 之前，确保热尾完整性。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '切分边界', value: '原子组边界（不劈断配对）', tone: 'success' },
          { label: '旧历史', value: 'Turns 1..11 -> Span 摘要（示例场景）', tone: 'default' },
          { label: '保护热尾', value: 'Turns 12..15 原样保留（示例场景）', tone: 'accent' },
        ],
        logLine: 'Atomic group boundary aligned before turn #12',
      },
      {
        id: 'cmp-4',
        title: '4. 冻结 Span 摘要 + StickyConstraintLedger + 保留 20% 热尾',
        caption: '旧历史冻结为带 span-1 标识的 Span 摘要（CompactionSummary 9 字段），硬约束外置到不可衰减的 StickyConstraintLedger，并以 v5 EntryKind::Compaction 写入 JSONL；被覆盖原文可经 expand_span 只读回查。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'user',
            label: 'FrozenSpan span-1 + Ledger (JSONL v5 Compaction Entry)',
            content: '## Current Goal: 修复 sandbox 超时\n## Modified Files: crates/orangeagent-sandbox/src/exec.rs\n## Active Hard Constraints (Immutable Ledger): 保留 PGID 进程组回收',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Protected Tail (Verbatim 20%)',
            content: '继续执行 call_19..call_22 最近完整工作流，上下文降至 38,000 tokens（教学模拟示意）。',
          },
        ],
        metrics: [
          { label: '压缩后占用', value: '38,000 / 200,000 (19%，教学模拟示意)', tone: 'success' },
          { label: '工具配对校验', value: '0 孤儿（dd31013 OpenHands 51 次原子压缩实测）', tone: 'success' },
          { label: 'JSONL 真相源', value: '旧历史仍可追溯/分叉', tone: 'default' },
        ],
        logLine: 'Compaction complete -> 152.4k -> 38.0k tokens（教学模拟示意；dd31013 实测 51 次原子压缩 688,270 -> 407,809 est. tokens，-40.7%，真 LLM 摘要比【待真API测】）',
      },
    ],
  },
  problem: {
    summary:
      '长任务 Agent 跑上多轮后必然撞上两类上限：单次/单轮巨型工具输出撑爆窗口，或历史积累触发 Provider Context Overflow。粗糙处理会带来四类事故：',
    painPoints: [
      '在 Prompt Cache 仍热时随意删改早期 ToolResult，会破坏前序字节一致性导致缓存失效；只有超过 Provider TTL（默认 60 分钟）后才适合做零 LLM micro_compact。',
      '按条数或 Token 硬切消息容易劈断 Assistant 的 ToolCall 与后续 ToolResult，触发 API 400 协议错误。',
      '多轮自由摘要反复改写会让硬约束（路径、版本号、禁止规则）逐步衰减；同时若估算器忽略 CJK（1 字常达约 1.5 token），中文长对话会严重低估占用并在发请求后才撞墙。',
      '若摘要器本身超限或连续失败，没有 Map-Reduce、熔断器和 L0–L4 兜底会导致“压缩死循环”，或无法恢复时缺少明确诊断。',
    ],
  },
  solution: {
    summary:
      '在 orangeagent-context、orangeagent-core、orangeagent-harness 与 orangeagent-spine 协作下，构建缓存友好的多层上下文治理：',
    keyIdeas: [
      '入口 Spill-to-Disk + 200KB 单轮总预算：单条 >30KB / >500 行落盘并留头尾各 80 行预览（宽行/单行回退头尾各 2KB）与 [Full output saved to <path>, use read/grep to inspect] 指针；单轮总字节 >200KB 按最大优先压缩（紧凑预览 <=16 行），read 工具豁免防循环；重复未改读取返回 FILE_UNCHANGED_STUB，压缩/截断时回调 read_tracker().clear_ranges() 失效去重但保留编辑哈希。',
      'CJK 分级 Token 估算与动态预算：采用 12 units = 1 token 整数缩放（ASCII=4u/0.33、CJK=18u/1.50、4B 非 CJK=24u/2.00、其他 3B=15u/1.25、其他 2B=9u/0.75）；available_message_budget 实时扣除 system/tools/output_reserve（DEFAULT_OUTPUT_RESERVE_TOKENS = 4_096），并随 sync_route_budget 跟踪 fallback 模型窗口切换。',
      '分层压缩与 60 分钟过期策略：缓存过期 >= 60 分钟（DEFAULT_CACHE_EXPIRY_SECS）时先跑零 LLM micro_compact（保留最近 3 组，折叠 >240B 旧 ToolResult）；水位达 75%（且受 window - output_reserve 上界约束）时先试 micro_compact，不足再按原子组边界保留 20% 热尾，生成带 Span 边界的 CompactionSummary（9 字段：goal、modified_files、key_decisions、hard_constraints、pending_and_errors、pending_tasks、inspected_anchors、recovered_snippets、superseded_constraints）。',
      'FrozenSpan + Tier-2 Rollup + StickyConstraintLedger：每次 Full 压缩产出一个冻结 Span，超过 MAX_FROZEN_SPANS = 4 时把最老 2 段归并为 tier = 2 的 rollup-span-lo..span-hi；硬约束独立维护在不可衰减账本（Active / Superseded），跨轮合并保留溯源。',
      'DCP 主动治理与只读回查：模型可调 compact(mode="full"|"micro"|"prune", reason?, prune_call_ids?) 主动瘦身；也可调并发只读工具 expand_span(span_id, max_entries=40, max_chars=16000) 通过 SpanRecallSink（由 JsonlSpanRecallSink 只读打开 JSONL 实现，保持 crate 单向 DAG）按需回查原始条目。',
      'L0–L4 五级溢出保底、熔断器与持久化区分：自动压缩连续失败 3 次（MAX_CONSECUTIVE_COMPACTION_FAILURES = 3）打开熔断器防空转；遇溢出按 L0 Map-Reduce（MAX_MAP_REDUCE_DEPTH = 4）→ L1 shed_prefix_to_fit → L2 summary-pinned 头部截断（最多 3 次）→ L3 尾组原地脱水（最多 2 次，含 read）→ L4 ContextError::UnrecoverableBudget 失败快速返回。持久化通过 CompactionKind 严格区分：仅 Full 写入 EntryKind::Compaction（v5 含 span 与 sticky_constraints），PtlTruncate 用 PtlTruncationBoundary::persist_start_index 精确续写新增消息，Micro 不污染 JSONL 压缩边界。',
    ],
  },
  walkthrough: [
    {
      heading: '1. CJK Token 估算与动态预算',
      filePath: 'crates/orangeagent-context/src/tokens.rs',
      explanation:
        'estimate_text_tokens 用 12 units = 1 token 整数缩放分级估算：ASCII 4u（约 0.33 tok/char，纯 ASCII 走 len.div_ceil(3) 快路径）、CJK 18u（1.50 tok/char，覆盖韩/日假名/注音/CJK 扩展/全角）、4 字节非 CJK 24u、其他 3 字节 15u、2 字节 9u，并有流式 TokenCountWriter 零中间 String。available_message_budget 实时扣除 system / tools / output_reserve（默认 4_096），sync_route_budget 在 fallback 切到小窗口模型时同步收紧预算。',
      pitfall:
        '用英文的 4 字符/token 估中文会低估约 6 倍，水位判断全错；估算器必须 CJK 感知，且触发判断要取 last_known_input_tokens 与估算值的较大者。',
    },
    {
      heading: '2. 入口 Spill 与 200KB 单轮总预算',
      filePath: 'crates/orangeagent-context/src/spill.rs',
      explanation:
        'spill_tool_output（5 参，末参 SpillConfig）检查单条输出是否超过 30KB（DEFAULT_MAX_INLINE_BYTES）或 500 行，超出时落盘并只留头尾各 80 行预览与 [Full output saved to <path>, use read/grep to inspect] 指针；enforce_turn_tool_result_budget 再对单轮工具输出总字节施加 200KB 上限，最大优先落盘、紧凑预览 head/tail 各至多 16 行。read 工具在入口落盘与单轮总预算中均被豁免防循环；重复读取未变文件范围返回 FILE_UNCHANGED_STUB，压缩/截断时经 with_on_compaction 调用 read_tracker().clear_ranges() 失效去重但保留编辑哈希。',
      pitfall:
        '对超长单行（如 minified JS）也要按字节回退头尾各 2KB，否则“只有 1 行但 5MB”（示例场景）的输出会绕过行数限制；宽行多行同样按 max_inline_bytes 回退。',
    },
    {
      heading: '3. Span 冻结摘要、Tier-2 Rollup 与 StickyConstraintLedger',
      filePath: 'crates/orangeagent-context/src/compaction.rs',
      explanation:
        '每次 Full 压缩按 find_atomic_split_index 的原子组边界切分，旧历史冻结为一个 Tier-1 FrozenSpanSummary；超过 MAX_FROZEN_SPANS = 4 时把最老 2 段归并为 tier = 2 的 rollup-span-lo..span-hi。CompactionSummary 为 9 字段（goal、modified_files、key_decisions、hard_constraints、pending_and_errors、pending_tasks、inspected_anchors、recovered_snippets、superseded_constraints），Markdown 渲染 6 个固定节 + 2 个条件节；LlmCompactionSummarizer 的 max_tokens 默认 4_096（或 min(window/4)）、temperature 0.0，失败时 ResilientCompactionSummarizer 回退。硬约束外置为不可衰减的 StickyConstraintLedger（Active / Superseded，merge_for_persistence 跨轮合并）。',
      pitfall:
        '硬约束若只写在摘要正文里，多轮摘要套摘要必然衰减；账本独立维护、渲染时前置，才保得住“禁止规则”这类不能丢的信息。',
    },
    {
      heading: '4. DCP compact 主动治理与 expand_span 只读回查',
      filePath: 'crates/orangeagent-harness/src/tools/compact.rs',
      explanation:
        '模型可主动调用 compact 工具（mode="full"|"micro"|"prune"，可带 reason 与 prune_call_ids）瘦身上下文，而不是只能等水位触发；被 Span 摘要覆盖的原文可经并发只读工具 expand_span(span_id, max_entries 默认 40、上限 200，max_chars 默认 16_000、上限 30_000) 回查。回查经 SpanRecallSink trait 解耦，由 spine 侧 JsonlSpanRecallSink 只读打开 JSONL 实现，保持 crate 单向 DAG（harness 不反向依赖 spine）。',
      pitfall:
        'prune 必须按 call_id 精确指定且仍守原子组闭包；主动治理不等于可以劈断 ToolCall/ToolResult 配对。',
    },
    {
      heading: '5. L0–L4 五级溢出阶梯、熔断器与 CompactionKind 持久化',
      filePath: 'crates/orangeagent-core/src/loop_runner.rs',
      explanation:
        '自动压缩连续失败 3 次（MAX_CONSECUTIVE_COMPACTION_FAILURES = 3）打开熔断器防空转，强制恢复时复位。遇 Context Overflow 依次降级：L0 Map-Reduce 分治递归摘要（MAX_MAP_REDUCE_DEPTH = 4）→ L1 shed_prefix_to_fit（先丢 recovered_snippets 再丢 inspected_anchors，再重切缩小尾预算）→ L2 保留首条摘要的头部/中部原子组截断（最多 3 次）→ L3 尾组最大 ToolResult 原地脱水（含 read，最多 2 次）→ L4 ContextError::UnrecoverableBudget 快速失败。持久化按 CompactionKind 区分：仅 Full 写 v5 EntryKind::Compaction，PtlTruncate 用 PtlTruncationBoundary::persist_start_index 精确续写，Micro 不落压缩边界记录。',
      pitfall:
        '溢出降级必须有界且可诊断：每一级都有次数上限，最终失败返回明确的 UnrecoverableBudget，而不是无限重试把请求拖死。',
    },
  ],
  changesFromPrev: [
    '入口落盘从单条 30KB/500 行扩展为叠加 200KB 单轮总预算、read 豁免与宽行字节回退（spill.rs）。',
    '新增 CJK 分级 Token 估算与动态 available_message_budget（tokens.rs、assembler.rs、loop_runner.rs）。',
    '压缩从单段摘要升级为 FrozenSpanSummary（Tier-1/2 Rollup）+ StickyConstraintLedger + 60 分钟缓存过期 micro_compact + 3 次熔断器（compaction.rs、assembler.rs）。',
    '新增 DCP compact（full/micro/prune）、expand_span + SpanRecallSink 只读回查、L0–L4 溢出恢复阶梯与 CompactionKind 持久化区分（compact.rs、expand_span.rs、span_recall.rs、jsonl.rs、runner.rs）。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行上下文治理相关测试（dd31013 全工作区 7 crate 共 387 passed / 0 failed 已实测通过）：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-context',
      'cargo test -p orangeagent-harness && cargo test -p orangeagent-core && cargo test -p orangeagent-spine',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/compact.rs',
    ],
    keySymbols: [
      'build_compaction_replacement_history',
      'assemble_compaction_history',
      'run_inline_auto_compact_task',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/compact.rs',
        url: codexBlobUrl('codex-rs/core/src/compact.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex（`codex-rs/core/src/compact.rs`）同时支持本地内联自动压缩（`run_inline_auto_compact_task`）和 OpenAI Responses API 的服务端远程压缩。',
      '在压缩完成后，Codex 并不会直接把摘要裸塞回消息列表了事，而是调用 `build_compaction_replacement_history` 重新构建整段替换历史：先通过 `build_initial_context_with_world_state` 重新提取系统前缀与当前环境状态（`WorldState`），再由 `assemble_compaction_history` 把环境上下文精确插到最后一条真实用户消息或摘要之前，确保模型压缩后依然掌握最新环境指令。',
      'OrangeAgent 则更强调“入口即节流 + 原子组保护 + 分层兜底”：`spill_tool_output` 与 200KB 单轮总预算在入队前挡住大日志（OpenHands 15 轨迹实测 14 次 spill 将内联字节从 1,270,224 B 降至 987,830 B，-22.2%），75% 高水位时冻结为 Tier-1/Tier-2 Span 摘要 + `StickyConstraintLedger`（51 次原子压缩 688,270 -> 407,809 est. tokens，-40.7%，0 孤儿，回退文件召回 29/30 = 96.7%），另有 60 分钟缓存过期零 LLM `micro_compact`、DCP `compact(full/micro/prune)`、`expand_span` 只读回查与 L0–L4 溢出兜底；真 LLM 摘要比与 RAGAS【待真API测】。',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/compact.rs',
      code: `pub(crate) async fn build_compaction_replacement_history(
    sess: &Session,
    step_context: &StepContext,
    world_state: &WorldState,
    compacted_history: Vec<ResponseItemEnvelope>,
) -> (Vec<ResponseItemEnvelope>, WorldStateSnapshot) {
    let (updates, snapshot) = sess
        .build_initial_context_with_world_state(step_context, world_state)
        .await;
    let (prefix, context) = split_prefix_updates(updates);
    let context = merge_world_state_updates(context);
    (
        assemble_compaction_history(compacted_history, prefix, context),
        snapshot,
    )
}`,
    },
    architectureContrast: [
      {
        dimension: '大输出处理',
        orangeAgent: '入口 30KB/500 行落盘 + 200KB 单轮总预算（read 豁免），热缓存零改写、过期后 micro_compact',
        codexCli: '通用 TruncationPolicy 字节/Token 截断工具控制输出上限',
      },
      {
        dimension: '压缩策略',
        orangeAgent: '75% 高水位 + 20% 热尾 + 原子组边界 + FrozenSpan（Tier-1/2 Rollup）+ StickyConstraintLedger + 9 字段 CompactionSummary',
        codexCli: '支持本地自动压缩与服务端远程压缩，并重注入 WorldState 前缀',
      },
      {
        dimension: '持久化联动',
        orangeAgent: '仅 Full 写 v5 EntryKind::Compaction（span + sticky），PtlTruncate/Micro 不落节点，原分支历史零丢失',
        codexCli: '记录压缩替换历史并同步到 Rollout 日志',
      },
    ],
    tradeOffs: [
      'Codex 在压缩后重注入 `WorldState` 并支持服务端远程压缩，能利用官方平台内置的紧凑加密摘要格式；',
      'OrangeAgent 的入口 Spill-to-Disk + FrozenSpan/Ledger 分层压缩完全不依赖特定云端压缩接口，在任何 OpenAI/Anthropic/本地模型上都能稳定工作，且 L0–L4 阶梯保证溢出时有界降级而非死循环。',
    ],
  },
  deepDive: {
    dataFlow: [
      'ToolOutput 入队前经 spill_tool_output 检查，超过 30KB/500 行即落盘留头尾预览指针；单轮总字节再经 enforce_turn_tool_result_budget 施加 200KB 上限（read 豁免）。',
      '每轮请求前用 CJK 分级估算与 available_message_budget 判断水位；缓存过期 >= 60 分钟先跑零 LLM micro_compact。',
      '达 75% 高水位（且受 window - output_reserve 约束）时按原子组边界保留 20% 热尾，旧历史冻结为 Span 摘要并更新 StickyConstraintLedger。',
      '模型可主动调 compact(full/micro/prune) 瘦身，或用 expand_span 经 SpanRecallSink 只读回查被覆盖原文。',
      '溢出时按 L0 Map-Reduce → L1 shed → L2 头部截断 → L3 尾组脱水 → L4 UnrecoverableBudget 降级；持久化按 CompactionKind 区分落盘路径。',
    ],
    contracts: [
      {
        symbol: 'estimate_text_tokens',
        kind: 'Fn',
        file: 'crates/orangeagent-context/src/tokens.rs',
        responsibility: '12 units = 1 token 的 CJK 分级 Token 估算（ASCII 快路径 + 流式计数）',
      },
      {
        symbol: 'SpillConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/spill.rs',
        responsibility: '控制 30KB / 500 行入口落盘、200KB 单轮总预算与头尾预览',
      },
      {
        symbol: 'CompactionConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '定义 75% 高水位、20% 热尾、60 分钟缓存过期与熔断参数',
      },
      {
        symbol: 'CompactionSummary',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '9 字段结构化摘要契约，防止关键文件、约束与待办在压缩后丢失',
      },
      {
        symbol: 'StickyConstraintLedger',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '不可衰减的硬约束账本（Active / Superseded，跨轮合并保留溯源）',
      },
      {
        symbol: 'FrozenSpanSummary',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: 'Tier-1 冻结 Span 摘要与 Tier-2 Rollup 归并（MAX_FROZEN_SPANS = 4）',
      },
      {
        symbol: 'ContextAssembler',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/assembler.rs',
        responsibility: '编排透传 / micro_compact / 原子压缩的上下文组装入口',
      },
      {
        symbol: 'CompactTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/compact.rs',
        responsibility: 'DCP 主动治理工具：compact(full/micro/prune)',
      },
      {
        symbol: 'ExpandSpanTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/expand_span.rs',
        responsibility: '并发只读回查被 Span 摘要覆盖的原始条目',
      },
      {
        symbol: 'SpanRecallSink',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/span_recall.rs',
        responsibility: '解耦 harness 与 spine 的只读回查接口（JsonlSpanRecallSink 实现）',
      },
    ],
    decisions: [
      {
        question: '为什么在工具输出入队前就做 Spill，而不是等上下文满了再去删旧 ToolResult？',
        choice: '入口一次性落盘冻结内容，热缓存期间绝不回改历史消息',
        rationale: '回改历史任何一条旧消息都会让该位置之后的所有 Prompt Cache 失效；入口截断让历史只增不改。dd31013 OpenHands 15 轨迹实测 14 次 spill 将内联字节削减 22.2%。',
        tradeOff: '模型在当轮如果需要看超大日志中间部分，需要额外调用一次 read(path, offset, limit)。',
      },
      {
        question: '为什么只在缓存过期 >= 60 分钟后才自动跑 micro_compact？',
        choice: 'DEFAULT_CACHE_EXPIRY_SECS = 3600，过期后零 LLM 折叠 >240B 旧 ToolResult（保留最近 3 组）',
        rationale: '缓存仍热时回改前缀必然击穿缓存；过期后热缓存已无损失，micro_compact 能以零 LLM 成本先瘦一轮，避免直接上昂贵摘要。',
        tradeOff: '过期判断依赖上次请求时间估算，Provider TTL 与默认值不一致时可能早折或晚折。',
      },
      {
        question: '为什么把硬约束外置为 StickyConstraintLedger，而不是写进摘要？',
        choice: '账本独立维护 Active / Superseded，渲染时前置于摘要，merge_for_persistence 跨轮合并',
        rationale: '摘要套摘要会让约束逐步衰减甚至被改写；账本不可衰减且保留溯源，退役约束也显式标记 Superseded 而不是悄悄消失。',
        tradeOff: '多一套合并与上限管理（活跃 50 / 退役 20），约束冲突时需要明确的 supersede 语义。',
      },
      {
        question: '为什么用 SpanRecallSink 解耦 expand_span 与 JSONL 存储？',
        choice: 'harness 只依赖 core 的 SpanRecallSink trait，spine 提供 JsonlSpanRecallSink 只读实现',
        rationale: '保持 crate 单向 DAG：工具层不需要知道 JSONL 文件格式，存储层也不反向依赖工具定义；只读打开保证回查不改动真相源。',
        tradeOff: '多一层 trait 与接线代码，span 定位错误要跨 crate 排查。',
      },
      {
        question: '持久化为什么要区分 Full / Micro / PtlTruncate？',
        choice: '仅 Full 写 v5 EntryKind::Compaction；PtlTruncate 用 persist_start_index 续写新增消息；Micro 不落节点',
        rationale: '只有 Full 生成了可独立恢复的摘要边界；其余两种只是本轮形状调整，写节点会让恢复重放出错误历史（详见 s04）。',
        tradeOff: '同轮多次触发时必须精确累加 ptl_boundary，持久化分支更复杂。',
      },
    ],
  },
};
