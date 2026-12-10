import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S05: LessonContent = {
  id: 's05',
  layer: 'L3',
  milestoneId: 's05',
  title: 'Prompt Cache',
  subtitle: '4-breakpoint rolling cache and static prefix FNV-1a verification: keep every byte of the prefix unchanged to slash long-conversation input costs',
  motto: 'Cache hits are engineered, not hoped for — locking the static prefix and appending dynamic tail notes is the entire secret to cache hits.',
  oneLineInsight:
    'Prompt Cache matches strictly byte-for-byte from the prefix: even inserting a changing timestamp or shuffling tool definitions in the system prompt invalidates the entire cache from that point onward. Lock immutable tools + system at the head, put dynamic state into lightweight tail notes on the user message, and place 4 rolling breakpoints to keep cache hit rates consistently above 90%.',
  keySymbols: ['CachePlan', 'CacheBreakpointSlot', 'CacheTtl', 'StaticPrefixSpec', 'PrefixFingerprint'],
  coreSkeleton: `// Anthropic Messages API supports at most 4 explicit cache_control breakpoints:
// 1. ToolsEnd   2. SystemEnd   3. HistoryPenultimate   4. HistoryLatest
let plan = CachePlan::for_anthropic(has_tools, has_system, &cacheable_indices, CacheTtl::Ephemeral5m);

// Verify the FNV-1a fingerprint of (system, tools) before each turn; warn immediately on drift
match prefix_guard.verify(system_prompt.as_deref(), &tools) {
    PrefixCheck::Pinned(_) | PrefixCheck::Stable(_) => send_with_cache(plan),
    PrefixCheck::Drifted { .. } => warn!("static prefix drifted -> cache busted!"),
}`,
  simulator: {
    title: '4-Breakpoint Rolling Cache & Prefix Guard Theater',
    subtitle: 'Click Next to watch how the 4 cache_control breakpoints roll forward as the conversation grows, and how dynamic content slipping into the System Prompt busts the cache',
    stages: ['Lock Static Prefix', 'Turn 1 Cache Write', 'Turn 2 Rolling Hit', 'Dynamic Tail Isolation', 'Prefix Drift Contrast'],
    steps: [
      {
        id: 'cache-1',
        title: '1. Turn 1: Lock the Tools + System static prefix and place breakpoints #1/#2',
        caption: 'StaticPrefixSpec renders skill summaries in alphabetical order, and ToolRegistry exports tools[] sorted by BTreeMap. FNV-1a records the baseline fingerprint.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix · ToolsEnd + SystemEnd [BP #1, #2]',
            content: 'tools[] (8 tools sorted) + core_instructions + <project_instructions> + <available_skills>',
            isNew: true,
          },
          {
            role: 'user',
            label: 'User · Turn 1 [BP #3]',
            content: 'Check Cargo.toml and optimize the build configuration.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Pinned (fnv1a: 8a4f...)', tone: 'accent' },
          { label: 'Cache Write', value: '3,200 tokens', tone: 'warning' },
          { label: 'Cache Read', value: '0 tokens (cold start)', tone: 'default' },
        ],
        logLine: 'CachePlan: mark_last_tool=true, mark_system=true, msg_idx=[0]',
      },
      {
        id: 'cache-2',
        title: '2. Turn 2: Zero prefix changes—Tools + System + Turn 1 all hit the cache',
        caption: 'New tool results are appended at the tail while breakpoints #3/#4 roll forward to cover the penultimate and latest turns; the first 3,200+ tokens take the cheap Cache Read path.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix [CACHE HIT 100%]',
            content: 'tools[] + system (byte-for-byte identical to Turn 1)',
          },
          {
            role: 'tool_result',
            label: 'Turn 1 History [BP #3 · Penultimate]',
            content: 'read("Cargo.toml") -> [package] name = "demo" ...',
          },
          {
            role: 'user',
            label: 'Turn 2 Append [BP #4 · Latest]',
            content: '<turn_meta>branch=main cwd=/repo</turn_meta>\nTake a look at build.rs as well.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Stable (zero drift)', tone: 'success' },
          { label: 'Cache Read', value: '3,650 tokens (94% hit)', tone: 'success' },
          { label: 'Uncached Input', value: '210 tokens', tone: 'accent' },
        ],
        logLine: 'PrefixCheck::Stable -> 94% cache read hit',
      },
      {
        id: 'cache-3',
        title: '3. Dynamic info goes only in tail notes—never write back to System Prompt',
        caption: 'Volatile details like current time, Git branch status, or memory hints are never inserted into the System Prompt; they are appended as a dynamic tail note right before the current User message.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix [CACHE HIT 100%]',
            content: 'System Prompt stays frozen, with no timestamp / git status',
          },
          {
            role: 'user',
            label: 'Turn 3 Tail Injection [BP #4]',
            content: '<runtime_hint>now=2026-12-08, dirty_files=1</runtime_hint>\nContinue fixing build.rs.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Cache Hit Rate', value: '95%+', tone: 'success' },
          { label: 'TTL Policy', value: 'Ephemeral5m / 1h', tone: 'default' },
          { label: 'PrefixCheck', value: 'Stable', tone: 'success' },
        ],
        logLine: 'Dynamic context appended to tail -> static prefix untouched',
      },
      {
        id: 'cache-4',
        title: '4. Anti-pattern alert: inserting a new skill body mid-session drops cache to zero',
        caption: 'If Turn 4 suddenly injects a full SKILL.md into the System Prompt, PrefixFingerprint immediately detects Drifted, invalidating and recomputing all cached history after that breakpoint.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'PrefixGuard · DRIFTED [CACHE BUSTED!]',
            content: 'system_hash changed: 8a4f... -> c19b... (Never stuff on-demand reads back into System!)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Drifted (Cache Busted)', tone: 'danger' },
          { label: 'Cache Read', value: '0 tokens (full recompute)', tone: 'danger' },
          { label: 'Right Approach', value: 'Load at tail via read tool', tone: 'success' },
        ],
        logLine: 'PrefixCheck::Drifted -> warning emitted, cache invalidated',
      },
    ],
  },
  problem: {
    summary:
      'Coding Agents routinely run 20 to 50 consecutive turns, resending thousands of lines of system instructions, tool schemas, and conversation history on every turn. Without an engineered caching strategy, both bills and time-to-first-token spiral out of control:',
    painPoints: [
      'Unstable static prefix: mixing live timestamps, random UUIDs, or unsorted tools into the System Prompt—or dynamically inserting new tools/docs into the head mid-session—breaks the Prompt Cache on every turn from the point of change.',
      'Growing multi-turn history under breakpoint limits: conversation history expands every turn and must be cached incrementally, yet Anthropic strictly caps requests at 4 cache_control breakpoints.',
      'Silent cache invalidation lacks observability: even a single-byte mutation by another module goes unnoticed until a billing spike shows up days later.',
    ],
  },
  solution: {
    summary:
      'Build a three-part system across orangeagent-ai and orangeagent-context: "frozen static prefix + 4-breakpoint rolling plan + drift fingerprint guard":',
    keyIdeas: [
      'StaticPrefixSpec freezes the head & externalizes tail notes: system instructions, AGENTS.md, and alphabetically sorted Skill summaries are frozen once at session start (full Skill bodies are read on demand, and dynamic workspace state is appended as tail notes on user messages rather than mutating the prefix).',
      'CachePlan 4-breakpoint rolling layout: strictly fits Anthropic\'s 4-breakpoint cap—placing breakpoints at ToolsEnd, SystemEnd, penultimate HistoryPenultimate, and latest HistoryLatest so history caching rolls forward naturally.',
      'PrefixFingerprint real-time guard: computes a 64-bit FNV-1a fingerprint over (system, tools) before each request, surfacing any Drifted state and its root cause immediately.',
    ],
  },
  walkthrough: [
    {
      heading: '1. CachePlan: exact placement of the 4 breakpoints',
      filePath: 'crates/orangeagent-ai/src/cache.rs',
      explanation:
        'Based on whether tools, system, and cacheable message indices are present, CachePlan::for_anthropic assigns the 4 breakpoints to the last Tool, the last System block, and the second-to-last and last history messages. As the conversation grows, the latter two breakpoints naturally roll forward.',
      pitfall:
        'The Anthropic API strictly enforces a maximum of 4 cache_control breakpoints per request; blindly attaching a breakpoint to every message triggers a 400 parameter error.',
    },
    {
      heading: '2. StaticPrefixSpec: deterministic sorting and on-demand loading',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
      explanation:
        'StaticPrefixSpec::render_system_prompt sorts skills alphabetically by name before emitting a lightweight summary list (name + description). Even if filesystem traversal order varies, the rendered system prompt is guaranteed byte-for-byte identical.',
      pitfall:
        'Never put workspace git status or timestamps inside StaticPrefixSpec; dynamic context should be injected as temporary tags at the end of the user message so it can be cleanly stripped on compaction or subsequent turns.',
    },
    {
      heading: '3. PrefixFingerprint: catching silent cache busts with FNV-1a',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
      explanation:
        'Turn 1 computes and pins system_hash and tools_hash. Every subsequent turn re-checks them before sending; as soon as PrefixCheck::Drifted is returned, developers can pinpoint which module quietly mutated the prefix in logs and eval reports.',
      pitfall:
        'JSON serialization key order also affects tools_hash; using BTreeMap (ToolRegistry) in Rust ensures serialized bytes remain completely deterministic.',
    },
  ],
  changesFromPrev: [
    'Implemented CachePlan, CacheTtl (5m / 1h), and Anthropic 4-breakpoint serialization in orangeagent-ai.',
    'Implemented StaticPrefixSpec and the FNV-1a-based PrefixCheck drift guard in orangeagent-context.',
  ],
  tryIt: {
    description: 'Run cache breakpoint planning and prefix fingerprint stability tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-ai cache && cargo test -p orangeagent-context prefix',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/core/src/client.rs',
    ],
    keySymbols: [
      'ModelClient',
      'PromptCacheKey',
      'prompt_cache_key',
      'session_derived_cache_key',
    ],
    githubLinks: [
      {
        label: 'codex-rs/core/src/client.rs',
        url: codexBlobUrl('codex-rs/core/src/client.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) primarily targets the OpenAI Responses API. Because OpenAI uses automatic server-side prefix caching rather than explicit breakpoint markers, Codex focuses on **routing stickiness** and **cache key (`prompt_cache_key`)** control.',
      'In `codex-rs/core/src/client.rs`, `session_derived_cache_key` generates a stable `prompt_cache_key` from `session_id` for the main session; for spawned subagents it concatenates `"{source}:{parent_thread_id}"`, while pairing with `x-codex-turn-state` response headers to route multi-turn requests to the same backend cache node.',
      'Because OrangeAgent must support both Anthropic and OpenAI ecosystems, besides keeping prefix and tool ordering stable, it explicitly orchestrates Anthropic\'s 4 `cache_control` breakpoints (`CachePlan`) and uses `PrefixFingerprint` to catch any prefix drift locally before sending.',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/client.rs',
      code: `fn prompt_cache_key(&self, metadata: &CodexResponsesMetadata) -> Option<String> {
    match &self.prompt_cache_key_policy {
        PromptCacheKey::SessionDerived => Some(self.session_derived_cache_key(metadata)),
        PromptCacheKey::Custom(key) => Some(key.clone()),
        PromptCacheKey::Omit => None,
    }
}

fn session_derived_cache_key(&self, metadata: &CodexResponsesMetadata) -> String {
    if let SessionSource::Internal(source) = &self.state.session_source
        && let Some(parent_thread_id) = metadata.parent_thread_id
    {
        return format!("{source}:{parent_thread_id}");
    }
    metadata.session_id.clone()
}`,
    },
    architectureContrast: [
      {
        dimension: 'Cache Trigger Mechanism',
        orangeAgent: 'Anthropic explicit 4-breakpoint CachePlan (5m / 1h TTL) + frozen static prefix',
        codexCli: 'OpenAI automatic prefix caching + prompt_cache_key and x-codex-turn-state sticky routing',
      },
      {
        dimension: 'Prefix Drift Detection',
        orangeAgent: 'PrefixFingerprint computes local FNV-1a hashes and warns explicitly on Drifted',
        codexCli: 'Records change reasons such as prompt_cache_key_changed in client telemetry',
      },
      {
        dimension: 'Subagent Caching',
        orangeAgent: 'Independent StaticPrefixSpec + on-demand toolset',
        codexCli: 'Derives subagent-specific cache keys via "{source}:{parent_thread_id}"',
      },
    ],
    tradeOffs: [
      'Codex\'s `prompt_cache_key` + sticky routing fits clustered OpenAI inference scheduling well without manual breakpoint management;',
      'OrangeAgent\'s explicit 4-breakpoint plan and local FNV-1a fingerprint guard maximize cache controllability, ensuring high hit rates across Anthropic and multi-provider setups.',
    ],
  },
  deepDive: {
    dataFlow: [
      'At session start, StaticPrefixSpec generates the sorted System Prompt and PrefixFingerprint records baseline hashes.',
      'Before each request, PrefixCheck verifies that the static prefix has not been polluted by dynamic context.',
      'CachePlan::for_anthropic computes the 4 breakpoint positions, which AnthropicProvider injects into the wire JSON.',
    ],
    contracts: [
      {
        symbol: 'CachePlan',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/cache.rs',
        responsibility: 'Generates an Anthropic cache_control layout with at most 4 breakpoints',
      },
      {
        symbol: 'StaticPrefixSpec',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: 'Assembles system instructions, AGENTS.md, and skill summaries in deterministic order',
      },
      {
        symbol: 'PrefixFingerprint',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: 'Computes and verifies 64-bit FNV-1a hashes for system and tools',
      },
    ],
    decisions: [
      {
        question: 'Why not stuff all Skill docs into the System Prompt at startup if caching is cheap?',
        choice: 'Include only sorted Skill names and one-line summaries at startup; read full bodies on demand',
        rationale: 'Bulk injection crowds the effective attention window and inflates every Cache Write cost; on-demand reading keeps the prefix minimal while loading only the skills needed for the current task.',
        tradeOff: 'The model spends 1 extra read call to load the corresponding SKILL.md when it needs a specific skill.',
      },
    ],
  },
};
