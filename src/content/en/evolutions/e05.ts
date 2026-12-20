import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E05: EvolutionTrack = {
  id: 'e05',
  layer: 'L5',
  title: 'Subagents & Worktree Isolation',
  subtitle: 'From cold-start subagents and coupled worktrees to cache-sharing Fork mode, approval bubbling, and lease-locked session worktrees',
  tagline: 'SubagentMode::Fork aligns 5 prefix items to reuse parent KV caches, clones read_tracker, bubbles approvals, and decouples lease-locked session worktrees.',
  headlineMetric: '5-Item Prefix Aligned · 0 Cold Re-Reads',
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
      label: 'Compare subagent.rs (s12 → s17)',
    },
    {
      from: 's12',
      to: 's17',
      file: 'crates/orangeagent-harness/src/worktree.rs',
      label: 'Compare worktree.rs (s12 → s17)',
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
    'The 0→1 baseline supported ReadOnly/Write subagents and /tmp git worktree isolation, but every subagent cold-started a fresh context and worktrees were coupled inside subagent execution.',
  baselinePoints: [
    'Cold-start subagents could not reuse the parent session’s cloud Prompt Cache.',
    'Subagents did not inherit the parent’s read_tracker hashes, forcing redundant file reads.',
    'The main session lacked standalone enter_worktree / exit_worktree tools.',
    'Concurrent worktree creation/cleanup could race if the lease lock was acquired after directory creation.',
  ],
  painPoints: [
    {
      title: 'High Cold-Start Cost on Delegated Tasks',
      detail: 'Re-paying input tokens and re-reading files when delegating verification to a subagent doubled latency and cost.',
    },
    {
      title: 'Concurrent Worktree Creation & Cleanup Races',
      detail: 'Creating a worktree before acquiring its lease lock exposed it to premature reaper cleanup.',
    },
  ],
  simulator: {
    title: 'Fork Cache Sharing, Approval Bubbling & Lease-Locked Worktree',
    subtitle: 'Step through 5-item prefix cache alignment, cloned read_tracker, parent approval bubbling, and acquire-before-create worktree locking',
    stages: ['5-Item Prefix Alignment', 'Cloned read_tracker', 'Approval Bubbling', 'Lease-Locked Worktree'],
    steps: [
      {
        id: 'e05-1',
        title: '1. SubagentMode::Fork aligns 5 prefix items to hit parent cache',
        caption: 'Child request matches parent system / tools / model / message prefix / thinking config byte-for-byte.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'subagent(mode="fork", prompt="Audit all call sites")',
            content: '5-item prefix aligned (system, tools, model, messages, thinking) -> Prefix FNV-1a == Parent',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Prefix Hash', value: '100% parent match', tone: 'success' },
          { label: 'Cold Re-Reads', value: 'Eliminated', tone: 'accent' },
        ],
        logLine: 'SubagentMode::Fork: 5-item prefix cache aligned with parent',
      },
      {
        id: 'e05-2',
        title: '2. Cloned read_tracker lets child edit without re-reading',
        caption: 'Child inherits parent file hashes, satisfying the blind-write guard while skipping redundant read turns.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Fork Child -> edit(src/runner.rs)',
            content: 'cloned read_tracker hit -> passed blind-write guard inside isolated worktree',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'read_tracker', value: 'Cloned from parent', tone: 'default' },
          { label: 'Blind-Write Guard', value: 'Fully enforced', tone: 'success' },
        ],
        logLine: 'Fork Child: read_tracker cloned, blind-write guard satisfied',
      },
      {
        id: 'e05-3',
        title: '3. Risky child actions bubble approvals to parent terminal',
        caption: 'Instead of silently failing, Fork subagent approval requests bubble up to the interactive parent TUI.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Parent TUI · Approval Bubble',
            content: '[Fork Child #1] requested risky command -> Parent chose [Allow Once]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Approval Routing', value: 'Bubble to Parent TTY', tone: 'warning' },
          { label: 'Headless Mode', value: 'Fail-Closed', tone: 'default' },
        ],
        logLine: 'ApprovalBridge: child approval bubbled to parent TUI',
      },
      {
        id: 'e05-4',
        title: '4. Session enter_worktree / exit_worktree + Acquire-Before-Create lock',
        caption: 'WorktreeLeaseLock is acquired before creating directories; exit_worktree blocks dirty exits with uncommitted changes by default.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_use',
            label: 'enter_worktree() -> ... -> exit_worktree()',
            content: 'LeaseLock acquired before mkdir | Dirty git status detected -> exit blocked by default',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Lock Order', value: 'Acquire-Before-Create', tone: 'success' },
          { label: 'Dirty Exit', value: 'Blocked by default', tone: 'success' },
        ],
        logLine: 'Worktree: lease lock held, dirty exit safely blocked',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. SubagentMode::Fork Prefix Alignment & Approval Bubbling',
      trigger: 'Cold-start subagents could not share parent KV caches or interactive terminal approvals.',
      mechanism:
        'Added `SubagentMode::Fork` aligning `system`, `tools`, `model`, `messages`, and `thinking` byte-for-byte with the parent, cloning `read_tracker`, and bubbling approvals through `subagent_bridge.rs`.',
      filePath: 'crates/orangeagent-harness/src/tools/subagent.rs',
      code: `let fork_req = ForkRequest::from_parent(
    &parent_system, &parent_tools, &parent_model, &parent_messages, &parent_thinking
);`,
    },
    {
      heading: '2. Decoupled Session enter_worktree / exit_worktree',
      trigger: 'Worktree isolation was previously locked inside subagent execution.',
      mechanism:
        'Exposed `enter_worktree` and `exit_worktree` tools for the main session, blocking dirty exits with uncommitted changes unless explicitly confirmed.',
      filePath: 'crates/orangeagent-harness/src/tools/worktree.rs',
    },
    {
      heading: '3. Acquire-Before-Create Worktree Lease Lock',
      trigger: 'Concurrent creation and reaping could race on freshly created worktree directories.',
      mechanism:
        'Enforced acquiring the `WorktreeLeaseLock` before creating any temporary directory in `worktree.rs` and `runner.rs`.',
      filePath: 'crates/orangeagent-harness/src/worktree.rs',
      pitfall: 'Never run git worktree add before writing the lease lock, or an async reaper may delete it mid-init.',
    },
  ],
  metrics: [
    {
      label: 'Fork Subagent Prefix Cache Alignment',
      before: 'Cold-start context (0% parent reuse)',
      after: '5-item prefix FNV-1a 100% aligned',
      delta: 'Cloned read_tracker + parent approval bubbling',
      source: 'Subagent Fork tests & wiring (076d2fc, eb84cb2)',
    },
    {
      label: 'Worktree Concurrency & Dirty Exit Safety',
      before: 'Subagent-coupled, post-create locking',
      after: 'Session-level tools + pre-create lease lock + dirty check',
      delta: '0 concurrent cleanup races',
      source: 'Worktree lease lock fix (0519ee4)',
    },
  ],
  invariants: [
    {
      rule: 'Fork requests never mutate parent system/tools prefix',
      enforcement: 'All 5 prefix elements pass through verbatim before appending the child task prompt.',
    },
    {
      rule: 'Uncommitted work cannot be silently dropped on exit_worktree',
      enforcement: 'Non-empty git status blocks automatic removal unless forced.',
    },
  ],
  decisions: [
    {
      question: 'Why place temporary worktrees under /tmp instead of .worktrees/ inside the repo?',
      choice: 'Store worktrees in system /tmp managed by lease locks.',
      rationale: 'In-repo worktrees pollute grep/glob/IDE file watchers and risk indexing duplicate files.',
      tradeOff: 'Requires lease locks and orphan reaping after unexpected crashes.',
    },
  ],
};
