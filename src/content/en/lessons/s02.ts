import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S02: LessonContent = {
  id: 's02',
  layer: 'L1',
  milestoneId: 's03',
  title: 'Tool Use',
  subtitle: 'Without changing a single line of the main loop: abstract new capabilities into a standardized Trait and deterministic dispatch map—one Handler equals one new tool',
  motto: 'Adding a tool means adding one handler — the loop stays fixed while capabilities scale linearly with the tool table.',
  oneLineInsight:
    'An Agent’s capability boundary is defined not by the model alone, but by its tool registry: implement the unified Tool trait, register it into a deterministic ToolRegistry, and the main loop dispatches by name with parallel reads and safe writes without a single code change.',
  keySymbols: ['Tool', 'ToolRegistry', 'ConcurrencyMode', 'ReadTool', 'EditTool', 'BashTool'],
  coreSkeleton: `// ToolRegistry uses BTreeMap to guarantee stable export order and prevent Prompt Cache thrashing
pub struct ToolRegistry {
    tools: BTreeMap<String, Arc<dyn Tool>>,
}

async fn dispatch_tool(registry: &ToolRegistry, call: &ToolCall, ctx: &ToolContext) -> ToolOutput {
    let Some(tool) = registry.get(&call.name) else {
        return ToolOutput::error(format!("unknown tool: {}", call.name));
    };
    tool.execute(call.arguments.clone(), ctx).await
}`,
  simulator: {
    title: 'Tool Dispatch & Blind-Write Guard Theater',
    subtitle: 'Click Next to watch the model dispatch read / edit / bash via ToolRegistry and trigger the read-before-write guard',
    stages: ['Model Picks Tool', 'Registry Dispatch', 'Blind-Write Blocked', 'Read-Then-Edit Succeeds', 'Verify & Finish'],
    steps: [
      {
        id: 'tool-1',
        title: '1. Model attempts to call edit without reading the file first',
        caption: 'On turn 1, the model guesses the contents of src/lib.rs and calls edit directly. ToolRegistry routes by name to EditTool.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Change the default timeout_ms in src/lib.rs from 5000 to 10000 and run the tests.',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: edit(path = "src/lib.rs", old_text = "5000", new_text = "10000")',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Dispatch Target', value: 'EditTool::execute', tone: 'accent' },
          { label: 'ConcurrencyMode', value: 'ExclusiveSequential', tone: 'warning' },
          { label: 'ReadFileTracker', value: 'src/lib.rs not recorded', tone: 'danger' },
        ],
        logLine: 'ToolRegistry::get("edit") -> EditTool (ExclusiveSequential)',
      },
      {
        id: 'tool-2',
        title: '2. ReadFileTracker blocks the blind write with a structured error',
        caption: 'EditTool checks WorkspaceContext::read_tracker, sees the file was never read, rejects the write, and feeds the error back as a ToolResult.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Change the default timeout_ms in src/lib.rs from 5000 to 10000 and run the tests.',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: edit(path = "src/lib.rs", ...)',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_01 (is_error)',
            content: 'Error: must call `read` on src/lib.rs before editing it.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Guard Result', value: 'ToolOutput::error', tone: 'danger' },
          { label: 'Disk Writes', value: '0 bytes (untouched)', tone: 'success' },
          { label: 'Loop State', value: 'Error fed back, next turn', tone: 'default' },
        ],
        logLine: 'EditTool rejected blind write -> returned ToolOutput::error',
      },
      {
        id: 'tool-3',
        title: '3. Model self-corrects: calls read first to record file hash',
        caption: 'After receiving the error, the model immediately calls read("src/lib.rs"). ReadTool returns numbered lines and records the file hash in read_tracker.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · call_01 (is_error)',
            content: 'Error: must call `read` on src/lib.rs before editing it.',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_02: read(path = "src/lib.rs", offset = 1, limit = 50)',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_02',
            content: '12 | pub const DEFAULT_TIMEOUT_MS: u64 = 5000;',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'ConcurrencyMode', value: 'ReadOnlyParallel', tone: 'accent' },
          { label: 'ReadFileTracker', value: 'fnv1a_64(src/lib.rs) recorded', tone: 'success' },
          { label: 'Toolset', value: '6+2 Golden Tools', tone: 'default' },
        ],
        logLine: 'ReadTool recorded content hash for src/lib.rs',
      },
      {
        id: 'tool-4',
        title: '4. Retry edit atomically on disk, then verify with bash',
        caption: 'EditTool verifies the hash matches, applies the exact or fuzzy-indent replacement in memory, and writes atomically; the model then runs bash to verify tests pass before summarizing.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_03: edit("src/lib.rs", "5000", "10000") -> +1 -1 Unified Diff',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_04: bash(command = "cargo test") -> ok (12 passed)',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: 'Read line 12 of src/lib.rs, updated DEFAULT_TIMEOUT_MS to 10000, and verified with cargo test (12 passed).',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Write Mode', value: 'atomic_write_file', tone: 'success' },
          { label: 'Bash Isolation', value: 'PGID timeout cleanup', tone: 'accent' },
          { label: 'Loop Outcome', value: 'Completed', tone: 'success' },
        ],
        logLine: 'EditTool committed atomically; BashTool passed 12 tests',
      },
    ],
  },
  problem: {
    summary:
      'Giving an Agent only a single catch-all bash tool can theoretically do anything, but in engineering practice it quickly hits four walls:',
    painPoints: [
      'Fragile edits: editing large files with sed/cat frequently breaks indentation and quotes, making partial rollback difficult and yielding no clean Unified Diff on failure.',
      'Blind overwrites: models often overwrite files without reading them first, or after external edits have changed the file on disk, silently clobbering code.',
      'Loop bloat & cache busting: adding a match arm to the main loop for every new tool bloats the core loop, and any shift in tool ordering invalidates the prefix cache.',
      'Parallel races & process leaks: executing multiple tool calls in one turn without read/write isolation causes state races, while killing only the parent bash process on timeout or cancellation leaks child processes as orphans.',
    ],
  },
  solution: {
    summary:
      'Keep the s01 main loop completely untouched and organize the tool system around "6+2 Golden Toolset + Read-Before-Write + Unified Deterministic Registry + Concurrency & Process Isolation":',
    keyIdeas: [
      '6+2 Golden Toolset & structured editing: split capabilities into read/write/edit/bash/glob/grep plus ask_user/subagent; EditTool takes a flat { path, old_text, new_text, replace_all? } schema, validates uniqueness and applies the replacement in memory first (falling back to fuzzy indentation matching if exact match fails), commits via temp-file atomic rename, and returns a clean Unified Diff.',
      'ReadFileTracker blind-write & conflict guard: ReadTool records file paths and content hashes in ReadFileTracker while returning numbered lines; EditTool and WriteTool must verify the file was read and its hash has not drifted before writing.',
      'Unified Tool Trait & BTreeMap deterministic registry: every tool implements name / parameters_schema / execute so new tools register into ToolRegistry without touching the main loop; ToolRegistry deliberately uses BTreeMap instead of HashMap so exported tools[] stay in identical alphabetical order, protecting the Prompt Cache.',
      'Safe-by-default ConcurrencyMode & PGID process-group cleanup: ConcurrencyMode defaults conservatively to ExclusiveSequential, with only pure read-only tools (read/grep/glob) opting into ReadOnlyParallel; BashTool spawns each command in its own PGID process group so timeouts or cancellations reap the entire descendant tree.',
    ],
  },
  walkthrough: [
    {
      heading: '1. Lock tool export order with BTreeMap',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        'In ToolRegistry, tools are stored by name in a BTreeMap<String, Arc<dyn Tool>>. Regardless of registration order at startup, the tools[] array sent to the LLM always remains in stable alphabetical order.',
      pitfall:
        'Using the standard library HashMap randomizes HashSeed on every process launch, shuffling tools[] and busting your expensive Prompt Cache.',
    },
    {
      heading: '2. ReadFileTracker: read-before-edit and external conflict detection',
      filePath: 'crates/orangeagent-harness/src/tools/read.rs',
      explanation:
        'While returning line-numbered contents, ReadTool records the path and content hash in WorkspaceContext::read_tracker. Subsequent EditTool or WriteTool overwrites must validate that record and immediately reject if the file was modified externally.',
      pitfall:
        'Never feed binary files into context: ReadTool sniffs the first 8KB for NUL bytes and immediately rejects binary files with a clear hint.',
    },
    {
      heading: '3. Flat-schema fuzzy indentation editing & PGID-safe Shell',
      filePath: 'crates/orangeagent-harness/src/tools/edit.rs',
      explanation:
        'EditTool exposes a strict flat { path, old_text, new_text, replace_all? } schema (with additionalProperties: false), validates uniqueness and applies the replacement in memory first (falling back to whitespace-trimmed indentation matching while preserving original file indentation and line endings), then commits via temp-file atomic rename. BashTool spawns each command in its own PGID so timeouts or cancellations reap the entire child tree.',
      pitfall:
        'If old_text matches multiple locations and replace_all: true is not explicitly set, EditTool must reject with an ambiguity error instead of guessing the first match; all checks and replacements happen in memory before atomic swap.',
    },
  ],
  changesFromPrev: [
    'Introduced the Tool trait and BTreeMap-backed deterministic ToolRegistry while keeping the s01 main loop unchanged.',
    'Shipped the 6+2 golden toolset (read/write/edit/bash/glob/grep + ask_user/subagent) and ReadFileTracker blind-write guard.',
  ],
  tryIt: {
    description: 'Run the toolset tests to verify fuzzy indentation editing, blind-write blocking, and PGID timeout cleanup:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-harness tools::',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/tools/router.rs',
      'codex-rs/core/src/tools/parallel.rs',
      'codex-rs/apply-patch/src/lib.rs',
    ],
    keySymbols: [
      'ToolRouter',
      'ToolCall',
      'ToolCallRuntime',
      'handle_tool_call_with_source',
      'ApplyPatchArgs',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/tools/router.rs',
        url: codexBlobUrl('codex-rs/core/src/tools/router.rs'),
      },
      {
        label: 'codex-rs/core/src/tools/parallel.rs',
        url: codexBlobUrl('codex-rs/core/src/tools/parallel.rs'),
      },
      {
        label: 'codex-rs/apply-patch/src/lib.rs',
        url: codexBlobUrl('codex-rs/apply-patch/src/lib.rs'),
      },
    ],
    howCodexWorks: [
      'In OpenAI Codex (`codex-rs`), model-emitted tool calls are parsed by `ToolRouter` into source-tagged `ToolCall`s (distinguishing regular functions, MCP tools, and custom tools) before being dispatched by `ToolCallRuntime`.',
      'For concurrency control, rather than slicing tool calls into contiguous batches in the main loop, Codex maintains an `Arc<RwLock<()>>` (`parallel_execution`) inside `ToolCallRuntime`. When `router.tool_supports_parallel(&call)` is true, callers acquire a shared `.read()` lock; non-parallel mutating tools acquire an exclusive `.write()` lock, forming a natural barrier.',
      'For file editing, Codex extracts patching into a standalone `codex-apply-patch` crate: the model emits a Unified-Diff-like multi-file patch (`*** Begin Patch`), which a dedicated parser validates and applies across adds, deletes, renames, and updates. OrangeAgent instead uses structured JSON tools (`edit` / `write`) paired with `ReadFileTracker` to enforce read-before-write for general Function Calling models.',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/tools/parallel.rs',
      code: `let supports_parallel = router.tool_supports_parallel(&call);
let lock = Arc::clone(&self.parallel_execution);
let guard = if supports_parallel {
    Either::Left(
        lock.read()
            .instrument(trace_span!("tool_dispatch.parallel_lock"))
            .await,
    )
} else {
    Either::Right(
        lock.write()
            .instrument(trace_span!("tool_dispatch.exclusive_lock"))
            .await,
    )
};`,
    },
    architectureContrast: [
      {
        dimension: 'Concurrency Admission',
        orangeAgent: 'Tools declare ConcurrencyMode; main loop batches contiguous read-only calls into join_all',
        codexCli: 'ToolCallRuntime dynamically acquires tokio::sync::RwLock<()> read/write locks',
      },
      {
        dimension: 'Code Editing Primitive',
        orangeAgent: 'Flat structured edit/write JSON tools (old_text/new_text) + in-memory fuzzy indent match + ReadFileTracker',
        codexCli: 'Dedicated apply-patch crate parsing a free-form multi-file patch protocol',
      },
      {
        dimension: 'Registry Determinism',
        orangeAgent: 'BTreeMap guarantees consistent alphabetical ToolDefinition export order',
        codexCli: 'ToolRegistry dynamically assembles and caches tool lists based on configured capabilities',
      },
    ],
    tradeOffs: [
      'Codex’s `RwLock` + `apply-patch` excels at high-throughput async task streams and models specifically trained on its patch format, editing across multiple files in one shot;',
      'OrangeAgent’s `ReadFileTracker` + structured `edit` is friendlier to general open-source and commercial models, catching blind writes and external edit conflicts at the tool layer with clear error messages.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Model returns ToolCall (name + JSON arguments); main loop schedules batches by ConcurrencyMode.',
      'ToolRegistry::get(name) looks up the Arc<dyn Tool>, returning a structured unknown-tool error on miss.',
      'EditTool/WriteTool verify ReadFileTracker hash consistency, apply replacements in memory, write atomically, and return a Unified Diff.',
    ],
    contracts: [
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: 'Unified interface for tool name, schema, concurrency mode, and async execution',
      },
      {
        symbol: 'ToolRegistry',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: 'BTreeMap-backed deterministic tool registry and name-based router',
      },
      {
        symbol: 'ReadTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/read.rs',
        responsibility: 'Paginated line-numbered UTF-8 reader that records hashes in ReadFileTracker',
      },
      {
        symbol: 'EditTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/edit.rs',
        responsibility: 'Enforces read-before-write, uniqueness/fuzzy-indentation matching, and atomic disk writes',
      },
    ],
    decisions: [
      {
        question: 'Why does ConcurrencyMode default to ExclusiveSequential instead of ReadOnlyParallel?',
        choice: 'Default conservatively to sequential; read-only tools must explicitly opt in to parallelism',
        rationale: 'Prevents future developers from accidentally introducing concurrent write races if they forget to override concurrency_mode().',
        tradeOff: 'A newly added read-only tool that forgets to declare ReadOnlyParallel misses out on parallel batching.',
      },
    ],
  },
};
