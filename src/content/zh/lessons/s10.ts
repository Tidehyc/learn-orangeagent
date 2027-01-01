import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S10: LessonContent = {
  id: 's10',
  layer: 'L4',
  milestoneId: 's11',
  title: 'Time Machine',
  subtitle: '旁路 Shadow-Git + JSONL checkpoint_sha + Inline Viewport TUI：用 /tree、/branch 与 /restore-safety 实现不污染用户 Git 的时光机',
  motto: 'Never touch user git history, rewind code and conversation as one — 旁路快照不污染用户 Git，Inline 视口呈现可回溯的会话树。',
  oneLineInsight:
    '只回滚对话不回滚磁盘文件，Agent 会对着已被改乱的代码产生幻觉；把临时快照提交进用户自己的 .git，又会弄脏提交历史。把每个 Turn 的工作区快照存进旁路独立裸仓库 shadow-git，将 commit_sha 挂在 JSONL 会话节点上，并配合 Inline Viewport TUI 的 /tree、/branch、/restore-safety 与 SafetySnapshot 回滚保护，就能在不碰用户 .git、不劫持终端滚屏的前提下实现“对话 + 代码”同步穿越。',
  keySymbols: ['ShadowGitConfig', 'ShadowCheckpoint', 'SnapshotOutcome', 'WorkspaceDriftReport', 'TimeMachine', 'SafetySnapshot', 'TreeViewMode', 'Theme', 'MarkdownStreamParser'],
  coreSkeleton: `// 旁路仓库存放在 <base_data_dir>/projects/<16位FNV-1a哈希>/shadow-git
// 通过 CLI 参数 --git-dir 与 --work-tree 操作工作区，绝不污染用户 .git
let outcome = shadow_git.checkpoint("turn-end", tracked_files).await;
if let SnapshotOutcome::Created(cp) = outcome {
    // cp: ShadowCheckpoint { commit_sha, tree_sha, tracked_files: Vec<String>, created_at_ms }
    store.append_message(msg, model, usage, Some(cp.commit_sha))?;
}

// /tree 或 /branch 触发 TimeMachine::switch_and_restore：
// 1. 回滚前先拍带外 SafetySnapshot（上限 20，存 safety-snapshots.json），支持 /restore-safety 撤销
// 2. JSONL 写入 BranchSwitch 切换 active_leaf_id，同时由 ShadowGit::restore_checkpoint 恢复工作区`,
  simulator: {
    title: '旁路 Shadow-Git 与 /tree 时光机剧场',
    subtitle: '点击 Next，观察每轮对话如何拍下旁路快照，并通过 /tree 与 SafetySnapshot 安全同步回滚',
    stages: ['Turn 1 拍快照', 'Turn 2 改坏代码', '触发 /tree 预览', '安全备份与回滚'],
    steps: [
      {
        id: 'tm-1',
        title: '1. Turn 1 结束：旁路 shadow-git 拍下干净基线（sha: a1b2c3）',
        caption: 'ShadowGit::checkpoint 通过 --git-dir/--work-tree CLI 参数在独立目录拍下工作区快照，自动排除 .git/、target/、.env 与 *.key 等产物与私钥。',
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
            content: 'SnapshotOutcome::Created(ShadowCheckpoint { commit_sha: "a1b2c3", tracked_files: ["src/auth.rs", ...], .. }) -> 写入 e2.checkpoint_sha',
            isNew: true,
          },
        ],
        metrics: [
          { label: '用户 .git', value: '0 commits（完全未碰，设计不变量 + 单测覆盖）', tone: 'success' },
          { label: '旁路快照', value: 'a1b2c3 (e2)', tone: 'accent' },
          { label: '密钥排除', value: '.env / *.key / id_rsa 已跳过', tone: 'success' },
        ],
        logLine: 'ShadowGit::checkpoint -> Created(a1b2c3) bound to entry e2',
      },
      {
        id: 'tm-2',
        title: '2. Turn 2：Agent 误删了 auth.rs 的签名校验并新建了冗余文件',
        caption: '模型在第 2 轮把 src/auth.rs 改乱，还新建了一个 src/legacy_hack.rs，测试大面积报错（失败数为教学模拟示意，非实测基准）。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · e3 (checkpoint: d4e5f6)',
            content: 'edit("src/auth.rs") + write("src/legacy_hack.rs") -> cargo test FAILED（教学模拟示意，非实测基准）',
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
        title: '3. 执行 /tree 选中 e2：先记录带外 SafetySnapshot',
        caption: '用户执行 /tree（支持 CompactTurns / FullNodes 两种投影切换；也可用 /branch <id> [--no-restore] 或 /rename <title>）选中 e2，TimeMachine 先记录带外 SafetySnapshot（safety-1），再列出要恢复与删除的文件清单，避免盲目覆盖。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Time Machine · Diff Preview (-> a1b2c3)',
            content: 'SafetySnapshot safety-1 已保存 | 将还原: src/auth.rs | 将删除新增文件: src/legacy_hack.rs | 对话分支将切回: e2',
            isNew: true,
          },
        ],
        metrics: [
          { label: '目标节点', value: 'e2 (sha: a1b2c3)', tone: 'accent' },
          { label: '安全快照', value: 'safety-1（上限 20，存 safety-snapshots.json）', tone: 'success' },
          { label: '待清理新增文件', value: '1 个 (legacy_hack.rs)', tone: 'warning' },
        ],
        logLine: 'TimeMachine::switch_and_restore(e2) -> SafetySnapshot safety-1 recorded',
      },
      {
        id: 'tm-4',
        title: '4. 回滚完成：对话分支与磁盘代码同时回到 e2 时刻',
        caption: '写入 EntryKind::BranchSwitch 切回 e2，同时调用 restore_checkpoint("a1b2c3") 恢复旧文件并移除新增的 src/legacy_hack.rs；如需后悔，可随时 /restore-safety safety-1 仅恢复磁盘文件而不改对话历史。',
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
          { label: '对话 & 代码一致性', value: '同步对齐（dd31013 漂移对账合成 12/12 + 真仓 10/10 commits 实测）', tone: 'success' },
          { label: 'e3 错误分支', value: '仍在 JSONL 树中可查', tone: 'default' },
          { label: '恢复耗时', value: 'dd31013 实测中位数：100 文件 71.91ms / 1,000 文件 268.89ms / 10,000 文件 1,848.70ms（n=5 冷建仓）', tone: 'success' },
        ],
        logLine: 'TimeMachine::switch_and_restore(e2, a1b2c3) succeeded',
      },
    ],
  },
  problem: {
    summary:
      '当 Agent 在第 8 轮把十几个文件改得面目全非时，开发者最需要的是“回到第 3 轮重新来过”（轮次与文件数为示例场景，非实测统计）。但做时光机有几个容易踩的坑：',
    painPoints: [
      '如果把快照提交到项目自己的 `.git` 仓库里，会把用户的 `git log`、`HEAD` 和 `stash` 弄得一团糟。',
      '只回滚对话历史却不还原磁盘文件，会导致模型记忆里以为代码没改、磁盘上却留着半成品，上下文与现实彻底割裂。',
      '如果快照把 `target/`、`node_modules/` 或 `.env` 私钥也打包进去，不仅慢到卡顿，还会把敏感密钥写进本地快照历史。',
      '如果 TUI 进入全屏 Alternate Screen，会吞掉原生终端滚动回看与复制；如果长会话静默发生前缀漂移或上下文压缩，用户也无法察觉缓存命中率突降。',
    ],
  },
  solution: {
    summary:
      '用旁路独立裸仓库 `ShadowGit` 拍工作区快照，把 `checkpoint_sha` 挂到 JSONL 会话节点上，再用 Inline Viewport TUI 呈现可回溯的会话树：',
    keyIdeas: [
      '旁路隔离仓库与排除清单：ShadowGitConfig::default_for_workspace 用 64 位 FNV-1a 哈希将裸仓库放在 <base_data_dir>/projects/<hash>/shadow-git，通过 --git-dir / --work-tree 调用 git；DEFENSE_IN_DEPTH_EXCLUDES 跳过 .git/、.orangeagent/memory/、target/、node_modules/、.venv/、venv/、__pycache__/、dist/、build/、.env、.env.*、*.key、*.pem、*.p12、*.pfx、id_rsa、id_ed25519。',
      'Best-Effort 快照、漂移检测与安全回滚：checkpoint 默认 5s 超时保护；detect_drift 用临时 GIT_INDEX_FILE 产出 <recovery_drift> 块追加到最新 User 消息（保住 System Prompt KV cache 前缀）；TimeMachine::switch_and_restore 回滚前保存 SafetySnapshot（上限 20）。',
      'Inline Viewport TUI 与可观测性：使用 Viewport::Inline(viewport_height)（默认 12 行，钳制在 8..=24），不进入 Alternate Screen；流式 Markdown（MarkdownStreamParser）与工具结果写入终端 scrollback；工具卡片默认折叠，Ctrl+O 切换展开/折叠（diff 自动着色）；AgentEvent::PrefixDrifted 与 AgentEvent::ContextCompacted 直接以彩色提示行刷入 scrollback；Theme 自动检测 NO_COLOR / COLORTERM（None / Ansi256 / TrueColor），主背景保持透明适配深浅终端。',
    ],
  },
  walkthrough: [
    {
      heading: '1. ShadowGitConfig 与 ShadowGit：零侵入的旁路仓库',
      filePath: 'crates/orangeagent-harness/src/shadow_git.rs',
      explanation:
        'ShadowGitConfig::default_for_workspace 对规范化后的工作区路径做 64 位 FNV-1a 哈希（格式化为 16 位十六进制），把旁路仓库独立存放在用户数据目录下。run_worktree_git 通过 CLI 参数 --git-dir / --work-tree 传参（环境变量 GIT_INDEX_FILE 仅在 detect_drift 与 restore_checkpoint 使用临时索引时注入），因此哪怕工作区本身还不是一个 git 仓库，时光机也能照常工作。checkpoint 与 detect_drift/restore_checkpoint 分工明确：拍快照、检测 Modified/Added/Deleted/Renamed 漂移、按 checkpoint 恢复。',
      pitfall:
        'restore_checkpoint 仅删 DriftKind::Added | Renamed 文件且忽略删除错误，不会自动清理残留空目录，也不对空目录和删除错误做强事务回滚；checkpoint 有 DEFAULT_GIT_TIMEOUT_SECS = 5 超时保护，超大仓库超时降级而非卡死主循环。',
    },
    {
      heading: '2. TimeMachine 与 /tree / /branch / /restore-safety / /rename',
      filePath: 'crates/orangeagent-cli/src/tui/time_machine.rs',
      explanation:
        'slash 命令为 /tree [label]、/branch [--no-restore ...]、/restore-safety [snapshot_id]、/rename <new session title>（另有 /quit、/clear、/mcp-refresh）。/tree 有 CompactTurns/FullNodes 双视图；switch_and_restore 在回滚工作区前先拍带外 SafetySnapshot（持久化在 safety-snapshots.json，上限 MAX_SAFETY_SNAPSHOTS = 20），/restore-safety 仅恢复磁盘文件而不改对话历史，--no-restore 则只切对话分支不动工作区。实际切换分支时还会调用 workspace.read_tracker().clear_ranges()（保留 hashes，失败或同分支 no-op 不清理）。',
      pitfall:
        '执行外部 bash 命令（如构建脚本生成产物）可能也会修改工作区，因此在每轮关键节点统一对工作区拍快照，比只追踪 edit 工具更完整；回滚时绝不能误删被排除清单忽略的 target/ 或 .env 文件。',
    },
    {
      heading: '3. Inline Viewport、事件提示、自适应主题与可折叠工具卡片',
      filePath: 'crates/orangeagent-cli/src/tui/app.rs',
      explanation:
        'run_tui 与 run_attached_tui 均使用 ratatui::Viewport::Inline(viewport_height)（默认 12 行，clamp(8, 24)），TerminalGuard 只进出 raw mode、不开 Alternate Screen，已流式输出的 Markdown 和工具结果通过 insert_before 写入原生终端滚动回看区。PrefixDrifted 显示黄色 ⚠ [prefix-drift] 提示行、ContextCompacted 显示青色 ◈ [compact] 提示行；Theme::from_env_vars 读取 NO_COLOR 与 COLORTERM 给出 None/Ansi256/TrueColor 三级色板；ToolCard 默认折叠，Ctrl+O 切换展开/折叠，展开时对 edit 或 unified diff 做语法着色；MarkdownStreamParser 跨 chunk 保留围栏状态。',
      pitfall:
        'Inline Viewport 高度要钳制在 8..=24 行：太矮审批弹窗与工具卡片挤不开，太高会挤占原生 scrollback 的可见区；主题主背景保持透明才能同时适配深浅终端，不要写死背景色。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-harness 中提供旁路 ShadowGit（checkpoint、detect_drift、restore_checkpoint）与纵深防御排除清单。',
    '在 orangeagent-cli/src/tui 中落地 Inline Viewport TUI、/tree·/branch·/restore-safety·/rename、带外 SafetySnapshot、PrefixDrifted/ContextCompacted 可观测提示、自适应终端主题与 Ctrl+O 可折叠工具卡片。',
  ],
  tryIt: {
    description: '运行 ShadowGit、TimeMachine、主题与流式 Markdown 测试（dd31013 Atlas i5-8200Y 2C4T、release、n=5 已实测：100/1k/10k 文件 checkpoint 中位数 76.80 / 305.61 / 3,042.25 ms、detect_drift 21.61 / 46.98 / 453.06 ms、restore_checkpoint 71.91 / 268.89 / 1,848.70 ms；m2-eval 合成漂移 12/12 + 真仓 10/10 commits（89 files））：',
    commands: [
      'cd <orangeagent-repo>',
      'cargo test -p orangeagent-harness shadow_git',
      'cargo test -p orangeagent-cli time_machine',
      'cargo test -p orangeagent-cli tui::theme',
      'cargo test -p orangeagent-cli tui::markdown',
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
      'OrangeAgent 则直接把旁路 `shadow-git` 裸仓库的 `commit_sha` 嵌入 s04 的树状 JSONL `EntryKind::Message` 中，让每一次 `/branch` 或 `/tree` 跳转都天然具备“对话树 + 文件树”的双重时间锚点，并以带外 `SafetySnapshot`（上限 20）与 `/restore-safety` 给回滚本身再上一道保险。',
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
        orangeAgent: '旁路独立 shadow-git 裸仓库（FNV-1a 64 位哈希隔离，--git-dir/--work-tree 传参）',
        codexCli: '内存 TurnDiffTracker + codex-git-utils 幽灵基线',
      },
      {
        dimension: '与会话历史绑定',
        orangeAgent: 'checkpoint_sha 写入 JSONL EntryKind::Message，配合 /tree·/branch·/restore-safety 与 SafetySnapshot（上限 20）',
        codexCli: '结合 RolloutItem 与 Undo 状态恢复',
      },
      {
        dimension: '恢复漂移与 UI 呈现',
        orangeAgent: 'detect_drift 输出 <recovery_drift> 保 KV cache；Inline Viewport TUI 实时呈现 PrefixDrifted / ContextCompacted',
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
      'Turn 边界调用 ShadowGit::checkpoint（--git-dir/--work-tree 传参，5s 超时），排除构建产物与密钥后生成旁路 commit_sha。',
      'commit_sha 随本轮 Message 一同写入 JSONL 会话树（EntryKind::Message.checkpoint_sha）。',
      '恢复会话时 detect_drift 以临时 GIT_INDEX_FILE 对账，把 <recovery_drift> 块追加到最新 User 消息，保住静态 System Prompt 的 KV cache 前缀。',
      '用户通过 /tree 或 /branch 选择历史节点时，TimeMachine 先保存 SafetySnapshot，再同步恢复工作区并以 EntryKind::BranchSwitch 切换 active_leaf_id；/restore-safety 可仅恢复磁盘文件。',
    ],
    contracts: [
      {
        symbol: 'ShadowGitConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: '计算旁路 shadow-git 目录（FNV-1a 64 位哈希）与 5 秒快照超时配置',
      },
      {
        symbol: 'ShadowCheckpoint',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: '字段 commit_sha / tree_sha / tracked_files: Vec<String> / created_at_ms',
      },
      {
        symbol: 'SnapshotOutcome',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: 'Created(ShadowCheckpoint) 或 BestEffortFailed，保证快照异常绝不阻塞主循环',
      },
      {
        symbol: 'WorkspaceDriftReport',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: 'detect_drift 的 Modified/Added/Deleted/Renamed 报告，渲染 <recovery_drift> 块',
      },
      {
        symbol: 'TimeMachine',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/tui/time_machine.rs',
        responsibility: 'switch_and_restore：回滚前保存 SafetySnapshot 并同步切换对话分支与工作区',
      },
      {
        symbol: 'SafetySnapshot',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/tui/time_machine.rs',
        responsibility: '带外回滚保护快照（上限 20，存 safety-snapshots.json），支持 /restore-safety',
      },
      {
        symbol: 'Theme',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/tui/theme.rs',
        responsibility: '按 NO_COLOR / COLORTERM 检测 None / Ansi256 / TrueColor 三级色板，主背景透明',
      },
      {
        symbol: 'MarkdownStreamParser',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/tui/markdown.rs',
        responsibility: '跨 chunk 保留围栏状态的流式 Markdown 渲染',
      },
    ],
    decisions: [
      {
        question: '为什么不直接使用 `git stash` 或在用户仓库打 tag 来做快照？',
        choice: '在用户数据目录下维护完全独立的旁路 shadow-git 裸仓库',
        rationale: '绝对不修改用户工作区的 .git/HEAD、stash 栈或提交历史，且对尚未 git init 的目录同样有效。',
        tradeOff: '大仓库首次建立旁路索引需要几百毫秒到数秒（dd31013 实测 10,000 文件 checkpoint 中位数 3,042.25ms，受 5s 超时保护）。',
      },
      {
        question: '为什么选择 Viewport::Inline 而不是 Alternate Screen？',
        choice: 'Inline Viewport（默认 12 行，clamp(8, 24)）+ insert_before 写原生 scrollback',
        rationale: '已流式输出的 Markdown 与工具结果留在原生终端滚动回看区，用户可直接滚动、复制与搜索，不被全屏 TUI 劫持。',
        tradeOff: '可视交互区只有十几行，复杂面板（如 /tree 双视图）需要在有限高度内做投影与折叠。',
      },
      {
        question: '为什么把 <recovery_drift> 拼在最新 User 消息而非 System Prompt？',
        choice: 'detect_drift 报告追加到最新 User 消息尾部',
        rationale: '静态 System Prompt 是 KV cache 前缀，往里拼动态漂移信息会让每轮前缀都变、缓存全 miss；拼在最新 User 消息只影响尾部。',
        tradeOff: '漂移信息随对话轮次累积在历史里，长会话需要靠上下文压缩回收。',
      },
    ],
  },
};
