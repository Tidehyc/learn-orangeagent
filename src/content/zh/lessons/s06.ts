import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S06: LessonContent = {
  id: 's06',
  layer: 'L2',
  milestoneId: 's07',
  title: 'Memory Search',
  subtitle: '双轨记忆架构：SQLite WAL + FTS5（零依赖 CJK 分词与条件 Hybrid 改写）+ 结构化 .orangeagent/memory 目录与 4 层门控 autoDream',
  motto: 'Recall deeply on demand, curate lightly at the boundary — 历史会话按需工具检索，结构化记忆隔离在动态边界之后。',
  oneLineInsight:
    '把完整历史塞进静态前缀会挤占窗口并击穿 Prompt Cache；OrangeAgent 采用双轨记忆：一轨是用 SQLite WAL + FTS5（含零依赖 CJK 分词、跨会话 top-3 衰减聚合与条件 Hybrid 改写）按需调用 memory_search；另一轨是把持久偏好/约束沉淀为 .orangeagent/memory/*.md（经确定性 Turn 后抽取与 4 层门控 autoDream 维护），仅将有界 MEMORY.md 索引放到 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后，兼顾跨会话召回与静态前缀零污染。',
  keySymbols: [
    'SqliteSessionIndex',
    'MemorySearchTool',
    'should_trigger_hybrid_rewrite',
    'MemoryDirStore',
    'PostTurnMemoryExtractor',
    'AutoDreamConsolidator',
  ],
  coreSkeleton: `// 轨一：SQLite FTS5 按需工具检索（稀疏 < 3 或偏好意图才触发 Hybrid 改写；非空结果替换原列表）
let mut hits = run_search(&self.index, query.clone(), session_filter.clone(), limit).await?;
if let Some((provider, model)) = &self.rewrite_provider
    && should_trigger_hybrid_rewrite(&query, hits.len())
{
    let raw = rewrite_query_with_llm(provider, model, &query, ctx.cancel.clone()).await?;
    let rewritten = normalize_rewritten_or_query(&raw, &query);
    let rw_hits = run_search(&self.index, rewritten, session_filter, limit).await?;
    if !rw_hits.is_empty() { hits = rw_hits; }
}

// 轨二：Turn 后确定性抽取 + 跨会话约束同步 + 4 层门控 autoDream（run/daemon/tui 共用）
// Gate 1 >=24h | Gate 2 throttle >=10min | Gate 3 >=5 sessions | Gate 4 .autodream.lock (1h stale)`,
  simulator: {
    title: '按需记忆检索与混合改写剧场',
    subtitle: '点击 Next，观察精确符号检索如何 0 LLM 开销直出结果，而自然语言稀疏查询如何触发条件混合改写',
    stages: ['用户跨会话提问', '精确 BM25 检索', '稀疏命中判断', 'Hybrid 同义词改写', '工具结果回填'],
    steps: [
      {
        id: 'mem-1',
        title: '1. 用户询问两周前做过的技术选型',
        caption: '新会话开启，边界前静态 System 不含历史聊天；若工作区存在 .orangeagent/memory/MEMORY.md，其有界索引以 <memory_dir> 注入在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后，静态前缀仍零漂移。模型决定调用 memory_search 工具。',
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
          { label: '静态前缀', value: '边界前未改动（0 缓存破坏）', tone: 'success' },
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
        caption: '轻量模型把问题改写为 5~10 个关键词（FTS5 OR BM25 OR embedding OR 向量 OR sqlite），二次检索命中 4 条相关历史会话；改写检索非空时替换首轮稀疏命中（不是合并去重），为空才保留首轮结果。',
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
        caption: '命中的历史片段只以 ToolResult 形式出现在当前对话尾部，既回答了跨会话问题，又不破坏边界前静态前缀的 Prompt Cache。本地 FTS5 延迟为 dd31013 实测（LongMemEval-S n=48，2,325 会话 / 23,924 条 FTS5 记录）；Hybrid LLM 改写提升【待真API测】。',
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
          { label: '前缀缓存', value: '边界前静态前缀零漂移', tone: 'success' },
          { label: '召回延迟', value: '平均 14.54 ms（dd31013 本地实测，n=48）', tone: 'success' },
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
      '纯字面 BM25 搜代码符号（如 JsonlSessionStore）极准，但遇到口语化偏好提问（“之前怎么定的”）容易召回不足；中文还没有空格分词，FTS5 默认分词器对 CJK 基本失效。',
      '持久偏好与硬约束若只躺在历史会话里，每次都要靠检索碰运气；需要一轨结构化沉淀，但又不能让后台维护变成不可控的 LLM 静默改写。',
    ],
  },
  solution: {
    summary:
      '双轨记忆：轨一坚持“JSONL 为唯一真相源，SQLite WAL + FTS5 为可重建派生索引”并把检索做成按需工具；轨二把持久偏好/约束沉淀为结构化 .orangeagent/memory 目录，索引只进动态边界之后：',
    keyIdeas: [
      '零前缀污染的按需工具：MemorySearchTool 声明为 ReadOnlyParallel 工具，模型需要回忆时才主动调用，结果只进入当轮 ToolResult。',
      '可丢弃的派生索引 + 零依赖 CJK 分词：SqliteSessionIndex 开启 WAL 与 FTS5（porter unicode61），入库经 augment_cjk_for_fts 生成 CJK bigram/unigram、查询经 expand_mixed_token_for_fts 对称展开；删库可从 JSONL 全量重建。',
      '两阶段检索与跨会话聚合：严格 AND 零命中且无显式 OR 时自动降级为停用词过滤的 OR 查询；跨会话拉取 (limit * 6).clamp(60, 160) 候选池，按 session_id 聚合最多 top-3 轮次（权重 1.0 / 0.25 / 0.10），避免单个长会话淹没其它会话。',
      '条件 Hybrid Query Rewrite：精确代码标识符（含 _、::、/、.）且有命中时 0 LLM 直出；命中 < 3 条或含偏好意图时才用 explore（或主）模型改写，改写检索非空则替换原命中列表。',
      '结构化记忆目录与确定性维护：MemoryDirStore 管理 .orangeagent/memory/*.md（user / feedback / project / reference 四类）与有界 MEMORY.md 索引（上限 200 行 / 25 KiB），索引以 <memory_dir> 注入动态边界之后；Turn 后由确定性关键词抽取（不调 LLM）与 4 层门控 autoDream 维护。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SqliteSessionIndex 与零依赖 CJK 分词',
      filePath: 'crates/orangeagent-spine/src/session/sqlite.rs',
      explanation:
        'SQLite 开启 WAL、synchronous=NORMAL、busy_timeout=5000，仅作为可从 JSONL 重建的派生索引；session_fts 使用 tokenize = porter unicode61，入库经 augment_cjk_for_fts 把连续 CJK 字符拆为 bigram（单字保留 unigram）追加到文本末尾，查询经 expand_mixed_token_for_fts 对中英混合词元做对称展开，零外部依赖支持中文检索。工具输出入索引前截断到 MAX_TOOL_RESULT_FTS_CHARS = 4_000。',
      pitfall:
        'FTS5 查询语法对连字符 -、冒号 : 等符号很敏感，构造查询前必须对用户输入做词元清洗与引号转义，否则会直接报 SQLite syntax error。',
    },
    {
      heading: '2. 两阶段检索与跨会话 top-3 衰减聚合',
      filePath: 'crates/orangeagent-spine/src/session/sqlite.rs',
      explanation:
        'search_memory 先跑严格 AND 查询，零命中且查询无显式 OR 时自动降级为经 FTS_STOPWORDS 过滤的 OR 查询；无 session_filter 的跨会话检索拉取 (limit * 6).clamp(60, 160) 候选池，由 aggregate_cross_session_hits 按 session_id 合并最多 top-3 命中（权重 1.0 / 0.25 / 0.10）。dd31013 在 LongMemEval-S n=48 纯本地 FTS5 实测：平均延迟 14.54 ms、R@1 58.2% / R@5 93.9% / Hit@1 83.3% / Hit@5 95.8% / MRR 0.8892 / Zero-Hit 0.0%（2C4T 本机降频下延迟在 6.97–14.54 ms 间波动）；Hybrid LLM 改写提升【待真API测】。',
      pitfall:
        '不做跨会话聚合时，一个超长会话能凭轮次数量独占全部 top-k，把其它会话里更相关的决策挤出结果。',
    },
    {
      heading: '3. MemorySearchTool 与条件 Hybrid Query Rewrite',
      filePath: 'crates/orangeagent-spine/src/memory_search.rs',
      explanation:
        'should_trigger_hybrid_rewrite 对含命中且为代码标识符（_ / :: / / / .）的查询跳过改写直接返回；命中 < 3（HYBRID_SPARSE_HIT_THRESHOLD）或含偏好意图时，优先用 explore_provider + explore_model（未配置回退主模型）改写（max_tokens: 256、temperature: 0.0），normalize_rewritten_or_query 剔除 or/and/not 与单字符词元；改写检索非空则替换原命中列表，失败或为空保留首轮命中。',
      pitfall:
        '精确搜 crates/orangeagent-core/src/tool.rs 这类路径时盲目改写成一堆同义词只会引入噪音；改写是稀疏召回的补救，不是默认前置步骤。',
    },
    {
      heading: '4. 双轨结构化记忆（.orangeagent/memory + MEMORY.md）',
      filePath: 'crates/orangeagent-spine/src/memory_dir.rs',
      explanation:
        'MemoryDirStore 按四类（user / feedback / project / reference）原子写入 <workspace_root>/.orangeagent/memory/<slug>.md 笔记，并生成有界 MEMORY.md 索引（上限 200 行 / 25 KiB）；运行时索引经 DynamicSystemContext 以 <memory_dir> 块注入到 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后（cache_control: None），因此提示词里有记忆索引，但边界前静态前缀的 Prompt Cache 不受影响。',
      pitfall:
        '索引必须有界：无上限地把记忆目录塞进提示词，等于把“启动即注入历史”的老问题换个名字重演。',
    },
    {
      heading: '5. Turn 后维护管线（run_post_turn_memory_sync）',
      filePath: 'crates/orangeagent-cli/src/runner.rs',
      explanation:
        'run / daemon / tui 共用三步：先把 StickyConstraint 同步到 sticky-constraints.md（活跃上限 50、退役 Superseded 上限 20）；再由 PostTurnMemoryExtractor（AtomicBool 防重叠）异步做确定性关键词规则抽取——不调 LLM，仅扫描 Role::User 且长度 <= 500 字节的文本（always / never / 不要 / 以后 → Feedback，prefer / 记住 / 偏好 → User），批量 upsert 每批只重建一次索引；最后 AutoDreamConsolidator 按序检查 4 层门控（距上次整合 >= 24h → 节流 >= 10min → 累计会话 >= 5 → .autodream.lock 原子锁，>= 1h 过期锁可恢复），通过后重建 MEMORY.md 索引并清零会话计数，同样不调用 LLM。',
      pitfall:
        '确定性抽取宁可漏记不可乱记：规则只认明确的偏好/约束措辞，模糊语义留给 memory_search 按需召回，而不是后台猜测写入。',
    },
  ],
  changesFromPrev: [
    '在 s04 树状 JSONL 真相源之上，增加 SQLite WAL + FTS5 派生全文索引（SqliteSessionIndex，含零依赖 CJK 分词与跨会话 top-3 聚合）。',
    '新增按需调用的 MemorySearchTool 与条件 Hybrid Query Rewrite，兼顾精确符号与语义偏好召回。',
    '新增第二轨结构化记忆：.orangeagent/memory/*.md + 有界 MEMORY.md 索引（动态边界之后注入）、确定性 Turn 后抽取与 4 层门控 autoDream。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行 FTS5/CJK 分词、条件 Hybrid 检索与 memory_dir/autoDream 测试：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-spine session::sqlite',
      'cargo test -p orangeagent-spine memory_search',
      'cargo test -p orangeagent-spine memory_dir',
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
      '相比之下，OrangeAgent 走**双轨**路线：历史会话存本地 SQLite FTS5、只有模型需要查证时才调用 `memory_search` 按需检索；持久偏好/约束则由零 LLM 的确定性 Turn 后抽取 + `sticky-constraints.md` 同步 + 4 层门控 `autoDream` 维护成 `.orangeagent/memory/*.md`，仅有界 `MEMORY.md` 索引以 `<memory_dir>` 注入 `SYSTEM_PROMPT_DYNAMIC_BOUNDARY` 之后，不破坏边界前静态前缀缓存。',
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
        orangeAgent: '双轨：按需工具检索（MemorySearchTool + 条件 Hybrid 改写）+ 结构化记忆目录索引注入',
        codexCli: '两阶段后台提炼 + 会话启动时注入 MemoryContextFragment（上限 8,900 字节）',
      },
      {
        dimension: '存储与索引',
        orangeAgent: 'JSONL 为会话真相源，SQLite WAL + FTS5 为可重建派生索引；.orangeagent/memory/*.md 存结构化偏好/约束',
        codexCli: 'codex-state 持久化 MemoryStore 与本地记忆文档',
      },
      {
        dimension: '对前缀缓存影响',
        orangeAgent: 'MEMORY.md 索引注入动态边界之后（无 cache_control），边界前静态前缀零漂移',
        codexCli: '作为上下文片段参与组装，依赖 8.9KB 截断控制体积',
      },
    ],
    tradeOffs: [
      'Codex 的后台两阶段提炼让模型“开局就记得用户习惯”，无需额外多一轮工具调用；',
      'OrangeAgent 的 FTS5 按需检索 + 确定性抽取/autoDream 零后台 LLM 成本、维护行为可预测，更适合对成本与确定性敏感的本地开发工作流；本地 FTS5 实测平均 14.54 ms（dd31013，LongMemEval-S n=48），Hybrid 改写收益【待真API测】。',
    ],
  },
  deepDive: {
    dataFlow: [
      'JsonlSessionStore 追加消息后同步更新 SqliteSessionIndex 中的 FTS5 倒排表（CJK bigram/unigram 展开）。',
      '模型发起 memory_search(query) 时先执行原词检索：严格 AND 零命中自动降级 OR，跨会话结果经 top-3 衰减聚合。',
      '若非精确标识符且命中 < 3 条（或含偏好意图），触发轻量同义词 OR 改写并二次检索（非空则替换初始稀疏命中）。',
      '每轮结束后 run_post_turn_memory_sync 同步 sticky 约束、确定性抽取偏好/约束写入 .orangeagent/memory，并按 4 层门控尝试 autoDream 重建 MEMORY.md 索引。',
      '下次会话组装时，MEMORY.md 有界索引以 <memory_dir> 注入 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后。',
    ],
    contracts: [
      {
        symbol: 'SqliteSessionIndex',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/sqlite.rs',
        responsibility: '维护可从 JSONL 重建的 SQLite WAL + FTS5 全文索引（CJK 分词、AND→OR 降级、跨会话聚合）',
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
      {
        symbol: 'MemoryDirStore',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/memory_dir.rs',
        responsibility: '管理 .orangeagent/memory 四类笔记、MEMORY.md 有界索引与 sticky-constraints.md 同步',
      },
      {
        symbol: 'PostTurnMemoryExtractor',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/memory_dir.rs',
        responsibility: 'Turn 后异步确定性关键词抽取（不调 LLM，AtomicBool 防重叠）',
      },
      {
        symbol: 'AutoDreamConsolidator',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/memory_dir.rs',
        responsibility: '4 层门控（24h / 10min 节流 / 5 会话 / 原子锁）后重建记忆索引',
      },
    ],
    decisions: [
      {
        question: '为什么不默认对每条 memory_search 都先做一次 LLM 查询改写？',
        choice: '精确代码标识符且命中 >= 1 条时跳过改写，仅在命中 < 3 条或偏好提问时触发',
        rationale: '绝大多数代码检索是精确符号或文件名（经验比例表述，非实测基准），直接 BM25 本地实测平均 14.54 ms（dd31013，LongMemEval-S n=48）；省掉不必要的小模型调用能显著降低延迟。',
        tradeOff: '对于跨语言的纯概念提问（如英文代码库用中文搜），首轮未命中时会多一次 LLM 改写往返，其延迟【待真API测】。',
      },
      {
        question: 'Turn 后记忆维护为什么用确定性规则而不是 LLM 提炼？',
        choice: '关键词规则抽取 + 4 层门控 autoDream，全程零 LLM',
        rationale: '偏好/约束措辞（always / never / 不要 / 记住等）规则可判定、行为可预测、零成本；模糊语义不猜测写入，留给按需检索召回。',
        tradeOff: '表达含蓄的偏好会被漏记，需要用户用明确措辞或靠 memory_search 找回。',
      },
    ],
  },
};
