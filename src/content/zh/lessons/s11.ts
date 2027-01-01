import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S11: LessonContent = {
  id: 's11',
  layer: 'L5',
  milestoneId: 's12',
  title: 'Subagent & Worktree',
  subtitle: '三模子智能体（ReadOnly / Write / Fork）与 Worktree、TaskStore DAG、ask_user 协作闭环',
  motto: 'Fresh context for noise, forked cache for context, fresh worktree for writes — 探索隔离噪音，分叉复用缓存，并行写入物理隔离。',
  oneLineInsight:
    '探索噪音适合交给空上下文、低价模型的 ReadOnly 子智能体；需要继承父会话上下文与读记录时，使用前缀缓存对齐且深度锁定为 1 的 SubagentMode::Fork；并行改代码交给各自拥有临时 git worktree 的 Write 子智能体（或主会话主动 enter_worktree / exit_worktree）；长任务进度交给 todo_write + 持久化 .tasks/*.json DAG（flock 双锁），需求澄清交给可取消的 ask_user。',
  keySymbols: ['SubagentMode', 'SubagentIsolation', 'ForkParentSnapshot', 'ForkDepthGuardTool', 'WorktreeManager', 'WorktreeCleanupPolicy', 'EnterWorktreeTool', 'ExitWorktreeTool', 'TodoWriteTool', 'TodoNagHook', 'TaskStore', 'TaskGraphTool', 'AskUserBroker'],
  coreSkeleton: `pub enum SubagentMode {
    ReadOnly, // read/grep/glob + ExploreSubagent + 空 messages[]
    Write,    // 核心工具 + Main + 默认 Worktree 隔离 + 空 messages[]
    Fork,     // 继承 ForkParentSnapshot + 克隆 read_tracker + depth=1 + 审批冒泡（默认 isolation: none）
}
pub enum SubagentIsolation { None, Worktree }

// WorktreeManager 在 <temp>/orangeagent-worktrees/<hash> 创建隔离树，结束后统一 inspect_and_finalize
let lease = worktree_manager.create(label).await?;
let summary = worktree_manager.inspect_and_finalize(&lease).await?;
// 主会话亦可直接调用 enter_worktree / exit_worktree
// exit_worktree 参数已改名为 keep_if_dirty（true = 清空租约并保留脏目录），旧名 force 作为 alias 兼容`,
  simulator: {
    title: '三模 Subagent 与 Worktree 隔离剧场',
    subtitle: '点击 Next，观察主 Agent 如何分派 ReadOnly 探索子智能体降本降噪、两个 Write 子智能体如何在各自 Worktree 中并行改代码，以及 Fork 子智能体如何继承父上下文',
    stages: ['主任务拆分', 'ReadOnly 探索', '派发双 Worktree 写', '并行执行不冲突', '汇总 Diff 收口', 'Fork 继承与审批冒泡'],
    steps: [
      {
        id: 'sub-1',
        title: '1. 主 Agent 拆分任务：先派 ReadOnly 子智能体摸清调用链',
        caption: '主 Agent 不自己调多次 grep/read 塞满上下文（次数为教学模拟示意，非实测基准），而是派一个 SubagentMode::ReadOnly 子智能体（路由到低价 ExploreSubagent 模型），探索轮次浓缩为一段摘要回传。',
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
            label: 'Subagent #1 Report（探索浓缩为 1 段，教学模拟示意）',
            content: 'auth 入口: src/auth/mod.rs | billing 入口: src/billing/mod.rs | 测试均在 tests/ 下。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '子智能体模式', value: 'ReadOnly (3 tools)', tone: 'accent' },
          { label: '模型路由', value: 'ExploreSubagent（降本）', tone: 'success' },
          { label: '主上下文增量', value: '仅 +1 条浓缩摘要（教学模拟示意，非实测基准）', tone: 'success' },
        ],
        logLine: 'Subagent(ReadOnly) finished -> returned concise summary',
      },
      {
        id: 'sub-2',
        title: '2. 并发派发两个 Write 子智能体，各自绑定独立 Worktree',
        caption: 'WorktreeManager 在 <temp>/orangeagent-worktrees/<hash>/ 下为两个 Write 子智能体分别签出独立工作树，主工作区保持干净。',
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
          { label: 'Worktree #1', value: '<temp>/.../wt-auth', tone: 'accent' },
          { label: 'Worktree #2', value: '<temp>/.../wt-billing', tone: 'accent' },
          { label: '主工作区锁', value: '无碰撞（物理目录隔离）', tone: 'success' },
        ],
        logLine: 'WorktreeManager allocated wt-auth and wt-billing',
      },
      {
        id: 'sub-3',
        title: '3. 两个写手并行跑 edit 与 cargo test，互不干扰',
        caption: '子智能体 #2 和 #3 各自在独立目录里改代码、跑测试（通过数为教学模拟示意，非实测基准）。因为 Worktree 放在系统临时目录，主工作区的 glob/grep/ShadowGit 也不会扫到它们。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Worker #2 (wt-auth)',
            content: 'edit("src/auth/mod.rs") -> cargo test auth -> passed（教学模拟示意，非实测基准）',
            isNew: true,
          },
          {
            role: 'system',
            label: 'Worker #3 (wt-billing)',
            content: 'edit("src/billing/mod.rs") -> cargo test billing -> passed（教学模拟示意，非实测基准）',
            isNew: true,
          },
        ],
        metrics: [
          { label: '并行写安全', value: '0 文件覆盖冲突（worktree 物理隔离的设计语义，非压测统计值）', tone: 'success' },
          { label: '主循环同步上限', value: 'Semaphore(8)', tone: 'default' },
          { label: '清理策略', value: 'RemoveIfClean', tone: 'accent' },
        ],
        logLine: 'Parallel write subagents passed tests in isolated worktrees',
      },
      {
        id: 'sub-4',
        title: '4. 回收干净目录，保留脏 Worktree 的 diff_stat 供主 Agent 合并',
        caption: 'inspect_and_finalize 按 WorktreeCleanupPolicy::RemoveIfClean 处理：没改文件的临时树自动删除，有改动的保留并向主 Agent 返回 diff_stat 与 diff_preview（diff 行数为教学模拟示意，非实测基准）。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · Subagent Reports',
            content: 'wt-auth: diff_stat + tests ok | wt-billing: diff_stat + tests ok（教学模拟示意，非实测基准）',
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
          { label: '总改动可见性', value: 'diff_stat + preview（上限 8 KiB）精确回传', tone: 'accent' },
          { label: '残留垃圾', value: '干净树自动清理', tone: 'success' },
        ],
        logLine: 'Worktree diffs collected -> main agent completed',
      },
      {
        id: 'sub-5',
        title: '5. Fork 子智能体：继承父上下文快照，审批冒泡回父终端',
        caption: '主循环更新 ForkSnapshotHandle 后，Fork 子智能体克隆 read_tracker 并继承父级前缀快照（model/system/messages/max_tokens/temperature/registry）；subagent 工具被 ForkDepthGuardTool 包裹防止再嵌套（depth=1），执行写操作时审批经 write_hooks_factory 冒泡至父终端 ApprovalBroker。前缀缓存命中率与降本比例【待真API测】。',
        activeStageIndex: 5,
        messages: [
          {
            role: 'tool_use',
            label: 'Main · tool_use',
            content: 'call_04: subagent(mode = "fork", prompt = "基于刚才的讨论继续补边界用例")',
            isNew: true,
          },
          {
            role: 'system',
            label: 'Fork Subagent · depth=1',
            content: 'ForkParentSnapshot 已继承 + read_tracker 已克隆 | subagent 工具由 ForkDepthGuardTool 拦截嵌套 | 写审批冒泡至父终端 ApprovalBroker',
            isNew: true,
          },
        ],
        metrics: [
          { label: '子智能体模式', value: 'Fork（默认 isolation: none，共享父工作区）', tone: 'accent' },
          { label: '嵌套深度', value: 'depth = 1（ForkDepthGuardTool 拦截）', tone: 'warning' },
          { label: '前缀缓存收益', value: '【待真API测】（需真实 API 账单实测）', tone: 'default' },
        ],
        logLine: 'Subagent(Fork) inherited ForkParentSnapshot -> approval bubbled to parent broker',
      },
    ],
  },
  problem: {
    summary:
      '随着代码库变大，单个主 Agent 很快会遇到上下文爆炸、推理成本与并行写冲突三个瓶颈：',
    painPoints: [
      '主 Agent 亲自做多轮 grep/read 查资料（轮数为痛点修辞示例，非实测），会把大量无关文件片段留在主上下文里，挤占后续写代码和推理的注意力。',
      '全用最贵的旗舰模型去“找文件”，既慢又烧钱，其实探索任务完全可以交给轻量模型。',
      '如果同时启动多个写代码子智能体共用同一个工作目录，它们会互相覆盖文件、跑测试时读到对方的半成品。',
      '跨轮长任务仅靠对话容易遗忘依赖或出现多 Agent 抢同一任务（TOCTOU），遇到歧义规格若无非阻塞/可取消的 ask_user 协议就会盲猜或挂死。',
    ],
  },
  solution: {
    summary:
      '把子智能体做成三模标准化工具（SubagentTool），由 WorktreeManager 管理目录生命周期，再配任务与澄清原语：',
    keyIdeas: [
      '三模子智能体（SubagentMode）：ReadOnly（3 只读工具 + ExploreSubagent 模型 + 空 messages[]）、Write（默认 Worktree 隔离 + Main 模型 + 空 messages[]）、Fork（继承父级 ForkParentSnapshot、克隆 read_tracker、复用父会话审批冒泡、深度锁定 1）。同步并发受 Semaphore(8) 限流，后台结果经 BackgroundSubagentSink（SpineSubagentSink / TuiSubagentSink）以 <subagent_result> 回传。',
      'Worktree 隔离与会话级工具：WorktreeManager 将临时树放到 <temp>/orangeagent-worktrees/<hash>，结束后由 inspect_and_finalize 按 RemoveIfClean / AlwaysRemove / Keep 处理并截取最多 8 KiB diff_preview；主会话可通过 enter_worktree / exit_worktree 切入隔离工作树，exit_worktree 参数已改名为 keep_if_dirty（true = 清空租约并保留脏目录，名称与语义一致），旧名 force 作为 alias 兼容。',
      '任务与澄清原语：todo_write + TodoNagHook（默认连续 3 轮未更新提醒）；task 工具基于 TaskStore 将 9 字段任务节点持久化至 .tasks/<id>.json，使用 .tasks/.lock → .tasks/<id>.lock 严格顺序 flock 双锁与 .highwatermark 防 ID 复用；ask_user 基于 AskUserBroker（mpsc + oneshot）支持单选/多选/自由文本，无前端时 non_interactive 立刻返回错误，取消时 biased select! 立即退出（无内置固定超时）。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SubagentMode::ReadOnly / Write / Fork 与 ForkDepthGuardTool',
      filePath: 'crates/orangeagent-harness/src/tools/subagent.rs',
      explanation:
        'ReadOnly 仅挂 read/grep/glob 并优先路由 ModelRole::ExploreSubagent，Write 挂核心编码工具 + Main 模型且默认 Worktree 隔离，两者都从空 messages[] 启动。Fork 继承父循环快照、克隆 read_tracker（Worktree 模式使用 snapshot_clone_remapped）、默认 isolation: "none" 共享父工作区、复用 write_hooks_factory 向父终端冒泡审批，嵌套 subagent 被 ForkDepthGuardTool 拦截为 depth=1。实现细节：源码注释称前缀缓存对齐 5 项（system/tools/model/messages/thinking），实际 ForkParentSnapshot 结构体含 model/system/tools/messages/max_tokens/temperature/registry，thinking 随 messages 历史保留；build_child_runtime 复用 snap.model、snap.system、snap.max_tokens、snap.temperature、snap.messages（末尾追加 Message::user(job.task)）与 snap.registry（subagent 外包 ForkDepthGuardTool），未显式把 snap.tools 字段直接注入 LoopConfig。CapturedForkState 在等待并发槽位之前先捕获后台 Fork 的父快照与 read_tracker，并在 build_child_runtime 中过滤父级 compact 工具（保留其余自定义工具）（crates/orangeagent-core/src/loop_runner.rs:164-176,1059-1069；crates/orangeagent-harness/src/tools/subagent.rs:447-451,929-962）。',
      pitfall:
        '必须对同步并发子智能体数量设 Semaphore 上限（默认 8），防止模型一轮派生远超上限的子智能体（假设数字示例，非实测）打爆 API 限流或本地句柄；子智能体深度固定为 1（不注册 subagent/ask_user），Fork 模式靠 ForkDepthGuardTool 返回 "nested subagent calls are disabled inside a forked subagent (depth=1)." 拦截递归。',
    },
    {
      heading: '2. WorktreeManager 与 enter_worktree / exit_worktree',
      filePath: 'crates/orangeagent-harness/src/worktree.rs',
      explanation:
        '临时工作树刻意放在系统 temp_dir 下的 orangeagent-worktrees/<16位FNV-1a哈希> 而不是项目根目录下，这样主工作区的 glob、grep 和 ShadowGit 扫描都不会误把子智能体的副本再扫一遍。任务结束后由 inspect_and_finalize 按 WorktreeConfig::cleanup_policy（RemoveIfClean / AlwaysRemove / Keep）处理，提取 diff_stat 与上限 8 KiB 的 diff_preview 回传父 Agent。会话级 enter_worktree / exit_worktree 已通过 register_worktree_tools 接入 runner、daemon 与 TUI；exit_worktree 的参数已于 2027-01-01 改名修复（commit f6e800a）：keep_if_dirty = true 表示清空租约并保留脏目录，旧名 force 作为 alias 兼容，schema 描述（crates/orangeagent-harness/src/tools/worktree.rs:112）与 WorktreeManager::exit_worktree(keep_if_dirty) 实现语义一致。',
      pitfall:
        '注意 keep_if_dirty 的方向别读反：true 是保留脏目录供事后检查、不是丢弃改动；旧名 force 虽仍可作 alias 传入，新代码应直接写 keep_if_dirty。同时要共享父级 CancellationToken，主任务取消时所有子智能体立即级联退出。',
    },
    {
      heading: '3. todo_write + TodoNagHook 与 .tasks/*.json DAG',
      filePath: 'crates/orangeagent-harness/src/tools/todo.rs',
      explanation:
        '轻量内存清单 todo_write（pending/in_progress/completed + 可选 active_form）配合 TodoNagHook（DEFAULT_NAG_ROUNDS = 3）在连续未更新后通过 SteerQueue 注入 system-reminder 催办。持久化任务图工具 task（TaskGraphTool / TaskStore，crates/orangeagent-spine/src/tasks.rs）把 9 字段 TaskRecord 存 .tasks/<id>.json，用 .tasks/.lock + .tasks/<id>.lock 严格顺序 flock 双锁防并发 claim TOCTOU，用 .tasks/.highwatermark 原子防 ID 复用，写入走 sync_data + rename 原子替换，已在 runner/daemon/TUI 注册。',
      pitfall:
        '双锁必须严格按 .lock → <id>.lock 顺序获取，顺序不一致会在多 Agent 并发 claim 时死锁；.highwatermark 不能删，否则删掉最大 ID 任务后新任务会复用旧 ID 与历史记录撞车。',
    },
    {
      heading: '4. ask_user 交互协议',
      filePath: 'crates/orangeagent-harness/src/tools/ask_user.rs',
      explanation:
        'AskUserTool（ConcurrencyMode::ExclusiveSequential）支持单选、多选与自由文本（allow_custom_input 默认 true），经 AskUserBroker 的 mpsc + oneshot 挂起等待前端回答。AskUserBroker::ask 无内置固定超时，依赖前端响应或 CancellationToken（biased 优先取消返回 AskUserOutcome::Cancelled）；无前端/通道断开时 non_interactive 返回 AskUserOutcome::Unavailable（结构化错误而非死锁）；用户关闭弹窗时 answer.cancelled == true 返回错误 "User dismissed the question without answering."。',
      pitfall:
        'ask_user 必须独占串行（ExclusiveSequential）：多个问题并发弹窗会让用户分不清在答哪一个；且它不注册进子智能体，子智能体遇到歧义应把问题写回报告交给父 Agent 提问。',
    },
  ],
  changesFromPrev: [
    '子智能体演进为 ReadOnly / Write / Fork 三模，补齐 ForkSnapshotHandle、克隆 read_tracker、ForkDepthGuardTool(depth=1) 与父终端审批冒泡。',
    '新增会话级 enter_worktree / exit_worktree（参数 keep_if_dirty，旧名 force alias 兼容）、todo_write + TodoNagHook、持久化 .tasks/*.json DAG（TaskStore）与 ask_user 交互工具。',
  ],
  tryIt: {
    description: '运行三模子智能体、Worktree、todo、ask_user 与 TaskStore 测试（若需引用子智能体探索降本比例或 Fork 模式前缀缓存命中率，必须在固定任务集与真实 API 账单上实测【待真API测】并附 commit SHA）：',
    commands: [
      'cd <orangeagent-repo>',
      'cargo test -p orangeagent-harness worktree',
      'cargo test -p orangeagent-harness subagent',
      'cargo test -p orangeagent-harness todo',
      'cargo test -p orangeagent-harness ask_user',
      'cargo test -p orangeagent-spine tasks',
      'cargo test -p orangeagent-cli fork_mode_bubbles_write_approval_to_parent_terminal_broker',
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
      'OrangeAgent 则把子智能体显式拆分为 `ReadOnly`（只读探索 + 轻量模型）、`Write`（完整写工具 + 默认 `Worktree` 隔离）与 `Fork`（继承父级前缀快照 + 克隆 `read_tracker` + depth=1 + 审批冒泡）三种角色，让日常“查代码”零磁盘开销、“并行改代码”默认安全隔离、“接着父上下文干”复用前缀缓存。',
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
        orangeAgent: '三模 SubagentMode：ReadOnly（3 工具 + ExploreSubagent）、Write（Main 模型）、Fork（前缀缓存快照 + read_tracker 克隆 + depth=1 + 审批冒泡）',
        codexCli: '派生完整子 Session 并强制锁定 AskForApproval::Never',
      },
      {
        dimension: '工作区隔离',
        orangeAgent: 'WorktreeManager 在 temp_dir 创建隔离树并由 inspect_and_finalize 按 RemoveIfClean/AlwaysRemove/Keep 回收；另提供 enter_worktree / exit_worktree（keep_if_dirty）',
        codexCli: '通过 SessionIsolation 与 codex-git-utils/worktree.rs 隔离',
      },
      {
        dimension: '上下文与协作',
        orangeAgent: 'ReadOnly/Write 从空 messages[] 起跑，Fork 继承父消息快照；配套 todo_write、TaskStore(.tasks/*.json flock 双锁) 与 ask_user',
        codexCli: '支持空历史或继承 InitialHistory，通过 SessionIo 通信',
      },
    ],
    tradeOffs: [
      'Codex 的完整子 `Session` + 邮箱机制适合长周期交互式多 Agent 协作；',
      'OrangeAgent 的 `ReadOnly`/`Write`/`Fork` 三模切分与 `RemoveIfClean` Worktree 租约非常轻量，能用极低成本把探索噪音挡在主上下文之外，Fork 再把父上下文与审批链一并继承。',
    ],
  },
  deepDive: {
    dataFlow: [
      '主 Agent 调用 subagent 工具，指定 mode (ReadOnly / Write / Fork) 与 isolation (None / Worktree)；Fork 先由主循环更新 ForkSnapshotHandle 并捕获父快照与 read_tracker。',
      'Write + Worktree 模式向 WorktreeManager 申请临时隔离工作树，ReadOnly 直接复用主路径只读，Fork 默认共享父工作区且写审批冒泡至父终端 ApprovalBroker。',
      '子智能体运行完毕后返回浓缩报告与 diff_stat，inspect_and_finalize 清理干净 worktree；后台结果经 BackgroundSubagentSink 以 <subagent_result> 回传。',
      '长任务进度写入 todo_write 与 .tasks/*.json DAG（flock 双锁），歧义规格经 ask_user 向用户澄清或以结构化错误返回。',
    ],
    contracts: [
      {
        symbol: 'SubagentMode',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: 'ReadOnly 只读探索 / Write 写模式 / Fork 继承父快照三模及其工具集与模型角色',
      },
      {
        symbol: 'SubagentIsolation',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: '控制子智能体复用主工作区还是申请独立 git worktree',
      },
      {
        symbol: 'ForkParentSnapshot',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/loop_runner.rs',
        responsibility: '父循环快照：model/system/tools/messages/max_tokens/temperature/registry',
      },
      {
        symbol: 'ForkDepthGuardTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: '包裹 Fork 内的 subagent 工具，拦截嵌套派生（depth=1）',
      },
      {
        symbol: 'WorktreeManager',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/worktree.rs',
        responsibility: '创建 temp_dir 临时工作树、inspect_and_finalize 提取 diff 并按策略清理',
      },
      {
        symbol: 'WorktreeCleanupPolicy',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/worktree.rs',
        responsibility: 'RemoveIfClean / AlwaysRemove / Keep 三种回收策略',
      },
      {
        symbol: 'EnterWorktreeTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/worktree.rs',
        responsibility: '会话级 enter_worktree：主会话切入隔离工作树',
      },
      {
        symbol: 'ExitWorktreeTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/worktree.rs',
        responsibility: '会话级 exit_worktree：参数 keep_if_dirty（true 保留脏目录，旧名 force alias 兼容）',
      },
      {
        symbol: 'TodoWriteTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/todo.rs',
        responsibility: '轻量内存任务清单（pending/in_progress/completed + active_form）',
      },
      {
        symbol: 'TodoNagHook',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/todo.rs',
        responsibility: '连续 3 轮未更新 todo 时经 SteerQueue 注入催办提醒',
      },
      {
        symbol: 'TaskStore',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/tasks.rs',
        responsibility: '.tasks/*.json 持久化任务图：flock 双锁 + .highwatermark 防 ID 复用',
      },
      {
        symbol: 'TaskGraphTool',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/tasks.rs',
        responsibility: 'task 工具：9 字段 TaskRecord 的创建/claim/依赖管理',
      },
      {
        symbol: 'AskUserBroker',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/ask_user.rs',
        responsibility: 'mpsc + oneshot 澄清协议：可取消、无内置超时、无前端结构化报错',
      },
      {
        symbol: 'AskUserTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/ask_user.rs',
        responsibility: 'ask_user 工具（ExclusiveSequential，单选/多选/自由文本）',
      },
    ],
    decisions: [
      {
        question: '为什么临时 worktree 要建在系统 temp_dir 而不是项目目录下的 .worktrees/？',
        choice: '统一放在 <temp>/orangeagent-worktrees/<workspace-hash>',
        rationale: '避免主工作区的 glob、grep 和 ShadowGit 快照意外扫描到子智能体的临时副本。',
        tradeOff: '需要依赖 WorktreeCleanupPolicy 或启动清理来防止异常退出后的孤儿目录累积。',
      },
      {
        question: '为什么 Fork 模式默认 isolation: "none" 且必须用 ForkDepthGuardTool 限制 depth=1？',
        choice: 'Fork 共享父工作区继承上下文，嵌套 subagent 调用被直接拦截报错',
        rationale: 'Fork 的价值是复用父会话前缀缓存与 read_tracker 继续干同一件事，换隔离目录反而丢掉现场；深度锁定 1 防止分叉再分叉导致上下文与审批链失控。',
        tradeOff: 'Fork 与父会话共享工作区，并行写同一文件仍需靠审批与 read_tracker 约束，不能像 Write + Worktree 那样物理隔离。',
      },
      {
        question: '为什么 TaskStore 要同时维护 .lock 与 <id>.lock 并保留 .highwatermark？',
        choice: '.tasks/.lock → .tasks/<id>.lock 严格顺序 flock 双锁 + .highwatermark 原子计数',
        rationale: '全局锁保护 ID 分配与图结构、单任务锁保护 claim 状态转移，严格顺序防死锁；highwatermark 保证删任务后 ID 不复用，避免历史引用撞车。',
        tradeOff: '每次任务操作多两次 flock 与一次原子写，高频小任务有额外 IO 开销。',
      },
    ],
  },
};
