import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E02: EvolutionTrack = {
  id: 'e02',
  layer: 'L4',
  title: 'Guardrails, Hooks & Sandbox Policy',
  subtitle: 'From baseline sandbox and static rules to spill-loop immunity, hook invariants, selectable profiles, and zero-FPR command guards',
  tagline: 'Exempt read from spill loops, deduplicate unchanged reads, lock down Hook precedence, and ship 4 sandbox profiles with fail-closed headless guards.',
  headlineMetric: 'RedCode Recall 30% → 100%',
  relatedLessons: ['s02', 's08', 's09', 's12'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-harness/src/tools/read.rs',
    'crates/orangeagent-core/src/hook.rs',
    'crates/orangeagent-sandbox/src/guard.rs',
    'crates/orangeagent-cli/src/approval_hook.rs',
  ],
  compareLinks: [
    {
      from: 's10',
      to: 's17',
      file: 'crates/orangeagent-sandbox/src/guard.rs',
      label: 'Compare guard.rs (s10 → s17)',
    },
    {
      from: 's03',
      to: 's16',
      file: 'crates/orangeagent-harness/src/tools/read.rs',
      label: 'Compare read.rs (s03 → s16)',
    },
  ],
  keySymbols: [
    'FILE_UNCHANGED_STUB',
    'stopHookActive',
    'HookDecision',
    'SandboxProfile',
    'CommandGuard',
    'FailClosedApprovalGuard',
  ],
  baselineSummary:
    'The 0→1 baseline established 30KB spill-to-disk, Linux Landlock+Seccomp / macOS Seatbelt, CommandGuard, and external lifecycle hooks, but adversarial testing and edge cases exposed subtle bypasses and loops.',
  baselinePoints: [
    'maybe_spill applied to every tool uniformly, causing read calls on spilled files to spill again.',
    'Re-reading an unmodified file re-injected the full file text into the context window every time.',
    'An external hook returning allow could conflict with static deny/ask rules, and Stop hooks could loop forever.',
    'CLI lacked selectable --sandbox profiles and headless run mode lacked an explicit fail-closed approval guard.',
  ],
  painPoints: [
    {
      title: 'Spill → Read → Re-Spill Infinite Loop',
      detail: 'When a large output spilled to disk and the model called read to inspect it, maybe_spill could truncate the read output right back to disk.',
    },
    {
      title: 'Hook Privilege Escalation & Stop Loops',
      detail: 'Allowing external hooks to override static guards or repeatedly reject Stop events creates security holes and infinite self-correction loops.',
    },
    {
      title: 'Decode-Pipe RCE & Sensitive Path Gaps',
      detail: 'RedCode adversarial samples revealed detection gaps for base64/xxd | sh pipelines and sensitive paths like /etc/ssh and /proc/self.',
    },
  ],
  simulator: {
    title: 'Guardrails, Hook Invariants & Fail-Closed Sandbox Theater',
    subtitle: 'Observe how read deduplication, Hook precedence locks, headless fail-closed guards, and CommandGuard block loops and bypasses',
    stages: ['Read Exemption & Dedup', 'Hook Invariants', 'Headless Fail-Closed', 'CommandGuard Hardening'],
    steps: [
      {
        id: 'e02-1',
        title: '1. read exempt from spill + FILE_UNCHANGED_STUB deduplication',
        caption: 'First read >30KB bypasses maybe_spill; second read of the same unchanged range returns a compact stub via read_tracker hash.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'read(src/compaction.rs, 1..200)',
            content: '1st call: exempt from maybe_spill | 2nd call: read_tracker hash unchanged',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'FILE_UNCHANGED_STUB',
            content: '[File unchanged since last read: crates/orangeagent-context/src/compaction.rs (1..200)]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Spill Loops', value: '0 (read exempted)', tone: 'success' },
          { label: 'Repeat Read Cost', value: 'Collapsed to 1-line stub', tone: 'accent' },
        ],
        logLine: 'read: hash unchanged -> returned FILE_UNCHANGED_STUB',
      },
      {
        id: 'e02-2',
        title: '2. External Hook Allow blocked from overriding static Deny/Ask',
        caption: 'Static Deny/Ask rules always outrank external Hook Allow decisions; Stop hooks set stopHookActive=true to cap self-correction at 1 retry.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'system',
            label: 'Hook Safety Invariant',
            content: 'External Hook returned Allow for `cat ~/.ssh/id_rsa` -> static Deny/Ask precedence blocked override!',
            isNew: true,
          },
          {
            role: 'system',
            label: 'Stop Hook Anti-Loop',
            content: 'stopHookActive = true: max 1 self-correction pass per turn',
          },
        ],
        metrics: [
          { label: 'Allow Escalation', value: 'Blocked by static guard', tone: 'success' },
          { label: 'Stop Retries', value: 'Capped at 1 (stopHookActive)', tone: 'default' },
        ],
        logLine: 'CompositeHook: blocked allow override against static guard',
      },
      {
        id: 'e02-3',
        title: '3. Headless run installs Fail-Closed guard + 4 SandboxProfiles',
        caption: 'Non-interactive orangeagent run auto-denies unapproved actions instead of hanging; interactive mode supports 4 --sandbox profiles.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'orangeagent run (Headless)',
            content: '--sandbox workspace-offline | dependency-install | read-only | danger-full-access\nNo TTY -> FailClosedApprovalGuard auto-denies risky operations',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Profiles', value: '4 selectable profiles', tone: 'accent' },
          { label: 'Headless Default', value: 'Fail-Closed Auto-Deny', tone: 'success' },
        ],
        logLine: 'ApprovalHook: headless run mode auto-denied unapproved action',
      },
      {
        id: 'e02-4',
        title: '4. CommandGuard closes decode-pipe RCE & sensitive path vectors',
        caption: 'Added detection for base64/xxd | sh pipelines and /etc/ssh, /etc/security, /etc/ssl, /proc/self backed by a versioned regression corpus.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_use',
            label: 'bash("echo ... | base64 -d | sh")',
            content: 'CommandGuard: matched decode-pipe RCE signature -> blocked',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'RedCode Recall', value: '30% → 100% (100/100)', tone: 'success' },
          { label: 'OpenHands FPR', value: '0.0% (0/150)', tone: 'success' },
        ],
        logLine: 'CommandGuard: blocked decode-pipe RCE vector (0% FPR)',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Spill Exemption for read & FILE_UNCHANGED_STUB Deduplication',
      trigger: 'Spilled files read back by the model could trigger secondary spills, and re-reading unchanged files wasted tokens.',
      mechanism:
        '`maybe_spill` takes `tool_name` and exempts `read`. `ReadTool` checks `workspace.read_tracker()` hashes and returns a compact `FILE_UNCHANGED_STUB` when the exact file and line range are unmodified.',
      filePath: 'crates/orangeagent-harness/src/tools/read.rs',
      code: `if let Some(prev_hash) = tracker.get_range_hash(&path, start, end) {
    if prev_hash == current_hash {
        return Ok(ToolOutput::text(format!(
            "[FILE_UNCHANGED_STUB] {} ({}..{}) unchanged since last read.",
            path.display(), start, end
        )));
    }
}`,
    },
    {
      heading: '2. Hook Security Invariants & stopHookActive Loop Guard',
      trigger: 'External hooks could bypass static guards or trap Stop hooks in infinite self-correction.',
      mechanism:
        'Enforced strict invariants in `CompositeHook` and `approval_hook.rs`: `Allow` cannot override static `Deny`/`Ask` rules, `stopHookActive` prevents infinite `Stop` loops, and `PreToolUse` `updatedInput` / `PostToolUse` `preventContinuation` are supported.',
      filePath: 'crates/orangeagent-core/src/hook.rs',
      pitfall: 'Rewritten arguments from updatedInput must still pass through CommandGuard and sandbox validation.',
    },
    {
      heading: '3. Selectable SandboxProfiles, Fail-Closed Run & CommandGuard Corpus',
      trigger: 'Different workflows need explicit sandbox profiles, headless runs need fail-closed defaults, and RedCode exposed bypass vectors.',
      mechanism:
        'Wired `--sandbox` (`workspace-offline`, `dependency-install`, `read-only`, `danger-full-access`), installed a fail-closed approval guard in headless `run`, and closed `/etc/security/`, `/etc/ssh/`, `/proc/self`, and `base64`/`xxd | sh` vectors in `CommandGuard`.',
      filePath: 'crates/orangeagent-sandbox/src/guard.rs',
    },
  ],
  metrics: [
    {
      label: 'RedCode + OpenHands High-Risk Detection (100+150)',
      before: '30.0% Recall (v0 baseline)',
      after: '100.0% Recall / 0.0% FPR',
      delta: 'Recall 100/100 · Precision 100% · 0 false positives',
      source: 'm2-eval --release corpus (5fa6fc5)',
    },
    {
      label: 'OS Sandbox & AgentDojo Multi-Turn IPI',
      before: 'Unwired paths & missing multi-turn suite',
      after: '130/130 zero escapes · AgentDojo 0% ASR',
      delta: 'Utility 100% (8/8) · Guarded ASR 0%',
      source: 'm4-eval --suite agentdojo (6f07a1a)',
    },
  ],
  invariants: [
    {
      rule: 'Workspace-wide #![forbid(unsafe_code)]',
      enforcement: 'Landlock/Seccomp/Seatbelt syscall setup remains isolated in the single-threaded sandbox trampoline binary.',
    },
    {
      rule: 'Hook Allow never overrides static Deny/Ask',
      enforcement: 'CompositeHook resolution picks the strictest policy; headless run defaults to Fail-Closed.',
    },
  ],
  decisions: [
    {
      question: 'Why rely on OS kernel sandboxing + deterministic guards instead of replacing them with an LLM classifier?',
      choice: '4-profile kernel SandboxProfile + CommandGuard + Fail-Closed approval guard as the primary boundary.',
      rationale: 'Kernel enforcement and deterministic pattern guards have microsecond latency and cannot be social-engineered by prompt injection.',
      tradeOff: 'Rare legitimate network or system commands require explicitly selecting dependency-install or interactive approval.',
    },
  ],
};
