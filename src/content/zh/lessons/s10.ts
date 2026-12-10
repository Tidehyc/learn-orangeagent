import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S10: LessonContent = {
  id: 's10',
  layer: 'L4',
  milestoneId: 's11',
  title: 'Time Machine',
  subtitle: '旁路 Shadow-Git 仓库 + JSONL checkpoint_sha 绑定：一键同步回滚“对话分支”与“工作区代码”',
  motto: 'Never touch user git history, rewind code and conversation as one — 旁路快照不污染用户 Git，对话与代码同步穿越。',
  oneLineInsight:
    '只回滚对话不回滚磁盘文件，Agent 会对着已被改乱的代码产生幻觉；反过来把临时快照提交进用户自己的 .git，又会弄脏开发者的提交历史。把每个 Turn 的工作区快照存进旁路独立裸仓库 shadow-git，并将 commit_sha 写进 JSONL 会话节点，就能在不碰用户 .git 的前提下实现“对话 + 代码”同步时光机。',
  keySymbols: ['ShadowGitConfig', 'ShadowCheckpoint', 'SnapshotOutcome', 'checkpoint_sha', 'DEFENSE_IN_DEPTH_EXCLUDES'],
  coreSkeleton: `// 旁路仓库存放在 <data_dir>/projects/<workspace_hash>/shadow-git，绝不污染用户 .git
let outcome = shadow_git.checkpoint("turn_end", tracked_files).await;
if let SnapshotOutcome::Created(cp) = outcome {
    // 把代码快照 commit_sha 直接绑定到 JSONL 会话树的 Message 节点上
    session.append_message(msg, Some(cp.commit_sha))?;
}
// 执行 /tree 或 /branch 时：一边切回 JSONL 分支，一边从 shadow-git 精确还原工作区文件`,
  simulator: {
    title: '旁路 Shadow-Git 时光机剧场',
    subtitle: '点击 Next，观察每轮对话如何自动在旁路仓库拍下代码快照，并在 Agent 改坏代码时一键同步回滚',
    stages: ['Turn 1 拍快照', 'Turn 2 改坏代码', '触发 /tree 预览', '代码与对话同步回滚'],
    steps: [
      {
        id: 'tm-1',
        title: '1. Turn 1 结束：旁路 shadow-git 拍下干净基线（sha: a1b2c3）',
        caption: 'ShadowGit 在独立目录通过 GIT_DIR/GIT_WORK_TREE 拍下工作区快照，自动排除 .git/、target/、.env 与 *.key。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'JSONL · e2',
            content: '帮我重构 auth.rs 的 token 校验逻辑。',
            isNew: true,
          },
          {
            role: 'system',
            label: 'ShadowGit · Checkpoint a1b2c3',
            content: 'SnapshotOutcome::Created { commit_sha: "a1b2c3", tracked_files: vec![14 paths] } -> 写入 e2.checkpoint_sha',
            isNew: true,
          },
        ],
        metrics: [
          { label: '用户 .git', value: '0 commits（完全未碰）', tone: 'success' },
          { label: '旁路快照', value: 'a1b2c3 (e2)', tone: 'accent' },
          { label: '密钥排除', value: '.env / *.key / id_rsa 已跳过', tone: 'success' },
        ],
        logLine: 'ShadowGit::checkpoint -> Created(a1b2c3) bound to entry e2',
      },
      {
        id: 'tm-2',
        title: '2. Turn 2：Agent 误删了 auth.rs 的签名校验并新建了冗余文件',
        caption: '模型在第 2 轮把 src/auth.rs 改乱，还新建了一个 src/legacy_hack.rs，测试大面积报错。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · e3 (checkpoint: d4e5f6)',
            content: 'edit("src/auth.rs") + write("src/legacy_hack.rs") -> cargo test FAILED (6 failed)',
            isNew: true,
          },
        ],
        metrics: [
          { label: '工作区状态', value: 'auth.rs 已改乱 + 多出 1 个新文件', tone: 'danger' },
          { label: '最新快照', value: 'd4e5f6 (e3)', tone: 'warning' },
          { label: '用户分支', value: '依然干净无临时 commit', tone: 'default' },
        ],
        logLine: 'Turn 2 mutated src/auth.rs & created src/legacy_hack.rs',
      },
      {
        id: 'tm-3',
        title: '3. 打开 /tree 时光机预览：精确列出要恢复与删除的文件清单',
        caption: '用户选中 e2（a1b2c3）准备回滚。Time Machine 先计算当前工作区与 a1b2c3 的差异，避免盲目覆盖。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Time Machine · Diff Preview (-> a1b2c3)',
            content: '将还原: src/auth.rs | 将删除新增文件: src/legacy_hack.rs | 对话分支将切回: e2',
            isNew: true,
          },
        ],
        metrics: [
          { label: '目标节点', value: 'e2 (sha: a1b2c3)', tone: 'accent' },
          { label: '待还原文件', value: '1 个', tone: 'default' },
          { label: '待清理新增文件', value: '1 个 (legacy_hack.rs)', tone: 'warning' },
        ],
        logLine: 'TimeMachine::preview(a1b2c3) -> restore 1, remove 1',
      },
      {
        id: 'tm-4',
        title: '4. 一键回滚完成：对话分支与磁盘代码同时回到 e2 时刻',
        caption: 'JSONL 写入 BranchSwitch(target: e2)，同时 ShadowGit 将工作区精确恢复到 a1b2c3。模型重新从干净状态出发。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Time Machine · Rewind Committed',
            content: 'JSONL active_leaf_id = e2 | ShadowGit restored src/auth.rs & removed src/legacy_hack.rs',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Fresh Branch from e2',
            content: '工作区已回到重构前干净状态，我们改用更稳妥的增量方案来调整 auth.rs。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '对话 & 代码一致性', value: '100% 同步对齐', tone: 'success' },
          { label: 'e3 错误分支', value: '仍在 JSONL 树中可查', tone: 'default' },
          { label: '恢复耗时', value: '< 50 ms', tone: 'success' },
        ],
        logLine: 'TimeMachine::rewind(e2, a1b2c3) succeeded',
      },
    ],
  },
  problem: {
    summary:
      '当 Agent 在第 8 轮把十几个文件改得面目全非时，开发者最需要的是“回到第 3 轮重新来过”。但做时光机有三个容易踩的坑：',
    painPoints: [
      '如果把快照提交到项目自己的 `.git` 仓库里，会把用户的 `git log`、`HEAD` 和 `stash` 弄得一团糟。',
      '只回滚对话历史却不还原磁盘文件，会导致模型记忆里以为代码没改、磁盘上却留着半成品，上下文与现实彻底割裂。',
      '如果快照把 `target/`、`node_modules/` 或 `.env` 私钥也打包进去，不仅慢到卡顿，还会把敏感密钥写进本地快照历史。',
    ],
  },
  solution: {
    summary:
      '用旁路独立裸仓库 `ShadowGit` 拍工作区快照，并把 `checkpoint_sha` 直接挂到 s04 的 JSONL 会话节点上：',
    keyIdeas: [
      '旁路隔离仓库：通过 FNV-1a 工作区路径哈希把旁路 Git 目录放在 `<data_dir>/projects/<hash>/shadow-git`，执行时通过环境变量注入 GIT_DIR 与 GIT_WORK_TREE，绝不触碰项目自身的 .git。',
      '对话与代码同步回滚：快照成功后将 commit_sha 写入 JSONL 会话节点，通过 /tree 或 /branch 切换历史节点时联动触发 BranchSwitch 与 ShadowGit 工作区还原，确保模型记忆与磁盘现场严格同步。',
      '纵深防御排除与 Best-Effort 超时兜底：内置 DEFENSE_IN_DEPTH_EXCLUDES 强制跳过 .git/、target/、node_modules/、.env*、*.key、*.pem、id_rsa 等产物与私钥，同时施加 5 秒超时（SnapshotOutcome::BestEffortFailed）防止超大仓库卡死主循环。',
    ],
  },
  walkthrough: [
    {
      heading: '1. ShadowGitConfig：零侵入的旁路仓库路径',
      filePath: 'crates/orangeagent-harness/src/shadow_git.rs',
      explanation:
        'ShadowGitConfig::default_for_workspace 对规范化后的工作区路径做 64 位 FNV-1a 哈希，把旁路仓库独立存放在用户数据目录下。调用 git 时显式传 GIT_DIR 与 GIT_WORK_TREE，因此哪怕工作区本身还不是一个 git 仓库，时光机也能照常工作。',
      pitfall:
        '回滚时不仅要恢复被修改的旧文件，还要清理掉“快照之后新创建的文件”，同时绝不能误删被排除清单忽略的 target/ 或 .env 文件。',
    },
    {
      heading: '2. JSONL 节点绑定 checkpoint_sha，与 s04 会话树天然合流',
      filePath: 'crates/orangeagent-cli/src/tui/time_machine.rs',
      explanation:
        '因为 s04 已经设计了非破坏性的 BranchSwitch，/tree 或 /branch 只需选定目标历史节点，同时触发 JSONL 分支切换与 ShadowGit 工作区还原。更棒的是，被回滚弃用的那条分支及其快照依然完整保留，想反悔随时能再切回去。',
      pitfall:
        '执行外部 bash 命令（如构建脚本生成产物）可能也会修改工作区，因此在每轮关键节点统一对工作区拍快照，比只追踪 edit 工具更完整。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-harness 中落地旁路 ShadowGit 快照引擎与纵深防御排除清单。',
    '在 TUI 中打通 /tree 与 /branch 时光机面板，实现 JSONL 会话分支与工作区代码的原子同步回滚。',
  ],
  tryIt: {
    description: '运行 ShadowGit 快照、密钥排除与回滚恢复测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-harness shadow_git',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/turn_diff_tracker.rs',
      'codex-rs/git-utils/src/baseline.rs',
    ],
    keySymbols: [
      'TurnDiffTracker',
      'TrackedContent',
      'TrackedPath',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/turn_diff_tracker.rs',
        url: codexBlobUrl('codex-rs/core/src/turn_diff_tracker.rs'),
      },
      {
        label: 'codex-rs/git-utils/src/baseline.rs',
        url: codexBlobUrl('codex-rs/git-utils/src/baseline.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex（`codex-rs`）采用的是**内存逐轮 Diff 追踪 + Git 幽灵基线**的组合方案：在 `codex-rs/core/src/turn_diff_tracker.rs` 中，`TurnDiffTracker` 在内存中记录每个 `TrackedPath` 的内容与版本号（`revision`），并在计算大型差异时设置 `DIFF_TIMEOUT = 100ms` 防止卡顿，用于向前端实时聚合本轮文件改动。',
      '对于跨轮回滚与工作区基线对比，Codex 在 `codex-git-utils` 中实现了幽灵提交（ghost snapshot / baseline）机制，结合 Rollout 历史支持用户撤销本轮或前序改动。',
      'OrangeAgent 则直接把旁路 `shadow-git` 裸仓库的 `commit_sha` 嵌入 s04 的树状 JSONL `EntryKind::Message` 中，让每一次 `/branch` 或 `/tree` 跳转都天然具备“对话树 + 文件树”的双重时间锚点。',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/turn_diff_tracker.rs',
      code: `// Normal edits finish well within 100 ms; pathological inputs fall back
// to a coarse, content-exact diff without stalling tool completion.
const DIFF_TIMEOUT: Duration = Duration::from_millis(100);

struct TrackedContent {
    content: String,
    revision: u64,
}`,
    },
    architectureContrast: [
      {
        dimension: '快照存储介质',
        orangeAgent: '旁路独立 shadow-git 裸仓库（FNV-1a 工作区哈希隔离）',
        codexCli: '内存 TurnDiffTracker + codex-git-utils 幽灵基线',
      },
      {
        dimension: '与会话历史绑定',
        orangeAgent: '直接将 checkpoint_sha 写入 JSONL Message 节点，与 /branch 合一',
        codexCli: '结合 RolloutItem 与 Undo 状态恢复',
      },
      {
        dimension: '非 Git 目录支持',
        orangeAgent: '天然支持（显式指定 GIT_DIR 与 GIT_WORK_TREE）',
        codexCli: '依赖工作区 git 状态与基线收集',
      },
    ],
    tradeOffs: [
      'Codex 的内存 `TurnDiffTracker` 零磁盘开销且能毫秒级吐出每轮累计 Diff；',
      'OrangeAgent 的旁路 `shadow-git` 不仅能跨进程重启永久保留历史快照，还能把 Bash 命令造成的磁盘副作用一并纳入时光机回滚范围。',
    ],
  },
  deepDive: {
    dataFlow: [
      'Turn 边界调用 ShadowGit::checkpoint，排除构建产物与密钥后生成旁路 commit_sha。',
      'commit_sha 随本轮 Message 一同写入 JSONL 会话树。',
      '用户通过 /tree 或 /branch 选择历史节点时，Time Machine 预览文件增删改清单，确认后同步恢复工作区并切换 active_leaf_id。',
    ],
    contracts: [
      {
        symbol: 'ShadowGitConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: '计算旁路 shadow-git 目录与 5 秒快照超时配置',
      },
      {
        symbol: 'ShadowCheckpoint',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: '记录 commit_sha、tree_sha 与受追踪文件路径列表（tracked_files）',
      },
      {
        symbol: 'SnapshotOutcome',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: '以 BestEffortFailed 保证快照异常绝不阻塞主循环',
      },
    ],
    decisions: [
      {
        question: '为什么不直接使用 `git stash` 或在用户仓库打 tag 来做快照？',
        choice: '在用户数据目录下维护完全独立的旁路 shadow-git 裸仓库',
        rationale: '绝对不修改用户工作区的 .git/HEAD、stash 栈或提交历史，且对尚未 git init 的目录同样有效。',
        tradeOff: '大仓库首次建立旁路索引需要几百毫秒到数秒（受 5s 超时保护）。',
      },
    ],
  },
};
