import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S04: LessonContent = {
  id: 's04',
  layer: 'L2',
  milestoneId: 's04',
  title: 'Session Tree',
  subtitle: 'Append-only tree-structured JSONL session ledger: lossless branching, rollback, and crash tail-line self-healing in a single file via parent_id',
  motto: 'Append-only is truth, branching is just moving a pointer — history is never overwritten; branching only moves a leaf pointer.',
  oneLineInsight:
    'Storing a session as a linear array loses old branches whenever you roll back to try an alternative. By attaching id and parent_id to every JSONL record, you can build a lossless session tree on a single append-only log file, where /branch simply appends a BranchSwitch pointer record.',
  keySymbols: ['JsonlSessionStore', 'SessionEntry', 'EntryKind', 'BranchSwitch', 'active_leaf_id'],
  coreSkeleton: `pub struct SessionEntry {
    pub id: String,
    pub parent_id: Option<String>, // Points to parent node, forming a single-file directed acyclic tree
    pub kind: EntryKind,           // SessionHeader | Message | Compaction | BranchSwitch
}

// Switching branches never deletes old history; it only appends a BranchSwitch and moves active_leaf_id
pub fn switch_branch(&mut self, target_leaf_id: &str) -> Result<&SessionEntry, SessionStoreError> {
    self.append_entry(EntryKind::BranchSwitch { target_leaf_id: target_leaf_id.into(), label: None })
}`,
  simulator: {
    title: 'Append-Only Session Tree Branching Theater',
    subtitle: 'Click Next to watch how a conversation grows into a tree via parent_id, and how /branch switches back to a historical node to open a new branch without discarding the old one',
    stages: ['Initialize Root Node', 'Advance Main Branch', 'Execute /branch Fork', 'Grow New Branch', 'Crash Tail Self-Healing'],
    steps: [
      {
        id: 'tree-1',
        title: '1. Write the SessionHeader root node (e1)',
        caption: 'A new session creates a single .jsonl file on disk, writing schema_version and workspace_root on the first line.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e1 (parent: null)',
            content: 'SessionHeader { session_id: "sess_01", schema_version: 1 }',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e2 (parent: e1)',
            content: 'Help me migrate the auth module from JWT to Session Cookies.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e2', tone: 'accent' },
          { label: 'Branch Count', value: '1', tone: 'default' },
          { label: 'File Mode', value: 'Append-only JSONL', tone: 'default' },
        ],
        logLine: 'JsonlSessionStore::append_message(e2, parent=e1)',
      },
      {
        id: 'tree-2',
        title: '2. Continue exploring Option A on the main branch (e3 -> e4)',
        caption: 'Each turn appends a record, with parent_id chaining the active path e1 -> e2 -> e3 -> e4.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'assistant',
            label: 'JSONL · e3 (parent: e2)',
            content: 'Option A: Store sessions in Redis; updated auth.rs.',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e4 (parent: e3)',
            content: 'Wait, hold off on introducing Redis—let me try an in-memory + SQLite Option B first.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e4', tone: 'accent' },
          { label: 'Path Depth', value: '4 nodes', tone: 'default' },
          { label: 'Disk Rewrites', value: '0 (append-only)', tone: 'success' },
        ],
        logLine: 'active path: e1 -> e2 -> e3 -> e4',
      },
      {
        id: 'tree-3',
        title: '3. Execute /branch e2: lossless switch back to the branch point',
        caption: 'The user wants to return to e2 to try Option B. The store does not delete e3/e4; instead it appends a BranchSwitch(target: e2) and moves active_leaf_id back to e2.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e5 (BranchSwitch)',
            content: 'BranchSwitch { target_leaf_id: "e2", label: "try-sqlite" }',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'JSONL · e6 (parent: e2)',
            content: 'Option B: Use a SQLite sessions table with zero external dependencies; migration script generated.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e6 (new branch)', tone: 'success' },
          { label: 'Old Branch e3/e4', value: 'Preserved intact, switchable anytime', tone: 'accent' },
          { label: 'Active Context', value: '[e1, e2, e6]', tone: 'default' },
        ],
        logLine: 'BranchSwitch -> active_leaf_id=e2 -> forked e6(parent=e2)',
      },
      {
        id: 'tree-4',
        title: '4. Partial tail line from unexpected power loss? Auto-truncate on restart',
        caption: 'If the process crashes while writing e7 and leaves a truncated JSON tail line, JsonlSessionStore safely truncates the corrupted partial tail line on next open and checks for parent_id cycles.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Recovery · Tail Truncate',
            content: 'Detected incomplete tail JSON line (37 bytes); auto-truncated back to the previous newline boundary; DAG cycle check passed.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Tail Healing', value: 'Truncated partial line', tone: 'warning' },
          { label: 'Cycle Check', value: 'CycleDetected = 0', tone: 'success' },
          { label: 'Data Loss', value: '0 committed records', tone: 'success' },
        ],
        logLine: 'JsonlSessionStore::open -> tail healed, DAG verified',
      },
    ],
  },
  problem: {
    summary:
      'Real coding tasks rarely follow a straight line from start to finish. Developers often have an Agent try Option A, decide it is too heavy, jump back 3 turns to try Option B, and still want to switch back to Option A for comparison:',
    painPoints: [
      'Storing the conversation as a single JSON array requires rewriting the entire file on every write, making it easy for a process crash to corrupt the whole session.',
      'In a linear history, rolling back (Undo) can only overwrite and truncate old records, permanently losing exploratory branches.',
      'Without structured branch and compaction boundary records, you cannot accurately reconstruct the context at any arbitrary point once history grows long.',
    ],
  },
  solution: {
    summary:
      'Adopt a minimalist append-only, single-file tree-structured JSONL model that cleanly separates "persisted truth" from the "active view pointer":',
    keyIdeas: [
      'Append-only lines & tail-line crash healing: each entry appends a single line to JSONL instead of rewriting the whole file; if a partial JSON line is left at EOF after a crash, auto-truncate to the previous complete line ending so all prior records stay intact.',
      'Lossless BranchSwitch: /branch or /tree only appends a BranchSwitch record to the end of the file—old exploratory branches remain in history forever and can be switched back to anytime.',
      'parent_id DAG & boundary reconstruction: every SessionEntry carries id, parent_id, and compaction/branch tags; on load, walking backward from active_leaf_id along parent_id up to the nearest compaction boundary reconstructs the current branch\'s messages[] (with CycleDetected checks to prevent infinite loops from bad data).',
    ],
  },
  walkthrough: [
    {
      heading: '1. EntryKind enum covers the full lifecycle',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        'A single JSONL file unifies five entry variants via #[serde(tag = "type")]: SessionHeader, Message (with model/usage/checkpoint_sha), Compaction boundary, BranchSwitch, and Metadata title updates.',
      pitfall:
        'When assembling requests for the LLM, you must walk backward from active_leaf_id only up to the nearest Compaction boundary or root node—never dump all branches into messages[].',
    },
    {
      heading: '2. Tail-line truncation self-healing (Tail Healing)',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        'When a process is killed by SIGKILL or loses power mid-append, the last line often contains only half a JSON object. If JsonlSessionStore fails to parse the last line on read, it logs a warning and truncates the file back to the previous complete \\n boundary, keeping 100% of previously flushed records intact.',
      pitfall:
        'Only auto-truncate the final line; if a line in the middle of the file is corrupted, that indicates disk corruption or manual editing and should return an explicit CorruptedEntry error rather than silently dropping mid-history.',
    },
    {
      heading: '3. Cycle detection prevents infinite backtracking',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        'While walking backward along parent_id to build the active branch path, a HashSet tracks visited node IDs and immediately returns SessionStoreError::CycleDetected if a duplicate is seen.',
      pitfall:
        'This check is especially critical when importing JSONL files generated by external migration scripts, preventing the UI or context builder from hanging in an infinite loop.',
    },
  ],
  changesFromPrev: [
    'Upgraded from an in-memory Vec<Message> to a persisted, branchable append-only tree-structured JSONL session ledger.',
    'Provides a unified anchor for the upcoming SQLite FTS5 derived index (s06), atomic compaction (s07), and Shadow-Git time machine (s10).',
  ],
  tryIt: {
    description: 'Run orangeagent-spine session tree branching and tail-crash recovery tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-spine session::jsonl',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/rollout/src/lib.rs',
      'codex-rs/rollout/src/recorder.rs',
    ],
    keySymbols: [
      'RolloutItem',
      'RolloutLine',
      'RolloutRecorder',
      'RolloutCmd',
    ],
    githubLinks: [
      {
        label: 'codex-rs/rollout/src/lib.rs',
        url: codexBlobUrl('codex-rs/rollout/src/lib.rs'),
      },
      {
        label: 'codex-rs/rollout/src/recorder.rs',
        url: codexBlobUrl('codex-rs/rollout/src/recorder.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) also persists sessions in JSONL format under paths like `~/.codex/sessions/rollout-<timestamp>-<uuid>.jsonl`, with core logic in the dedicated `codex-rollout` crate.',
      'Unlike OrangeAgent\'s synchronous/direct append, Codex\'s `RolloutRecorder` is an async Actor: callers wrap `RolloutItem` into `RolloutCmd` and send it to a background `RolloutWriterTask`, which flushes asynchronously (`AsyncWriteExt`) and updates the `state_db` metadata index in sync.',
      'For branching and rollback, each Codex rollout file is a linear event stream—forking or rolling back creates a new `RolloutId` file recording its parent source; OrangeAgent instead uses `parent_id` to maintain a multi-branch tree inside a single JSONL file, enabling instant `/branch` switching without duplicating history files.',
    ],
    codexSnippet: {
      filename: 'codex-rs/rollout/src/recorder.rs',
      code: `/// Writes canonical session rollout items to JSONL.
/// Rollouts are recorded as JSONL and can be inspected with tools such as:
/// $ jq -C . ~/.codex/sessions/rollout-...jsonl
pub struct RolloutRecorder {
    tx: Sender<RolloutCmd>,
    // Background RolloutWriterTask consumes RolloutCmd asynchronously and flushes to disk
}

pub enum RolloutCmd {
    AddItems(Vec<RolloutItem>),
    Flush { ack: oneshot::Sender<()> },
    Shutdown { ack: oneshot::Sender<()> },
}`,
    },
    architectureContrast: [
      {
        dimension: 'Session Topology',
        orangeAgent: 'Single-file DAG tree via parent_id; lossless switching with BranchSwitch pointers',
        codexCli: 'Linear rollout stream per file; fork spawns a new RolloutId file',
      },
      {
        dimension: 'Write Model',
        orangeAgent: 'JsonlSessionStore direct append + crash tail-line truncation healing',
        codexCli: 'RolloutRecorder Actor flushes asynchronously via mpsc to a background writer task',
      },
      {
        dimension: 'Index Coupling',
        orangeAgent: 'JSONL as the sole source of truth; SQLite FTS5 as a rebuildable derived index',
        codexCli: 'Updates state_db metadata tables in sync as rollout items are written',
      },
    ],
    tradeOffs: [
      'Codex\'s async Actor writer keeps the main loop completely non-blocking under high-frequency streaming events, and separate files per branch simplify archiving;',
      'OrangeAgent\'s single-file tree keeps every exploratory attempt for a task in one tree graph, pairing cleanly with `checkpoint_sha` to bind code snapshots directly to conversation nodes.',
    ],
  },
  deepDive: {
    dataFlow: [
      'New messages are written to EOF via JsonlSessionStore::append_message with the current active_leaf_id as parent_id.',
      'Executing /branch writes EntryKind::BranchSwitch and updates active_leaf_id in memory.',
      'Building context walks backward from active_leaf_id along parent_id (with HashSet cycle detection) to obtain the active branch message chain.',
    ],
    contracts: [
      {
        symbol: 'JsonlSessionStore',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: 'Manages append-only tree-structured JSONL reads/writes, branch switching, and tail-line self-healing',
      },
      {
        symbol: 'EntryKind',
        kind: 'Enum',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: 'Defines the five entry types: Header / Message / Compaction / BranchSwitch / Metadata',
      },
      {
        symbol: 'SessionEntry',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: 'Persisted single-line record encapsulating id, parent_id, and timestamp',
      },
    ],
    decisions: [
      {
        question: 'Why insist on JSONL as the sole source of truth instead of storing all messages directly in SQLite?',
        choice: 'Store the full session tree in JSONL and use SQLite only as a disposable, rebuildable derived index',
        rationale: 'Plain-text JSONL is human-readable, inspectable with jq/grep, naturally friendly to Git/backups, and crashes affect at most the final line.',
        tradeOff: 'Full-text keyword search across history requires pairing with SQLite FTS5 (next milestone s06) for speed.',
      },
    ],
  },
};
