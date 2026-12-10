import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S10: LessonContent = {
  id: 's10',
  layer: 'L4',
  milestoneId: 's11',
  title: 'Time Machine',
  subtitle: 'Sidecar Shadow-Git repository + JSONL checkpoint_sha binding: one-click synchronized rollback of both conversation branch and workspace code',
  motto: 'Never touch user git history, rewind code and conversation as one — sidecar snapshots never pollute user Git, rewinding dialogue and code together.',
  oneLineInsight:
    'Rolling back only the conversation without restoring disk files leaves the agent hallucinating about mutated code; conversely, committing temporary snapshots into the user\'s own .git pollutes the developer\'s commit history. By storing each turn\'s workspace snapshot in an isolated sidecar bare repository (shadow-git) and recording commit_sha on the JSONL session node, you get a synchronized "conversation + code" time machine without touching the user\'s .git.',
  keySymbols: ['ShadowGitConfig', 'ShadowCheckpoint', 'SnapshotOutcome', 'checkpoint_sha', 'DEFENSE_IN_DEPTH_EXCLUDES'],
  coreSkeleton: `// Sidecar repo lives at <data_dir>/projects/<workspace_hash>/shadow-git, never polluting user .git
let outcome = shadow_git.checkpoint("turn_end", tracked_files).await;
if let SnapshotOutcome::Created(cp) = outcome {
    // Bind the code snapshot commit_sha directly to the JSONL session tree's Message node
    session.append_message(msg, Some(cp.commit_sha))?;
}
// On /tree or /branch: switch the JSONL branch while restoring workspace files from shadow-git`,
  simulator: {
    title: 'Sidecar Shadow-Git Time Machine Theater',
    subtitle: 'Click Next to see how each turn automatically captures a code snapshot in the sidecar repo and rolls back both code and conversation when the agent breaks something',
    stages: ['Turn 1 Snapshot', 'Turn 2 Breaks Code', 'Trigger /tree Preview', 'Sync Code & Chat Rollback'],
    steps: [
      {
        id: 'tm-1',
        title: '1. End of Turn 1: Sidecar shadow-git captures clean baseline (sha: a1b2c3)',
        caption: 'ShadowGit takes a workspace snapshot in an isolated directory via GIT_DIR/GIT_WORK_TREE, automatically excluding .git/, target/, .env, and *.key.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'JSONL · e2',
            content: 'Help me refactor the token verification logic in auth.rs.',
            isNew: true,
          },
          {
            role: 'system',
            label: 'ShadowGit · Checkpoint a1b2c3',
            content: 'SnapshotOutcome::Created { commit_sha: "a1b2c3", tracked_files: vec![14 paths] } -> written to e2.checkpoint_sha',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'User .git', value: '0 commits (untouched)', tone: 'success' },
          { label: 'Sidecar Snapshot', value: 'a1b2c3 (e2)', tone: 'accent' },
          { label: 'Secret Exclusions', value: '.env / *.key / id_rsa skipped', tone: 'success' },
        ],
        logLine: 'ShadowGit::checkpoint -> Created(a1b2c3) bound to entry e2',
      },
      {
        id: 'tm-2',
        title: '2. Turn 2: Agent accidentally deletes signature check in auth.rs and creates a redundant file',
        caption: 'In turn 2, the model corrupts src/auth.rs and creates src/legacy_hack.rs, causing widespread test failures.',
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
          { label: 'Workspace State', value: 'auth.rs corrupted + 1 extra file', tone: 'danger' },
          { label: 'Latest Snapshot', value: 'd4e5f6 (e3)', tone: 'warning' },
          { label: 'User Branch', value: 'Still clean, no temp commits', tone: 'default' },
        ],
        logLine: 'Turn 2 mutated src/auth.rs & created src/legacy_hack.rs',
      },
      {
        id: 'tm-3',
        title: '3. Open /tree Time Machine preview: list exact files to restore and remove',
        caption: 'The user selects e2 (a1b2c3) to roll back. Time Machine computes the diff between the current workspace and a1b2c3 first to avoid blind overwrites.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Time Machine · Diff Preview (-> a1b2c3)',
            content: 'Will restore: src/auth.rs | Will delete new file: src/legacy_hack.rs | Conversation branch will switch to: e2',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Target Node', value: 'e2 (sha: a1b2c3)', tone: 'accent' },
          { label: 'Files to Restore', value: '1', tone: 'default' },
          { label: 'New Files to Remove', value: '1 (legacy_hack.rs)', tone: 'warning' },
        ],
        logLine: 'TimeMachine::preview(a1b2c3) -> restore 1, remove 1',
      },
      {
        id: 'tm-4',
        title: '4. One-click rollback complete: conversation branch and disk code both return to e2',
        caption: 'JSONL appends BranchSwitch(target: e2) while ShadowGit restores the workspace to a1b2c3. The model resumes from a clean state.',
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
            content: 'The workspace is back to its clean pre-refactor state. Let us take a safer incremental approach to updating auth.rs.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Chat & Code Sync', value: '100% aligned', tone: 'success' },
          { label: 'e3 Error Branch', value: 'Preserved in JSONL tree', tone: 'default' },
          { label: 'Restore Latency', value: '< 50 ms', tone: 'success' },
        ],
        logLine: 'TimeMachine::rewind(e2, a1b2c3) succeeded',
      },
    ],
  },
  problem: {
    summary:
      'When an agent mangles a dozen files by turn 8, what the developer wants most is to "go back to turn 3 and start over." Building a time machine has three classic pitfalls:',
    painPoints: [
      'Committing snapshots into the project\'s own `.git` repository pollutes the user\'s `git log`, `HEAD`, and `stash`.',
      'Rolling back only the conversation history without restoring disk files leaves the model thinking code is unchanged while half-finished edits remain on disk, splitting context from reality.',
      'Bundling `target/`, `node_modules/`, or `.env` private keys into snapshots makes them painfully slow and writes sensitive secrets into local snapshot history.',
    ],
  },
  solution: {
    summary:
      'Use an isolated sidecar bare repository (`ShadowGit`) for workspace snapshots, and attach `checkpoint_sha` directly to s04\'s JSONL session nodes:',
    keyIdeas: [
      'Sidecar isolated repo: hash the workspace path with FNV-1a to place the sidecar Git directory at `<data_dir>/projects/<hash>/shadow-git`, passing `GIT_DIR` and `GIT_WORK_TREE` via env vars without ever touching the project\'s own `.git`.',
      'Synchronized conversation + code rollback: once a snapshot succeeds, `commit_sha` is recorded on the JSONL session node so jumping via `/tree` or `/branch` triggers both `BranchSwitch` and `ShadowGit` workspace restoration in lockstep.',
      'Defense-in-depth exclusions & best-effort timeout guard: built-in `DEFENSE_IN_DEPTH_EXCLUDES` forcibly skips `.git/`, `target/`, `node_modules/`, `.env*`, `*.key`, `*.pem`, and `id_rsa`, while a 5-second timeout (`SnapshotOutcome::BestEffortFailed`) ensures huge repos never stall the main loop.',
    ],
  },
  walkthrough: [
    {
      heading: '1. ShadowGitConfig: Zero-Intrusion Sidecar Repository Path',
      filePath: 'crates/orangeagent-harness/src/shadow_git.rs',
      explanation:
        'ShadowGitConfig::default_for_workspace computes a 64-bit FNV-1a hash of the canonicalized workspace path and stores the sidecar repo under the user data directory. Because git is invoked with explicit GIT_DIR and GIT_WORK_TREE, Time Machine works even if the workspace is not yet a git repository.',
      pitfall:
        'Rolling back must not only restore modified existing files, but also delete files newly created after the snapshot—while never touching ignored paths like target/ or .env.',
    },
    {
      heading: '2. Binding checkpoint_sha to JSONL Nodes, Naturally Merging with the s04 Session Tree',
      filePath: 'crates/orangeagent-cli/src/tui/time_machine.rs',
      explanation:
        'Because s04 already designed non-destructive BranchSwitch, /tree or /branch simply selects a target historical node and triggers both the JSONL branch switch and ShadowGit workspace restoration. Even better, the abandoned branch and its snapshots remain intact in case you change your mind.',
      pitfall:
        'External bash commands (such as build scripts generating artifacts) can also mutate the workspace, so taking unified workspace snapshots at key turn boundaries is more complete than tracking only the edit tool.',
    },
  ],
  changesFromPrev: [
    'Implemented the sidecar ShadowGit snapshot engine and defense-in-depth exclude list in orangeagent-harness.',
    'Wired the /tree and /branch Time Machine panel in the TUI for atomic synchronized rollback of JSONL session branches and workspace code.',
  ],
  tryIt: {
    description: 'Run ShadowGit snapshot, secret exclusion, and rollback restoration tests:',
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
      'OpenAI Codex (`codex-rs`) combines **in-memory per-turn diff tracking with Git ghost baselines**: in `codex-rs/core/src/turn_diff_tracker.rs`, `TurnDiffTracker` tracks each `TrackedPath`\'s content and `revision` in memory, setting `DIFF_TIMEOUT = 100ms` to prevent stalls on large diffs when aggregating turn file changes for the UI.',
      'For cross-turn rollback and workspace baseline comparison, Codex implements ghost snapshots/baselines in `codex-git-utils`, paired with Rollout history so users can undo the current or prior turns.',
      'OrangeAgent embeds the sidecar `shadow-git` bare repo\'s `commit_sha` directly into s04\'s tree-structured JSONL `EntryKind::Message`, giving every `/branch` or `/tree` jump a dual time anchor of "conversation tree + file tree."',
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
        dimension: 'Snapshot Storage Medium',
        orangeAgent: 'Sidecar isolated shadow-git bare repo (FNV-1a workspace hash isolation)',
        codexCli: 'In-memory TurnDiffTracker + codex-git-utils ghost baseline',
      },
      {
        dimension: 'Session History Binding',
        orangeAgent: 'Writes checkpoint_sha directly into JSONL Message nodes, unified with /branch',
        codexCli: 'Combines RolloutItem with Undo state restoration',
      },
      {
        dimension: 'Non-Git Directory Support',
        orangeAgent: 'Natively supported (explicitly sets GIT_DIR and GIT_WORK_TREE)',
        codexCli: 'Relies on workspace git status and baseline collection',
      },
    ],
    tradeOffs: [
      'Codex\'s in-memory `TurnDiffTracker` has zero disk overhead and emits per-turn cumulative diffs in milliseconds;',
      'OrangeAgent\'s sidecar `shadow-git` not only persists historical snapshots across process restarts, but also captures disk side effects from Bash commands inside the time-machine rollback scope.',
    ],
  },
  deepDive: {
    dataFlow: [
      'At turn boundaries, ShadowGit::checkpoint excludes build artifacts and secrets and produces a sidecar commit_sha.',
      'commit_sha is written to the JSONL session tree alongside the turn\'s Message.',
      'When the user selects a historical node via /tree or /branch, Time Machine previews added/modified/deleted files and, upon confirmation, restores the workspace and switches active_leaf_id in sync.',
    ],
    contracts: [
      {
        symbol: 'ShadowGitConfig',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: 'Computes sidecar shadow-git path and 5-second snapshot timeout config',
      },
      {
        symbol: 'ShadowCheckpoint',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: 'Records commit_sha, tree_sha, and tracked file paths (tracked_files)',
      },
      {
        symbol: 'SnapshotOutcome',
        kind: 'Enum',
        file: 'crates/orangeagent-harness/src/shadow_git.rs',
        responsibility: 'Ensures snapshot failures never block the main loop via BestEffortFailed',
      },
    ],
    decisions: [
      {
        question: 'Why not use `git stash` or create tags in the user\'s own repository for snapshots?',
        choice: 'Maintain a completely separate sidecar shadow-git bare repository under the user data directory',
        rationale: 'Never mutates the user workspace\'s .git/HEAD, stash stack, or commit history, and works even in directories without git init.',
        tradeOff: 'Initial sidecar index creation on large repos takes a few hundred milliseconds to a few seconds (guarded by the 5s timeout).',
      },
    ],
  },
};
