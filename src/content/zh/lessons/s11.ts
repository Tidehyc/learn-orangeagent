import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S11: LessonContent = {
  id: 's11',
  layer: 'L5',
  milestoneId: 's12',
  title: 'Subagent & Worktree',
  subtitle: '双模子智能体与 Git Worktree 物理隔离：用全新空上下文承接探索噪音，用独立工作树防止并行写冲突',
  motto: 'Fresh context for noise, fresh worktree for writes — 探索不污主上下文，并行写入不踩工作区。',
  oneLineInsight:
    '主 Agent 上下文最怕被“找文件/看日志”的探索噪音塞满；把探索外包给全新空 messages[] 的 ReadOnly 子智能体（用更便宜的轻量模型），把并行改代码的任务派给各自持有独立 git worktree 的 Write 子智能体，主循环只需接收浓缩摘要与 diff_stat。',
  keySymbols: ['SubagentMode', 'SubagentIsolation', 'WorktreeManager', 'WorktreeCleanupPolicy', 'ModelRole::ExploreSubagent'],
  coreSkeleton: `pub enum SubagentMode { ReadOnly, Write }          // ReadOnly 仅挂载 read/grep/glob + 轻量模型
pub enum SubagentIsolation { None, Worktree }    // Write 默认开启独立 git worktree 隔离

// 子智能体从全新 messages = [] 启动，绝不继承主对话噪音，结束后只返回浓缩摘要 + diff_stat
let lease = worktree_manager.acquire(task_id).await?;
let report = subagent_loop.run(fresh_messages, lease.path()).await?;
worktree_manager.cleanup_according_to_policy(lease, WorktreeCleanupPolicy::RemoveIfClean).await?;`,
  simulator: {
    title: '双模 Subagent 与 Worktree 隔离剧场',
    subtitle: '点击 Next，观察主 Agent 如何分派 ReadOnly 探索子智能体降本降噪，以及两个 Write 子智能体如何在各自 Worktree 中并行改代码',
    stages: ['主任务拆分', 'ReadOnly 探索', '派发双 Worktree 写', '并行执行不冲突', '汇总 Diff 收口'],
    steps: [
      {
        id: 'sub-1',
        title: '1. 主 Agent 拆分任务：先派 ReadOnly 子智能体摸清调用链',
        caption: '主 Agent 不自己调 15 次 grep/read 塞满上下文，而是派一个 SubagentMode::ReadOnly 子智能体（路由到低价 ExploreSubagent 模型）。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User -> Main Agent',
            content: '同时给 auth 和 billing 两个模块加上请求耗时指标并补单测。',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Main · tool_use',
            content: 'call_01: subagent(mode = "read_only", prompt = "定位 auth 与 billing 的核心入口和现有测试文件")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'Subagent #1 Report (3 轮探索浓缩为 1 段)',
            content: 'auth 入口: src/auth/mod.rs | billing 入口: src/billing/mod.rs | 测试均在 tests/ 下。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '子智能体模式', value: 'ReadOnly (3 tools)', tone: 'accent' },
          { label: '模型路由', value: 'ExploreSubagent（降本）', tone: 'success' },
          { label: '主上下文增量', value: '仅 +1 条浓缩摘要', tone: 'success' },
        ],
        logLine: 'Subagent(ReadOnly) finished in 3 turns -> returned concise summary',
      },
      {
        id: 'sub-2',
        title: '2. 并发派发两个 Write 子智能体，各自绑定独立 Worktree',
        caption: 'WorktreeManager 在 /tmp/orangeagent-worktrees/<hash>/ 下为两个 Write 子智能体分别签出独立工作树，主工作区保持干净。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'tool_use',
            label: 'Main · Parallel Subagents',
            content: 'call_02: subagent(mode="write", isolation="worktree", task="auth") + call_03: subagent(mode="write", isolation="worktree", task="billing")',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Worktree #1', value: '/tmp/.../wt-auth', tone: 'accent' },
          { label: 'Worktree #2', value: '/tmp/.../wt-billing', tone: 'accent' },
          { label: '主工作区锁', value: '无碰撞（物理目录隔离）', tone: 'success' },
        ],
        logLine: 'WorktreeManager allocated wt-auth and wt-billing',
      },
      {
        id: 'sub-3',
        title: '3. 两个写手并行跑 edit 与 cargo test，互不干扰',
        caption: '子智能体 #2 和 #3 各自在独立目录里改代码、跑测试。因为 Worktree 放在系统临时目录，主工作区的 glob/grep/ShadowGit 也不会扫到它们。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Worker #2 (wt-auth)',
            content: 'edit("src/auth/mod.rs") -> cargo test auth -> 4 passed',
            isNew: true,
          },
          {
            role: 'system',
            label: 'Worker #3 (wt-billing)',
            content: 'edit("src/billing/mod.rs") -> cargo test billing -> 6 passed',
            isNew: true,
          },
        ],
        metrics: [
          { label: '并行写安全', value: '0 文件覆盖冲突', tone: 'success' },
          { label: '主循环同步上限', value: 'Semaphore(8)', tone: 'default' },
          { label: '清理策略', value: 'RemoveIfClean', tone: 'accent' },
        ],
        logLine: 'Parallel write subagents passed tests in isolated worktrees',
      },
      {
        id: 'sub-4',
        title: '4. 回收干净目录，保留脏 Worktree 的 diff_stat 供主 Agent 合并',
        caption: '按 WorktreeCleanupPolicy::RemoveIfClean：没改文件的临时树自动删除，有改动的保留并向主 Agent 返回 diff_stat 与 diff_preview。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · Subagent Reports',
            content: 'wt-auth: +18 -2 (4 tests ok) | wt-billing: +22 -1 (6 tests ok)',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Main · Final',
            content: '两个模块的耗时指标与单测已在各自隔离 Worktree 验证通过，diff 已就绪待合并。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '主上下文状态', value: '全程保持清爽', tone: 'success' },
          { label: '总改动可见性', value: 'diff_stat + preview 精确回传', tone: 'accent' },
          { label: '残留垃圾', value: '干净树自动清理', tone: 'success' },
        ],
        logLine: 'Worktree diffs collected -> main agent completed',
      },
    ],
  },
  problem: {
    summary:
      '随着代码库变大，单个主 Agent 很快会遇到上下文爆炸与并行写冲突两个瓶颈：',
    painPoints: [
      '主 Agent 亲自做 10 轮 grep/read 查资料，会把大量无关文件片段留在主上下文里，挤占后续写代码和推理的注意力。',
      '全用最贵的旗舰模型去“找文件”，既慢又烧钱，其实探索任务完全可以交给轻量模型。',
      '如果同时启动多个写代码子智能体共用同一个工作目录，它们会互相覆盖文件、跑测试时读到对方的半成品。',
    ],
  },
  solution: {
    summary:
      '把子智能体做成“双模权限 + 双重隔离”的标准化工具（SubagentTool），由 WorktreeManager 管理物理目录生命周期：',
    keyIdeas: [
      '双模路由（SubagentMode）：ReadOnly 模式只挂载 read/grep/glob 并优先路由到 ModelRole::ExploreSubagent（降本提速）；Write 模式挂载完整核心工具并使用 ModelRole::Main。',
      '全新空上下文（Fresh Context）：每个子智能体从空 messages[] 起跑，最多跑 10~25 轮，结束时只把浓缩结论传回父 Agent，彻底隔离探索噪音。',
      'Worktree 物理隔离：Write 模式默认分配临时 git worktree（存放在 <temp>/orangeagent-worktrees/<hash> 避免被主区 glob/ShadowGit 扫描），按 RemoveIfClean 策略自动清理或保留脏改动 diff。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SubagentMode 与 ModelRole 协同降本',
      filePath: 'crates/orangeagent-harness/src/tools/subagent.rs',
      explanation:
        'SubagentMode::ReadOnly 通过 register_readonly_tools 只开放只读工具，从权限源头杜绝“本想让它查资料结果它顺手改了代码”；同时自动绑定 ModelRole::ExploreSubagent，把简单检索分流给高性价比小模型。',
      pitfall:
        '必须对同步并发子智能体数量设 Semaphore 上限（默认 8），防止模型一轮一口气派生 30 个子智能体打爆 API 限流或本地句柄。',
    },
    {
      heading: '2. WorktreeManager：放在临时目录 + RemoveIfClean',
      filePath: 'crates/orangeagent-harness/src/worktree.rs',
      explanation:
        '临时工作树刻意放在系统 temp_dir 而不是项目根目录下，这样主工作区的 glob、grep 和 ShadowGit 扫描都不会误把子智能体的副本再扫一遍。任务结束后若工作树干净则自动 remove，有改动则保留并提取 diff_stat（上限 8KB preview）回传父 Agent。',
      pitfall:
        '注意防止递归嵌套失控：子智能体默认不应无限再派生子智能体，同时要共享父级的 CancellationToken，主任务取消时所有子智能体立即级联退出。',
    },
  ],
  changesFromPrev: [
    '落地双模 SubagentTool（ReadOnly / Write）与同步/后台状态追踪（BackgroundTaskStatus）。',
    '新增 WorktreeManager 与 WorktreeCleanupPolicy，实现多写手并行隔离与 diff 自动回收。',
  ],
  tryIt: {
    description: '运行 Subagent 双模路由与 Worktree 隔离清理测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-harness worktree && cargo test -p orangeagent-harness subagent',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/codex_delegate.rs',
      'codex-rs/git-utils/src/worktree.rs',
    ],
    keySymbols: [
      'run_codex_thread_interactive',
      'SubAgentSource',
      'SessionIsolation',
      'AskForApproval::Never',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/codex_delegate.rs',
        url: codexBlobUrl('codex-rs/core/src/codex_delegate.rs'),
      },
      {
        label: 'codex-rs/git-utils/src/worktree.rs',
        url: codexBlobUrl('codex-rs/git-utils/src/worktree.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex（`codex-rs/core/src/codex_delegate.rs`）通过 `run_codex_thread_interactive` 派生完整的子 `Session`（拥有独立的 `SessionIo` 与邮箱通道）。为了避免子智能体在后台卡死等待人工弹窗，Codex 在入口处强制校验并锁定 `AskForApproval::Never`。',
      '在工作区隔离上，Codex 同样通过 `codex_extension_api::SessionIsolation` 与 `codex-git-utils` 里的 worktree 工具为并行代理提供独立目录，并在多 Agent 场景下支持父子会话通过邮箱消息通信。',
      'OrangeAgent 则把子智能体显式拆分为 `ReadOnly`（只读探索 + 轻量模型）与 `Write`（完整写工具 + 默认 `Worktree` 隔离）两种角色，让日常“查代码”零磁盘开销，而“并行改代码”默认安全隔离。',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/codex_delegate.rs',
      code: `pub(crate) async fn run_codex_thread_interactive(
    mut config: Config,
    // ...
    subagent_source: SubAgentSource,
    isolation: codex_extension_api::SessionIsolation,
) -> Result<(Arc<Session>, SessionIo), CodexErr> {
    if config.permissions.approval_policy.value() != AskForApproval::Never {
        return Err(CodexErr::InvalidRequest(
            "Codex delegates require approval policy \`never\`".to_string(),
        ));
    }
    config.permissions.approval_policy = Constrained::allow_only(AskForApproval::Never);`,
    },
    architectureContrast: [
      {
        dimension: '权限与模型分工',
        orangeAgent: '显式区分 ReadOnly（3 只读工具 + ExploreSubagent）与 Write（Main 模型）',
        codexCli: '派生完整子 Session 并强制锁定 AskForApproval::Never',
      },
      {
        dimension: '工作区隔离',
        orangeAgent: 'WorktreeManager 在 temp_dir 创建隔离树，按 RemoveIfClean 回收',
        codexCli: '通过 SessionIsolation 与 codex-git-utils/worktree.rs 隔离',
      },
      {
        dimension: '上下文策略',
        orangeAgent: '全新空 messages[] 启动，仅回传摘要与 diff_stat',
        codexCli: '支持空历史或继承 InitialHistory，通过 SessionIo 通信',
      },
    ],
    tradeOffs: [
      'Codex 的完整子 `Session` + 邮箱机制适合长周期交互式多 Agent 协作；',
      'OrangeAgent 的 `ReadOnly`/`Write` 双模切分与 `RemoveIfClean` Worktree 租约非常轻量，能用极低成本把探索噪音挡在主上下文之外。',
    ],
  },
  deepDive: {
    dataFlow: [
      '主 Agent 调用 subagent 工具，指定 mode (ReadOnly / Write) 与 isolation (None / Worktree)。',
      'Write + Worktree 模式向 WorktreeManager 申请临时隔离工作树，ReadOnly 模式直接复用主路径只读。',
      '子智能体在全新 messages[] 中运行完毕后返回浓缩报告与 diff_stat，干净 worktree 自动清理。',
    ],
    contracts: [
      {
        symbol: 'SubagentMode',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: '区分 ReadOnly 只读探索与 Write 写模式及其对应工具集与模型角色',
      },
      {
        symbol: 'SubagentIsolation',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: '控制子智能体复用主工作区还是申请独立 git worktree',
      },
      {
        symbol: 'WorktreeManager',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/worktree.rs',
        responsibility: '创建 temp_dir 临时工作树、提取 diff_stat 并按策略自动清理',
      },
    ],
    decisions: [
      {
        question: '为什么临时 worktree 要建在系统 temp_dir 而不是项目目录下的 .worktrees/？',
        choice: '统一放在 <temp>/orangeagent-worktrees/<workspace-hash>',
        rationale: '避免主工作区的 glob、grep 和 ShadowGit 快照意外扫描到子智能体的临时副本。',
        tradeOff: '需要依赖 WorktreeCleanupPolicy 或启动清理来防止异常退出后的孤儿目录累积。',
      },
    ],
  },
};
