import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S11: LessonContent = {
  id: 's11',
  layer: 'L5',
  milestoneId: 's12',
  title: 'Subagent & Worktree',
  subtitle: 'Dual-mode subagents and Git Worktree physical isolation: absorb exploration noise in a fresh empty context, and prevent parallel write conflicts with isolated worktrees',
  motto: 'Fresh context for noise, fresh worktree for writes — exploration never pollutes main context, parallel writes never collide in the workspace.',
  oneLineInsight:
    'The main agent\'s context is easily flooded by exploration noise ("find files / read logs"). Offload exploration to a ReadOnly subagent starting with an empty messages[] (using a cheaper lightweight model), and dispatch parallel code-editing tasks to Write subagents each holding an isolated git worktree, so the main loop only receives concise summaries and diff_stat.',
  keySymbols: ['SubagentMode', 'SubagentIsolation', 'WorktreeManager', 'WorktreeCleanupPolicy', 'ModelRole::ExploreSubagent'],
  coreSkeleton: `pub enum SubagentMode { ReadOnly, Write }          // ReadOnly mounts only read/grep/glob + lightweight model
pub enum SubagentIsolation { None, Worktree }    // Write enables isolated git worktree by default

// Subagent starts with fresh messages = [], never inheriting main chat noise, returning only a summary + diff_stat
let lease = worktree_manager.acquire(task_id).await?;
let report = subagent_loop.run(fresh_messages, lease.path()).await?;
worktree_manager.cleanup_according_to_policy(lease, WorktreeCleanupPolicy::RemoveIfClean).await?;`,
  simulator: {
    title: 'Dual-Mode Subagent & Worktree Isolation Theater',
    subtitle: 'Click Next to watch the main agent dispatch a ReadOnly exploration subagent to cut cost and noise, and run two Write subagents in parallel across isolated worktrees',
    stages: ['Split Main Task', 'ReadOnly Exploration', 'Dispatch Dual Worktrees', 'Conflict-Free Parallel Execution', 'Collect Diff & Wrap Up'],
    steps: [
      {
        id: 'sub-1',
        title: '1. Main agent splits task: dispatch a ReadOnly subagent first to map the call chain',
        caption: 'Instead of cluttering its own context with 15 grep/read calls, the main agent spawns a SubagentMode::ReadOnly worker routed to the low-cost ExploreSubagent model.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User -> Main Agent',
            content: 'Add request latency metrics and unit tests to both the auth and billing modules.',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Main · tool_use',
            content: 'call_01: subagent(mode = "read_only", prompt = "Locate core entrypoints and existing test files for auth and billing")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'Subagent #1 Report (3 exploration turns condensed to 1 paragraph)',
            content: 'auth entry: src/auth/mod.rs | billing entry: src/billing/mod.rs | tests are under tests/.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Subagent Mode', value: 'ReadOnly (3 tools)', tone: 'accent' },
          { label: 'Model Routing', value: 'ExploreSubagent (cost-saving)', tone: 'success' },
          { label: 'Main Context Growth', value: '+1 concise summary only', tone: 'success' },
        ],
        logLine: 'Subagent(ReadOnly) finished in 3 turns -> returned concise summary',
      },
      {
        id: 'sub-2',
        title: '2. Dispatch two Write subagents concurrently, each bound to an isolated Worktree',
        caption: 'WorktreeManager checks out separate worktrees under /tmp/orangeagent-worktrees/<hash>/ for both Write subagents while the main workspace stays clean.',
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
          { label: 'Main Workspace Lock', value: 'No contention (physical dir isolation)', tone: 'success' },
        ],
        logLine: 'WorktreeManager allocated wt-auth and wt-billing',
      },
      {
        id: 'sub-3',
        title: '3. Both writers run edit and cargo test in parallel without interference',
        caption: 'Subagents #2 and #3 edit code and run tests in their own directories. Because worktrees live in system temp, main-workspace glob/grep/ShadowGit never scan them.',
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
          { label: 'Parallel Write Safety', value: '0 file overwrite conflicts', tone: 'success' },
          { label: 'Concurrency Cap', value: 'Semaphore(8)', tone: 'default' },
          { label: 'Cleanup Policy', value: 'RemoveIfClean', tone: 'accent' },
        ],
        logLine: 'Parallel write subagents passed tests in isolated worktrees',
      },
      {
        id: 'sub-4',
        title: '4. Reclaim clean directories and return diff_stat from dirty worktrees for merge',
        caption: 'Under WorktreeCleanupPolicy::RemoveIfClean, untouched trees are deleted automatically, while modified ones are kept with diff_stat and diff_preview returned to the main agent.',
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
            content: 'Latency metrics and unit tests for both modules passed in their isolated worktrees; diffs are ready to merge.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Main Context State', value: 'Clean throughout', tone: 'success' },
          { label: 'Change Visibility', value: 'Exact diff_stat + preview', tone: 'accent' },
          { label: 'Leftover Clutter', value: 'Clean trees auto-removed', tone: 'success' },
        ],
        logLine: 'Worktree diffs collected -> main agent completed',
      },
    ],
  },
  problem: {
    summary:
      'As codebases grow, a single main agent quickly hits two bottlenecks: context explosion and parallel write conflicts:',
    painPoints: [
      'Having the main agent run 10 rounds of grep/read leaves large chunks of irrelevant file snippets in the main context, crowding out attention for coding and reasoning.',
      'Using the most expensive flagship model just to "find files" is slow and wasteful when exploration can be handled by a lightweight model.',
      'Running multiple coding subagents concurrently in the same working directory causes them to overwrite each other\'s files and read half-baked edits during tests.',
    ],
  },
  solution: {
    summary:
      'Package subagents as a standardized tool (`SubagentTool`) with dual-mode permissions and dual isolation, with `WorktreeManager` managing physical directory lifecycles:',
    keyIdeas: [
      'Dual-mode routing (`SubagentMode`): `ReadOnly` mounts only `read`/`grep`/`glob` and routes preferentially to `ModelRole::ExploreSubagent` (cheaper and faster); `Write` mounts full core tools and uses `ModelRole::Main`.',
      'Fresh empty context: every subagent starts from an empty `messages[]`, runs up to 10–25 turns, and returns only a condensed conclusion to the parent agent, completely isolating exploration noise.',
      'Physical worktree isolation: `Write` mode allocates a temporary git worktree by default (stored in `<temp>/orangeagent-worktrees/<hash>` so main-workspace glob/ShadowGit never scans it), automatically cleaning up or preserving dirty diffs per `RemoveIfClean`.',
    ],
  },
  walkthrough: [
    {
      heading: '1. SubagentMode & ModelRole Working Together to Cut Cost',
      filePath: 'crates/orangeagent-harness/src/tools/subagent.rs',
      explanation:
        'SubagentMode::ReadOnly exposes only read-only tools via register_readonly_tools, preventing an exploration worker from "accidentally editing code while looking things up." It also binds to ModelRole::ExploreSubagent so simple searches are routed to a cost-effective smaller model.',
      pitfall:
        'Always cap synchronous concurrent subagents with a Semaphore (default 8) so the model cannot spawn 30 subagents in one turn and exhaust API rate limits or local file descriptors.',
    },
    {
      heading: '2. WorktreeManager: System Temp Directory + RemoveIfClean',
      filePath: 'crates/orangeagent-harness/src/worktree.rs',
      explanation:
        'Temporary worktrees are intentionally placed under system temp_dir rather than a project subdirectory like .worktrees/, preventing main-workspace glob, grep, and ShadowGit scans from picking up subagent copies. On completion, clean trees are removed automatically while dirty ones are kept and summarized via diff_stat (with an 8KB preview cap).',
      pitfall:
        'Guard against runaway recursive nesting: subagents should not spawn subagents indefinitely, and must share the parent CancellationToken so cancelling the main task cascades immediately to all children.',
    },
  ],
  changesFromPrev: [
    'Implemented dual-mode SubagentTool (ReadOnly / Write) with synchronous and background task tracking (BackgroundTaskStatus).',
    'Added WorktreeManager and WorktreeCleanupPolicy for isolated parallel writers and automatic diff collection.',
  ],
  tryIt: {
    description: 'Run dual-mode Subagent routing and Worktree isolation/cleanup tests:',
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
      'OpenAI Codex (`codex-rs/core/src/codex_delegate.rs`) spawns full child `Session` instances via `run_codex_thread_interactive` (each with its own `SessionIo` and mailbox channel). To prevent background subagents from hanging on interactive approval prompts, Codex enforces and locks `AskForApproval::Never` at entry.',
      'For workspace isolation, Codex likewise uses `codex_extension_api::SessionIsolation` and worktree utilities in `codex-git-utils` to give parallel agents separate directories, supporting parent-child mailbox messaging in multi-agent workflows.',
      'OrangeAgent explicitly splits subagents into `ReadOnly` (read-only exploration + lightweight model) and `Write` (full write tools + default `Worktree` isolation), keeping everyday code lookups at zero disk overhead while isolating parallel edits by default.',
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
        dimension: 'Permission & Model Split',
        orangeAgent: 'Explicitly separates ReadOnly (3 read tools + ExploreSubagent) and Write (Main model)',
        codexCli: 'Spawns full child Session and enforces AskForApproval::Never',
      },
      {
        dimension: 'Workspace Isolation',
        orangeAgent: 'WorktreeManager creates isolated trees in temp_dir, reclaimed via RemoveIfClean',
        codexCli: 'Isolated via SessionIsolation and codex-git-utils/worktree.rs',
      },
      {
        dimension: 'Context Strategy',
        orangeAgent: 'Starts from empty messages[], returns only summary and diff_stat',
        codexCli: 'Supports empty history or inherited InitialHistory, communicates via SessionIo',
      },
    ],
    tradeOffs: [
      'Codex\'s full child `Session` + mailbox model is well suited for long-lived interactive multi-agent collaboration;',
      'OrangeAgent\'s `ReadOnly`/`Write` split and `RemoveIfClean` worktree leases are ultra-lightweight, keeping exploration noise out of the main context at minimal cost.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Main agent invokes the subagent tool with mode (ReadOnly / Write) and isolation (None / Worktree).',
      'Write + Worktree mode leases an isolated temporary worktree from WorktreeManager; ReadOnly mode reads the main path directly.',
      'After running in a fresh messages[], the subagent returns a concise report and diff_stat, and clean worktrees are removed automatically.',
    ],
    contracts: [
      {
        symbol: 'SubagentMode',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: 'Distinguishes ReadOnly exploration from Write mode along with their toolsets and model roles',
      },
      {
        symbol: 'SubagentIsolation',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/tools/subagent.rs',
        responsibility: 'Controls whether a subagent reuses the main workspace or leases an isolated git worktree',
      },
      {
        symbol: 'WorktreeManager',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/worktree.rs',
        responsibility: 'Creates temporary worktrees in temp_dir, extracts diff_stat, and cleans up by policy',
      },
    ],
    decisions: [
      {
        question: 'Why place temporary worktrees in system temp_dir instead of .worktrees/ inside the project directory?',
        choice: 'Centralize them under <temp>/orangeagent-worktrees/<workspace-hash>',
        rationale: 'Prevents main-workspace glob, grep, and ShadowGit snapshots from accidentally scanning subagent copies.',
        tradeOff: 'Requires WorktreeCleanupPolicy or startup cleanup to prevent orphaned directories after abnormal exits.',
      },
    ],
  },
};
