import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E05: EvolutionTrack = {
  id: 'e05',
  layer: 'L5',
  title: '子智能体与工作区隔离',
  subtitle: '从“冷启动子 Agent + 耦合式 Worktree”演进到“Fork 共享父级缓存 + 审批冒泡 + 租约锁主会话 Worktree”',
  tagline: 'SubagentMode::Fork 5 项字节对齐复用父级 Prompt Cache，主会话支持 enter/exit_worktree 并在创建前先持租约锁防并发竞态。',
  headlineMetric: '5 项前缀字节对齐 · 0 重复读/冷启动',
  relatedLessons: ['s11'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-harness/src/tools/subagent.rs',
    'crates/orangeagent-harness/src/worktree.rs',
    'crates/orangeagent-harness/src/tools/worktree.rs',
    'crates/orangeagent-cli/src/subagent_bridge.rs',
  ],
  compareLinks: [
    {
      from: 's12',
      to: 's17',
      file: 'crates/orangeagent-harness/src/tools/subagent.rs',
      label: '对比 subagent.rs 演进 (s12 → s17)',
    },
    {
      from: 's12',
      to: 's17',
      file: 'crates/orangeagent-harness/src/worktree.rs',
      label: '对比 worktree.rs 演进 (s12 → s17)',
    },
  ],
  keySymbols: [
    'SubagentMode::Fork',
    'EnterWorktreeTool',
    'ExitWorktreeTool',
    'WorktreeLeaseLock',
    'ApprovalBubble',
  ],
  baselineSummary:
    '0→1 基线已经实现 ReadOnly / Write 双模 Subagent 与 `/tmp` 临时 git worktree 隔离，但子智能体每次都必须冷启动全新上下文，且 worktree 生命周期耦合在 subagent 内部。',
  baselinePoints: [
    '子智能体冷启动时无法复用父会话已经建立好的 KV Cache，大仓库下每次委派都要重新付费并重读文件。',
    '子智能体不继承父会话的 read_tracker 状态，编辑已有文件时还要再读一遍。',
    '主会话自身无法灵活切入/退出临时 worktree 隔离开分支试验，只能借助子智能体。',
    '并发创建或清理临时 worktree 时，若先建目录再抢锁存在清理竞态风险。',
  ],
  painPoints: [
    {
      title: '子智能体冷启动重放父级前置上下文成本高',
      detail: '父会话已经花几万 token 读透了代码库，派发子智能体做并行验证时若从零冷启动，TTFT 与输入成本瞬间翻倍。',
    },
    {
      title: '并发 Worktree 创建与宿主回收竞态',
      detail: '多任务同时申请 worktree 时如果锁获取顺序晚于目录创建，可能被并发清理逻辑误删正在初始化的分支。',
    },
  ],
  simulator: {
    title: 'Fork 共享缓存、审批冒泡与租约锁 Worktree 剧场',
    subtitle: '点击 Next，看 SubagentMode::Fork 如何复用父级 5 项前缀缓存并安全冒泡审批，以及主会话 Worktree 生命周期治理',
    stages: ['5 项前缀对齐', '继承 read_tracker', '审批冒泡父终端', '租约锁 Worktree'],
    steps: [
      {
        id: 'e05-1',
        title: '1. SubagentMode::Fork 严格对齐 5 项前缀，命中父会话缓存',
        caption: '子请求与父请求的 system / tools / model / message prefix / thinking config 保持 FNV-1a 字节一致，直接白嫖父会话云端 KV Cache。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'subagent(mode="fork", prompt="核查所有调用点")',
            content: '5-item prefix aligned (system, tools, model, messages, thinking) -> Prefix FNV-1a == Parent',
            isNew: true,
          },
        ],
        metrics: [
          { label: '前缀指纹', value: '与父会话 100% 一致', tone: 'success' },
          { label: '冷启动重读', value: '大幅免除', tone: 'accent' },
        ],
        logLine: 'SubagentMode::Fork: 5-item prefix cache aligned with parent',
      },
      {
        id: 'e05-2',
        title: '2. 克隆父级 read_tracker，无需重复 read 即可直接编辑',
        caption: '子智能体继承父会话已读文件哈希表，既守住防盲写守卫，又省去多余的重复读工具回合。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Fork Child -> edit(src/runner.rs)',
            content: 'cloned read_tracker 命中哈希记录 -> 直接通过防盲写校验并写入隔离 worktree',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'read_tracker', value: '克隆父会话状态', tone: 'default' },
          { label: '防盲写守卫', value: '依然严格生效', tone: 'success' },
        ],
        logLine: 'Fork Child: read_tracker cloned, blind-write guard satisfied',
      },
      {
        id: 'e05-3',
        title: '3. 子智能体高危命令不静默失败，审批弹窗冒泡至父终端',
        caption: 'Fork 子智能体遇到需要用户授权的操作时，通过桥接通道把审批请求冒泡到父级 TUI 终端交互放行。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Parent TUI · Approval Bubble',
            content: '[Fork Child #1] 请求执行高危命令 -> 用户在父终端选择 [Allow Once]',
            isNew: true,
          },
        ],
        metrics: [
          { label: '审批路由', value: 'Bubble to Parent Terminal', tone: 'warning' },
          { label: '无头模式', value: '自动 Fail-Closed', tone: 'default' },
        ],
        logLine: 'ApprovalBridge: child approval bubbled to parent TUI',
      },
      {
        id: 'e05-4',
        title: '4. 主会话 enter_worktree / exit_worktree + 创建前持租约锁',
        caption: '创建 worktree 前先获取 Worktree Lease Lock 杜绝竞态；exit_worktree 检测到未提交改动时默认拦截退出，防止误丢工作成果。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_use',
            label: 'enter_worktree() -> ... -> exit_worktree()',
            content: 'LeaseLock acquired before mkdir | exit_worktree 检查 git status: 存在未提交改动 -> 默认拦截并提示保留或显式 discard',
            isNew: true,
          },
        ],
        metrics: [
          { label: '租约锁顺序', value: 'Acquire-Before-Create', tone: 'success' },
          { label: '脏工作区保护', value: '未提交改动默认拦截', tone: 'success' },
        ],
        logLine: 'Worktree: lease lock held, dirty exit safely blocked',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. SubagentMode::Fork 5 项前缀缓存对齐与审批冒泡',
      trigger: '传统子智能体冷启动无法复用父会话缓存，且重复读文件、缺少审批交互通道。',
      mechanism:
        '新增 `SubagentMode::Fork`：严格保证 `system`、`tools`、`model`、`messages`、`thinking` 五项字节级对齐以复用父级 Prompt Cache，克隆父级 `read_tracker` 哈希状态，并通过 `subagent_bridge.rs` 将子智能体的高危审批请求冒泡至父终端。',
      filePath: 'crates/orangeagent-harness/src/tools/subagent.rs',
      code: `// Fork 模式严格对齐父会话前缀五要素，复用云端 KV Cache
let fork_req = ForkRequest::from_parent(
    &parent_system, &parent_tools, &parent_model, &parent_messages, &parent_thinking
);`,
    },
    {
      heading: '2. 主会话 enter_worktree / exit_worktree 解耦',
      trigger: '原本 worktree 强耦合在 subagent 内部，主会话无法按需切入隔离工作区试错。',
      mechanism:
        '暴露主会话级 `enter_worktree` 与 `exit_worktree` 工具，允许主循环直接切换到 `/tmp` 隔离 worktree 并记录状态；`exit_worktree` 在发现未提交改动时默认拦截退出，防止误删用户或 Agent 的修改。',
      filePath: 'crates/orangeagent-harness/src/tools/worktree.rs',
    },
    {
      heading: '3. Acquire-Before-Create 租约锁与生命周期清理',
      trigger: '并发或异常退出下的 worktree 创建/回收竞态会损坏临时目录或留下孤立分支。',
      mechanism:
        '在 `worktree.rs` 与 `runner.rs` 修正锁序，确保在创建任何临时 worktree 目录之前先获取租约锁（Acquire-Before-Create），并在会话收尾时按租约安全回收过期或已释放的 worktree。',
      filePath: 'crates/orangeagent-harness/src/worktree.rs',
      pitfall: '绝对不能先 git worktree add 再写锁文件，否则清理守护在两步间隙可能把刚建好的目录当成孤儿清理掉。',
    },
  ],
  metrics: [
    {
      label: 'Fork 子智能体前缀缓存对齐',
      before: '冷启动新上下文（0% 父前缀复用）',
      after: '5 项前缀 FNV-1a 哈希 100% 对齐',
      delta: '克隆 read_tracker + 审批冒泡全链路打通',
      source: 'subagent Fork 单测与接线 (076d2fc, eb84cb2)',
    },
    {
      label: 'Worktree 并发与脏退出防护',
      before: '耦合在 subagent 内部、无创建前租约锁',
      after: '主会话可用 + 创建前持锁 + 脏退出拦截',
      delta: '0 并发清理竞态',
      source: 'worktree 租约锁修复 (0519ee4)',
    },
  ],
  invariants: [
    {
      rule: 'Fork 子请求不得篡改父会话的前缀工具或系统提示词',
      enforcement: '5 项要素原样透传构造 ForkRequest，仅追加子任务尾部指令，确保命中父级缓存断点。',
    },
    {
      rule: '未提交改动不得在 exit_worktree 时静默丢失',
      enforcement: '默认检查 git status --porcelain，非空则拒绝自动删除 worktree，必须显式确认。',
    },
  ],
  decisions: [
    {
      question: '为什么临时 worktree 放在 /tmp 下而不是项目根目录的 .worktrees/？',
      choice: '统一放在系统临时目录并配合租约锁管理生命周期。',
      rationale: '放在仓库内部会污染 grep / glob / rg 等代码检索工具与 IDE 文件监听，导致索引风暴或误读副本文件。',
      tradeOff: '需维护独立租约锁与孤儿回收逻辑，避免系统异常重启后残留临时目录。',
    },
  ],
};
