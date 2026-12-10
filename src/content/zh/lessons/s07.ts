import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S07: LessonContent = {
  id: 's07',
  layer: 'L3',
  milestoneId: 's08',
  title: 'Context Compact',
  subtitle: '入口 30KB 落盘指针 + 75% 高水位原子闭包压缩：既保住 Prompt Cache，又绝不劈断 ToolCall/ToolResult 配对',
  motto: 'Spill early, compact atomically — 大输出入口先落盘，满水位按原子组边界压缩。',
  oneLineInsight:
    '上下文压缩有两道防线：第一道是在工具结果进入 messages[] 的入口处，把超过 30KB/500 行的巨型输出落盘只留头尾指针（从此永不回改，100% 保住前序缓存）；第二道是在 Token 达 75% 高水位时，按“ToolCall + 全部配对 ToolResult”原子组边界切分，把旧历史压缩为结构化 CompactionSummary，原样保留最近 20% 热尾。',
  keySymbols: ['SpillConfig', 'spill_tool_output', 'CompactionConfig', 'CompactionSummary', 'DEFAULT_WATERMARK_RATIO'],
  coreSkeleton: `// 防线 1：入口 30KB / 500 行落盘指针，入队后永不修改以保住 Prompt Cache
let outcome = spill_tool_output(artifacts_root, turn_id, call_id, &raw_output, &spill_config)?;

// 防线 2：达 75% 高水位时，按原子组边界切分：旧历史 -> CompactionSummary，最近 20% -> 原样保留
if estimated_tokens >= config.high_watermark_tokens() {
    let split_idx = find_atomic_split_index(&messages, config.protected_tail_tokens());
    let summary = summarizer.summarize(&messages[..split_idx]).await?;
    compact_if_needed(&mut messages, split_idx, summary);
}`,
  simulator: {
    title: '两级上下文压缩与原子边界剧场',
    subtitle: '点击 Next，观察 120KB 构建日志如何被入口落盘挡在上下文之外，以及 75% 满水位时如何安全切分历史而不劈断工具调用对',
    stages: ['巨型输出入队', '30KB 落盘指针', '逼近 75% 高水位', '原子闭包切分', '摘要 + 20% 热尾'],
    steps: [
      {
        id: 'cmp-1',
        title: '1. cargo test 吐出 120KB 巨型日志，触发入口 Spill-to-Disk',
        caption: '如果把 120KB 日志直接塞进 messages[]，一轮就能吃掉 30,000+ tokens。spill_tool_output 在入队前拦截，原子写入 artifacts/turn_3/call_08.txt。',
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
            content: '[Output spilled: 124,800 bytes / 2,410 lines -> artifacts/turn_3/call_08.txt]\n...head 80 lines...\n...tail 80 lines (FAILED test_sandbox)...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '原始体积', value: '124.8 KB (2,410 lines)', tone: 'warning' },
          { label: '入队体积', value: '4.2 KB（省 96%）', tone: 'success' },
          { label: '缓存影响', value: '入队即冻结，100% 稳定', tone: 'success' },
        ],
        logLine: 'spill_tool_output -> saved to artifacts/turn_3/call_08.txt',
      },
      {
        id: 'cmp-2',
        title: '2. 持续多轮工作后，上下文逼近 75% 高水位（150k / 200k）',
        caption: '随着修改文件越来越多，当前分支估算 Token 达到 CompactionConfig::high_watermark_tokens() = 150,000（75%）。',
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
          { label: '上下文占用', value: '152,400 / 200,000 (76.2%)', tone: 'danger' },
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
          { label: '旧历史', value: 'Turns 1..11 -> 摘要', tone: 'default' },
          { label: '保护热尾', value: 'Turns 12..15 原样保留', tone: 'accent' },
        ],
        logLine: 'Atomic group boundary aligned before turn #12',
      },
      {
        id: 'cmp-4',
        title: '4. 生成结构化 CompactionSummary + 保留 20% 热尾',
        caption: '旧历史浓缩为包含 Current Goal / Modified Files / Key Decisions / Hard Constraints / Pending Errors 的结构化摘要，并写入 JSONL Compaction 边界记录。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'user',
            label: 'CompactionSummary (JSONL Compaction Entry)',
            content: '## Current Goal: 修复 sandbox 超时\n## Modified Files: crates/orangeagent-sandbox/src/exec.rs\n## Key Decisions: 保留 PGID 进程组回收',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Protected Tail (Verbatim 20%)',
            content: '继续执行 call_19..call_22 最近完整工作流，上下文降至 38,000 tokens。',
          },
        ],
        metrics: [
          { label: '压缩后占用', value: '38,000 / 200,000 (19%)', tone: 'success' },
          { label: '工具配对校验', value: '100% 合法', tone: 'success' },
          { label: 'JSONL 真相源', value: '旧历史仍可追溯/分叉', tone: 'default' },
        ],
        logLine: 'Compaction complete -> 152.4k -> 38.0k tokens',
      },
    ],
  },
  problem: {
    summary:
      '长任务 Agent 跑上 30 轮后必定撞上两堵墙：单次巨型工具输出瞬间撑爆窗口，或者多轮对话积累到接近上下文上限。粗暴截断或事后乱删消息都会引发灾难：',
    painPoints: [
      '事后回头去删改早期 ToolResult（所谓后置 micro-compact），会直接破坏前序字节一致性，导致昂贵的 Prompt Cache 全部失效。',
      '压缩时机与近因保留难平衡：等到真正触发 ContextOverflow 才压缩往往已请求失败，而把所有历史一把压缩又会丢掉最近几轮刚改的代码上下文。',
      '按消息条数或 Token 数硬切历史，极易把 Assistant 的 tool_use 和紧随其后的 tool_result 劈断，模型 API 直接返回 400 Invalid Request。',
      '自由格式的一段话摘要很容易丢掉“已经改过哪些文件”和“用户的硬性约束”，导致 Agent 压缩后重复踩坑。',
    ],
  },
  solution: {
    summary:
      '在 orangeagent-context 中用“入口落盘只留指针 + 75% 高水位保热尾 + 原子闭包与 7 段结构化摘要”四步解掉：',
    keyIdeas: [
      '入口 Spill-to-Disk（30KB / 500 行阈值）：巨型输出在入队前就落盘到 artifacts 目录，messages[] 里只放头 80 行 + 尾 80 行 + 文件路径指针，且入队后永不再改，100% 保护缓存。',
      '75% 高水位触发 + 20% 保护热尾：估算 Token 达 75% 窗口水位即提前触发压缩，同时从尾部向前累计约 20% 窗口的近期上下文原样保留。',
      '原子闭包边界切分：切分点严格对齐“User 轮 / 完整 ToolCall+ToolResult 组”原子闭包，绝不劈断工具调用与结果配对。',
      '7 段结构化 CompactionSummary：摘要强制包含 Goal、Modified Files、Key Decisions、Hard Constraints、Pending & Errors 等 7 个固定字段，防止关键约束蒸发。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SpillConfig：入口处就把膨胀挡在门外',
      filePath: 'crates/orangeagent-context/src/spill.rs',
      explanation:
        'spill_tool_output 检查输出是否超过 30KB（DEFAULT_MAX_INLINE_BYTES）或 500 行（DEFAULT_MAX_INLINE_LINES）。超出时原子写入 `<artifacts_root>/<turn_id>/<call_id>.txt`，内联消息只保留头尾各 80 行与完整路径提示，模型真需要中间某段时自己用 read 分页看即可。',
      pitfall:
        '对超长单行（如压缩后的 minified JS 或单行 JSON）也要按字节截断头尾各 2KB，否则“只有 1 行但 5MB”的输出会绕过行数限制。',
    },
    {
      heading: '2. 原子闭包切分与 7 段结构化 CompactionSummary',
      filePath: 'crates/orangeagent-context/src/compaction.rs',
      explanation:
        'CompactionSummary 结构化定义了 goal、modified_files、key_decisions、hard_constraints、pending_and_errors、inspected_anchors 与 recovered_snippets，确保关键工程约束不会在摘要中蒸发。同时将 Compaction 记录持久化进 JSONL 会话树，既不删历史又能让下次恢复秒级对齐边界。',
      pitfall:
        '如果遇到连续溢出（ContextOverflow）且当前热尾本身就超限，需要有降级策略逐步缩减保护比例，而不是陷入“压缩后依然溢出”的死循环。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-context 中落地 30KB/500 行入口 Spill-to-Disk 机制（spill.rs）。',
    '落地 75% 高水位触发、原子组边界保护与 7 段结构化 CompactionSummary（compaction.rs）。',
  ],
  tryIt: {
    description: '运行 orangeagent-context 的落盘指针与原子压缩边界测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-context',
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
      'OrangeAgent 则更强调“入口即节流 + 原子组保护”：用 `spill_tool_output` 在入队前消解 90%+ 的大日志冲击，再在 75% 高水位通过本地结构化 `CompactionSummary` 与 JSONL `EntryKind::Compaction` 完成无损边界切换。',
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
        orangeAgent: '入口 30KB/500 行 Spill-to-Disk 落盘只留头尾指针（不改历史保缓存）',
        codexCli: '通用 TruncationPolicy 字节/Token 截断工具控制输出上限',
      },
      {
        dimension: '压缩策略',
        orangeAgent: '75% 高水位 + 20% 热尾 + 原子组边界 + 7 段结构化 CompactionSummary',
        codexCli: '支持本地自动压缩与服务端远程压缩，并重注入 WorldState 前缀',
      },
      {
        dimension: '持久化联动',
        orangeAgent: '写入 JSONL EntryKind::Compaction 边界节点，原分支历史零丢失',
        codexCli: '记录压缩替换历史并同步到 Rollout 日志',
      },
    ],
    tradeOffs: [
      'Codex 在压缩后重注入 `WorldState` 并支持服务端远程压缩，能利用官方平台内置的紧凑加密摘要格式；',
      'OrangeAgent 的入口 Spill-to-Disk + 本地结构化 7 段摘要完全不依赖特定云端压缩接口，在任何 OpenAI/Anthropic/本地模型上都能稳定工作。',
    ],
  },
  deepDive: {
    dataFlow: [
      'ToolOutput 入队前经过 spill_tool_output 检查，超过 30KB/500 行即落盘并替换为头尾预览指针。',
      '每轮请求前估算 tokens，若 >= 75% high_watermark_tokens 则触发压缩管线。',
      '按完整 ToolCall/ToolResult 原子组边界保留最近 20% 热尾，旧历史生成 CompactionSummary 并记入 JSONL。',
    ],
    contracts: [
      {
        symbol: 'SpillConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/spill.rs',
        responsibility: '控制 30KB / 500 行入口落盘阈值与头尾 80 行预览',
      },
      {
        symbol: 'CompactionConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '定义 75% 高水位触发线与 20% 热尾保护预算',
      },
      {
        symbol: 'CompactionSummary',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/compaction.rs',
        responsibility: '7 段结构化摘要契约，防止关键文件与约束在压缩后丢失',
      },
    ],
    decisions: [
      {
        question: '为什么在工具输出入队前就做 Spill，而不是等上下文满了再去删旧 ToolResult？',
        choice: '入口一次性落盘冻结内容，入队后绝不回改历史消息',
        rationale: '回改历史任何一条旧消息都会让该位置之后的所有 Prompt Cache 全部失效；入口截断让历史只增不改，缓存命中率最大化。',
        tradeOff: '模型在当轮如果需要看超大日志中间部分，需要额外调用一次 read(path, offset, limit)。',
      },
    ],
  },
};
