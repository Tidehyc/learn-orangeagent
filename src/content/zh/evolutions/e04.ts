import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E04: EvolutionTrack = {
  id: 'e04',
  layer: 'L2',
  title: '双轨记忆与持久化规划',
  subtitle: '从“单轨 BM25 原始检索”演进到“条件 Hybrid + CJK 分词、结构化 autoDream 记忆目录与跨压缩任务图”',
  tagline: '补齐中文与偏好检索盲区，叠加 .orangeagent/memory/ 精炼记忆 + autoDream，并打通高价值 Sticky 约束跨会话同步与 .tasks DAG。',
  headlineMetric: '偏好记忆 R@1 12.5% → 75.0%',
  relatedLessons: ['s04', 's06'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-spine/src/memory_dir.rs',
    'crates/orangeagent-spine/src/memory_search.rs',
    'crates/orangeagent-spine/src/tasks.rs',
    'crates/orangeagent-harness/src/tools/todo.rs',
  ],
  compareLinks: [
    {
      from: 's07',
      to: 's18',
      file: 'crates/orangeagent-spine/src/memory_search.rs',
      label: '对比 memory_search.rs 演进 (s07 → s18)',
    },
    {
      from: 's14',
      to: 's18',
      file: 'crates/orangeagent-spine/src/memory_dir.rs',
      label: '查看 memory_dir.rs 双轨记忆实现 (s14 → s18)',
    },
  ],
  keySymbols: [
    'should_trigger_hybrid_rewrite',
    'MemoryDirStore',
    'sync_sticky_constraints',
    'is_durable_cross_session_constraint',
    'autoDream',
    'TaskStore',
  ],
  baselineSummary:
    '0→1 基线确立了“树状 Append-only JSONL 真相源 + SQLite WAL FTS5 派生索引 + memory_search”架构，但缺乏中文分词、语义改写、跨会话精炼记忆与持久化任务规划。',
  baselinePoints: [
    'SQLite FTS5 默认 unicode61 对连续中文无切分，中文多轮检索命中率低。',
    '纯 BM25 在偏好/抽象提问（LongMemEval-S single-session-preference）上 R@1 仅 12.5%；但无脑全量 LLM 改写又会误伤字面精确题。',
    '只有原始会话历史检索，缺少面向长期规范的 .orangeagent/memory/*.md 精炼目录，也没把高价值硬约束自动沉淀下来。',
    '长程复杂任务缺少 todo_write 与落盘 DAG，一经压缩或跨会话就容易丢失任务依赖状态。',
  ],
  painPoints: [
    {
      title: '中文与偏好类跨会话记忆召回短板',
      detail: '用户问“我之前偏好的代码风格是什么”或用中文检索历史决策时，纯字面 BM25 几乎无法命中同义表达。',
    },
    {
      title: '单会话硬约束随会话结束而消散',
      detail: 'StickyConstraintLedger 虽在单会话多轮压缩中 100% 存活，但新开会话后用户又得重新强调一遍长期架构禁令。',
    },
    {
      title: '多任务进度易漂移且并发认领存在 TOCTOU',
      detail: '无锁的任务列表在子智能体并行认领时容易发生状态覆盖，且压缩后容易忘掉前置阻塞依赖。',
    },
  ],
  simulator: {
    title: '双轨记忆检索、持久约束同步与任务 DAG 协同剧场',
    subtitle: '点击 Next，看条件 Hybrid 检索、.tasks 双锁图、Turn 末耐久约束沉淀与 4 层门控 autoDream 如何协同',
    stages: ['条件 Hybrid + CJK', '持久化 Task DAG', '耐久约束跨会话同步', '4 层门控 autoDream'],
    steps: [
      {
        id: 'e04-1',
        title: '1. 稠密字面跳过改写，稀疏/偏好查询触发 Hybrid + CJK 分词',
        caption: 'MemorySearchTool 先用零依赖 CJK bigram 查 FTS5；仅当非精确标识符命中 < 3 条或识别到偏好意图时才调用 LLM 改写，省下 77.1% 改写开销。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'memory_search("用户之前偏好的错误处理风格")',
            content: 'should_trigger_hybrid_rewrite() == true (preference intent) -> 改写扩展检索词',
            isNew: true,
          },
        ],
        metrics: [
          { label: '偏好类 R@1', value: '12.5% → 75.0%', tone: 'success' },
          { label: '中文 R@5 / R@1', value: '100% / >=87.5%', tone: 'success' },
        ],
        logLine: 'MemorySearchTool: conditional hybrid rewrite hit (saved 77.1% rewrites)',
      },
      {
        id: 'e04-2',
        title: '2. todo_write 与 .tasks/*.json DAG 双锁防竞态 + 跨压缩保留',
        caption: '任务图通过单任务锁 + 列表级 flock 双锁与 .highwatermark 防 ID 复用，压缩摘要自动保留未完成任务与 blockedBy 依赖。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'todo_write & .tasks/task-03.json',
            content: 'status=in_progress, blockedBy=["task-01", "task-02"], flock double-lock acquired',
            isNew: true,
          },
        ],
        metrics: [
          { label: '并发认领竞态', value: '0 (flock 双锁)', tone: 'success' },
          { label: '压缩留存', value: '未完成任务自动保留', tone: 'accent' },
        ],
        logLine: 'TaskStore: .tasks DAG persisted with flock + highwatermark',
      },
      {
        id: 'e04-3',
        title: '3. Turn 结束自动过滤耐久 Sticky 约束并同步到 .orangeagent/memory/',
        caption: 'is_durable_cross_session_constraint 过滤掉临时路径/行号噪声，将长期有效约束幂等写入 sticky-constraints.md，Superseded 约束同步退役。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'run_post_turn_memory_sync (CLI / Daemon / TUI)',
            content: '写入 .orangeagent/memory/sticky-constraints.md:\n## Active\n- 严禁修改公共 Trait 签名\n## Retired (Superseded)\n- [Superseded] 旧 5s 超时规则',
            isNew: true,
          },
        ],
        metrics: [
          { label: '跨会话沉淀', value: '指纹去重幂等原子写', tone: 'success' },
          { label: '动态索引', value: 'MEMORY.md 单行摘要同步', tone: 'default' },
        ],
        logLine: 'MemoryDirStore: synced durable sticky constraints & retired superseded',
      },
      {
        id: 'e04-4',
        title: '4. 4 层门控 autoDream 后台整合去重，不破坏静态系统缓存',
        caption: '满足 ≥24h、扫描节流、≥5 个新会话与 1h 自动过期锁四重门控才触发后台合并，且只更新边界之后的动态索引段。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'autoDream (4-Layer Gated)',
            content: 'Gates passed (>=24h, >=5 sessions, lock acquired) -> 去重合并 .orangeagent/memory/*.md',
            isNew: true,
          },
        ],
        metrics: [
          { label: '索引上限', value: '<= 200 行 / 25 KB', tone: 'default' },
          { label: '缓存影响', value: '0 (在动静边界之后)', tone: 'success' },
        ],
        logLine: 'autoDream: consolidated project memory under 4-layer gate',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. 条件 Hybrid Query Rewrite 与零依赖 CJK 分词',
      trigger: '纯 BM25 偏好记忆 R@1 仅 12.5% 且无法切分连续中文；全量 LLM 改写又伤害精确标识符命中。',
      mechanism:
        '在 `sqlite.rs` 引入零依赖 CJK bigram + 单字预处理（不影响纯英文/代码 token）；在 `MemorySearchTool` 生产接入 `should_trigger_hybrid_rewrite` 条件路由——仅当非精确标识符命中 `< 3` 条或存在偏好/推荐意图时才触发改写，精确查询 0 LLM 调用。',
      filePath: 'crates/orangeagent-spine/src/memory_search.rs',
    },
    {
      heading: '2. 结构化记忆目录、4 层门控 autoDream 与耐久 Sticky 约束同步',
      trigger: '原始历史检索偏碎片化，且会话内提炼的长期约束不会跨会话自动留存或退役。',
      mechanism:
        '建立 `.orangeagent/memory/*.md`（`user`/`feedback`/`project`/`reference`）+ `MEMORY.md`（≤200 行/25KB）+ Turn 后异步抽取 + 4 层门控 `autoDream`。在此基础上落地 `is_durable_cross_session_constraint` 耐久过滤、`constraint_fingerprint` 去重与 `MemoryDirStore::sync_sticky_constraints`，在 CLI/Daemon/TUI 三条 Turn 结束链路统一将高价值 `Active` 约束同步至 `sticky-constraints.md` 并把 `Superseded` 约束退役至 `## Retired (Superseded)`。',
      filePath: 'crates/orangeagent-spine/src/memory_dir.rs',
      code: `pub fn sync_sticky_constraints(&self, ledger: &StickyConstraintLedger) -> io::Result<()> {
    // 1. 过滤临时行号/路径噪声，只保留跨会话耐久约束
    // 2. 指纹规范化去重，Active 写入正文，Superseded 退役至 Retired 区块
    // 3. 原子写 sticky-constraints.md 并刷新 MEMORY.md 单行摘要
}`,
    },
    {
      heading: '3. 轻量 todo_write 与持久化 .tasks/*.json DAG',
      trigger: '长程多步任务缺少依赖图与并发防竞态认领，压缩后易遗忘进度。',
      mechanism:
        '提供 `todo_write`（含连续多轮未更新提醒与 `active_form` 状态）及 `.tasks/*.json` 持久化 DAG（`blockedBy`/`blocks`/`owner`、`flock` 双锁防 TOCTOU、`.highwatermark` 防 ID 复用），并在压缩摘要中显式保留未完成任务。',
      filePath: 'crates/orangeagent-spine/src/tasks.rs',
      pitfall: '仅锁单个 task 文件无法防止“两个并发 Agent 同时扫描列表并认领同一任务”的竞态，必须采用列表级 + 单任务级双锁。',
    },
  ],
  metrics: [
    {
      label: 'LongMemEval-S 偏好类 Recall@1 (n=48)',
      before: '12.5% (纯 BM25)',
      after: '75.0% (条件 Hybrid 改写)',
      delta: '+62.5 pp（R@5 98.0%、MRR 0.9618、省 77.1% 改写）',
      source: 'LongMemEval-S 生产评测 (f8386fa)',
    },
    {
      label: '中文多轮记忆检索 (8 会话基准)',
      before: 'unicode61 无连续中文切分',
      after: 'R@1 >= 87.5% · R@5 = 100.0%',
      delta: 'MRR >= 0.90（零外部分词依赖）',
      source: 'sqlite.rs CJK 基准 (6f07a1a)',
    },
  ],
  invariants: [
    {
      rule: 'JSONL 仍为历史事件唯一真相源，SQLite 只做可重建派生索引',
      enforcement: '删除 index.sqlite 后可通过 sessions rebuild 从 JSONL 秒级无损重建。',
    },
    {
      rule: '跨会话约束同步必须是幂等且线程安全的原子写',
      enforcement: '基于规范化指纹去重并用临时文件+原子重命名写入 sticky-constraints.md，单行摘要落在静态缓存边界之后。',
    },
  ],
  decisions: [
    {
      question: '为什么保留 SQLite FTS5 检索与 .orangeagent/memory/ 精炼目录双轨并行？',
      choice: '原始历史细节走按需 memory_search（FTS5 + Hybrid），高价值规范/约束走结构化 Markdown 目录。',
      rationale: '两者解决不同时间尺度的问题：前者适合查上周具体某个报错或参数，后者适合把团队规范与不变量稳定留在跨会话工作记忆中。',
      tradeOff: '需维护耐久过滤器剔除单轮行号噪声，防止把一次性上下文污染进长期记忆目录。',
    },
  ],
};
