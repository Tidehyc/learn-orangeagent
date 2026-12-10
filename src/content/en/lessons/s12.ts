import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S12: LessonContent = {
  id: 's12',
  layer: 'L5',
  milestoneId: 's13',
  title: 'Skills, Hooks & MCP',
  subtitle: 'Progressive-disclosure skills, deterministic external Hooks, and BM25 lazy-loaded MCP tools: unbounded extensibility while the static prefix stays rock-solid',
  motto: 'Load skills on demand, index MCP lazily, enforce hooks deterministically — load capabilities on demand while keeping prefix cache rock-solid.',
  oneLineInsight:
    'Stuffing dozens of SKILL.md files and hundreds of external MCP tools into the first-turn system prompt and tools[] blows up the context window and invalidates the Prompt Cache whenever plugins change. Combining two-tier progressive disclosure (skill summaries + on-demand read) with a BM25 lazy-loaded tool index (tool_search) and deterministic Hooks delivers unlimited extensibility without sacrificing cache stability.',
  keySymbols: ['SkillMetadata', 'SkillCatalog', 'Bm25ToolIndex', 'McpToolEntry', 'HookPhase'],
  coreSkeleton: `// 1. Skills: inject only YAML frontmatter summaries at startup; model loads body via read(SKILL.md) on demand
// 2. MCP: when external tools > 8, index them with Okapi BM25; main tools[] exposes only stable tool_search + tool_call
let hits = bm25_index.search("postgres query", None, 5);

// 3. Hooks: trigger external Shell/HTTP at lifecycle checkpoints (FailOpen vs FailClosed)
if let HookDecision::Deny(reason) = hooks.dispatch(&event).await {
    return ToolOutput::error(reason);
}`,
  simulator: {
    title: 'Progressive Disclosure & BM25 Lazy-Loading Theater',
    subtitle: 'Click Next to watch 50 MCP tools and 20 Skills get activated on demand without bloating the static prefix',
    stages: ['Static Catalog Idle', 'BM25 Search MCP', 'Read Skill On Demand', 'Hook Validation Gate', 'Clean Finish'],
    steps: [
      {
        id: 'ext-1',
        title: '1. Startup: 50 MCP tools indexed in BM25; 20 Skills inject only one-line summaries',
        caption: 'The main tools[] array holds only the 6+2 core tools plus tool_search and tool_call—no matter how many MCP servers are attached, tools[] stays constant in byte size.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix · Constant Size',
            content: '<available_skills> 20 one-line summaries (1.1 KB) | tools[]: 6+2 + tool_search + tool_call (0 external MCP bloat)',
            isNew: true,
          },
          {
            role: 'user',
            label: 'User',
            content: 'Inspect the indexes on the users table in our staging Postgres DB, and write a migration script following team conventions.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'External MCP Tools', value: '50 (indexed in BM25)', tone: 'accent' },
          { label: 'Prefix Overhead', value: '+0 bytes (cache-safe)', tone: 'success' },
          { label: 'Skill Disclosure', value: 'Metadata Only', tone: 'default' },
        ],
        logLine: 'Bm25ToolIndex indexed 50 MCP tools; static prefix frozen',
      },
      {
        id: 'ext-2',
        title: '2. Model calls tool_search to retrieve Postgres-related MCP tools',
        caption: 'Bm25ToolIndex scores name/server/description/schema using Okapi BM25 and returns only the top 2 relevant tool definitions in ToolResult.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: tool_search(query = "postgres sql schema index")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Bm25SearchHit (Top 2)',
            content: '1. mcp__postgres__inspect_schema (score: 6.42)\n2. mcp__postgres__run_readonly_sql (score: 5.18)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'BM25 Algorithm', value: 'Okapi (k1=1.5, b=0.75)', tone: 'default' },
          { label: 'Recalled Tools', value: '2 / 50 (saves 96% Schema)', tone: 'success' },
          { label: 'Main tools[]', value: 'Untouched (cache hit)', tone: 'success' },
        ],
        logLine: 'Bm25ToolIndex::search("postgres sql") -> 2 hits',
      },
      {
        id: 'ext-3',
        title: '3. Model calls read("skills/db-migration/SKILL.md") on demand',
        caption: 'After spotting the db-migration skill in the summary list, the model reads its full body only when needed instead of preloading it into the system prompt.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_02: read(path = ".orangeagent/skills/db-migration/SKILL.md")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Skill Body Loaded',
            content: '# DB Migration Skill\n1. All DDL must include concurrent index options and a rollback script...',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Skill Scope', value: 'WorkspaceLocal > UserGlobal', tone: 'accent' },
          { label: 'On-Demand Load', value: 'Loaded 1 matching body only', tone: 'success' },
          { label: 'Prefix Cache', value: '100% stable', tone: 'success' },
        ],
        logLine: 'Loaded SKILL.md body on demand via ReadTool',
      },
      {
        id: 'ext-4',
        title: '4. BeforeToolUse Hook deterministically validates the migration script',
        caption: 'Before writing the migration file, an external Shell Hook (FailClosed) checks for forbidden table-locking SQL, followed by AfterToolUse LSP diagnostics.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Hook · BeforeToolUse (FailClosed)',
            content: 'run("scripts/check-migration.sh") -> exit 0 (Allow) | LSP diagnostics -> 0 errors',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: 'Inspected the users table indexes via MCP and generated a lock-free concurrent migration script following db-migration conventions; Hook and LSP checks passed.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Hook Policy', value: 'FailClosed (safety gate)', tone: 'accent' },
          { label: 'LSP Feedback', value: '0 errors / 0 warnings', tone: 'success' },
          { label: 'Extension Isolation', value: 'Main prefix never broken', tone: 'success' },
        ],
        logLine: 'HookPhase::BeforeToolUse allowed; task completed',
      },
    ],
  },
  problem: {
    summary:
      'Modern coding agents often integrate team conventions (Skills), dozens of external services (MCP), and compliance scripts (Hooks). Naive "eager flat loading" or "mid-session insertion" immediately hits three bottlenecks:',
    painPoints: [
      'Heavy Skill bodies bloat context & break cache if injected dynamically: concatenating every SKILL.md into the startup System Prompt wastes context, while dynamically inserting skills mid-session shatters the Prompt Cache preserved in s05.',
      'Dumping 50 MCP tools into tools[] wastes tokens & causes selection errors: loading dozens of JSON schemas upfront burns tens of thousands of tokens on turn 1 and confuses the model, while adding/removing tools[] mid-session also busts the prefix cache.',
      'Prompt-only reminders are unreliable: relying on prompt instructions to remind the model to run lint, security checks, or verify diagnostics fails easily; engineering guardrails require deterministic mechanisms.',
    ],
  },
  solution: {
    summary:
      'Combine "progressive Skills + BM25 MCP lazy loading + deterministic Hooks" to channel unlimited extensibility through a fixed-size static prefix:',
    keyIdeas: [
      'Two-tier progressive Skills: `SkillCatalog` scans user-global and workspace-local `SKILL.md` files (max depth 4), writing only sorted YAML frontmatter `name`/`description` and path into the static summary at startup; the full body is loaded on demand via `ReadTool`, saving tokens with zero prefix drift.',
      'MCP Okapi BM25 lazy loading: when external MCP tools exceed the threshold (`> 8`), `ToolRegistry` stays frozen while an in-memory `Bm25ToolIndex` serves search-then-call through a fixed interface, keeping `tools[]` byte-identical across turns.',
      'External Shell / HTTP Hooks (paired with LSP diagnostics): attach scripts or webhooks to `BeforeTurn` / `BeforeToolUse` / `AfterToolUse`, configured as `FailOpen` (warn and proceed) or `FailClosed` (block on failure) based on criticality, alongside deterministic LSP diagnostic feedback.',
    ],
  },
  walkthrough: [
    {
      heading: '1. SkillCatalog: Summaries Only, Body Read On Demand',
      filePath: 'crates/orangeagent-harness/src/skills.rs',
      explanation:
        'SkillDiscoveryConfig scans SKILL.md files across UserGlobal and WorkspaceLocal directories, recording body_start_line and display_path. Rendering the system prompt outputs only a sorted minimal list; the model calls read(path) when it needs a specific skill\'s instructions.',
      pitfall:
        'When skills share the same name, WorkspaceLocal must deterministically override UserGlobal so project rules take precedence over personal defaults.',
    },
    {
      heading: '2. Bm25ToolIndex: Auto-Switch to Lazy Loading Above 8 External Tools',
      filePath: 'crates/orangeagent-harness/src/mcp/bm25.rs',
      explanation:
        'McpToolEntry normalizes external tools as `mcp__<server>__<tool>`. When total count > 8, Bm25ToolIndex indexes tool names, server names, descriptions, and schema fields with Okapi BM25 (k1=1.5, b=0.75). The model searches before calling, saving tokens without ever mutating the main ToolRegistry prefix.',
      pitfall:
        'Sanitize external server and tool names (sanitize_tool_segment) so hyphens, spaces, or slashes do not produce invalid function names.',
    },
  ],
  changesFromPrev: [
    'Implemented SKILL.md scanning and two-tier progressive disclosure (skills.rs), external Shell/HTTP Hooks (hooks.rs), and LSP diagnostics integration (lsp.rs).',
    'Built the Okapi BM25 lazy-loading index for MCP tools (mcp/bm25.rs), preventing external tool growth from breaking Prompt Cache.',
  ],
  tryIt: {
    description: 'Run Skills progressive disclosure, Hook policy, and MCP BM25 index tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-harness skills && cargo test -p orangeagent-harness mcp::bm25',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/skills/src/loading.rs',
      'codex-rs/hooks/src/lib.rs',
      'codex-rs/rmcp-client/src/rmcp_client.rs',
    ],
    keySymbols: [
      'HOOK_EVENT_NAMES',
      'HOOK_EVENT_NAMES_WITH_MATCHERS',
      'RmcpClient',
    ],
    githubLinks: [
      {
        label: 'codex-rs/hooks/src/lib.rs',
        url: codexBlobUrl('codex-rs/hooks/src/lib.rs'),
      },
      {
        label: 'codex-rs/skills/src/loading.rs',
        url: codexBlobUrl('codex-rs/skills/src/loading.rs'),
      },
      {
        label: 'codex-rs/rmcp-client/src/rmcp_client.rs',
        url: codexBlobUrl('codex-rs/rmcp-client/src/rmcp_client.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) splits its extension system into dedicated crates: `codex-skills` handles multi-root discovery and `SKILL.md` caching; `codex-hooks` defines 14 lifecycle events (`PreToolUse`, `PostToolUse`, `PreCompact`, `SessionStart`, etc., 9 of which support tool-name matchers); and `codex-rmcp-client` implements an official Rust MCP client (`RmcpClient`) with OAuth support.',
      'Both designs share the same core philosophy: **never preload full Skill bodies into prompts** and **guard critical lifecycle points with deterministic Hooks**. OrangeAgent additionally builds in an Okapi BM25 lazy-loading index (`Bm25ToolIndex`) for large external MCP toolsets, driving external schema impact on the main prefix cache to zero.',
    ],
    codexSnippet: {
      filename: 'codex-rs/hooks/src/lib.rs',
      code: `pub const HOOK_EVENT_NAMES: [&str; 14] = [
    "PreModelRequest", "PostModelRequest",
    "PreToolUse", "PermissionRequest", "PostToolUse",
    "PreCompact", "PostCompact",
    "SessionStart", "SessionEnd",
    "UserPromptSubmit", "SubagentStart", "SubagentStop",
    "Stop", "Interrupt",
];`,
    },
    architectureContrast: [
      {
        dimension: 'MCP Tool Scaling',
        orangeAgent: 'Auto-indexes into Bm25ToolIndex above 8 tools; main tools[] stays constant',
        codexCli: 'codex-rmcp-client (RmcpClient) full protocol stack + OAuth support',
      },
      {
        dimension: 'Hook Event System',
        orangeAgent: 'Shell / HTTP Hooks + FailOpen / FailClosed policies',
        codexCli: '14 standard Hook events (9 with matchers) covering model/tool/compact/session',
      },
      {
        dimension: 'Skill Loading',
        orangeAgent: 'SkillCatalog scans frontmatter summaries; body loaded on demand via ReadTool',
        codexCli: 'codex-skills multi-root discovery and cached loading',
      },
    ],
    tradeOffs: [
      'Codex\'s 14-event Hook system and OAuth MCP client offer broad ecosystem completeness out of the box for enterprise remote MCP servers;',
      'OrangeAgent\'s `Bm25ToolIndex` lazy loading saves even more context and preserves Prompt Cache when attaching large numbers of local/dev MCP tools.',
    ],
  },
  deepDive: {
    dataFlow: [
      'At startup, SkillCatalog scans global and workspace SKILL.md summaries, and Bm25ToolIndex is built if external MCP tools > 8.',
      'The model locates target skills or tools via summaries/BM25, then reads the skill body or invokes external tools on demand.',
      'Hooks run deterministic external scripts (FailOpen/FailClosed) before/after tool calls, while LSP supplies post-write diagnostics.',
    ],
    contracts: [
      {
        symbol: 'SkillCatalog',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/skills.rs',
        responsibility: 'Scans and renders progressive-disclosure SKILL.md metadata catalogs',
      },
      {
        symbol: 'Bm25ToolIndex',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/mcp/bm25.rs',
        responsibility: 'Indexes external MCP tools with Okapi BM25 for lazy-loaded search',
      },
      {
        symbol: 'HookPhase',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/hook.rs',
        responsibility: 'Defines lifecycle interception points with FailOpen / FailClosed verdicts',
      },
    ],
    decisions: [
      {
        question: 'Why switch to BM25 lazy loading above 8 external MCP tools instead of registering them all in ToolRegistry?',
        choice: 'Keep main tools[] fixed and search external tools on demand via Bm25ToolIndex',
        rationale: 'External MCP servers often expose dozens of tools; eager injection wastes tokens and breaks Prompt Cache whenever plugins are toggled.',
        tradeOff: 'The model needs one extra search call before invoking an unfamiliar MCP tool for the first time.',
      },
    ],
  },
};
