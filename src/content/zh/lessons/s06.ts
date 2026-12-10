import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S06: LessonContent = {
  id: 's06',
  layer: 'L2',
  milestoneId: 's07',
  title: 'Memory Search',
  subtitle: 'SQLite WAL + FTS5 派生索引与按需 memory_search 工具：不污染静态前缀，跨会话秒级召回历史决策',
  motto: 'Recall on demand, never stuff the prefix — 记忆是按需查的工具，而不是常驻前缀的包袱。',
  oneLineInsight:
    '把历史记忆硬塞进 System Prompt 会瞬间挤占上下文并击穿 Prompt Cache；让 SQLite WAL + FTS5 作为可从 JSONL 秒级重建的派生索引，并把跨会话检索封装成按需调用的 memory_search 工具（稀疏查询才触发混合同义词改写），才能兼顾高命中率与零前缀污染。',
  keySymbols: ['SqliteSessionIndex', 'MemorySearchTool', 'MemorySearchHit', 'should_trigger_hybrid_rewrite'],
  coreSkeleton: `// SQLite FTS5 只做派生索引，Exposed as an on-demand Tool（零破坏 Prompt Cache）
async fn execute(&self, args: Value, ctx: &ToolContext) -> ToolOutput {
    let mut hits = self.index.search_memory(&args.query, limit)?;
    // 只有命中 < 3 条或偏好类提问时，才触发一次轻量 LLM 同义词改写并二次检索
    if should_trigger_hybrid_rewrite(&args.query, hits.len()) {
        let expanded = rewrite_query_with_llm(&args.query, ctx).await?;
        let rw_hits = self.index.search_memory(&expanded, limit)?;
        if !rw_hits.is_empty() {
            hits = rw_hits;
        }
    }
    ToolOutput::ok(format_hits(hits))
}`,
  simulator: {
    title: '按需记忆检索与混合改写剧场',
    subtitle: '点击 Next，观察精确符号检索如何 0 LLM 开销直出结果，而自然语言稀疏查询如何触发条件混合改写',
    stages: ['用户跨会话提问', '精确 BM25 检索', '稀疏命中判断', 'Hybrid 同义词改写', '工具结果回填'],
    steps: [
      {
        id: 'mem-1',
        title: '1. 用户询问两周前做过的技术选型',
        caption: '新会话开启，静态 System Prompt 完全不含历史聊天，保持 100% 缓存稳定。模型决定调用 memory_search 工具。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '之前我们为什么决定用 SQLite FTS5 而不是向量库来做记忆检索？',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: memory_search(query = "为什么选择 FTS5 而不是向量库")',
            isNew: true,
          },
        ],
        metrics: [
          { label: '静态前缀', value: '未改动（0 缓存破坏）', tone: 'success' },
          { label: '工具模式', value: 'ReadOnlyParallel', tone: 'accent' },
          { label: '索引引擎', value: 'SQLite WAL + FTS5', tone: 'default' },
        ],
        logLine: 'MemorySearchTool::execute(query="为什么选择 FTS5 而不是向量库")',
      },
      {
        id: 'mem-2',
        title: '2. 首轮 FTS5 BM25 检索仅命中 1 条（< 3 条阈值）',
        caption: '用户口语里的“向量库”在当年历史里写的是“embedding / qdrant”，字面 BM25 命中稀疏（hits = 1 < 3）。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'FTS5 · Base BM25',
            content: 'hits = 1 (< HYBRID_SPARSE_HIT_THRESHOLD = 3) -> should_trigger_hybrid_rewrite() = true',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'BM25 首轮命中', value: '1 hit（稀疏）', tone: 'warning' },
          { label: '标识符直通', value: '否（非代码符号）', tone: 'default' },
          { label: '触发混合改写', value: 'true', tone: 'accent' },
        ],
        logLine: 'should_trigger_hybrid_rewrite -> true (base_hit_count=1 < 3)',
      },
      {
        id: 'mem-3',
        title: '3. 条件 Hybrid Query Rewrite 扩展同义词 OR 检索',
        caption: '轻量模型把问题改写为 5~10 个关键词（FTS5 OR BM25 OR embedding OR 向量 OR sqlite），二次检索命中 4 条相关历史会话。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Hybrid Rewrite · FTS5 OR',
            content: 'expanded: "FTS5 OR BM25 OR embedding OR 向量 OR sqlite OR 派生索引" -> hits = 4',
            isNew: true,
          },
        ],
        metrics: [
          { label: '改写二次命中', value: '4 hits', tone: 'success' },
          { label: '精确标识符对比', value: '若搜 JsonlSessionStore 则 0 LLM 直出', tone: 'default' },
          { label: '索引可重建性', value: '可从 JSONL 秒级全量重建', tone: 'accent' },
        ],
        logLine: 'FTS5 expanded query returned 4 hits',
      },
      {
        id: 'mem-4',
        title: '4. 作为 ToolResult 追加到尾部，模型精准作答',
        caption: '命中的历史片段只以 ToolResult 形式出现在当前对话尾部，既回答了跨会话问题，又完全不破坏前序对话的 Prompt Cache。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · call_01',
            content: '[sess_07 · 2026-11-28] 决策：本地单机 CLI 优先使用零外部依赖的 SQLite FTS5，JSONL 为唯一真相源，索引损坏可秒级重建。',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: '我们在 11 月 28 日的会话（sess_07）中决定采用 SQLite FTS5，核心原因是零外部服务依赖、对代码标识符精确匹配更稳，且索引损坏时可从 JSONL 秒级重建。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前缀缓存命中', value: '100% 保留', tone: 'success' },
          { label: '召回延迟', value: '< 15 ms (本地 SQLite)', tone: 'success' },
          { label: '真相源安全', value: 'JSONL 只读不改', tone: 'default' },
        ],
        logLine: 'MemorySearchTool completed -> cited sess_07',
      },
    ],
  },
  problem: {
    summary:
      '随着项目推进，开发者和 Agent 会积累几十上百个历史会话。如果把记忆做成“每次启动自动塞进提示词”或“重型外置向量库”，很快会遇到三个工程痛点：',
    painPoints: [
      '启动即注入历史摘要会撑大静态前缀，还可能把过时决策带入当前无关任务，白白消耗 Token 并破坏缓存。',
      '引入本地 Embedding 模型 + 向量数据库会带来沉重的二进制体积、冷启动延迟与索引同步一致性难题。',
      '纯字面 BM25 搜代码符号（如 JsonlSessionStore）极准，但遇到口语化偏好提问（“之前怎么定的”）容易召回不足。',
    ],
  },
  solution: {
    summary:
      '坚持“JSONL 为唯一真相源，SQLite WAL + FTS5 为可重建派生索引”，并把记忆检索做成按需调用的工具：',
    keyIdeas: [
      '零前缀污染的按需工具：MemorySearchTool 声明为 ReadOnlyParallel 工具，模型需要回忆时才主动调用，结果只进入当轮 ToolResult。',
      '可丢弃的派生索引：SqliteSessionIndex 开启 WAL 模式与 FTS5 全文表，任何时候删库都能从 JSONL 会话目录秒级增量/全量重建。',
      '条件 Hybrid Query Rewrite：当查询本身是精确代码标识符（含 _、::、/、.）且有命中时，0 LLM 开销直接返回；只有命中 < 3 条或带有偏好/推荐意图时才做同义词 OR 扩展。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SqliteSessionIndex：WAL 模式与 FTS5 派生表',
      filePath: 'crates/orangeagent-spine/src/session/sqlite.rs',
      explanation:
        'SQLite 只存会话元数据与 message 正文的 FTS5 倒排索引。每次会话追加消息时可通过 index_session 增量同步；哪怕整个 .db 文件被删掉，也能调用 rebuild_from_jsonl_dir 从 JSONL 目录秒级全量重建恢复。',
      pitfall:
        'FTS5 查询语法对连字符 -、冒号 : 等符号很敏感，构造查询前必须对用户输入做词元清洗与引号转义，否则会直接报 SQLite syntax error。',
    },
    {
      heading: '2. should_trigger_hybrid_rewrite：避免过度改写',
      filePath: 'crates/orangeagent-spine/src/memory_search.rs',
      explanation:
        '精确搜 `crates/orangeagent-core/src/tool.rs` 或 `AgentLoop::run_turn` 时，BM25 往往 1~2 条就能精准命中；如果盲目调 LLM 改写成一堆同义词反而会引入噪音。因此函数会先识别精确标识符并直接放行。',
      pitfall:
        '改写 Prompt 要求模型只输出 `OR` 连接的关键词，并经 normalize_rewritten_or_query 规范化后再查 FTS5；若二次检索有结果则以扩召回结果替换初始稀疏命中，若为空则回退保留原命中。',
    },
  ],
  changesFromPrev: [
    '在 s04 树状 JSONL 真相源之上，增加 SQLite WAL + FTS5 派生全文索引（SqliteSessionIndex）。',
    '新增按需调用的 MemorySearchTool 与条件 Hybrid Query Rewrite，兼顾精确符号与语义偏好召回。',
  ],
  tryIt: {
    description: '运行 orangeagent-spine 的 FTS5 索引重建与条件混合检索测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-spine memory_search',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/state/src/lib.rs',
      'codex-rs/core/src/context/memory.rs',
    ],
    keySymbols: [
      'StateRuntime',
      'MemoryStore',
      'MemoryContextFragment',
      'READ_INSTRUCTIONS_KIND',
    ],
    githubLinks: [
      {
        label: 'codex-rs/state/src/lib.rs',
        url: codexBlobUrl('codex-rs/state/src/lib.rs'),
      },
      {
        label: 'codex-rs/core/src/context/memory.rs',
        url: codexBlobUrl('codex-rs/core/src/context/memory.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex（`codex-rs`）采用的是**后台提炼 + 主动注入**的记忆管线：由 `codex-state` 维护 `MemoryStore`，在后台运行两阶段记忆流水线（`memory_stage1` 从近期会话提取事实与用户偏好，再由全局整合阶段合并去重为记忆文件）。',
      '在每次会话组装上下文时，`codex-rs/core/src/context/memory.rs` 会把记忆读取指令或提取证据包装成 `MemoryContextFragment`，通过 `truncate_text(..., TruncationPolicy::Bytes(8_900))` 严格限制在 8,900 字节以内，作为开发者/用户上下文片段注入提示词。',
      '相比之下，OrangeAgent 选择了**零后台静默改写、按需工具检索**的路线：所有记忆索引存储在本地 SQLite FTS5 中，只有模型认为需要查证历史时才调用 `memory_search`，从而把 Token 预算和前缀缓存稳定性留在最高优先级。',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/context/memory.rs',
      code: `/// Memory-owned model context, capped below 10k tokens even for byte-heavy text.
pub enum MemoryContextFragment {
    ReadInstructions(String),
    ExtractionEvidence(String),
}

fn body(&self) -> ContentItem {
    let (Self::ReadInstructions(text) | Self::ExtractionEvidence(text)) = self;
    input_text(truncate_text(text, TruncationPolicy::Bytes(8_900)))
}`,
    },
    architectureContrast: [
      {
        dimension: '记忆召回方式',
        orangeAgent: '按需工具调用（MemorySearchTool + 条件 Hybrid 改写）',
        codexCli: '两阶段后台提炼 + 会话启动时注入 MemoryContextFragment（上限 8,900 字节）',
      },
      {
        dimension: '存储与索引',
        orangeAgent: 'JSONL 为唯一真相源，SQLite WAL + FTS5 为可秒级重建的派生索引',
        codexCli: 'codex-state 持久化 MemoryStore 与本地记忆文档',
      },
      {
        dimension: '对前缀缓存影响',
        orangeAgent: '零影响（静态前缀不注入历史记忆）',
        codexCli: '作为上下文片段参与组装，依赖 8.9KB 截断控制体积',
      },
    ],
    tradeOffs: [
      'Codex 的后台两阶段提炼让模型“开局就记得用户习惯”，无需额外多一轮工具调用；',
      'OrangeAgent 的 FTS5 按需工具检索零后台 LLM 成本、零前缀污染，更适合对成本与确定性敏感的本地开发工作流。',
    ],
  },
  deepDive: {
    dataFlow: [
      'JsonlSessionStore 追加消息后同步更新 SqliteSessionIndex 中的 FTS5 倒排表。',
      '模型发起 memory_search(query) 时先执行原词 BM25 检索。',
      '若非精确标识符且命中 < 3 条（或含偏好意图），触发轻量同义词 OR 改写并二次检索（非空则替换初始稀疏命中）。',
    ],
    contracts: [
      {
        symbol: 'SqliteSessionIndex',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/sqlite.rs',
        responsibility: '维护可从 JSONL 重建的 SQLite WAL + FTS5 全文索引',
      },
      {
        symbol: 'MemorySearchTool',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/memory_search.rs',
        responsibility: '向模型暴露按需跨会话 BM25 / Hybrid 检索工具',
      },
      {
        symbol: 'should_trigger_hybrid_rewrite',
        kind: 'Fn',
        file: 'crates/orangeagent-spine/src/memory_search.rs',
        responsibility: '区分精确代码标识符与稀疏/偏好查询，按需触发同义词改写',
      },
    ],
    decisions: [
      {
        question: '为什么不默认对每条 memory_search 都先做一次 LLM 查询改写？',
        choice: '精确代码标识符且命中 >= 1 条时跳过改写，仅在命中 < 3 条或偏好提问时触发',
        rationale: '90% 的代码检索是精确符号或文件名，直接 BM25 只需几毫秒；省掉不必要的小模型调用能显著降低延迟。',
        tradeOff: '对于跨语言的纯概念提问（如英文代码库用中文搜），首轮未命中时会多一次几十毫秒的改写往返。',
      },
    ],
  },
};
