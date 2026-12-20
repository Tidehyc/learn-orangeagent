import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E03: EvolutionTrack = {
  id: 'e03',
  layer: 'L3',
  title: 'Prompt Cache 与上下文压缩引擎',
  subtitle: '从“单断点 + 扁平重压缩”演进到“动静缓存边界 + DCP 定向修剪 + Span 分段冻结 + Sticky 外置与 L0–L4 保底阶梯”',
  tagline: '低水位 0 变更保住 89% 缓存命中，高水位通过 Span 冻结 + Sticky 自动废止实现 3 轮压缩 0 衰减，极端单组 1MB 读取原地脱水自救。',
  headlineMetric: '3 轮压缩约束存活率 60% → 100%',
  relatedLessons: ['s05', 's07'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-context/src/compaction.rs',
    'crates/orangeagent-context/src/prefix.rs',
    'crates/orangeagent-harness/src/tools/compact.rs',
    'crates/orangeagent-harness/src/tools/expand_span.rs',
  ],
  compareLinks: [
    {
      from: 's08',
      to: 's18',
      file: 'crates/orangeagent-context/src/compaction.rs',
      label: '对比 compaction.rs 全周期演进 (s08 → s18)',
    },
    {
      from: 's08',
      to: 's18',
      file: 'crates/orangeagent-context/src/prefix.rs',
      label: '对比 prefix.rs 动静边界演进 (s08 → s18)',
    },
  ],
  keySymbols: [
    'SYSTEM_PROMPT_DYNAMIC_BOUNDARY',
    'FrozenSpanSummary',
    'StickyConstraintLedger',
    'available_message_budget',
    'dehydrate_tail_group_for_ptl',
    'ExpandSpanTool',
  ],
  baselineSummary:
    '0→1 基线确立了 4 断点 CachePlan、FNV-1a PrefixGuard、30KB 落盘和 75% 原子闭包压缩，但连续多轮压缩和极端 PTL 溢出场景暴露出了深层结构性瓶颈。',
  baselinePoints: [
    'System Prompt 混在一起设为缓存块，环境/记忆索引一变就会击穿全局静态前缀缓存。',
    '每次触发压缩都把上轮 [Compaction Summary] 连同后续消息一起重新喂给摘要器，2–3 轮后早期决策与硬约束严重衰减。',
    'PTL（Prompt Too Long）头部截断未钉住领先摘要，且当单个原子组（如豁免落盘的超大 read）超窗时直接报错失败。',
    'compact 工具的 reason 焦点被丢弃，也不支持按 call_id 定点修剪过期探索分支，更无法按 span_id 只读回查原文。',
  ],
  painPoints: [
    {
      title: '多轮连续压缩导致早期硬约束逐代稀释',
      detail: '传统扁平重压在第 3 轮压缩后，Turn #0 注入的硬约束存活率跌至 60.0%–65.0%，模型开始遗忘禁止规则和关键约束。',
    },
    {
      title: '压缩后仍超窗的 4 重溢出盲区',
      detail: '预算未扣 system+tools+reserve、Fallback 切小窗口模型未收紧、摘要器自身爆窗、PTL 截断误砍摘要或单组超大 read 直接死路。',
    },
    {
      title: '冲突旧约束无法显式退役',
      detail: '若用户中途推翻了早期约束（如修改端口或超时规范），静态追加账本会让新旧两版冲突规则长期并存。',
    },
  ],
  simulator: {
    title: '动静缓存保护、Span 冻结压缩与 L0–L4 保底自救剧场',
    subtitle: '点击 Next，完整走一遍从低水位保缓存 → 3 轮 Span 冻结 + 冲突废止 → 1MB 超大单组 L3 原地脱水 → expand_span 回查的全链路',
    stages: ['动静缓存边界', 'DCP 定点修剪', 'Span 冻结与废止', 'L3 极端脱水', '只读 Span 回查'],
    steps: [
      {
        id: 'e03-1',
        title: '1. SYSTEM_PROMPT_DYNAMIC_BOUNDARY 锁死静态前缀，Cache 命中 89.0%',
        caption: '静态工具/指令段命中全局缓存断点，动态记忆索引与环境信息落在边界之后（cache_control: None），变化不击穿静态前缀；漂移时触发 AgentEvent::PrefixDrifted。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix (Cached) | Dynamic Suffix (Uncached)',
            content: '[Cached: Core Rules + 6+2 Tools] <-- BOUNDARY --> [Dynamic: MEMORY.md summary + env]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Cache 命中率', value: '89.0% (成本 -73.2%)', tone: 'success' },
          { label: '低水位改写', value: '0 变更', tone: 'accent' },
        ],
        logLine: 'PrefixGuard: static prefix stable across dynamic memory update',
      },
      {
        id: 'e03-2',
        title: '2. 模型主动调用 compact(mode="prune", prune_call_ids=[...])',
        caption: '发现探索分支已过时，模型精确指定过期的 call_id 原地折叠为紧凑占位符，保持 tool_call/tool_result 闭包不断链；同时透传 reason 焦点。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'compact(mode="prune", prune_call_ids=["call_03"])',
            content: 'reason="探索旧接口失败，保留新方案约束"',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'Pruned Placeholder (Closure Preserved)',
            content: '[Pruned by compact(prune): 探索旧接口失败，保留新方案约束]',
            isNew: true,
          },
        ],
        metrics: [
          { label: '闭包校验', value: 'Ok(()) 0 悬空 ID', tone: 'success' },
          { label: '焦点透传', value: 'focus_reason 已生效', tone: 'default' },
        ],
        logLine: 'CompactTool: pruned call_03 in-place, closure intact',
      },
      {
        id: 'e03-3',
        title: '3. 连续 3 轮 Span 分段冻结 + Sticky 账本自动废止冲突旧约束',
        caption: '已冻结 Span 跳过重压（>4 段触发 Tier-2 Rollup），Turn #0 硬约束 100% 存活；当用户推翻旧约束时，LLM 输出 superseded_constraints 显式标记退役。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'StickyConstraintLedger (Immutable + Audited Supersede)',
            content: '[c-01 Active] 严禁修改公共 Trait 签名\n[c-02 Superseded by c-04] 超时 5s -> 已显式废止，现行 15s',
            isNew: true,
          },
          {
            role: 'system',
            label: 'FrozenSpans (span-1, span-2)',
            content: '<!-- orangeagent:span id=span-1 tier=1 --> 跳过重压，仅摘要新增区间',
          },
        ],
        metrics: [
          { label: '3 轮约束存活', value: '40/40 (100.0%, 0 衰减)', tone: 'success' },
          { label: '摘要器输入', value: '-53.4% (7,921 tokens)', tone: 'accent' },
        ],
        logLine: 'Compaction v5: 0 frozen span rewrites, conflict superseded cleanly',
      },
      {
        id: 'e03-4',
        title: '4. 单组 1MB 超大 read 触发 PTL，L3 原地脱水至 798 tokens 自救',
        caption: 'L0 Map-Reduce 防摘要器爆窗 → L1 剥离锚点 → L2 钉住摘要并从 groups[1] 裁剪 → 仅剩单组仍超 2000 预算时，L3 将 1MB read 落盘脱水。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'L2 Summary-Pinned -> L3 In-Place Tail Dehydration',
            content: '1,048,576 bytes (349,637 tokens) -> 落盘保留首尾预览 + 路径指针 -> 压缩至 798 tokens (82.40ms)',
            isNew: true,
          },
        ],
        metrics: [
          { label: '1MB 载荷压缩', value: '349,637 → 798 tokens', tone: 'success' },
          { label: 'Sticky/摘要', value: '100% 存活', tone: 'success' },
        ],
        logLine: 'L3 Dehydration: 1MB read collapsed to 798 tokens in 82.40ms',
      },
      {
        id: 'e03-5',
        title: '5. 后续需要核对历史细节时，通过 expand_span 只读回查原始片段',
        caption: '通过 orangeagent-core::SpanRecallSink 解耦（harness 对 spine 零依赖），按 span_id 精确从 JSONL 拉取原始对话切片，不污染全量前缀。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_use',
            label: 'expand_span(span_id="span-1")',
            content: 'SpanRecallSink -> 从会话 JSONL 精确恢复 span-1 原始设计讨论与边界值',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Crate DAG', value: 'harness → spine 零反向依赖', tone: 'success' },
          { label: '回查方式', value: '按需只读（不破缓存）', tone: 'accent' },
        ],
        logLine: 'expand_span: recalled span-1 entries via SpanRecallSink',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. 动静缓存边界、时间型微压缩与只读锚点恢复',
      trigger: '动态记忆与环境变量变化击穿静态前缀；早期强制压缩后丢失已读文件上下文导致重复读耗尽轮次。',
      mechanism:
        '以 `SYSTEM_PROMPT_DYNAMIC_BOUNDARY` 切分静态全局缓存块与动态段，OpenAI Responses 接入会话级 `prompt_cache_key` 并通过 `AgentEvent::PrefixDrifted` 观测漂移。增加单轮 `200 KB` 工具输出预算、60 分钟缓存过期后才触发的零 LLM `micro_compact`、连续 3 次压缩失败熔断以及 `inspected_anchors` 只读锚点恢复（SWE-bench 强压续写通过率 `39% → 70%`）。',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
    },
    {
      heading: '2. DCP 定向压缩、Span 分段冻结与 Sticky 自动废止',
      trigger: '扁平重压缩导致 3 轮后早期约束衰减至 60%–65%，且用户修改旧约束时缺乏显式冲突退役机制。',
      mechanism:
        '① 透传 `compact(reason)` 焦点并支持 `mode: "prune"` 按 `prune_call_ids` 原地折叠；② 引入 `FrozenSpanSummary`（超 4 段触发最老 2 段 Tier-2 Rollup）与 `<!-- orangeagent:span ... -->` 边界标记跳过重压；③ 外置 `StickyConstraintLedger` 持久化到兼容 JSONL 字段，并由 LLM 摘要器输出 `superseded_constraints` 经 `apply_constraints_and_supersedes` 护栏（防未知 ID、防空原因、防同轮自废、防复活、`next_id` 水位）自动废止冲突旧约束。',
      filePath: 'crates/orangeagent-context/src/compaction.rs',
      code: `// 冻结已摘要 Span，仅对新增活跃区间增量摘要并合并 Sticky 约束与废止列表
let (ledger, frozen_spans) = parse_compaction_prefix(existing_prefix)?;
let new_span = summarize_tail_only(&unfrozen_messages, &ledger, opts).await?;
ledger.apply_constraints_and_supersedes(&new_span.summary, turn_idx);`,
      pitfall: '解析冻结前缀时代码围栏（code fence）可能跨行或包含换行符，必须严格跟踪围栏闭合状态以免把代码片段中的注释误判为 Span 边界。',
    },
    {
      heading: '3. L0–L4 五级防溢出阶梯与 SpanRecallSink 只读回查',
      trigger: 'Fallback 切小窗口模型、摘要器自身超窗或单组超大 read 输出在旧版 PTL 链路下直接失败。',
      mechanism:
        '统一动态 `available_message_budget`（扣除系统提示/工具/输出预留并随活跃路由窗口实时刷新）：**L0** Map-Reduce 分块摘要防摘要器爆窗 → **L1** 压缩后校验并逐级剥离 `snippets → anchors → min_groups=1` → **L2** `pin_leading_summary` 钉住摘要从 `groups[1]` 裁剪 → **L3** `dehydrate_tail_group_for_ptl` 对尾部超大输出（含 PTL 危机下超大 `read`）落盘原地脱水保闭包 → **L4** `ContextUnrecoverable` 归因 Fail-Fast。同时以 `SpanRecallSink` Trait 解耦 `expand_span` 按需回查原始 JSONL 片段。',
      filePath: 'crates/orangeagent-harness/src/tools/expand_span.rs',
    },
  ],
  metrics: [
    {
      label: '3 轮连续压缩早期约束存活率 (12 用例 / 40 约束)',
      before: '60.0% – 65.0% (v4 扁平重压)',
      after: '100.0% (40/40, v5 Span 冻结 + Sticky)',
      delta: '+35.0 ~ +40.0 pp（0 衰减 · 0 次冻结重压）',
      source: 'm5_5_compaction_v5 多轮衰减基准 (b79fa12)',
    },
    {
      label: '3 轮压缩摘要器累计输入 Token',
      before: '16,647 – 16,984 tokens',
      after: '7,921 tokens',
      delta: '-52.4% ~ -53.4%',
      source: 'm5_5_compaction_v5 多轮衰减基准 (b79fa12)',
    },
    {
      label: 'PTL 单组 1MB read 极限脱水 (预算 2,000 tokens)',
      before: '349,637 tokens（L2 返回 None 直接失败）',
      after: '798 tokens（82.40 ms，闭包 Ok(())）',
      delta: '摘要与 Sticky 100% 保留',
      source: 'run_ptl_oversized_read_stress (b79fa12)',
    },
    {
      label: 'Release 端到端 Prompt Cache 命中率',
      before: '基线无动静切分',
      after: '89.0%（输入成本 -73.2%）',
      delta: '低水位 0 主动改写',
      source: 'm4-eval Release 账单实测 (b79fa12)',
    },
  ],
  invariants: [
    {
      rule: '低水位下绝对禁止无条件改写历史消息',
      enforcement: '未达动态高水位且未达 60m 缓存过期阈值前，PassThrough 原样透传前缀以保护 KV Cache。',
    },
    {
      rule: 'LLM 摘要器无权静默删除 Active 约束',
      enforcement: '仅当输出带合法 ID 与原因的 superseded_constraints 且通过防复活/防自废护栏时才可标记为 Superseded。',
    },
    {
      rule: 'harness 绝对不反向依赖 spine',
      enforcement: 'expand_span 工具只调用 orangeagent-core::SpanRecallSink Trait，由 CLI/Daemon 宿主注入 JSONL 回查实现。',
    },
  ],
  decisions: [
    {
      question: '为什么选“Span 分段冻结 + Sticky 外置账本”，而不是每轮用向量 RAG 动态拼装上下文？',
      choice: '低水位全量前缀透传 + 高水位按 Span 增量冻结，按需通过 expand_span 只读回查。',
      rationale: '每轮前置动态 RAG 重排会轮轮击穿 Anthropic/OpenAI KV Cache，导致 TTFT 劣化与成本翻倍；分段冻结只在跨过 75% 水位时执行一次边界整理，低水位保持 89.0% 命中率。',
      tradeOff: '需维护 Span 边界标记与 JSONL 可选兼容字段，但换来 0 衰减与可随时溯源的压缩历史。',
    },
  ],
};
