import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S09: LessonContent = {
  id: 's09',
  layer: 'L4',
  milestoneId: 's10',
  title: 'Approvals',
  subtitle: 'Deterministic CommandGuard risk classification + tri-state async ApprovalBroker (ApproveOnce / ApproveForSession / Deny with reason feedback)',
  motto: 'Gate high-risk intent, never spam the user — let safe actions pass silently, and suspend high-risk actions on oneshot approval.',
  oneLineInsight:
    'If every read-only command pops up a confirmation dialog, developers quickly suffer "approval fatigue" and blindly click allow on everything; using a deterministic CommandGuard to auto-allow low-risk reads while suspending only high-risk or irreversible commands on a oneshot tri-state approval (ApproveOnce / ApproveForSession / Deny) strikes the optimal balance between safety and velocity.',
  keySymbols: ['ApprovalBroker', 'ApprovalDecision', 'ApprovalOutcome', 'PendingApproval', 'CommandGuard'],
  coreSkeleton: `pub enum ApprovalDecision {
    ApproveOnce,
    ApproveForSession { rule_key: String }, // Cache rule_key so matching commands pass without re-prompting in this session
    Deny { reason: String },              // Feed denial reason back as ToolResult so the model can adapt
}

// When CommandGuard hits a high-risk rule, suspend on a oneshot channel awaiting TUI/ACP frontend decision
let (pending, rx) = PendingApproval::channel(req);
sender.send(pending)?;
let decision = tokio::select! { _ = cancel.cancelled() => return Cancelled, d = rx => d? };`,
  simulator: {
    title: 'Tri-State Async Approval & Risk Classification Simulator',
    subtitle: 'Click Next to observe how read-only commands pass silently without interruption, while high-risk commands suspend via oneshot, cache session rules, or feed denial reasons back to the model',
    stages: ['Low-Risk Pass-Through', 'High-Risk Rule Hit', 'Suspend Awaiting Decision', 'Session Allowlist Reuse', 'Deny & Feed Back to Model'],
    steps: [
      {
        id: 'app-1',
        title: '1. Low-risk read-only command (git status) passes silently',
        caption: 'CommandGuard performs deterministic lexical/rule evaluation, classifies git status as Allow, and returns Allowed immediately without bothering the user.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: bash(command = "git status --short")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · CommandGuard Allowed',
            content: ' M src/main.rs',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'CommandGuard', value: 'Allow (silent pass-through)', tone: 'success' },
          { label: 'Prompts Shown', value: '0', tone: 'success' },
          { label: 'ApprovalOutcome', value: 'Allowed', tone: 'default' },
        ],
        logLine: 'CommandGuard("git status --short") -> Allow -> Allowed',
      },
      {
        id: 'app-2',
        title: '2. High-risk command (cargo publish / rm -rf) suspends awaiting oneshot approval',
        caption: 'CommandGuard detects an irreversible/high-risk operation; ApprovalBroker constructs a PendingApproval, pushes it to the frontend, and awaits oneshot::Receiver.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_02: bash(command = "rm -rf target/tmp_cache")',
            isNew: true,
          },
          {
            role: 'system',
            label: 'ApprovalBroker · Paused (#1)',
            content: 'PendingApproval { rule_key: "bash:rm_rf", summary: "Remove directory target/tmp_cache" } -> awaiting user choice [Once / Session / Deny]',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Guard Decision', value: 'RequireApproval', tone: 'warning' },
          { label: 'Task State', value: 'Suspended on oneshot rx', tone: 'accent' },
          { label: 'Cancel Safety', value: 'CancellationToken aware', tone: 'default' },
        ],
        logLine: 'ApprovalBroker::check_and_request(id=1, rule_key="bash:rm_rf") -> awaiting oneshot',
      },
      {
        id: 'app-3',
        title: '3. User chooses ApproveForSession; future matching commands skip prompts',
        caption: 'The frontend sends back ApprovalDecision::ApproveForSession { rule_key: "bash:rm_rf" }. The Broker inserts it into the current session\'s BTreeSet allowlist so subsequent matching commands return AllowedBySessionRule.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'User Decision · ApproveForSession',
            content: 'Approved and added to session allowlist: session_rules["sess_01"].insert("bash:rm_rf")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_02',
            content: 'Removed target/tmp_cache (exit 0)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'ApprovalOutcome', value: 'Allowed (subsequent hits return AllowedBySessionRule)', tone: 'success' },
          { label: 'Allowlist Scope', value: 'Current session_id only', tone: 'accent' },
          { label: 'Approval Fatigue', value: 'No repeat prompts for same rule', tone: 'success' },
        ],
        logLine: 'ApprovalDecision::ApproveForSession -> cached "bash:rm_rf"',
      },
      {
        id: 'app-4',
        title: '4. User denies git push --force, feeding the reason back so the model adapts',
        caption: 'Faced with git push --force, the user selects Deny { reason: "Do not force-push main; use a safe feature branch" }. Denied is returned as a ToolResult to the model, so the agent adapts its plan instead of crashing.',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_03: bash(command = "git push --force origin main")',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Denied',
            content: 'Approval denied by user: Do not force-push main; use a safe feature branch',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Adapted',
            content: 'Understood. I will push to a new feature branch `fix/cache-guard` instead without touching main.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'ApprovalOutcome', value: 'Denied', tone: 'danger' },
          { label: 'Loop State', value: 'Continues reasoning with denial feedback', tone: 'success' },
          { label: 'Headless Default', value: 'auto_deny (safe fallback)', tone: 'default' },
        ],
        logLine: 'ApprovalDecision::Deny -> surfaced reason to LLM -> adapted',
      },
    ],
  },
  problem: {
    summary:
      'The OS sandbox enforces "do not touch anything outside the workspace", but destructive operations inside the workspace (such as `git reset --hard`, bulk deletions, or external publish commands) still require human oversight. Approval systems fail when they go to extremes:',
    painPoints: [
      'Prompting on every action makes users numb after clicking "Allow" ten times in a row, causing genuinely dangerous commands mixed in to slip through.',
      'Tightly coupling approval logic to TUI terminal input forces a complete rewrite when switching to a background Daemon or IDE plugin (ACP).',
      'Throwing an exception that aborts the entire Agent when the user clicks "Deny" wastes 10 prior turns of reasoning, when the model simply needs to switch to a safer approach.',
    ],
  },
  solution: {
    summary:
      'Decouple "risk evaluation" from the "async approval channel" into an ApprovalBroker reusable across TUI, Gateway, and headless CI:',
    keyIdeas: [
      'Deterministic CommandGuard classification: classifies commands by semantics and argument structure into Allow or RequireApproval, letting safe operations pass directly without creating approval fatigue.',
      'mpsc + oneshot async decoupling: ApprovalBroker pushes ApprovalRequest over an unbounded mpsc channel to any frontend (TUI, IDE, or remote Web), while the tool task simply awaits a oneshot::Receiver.',
      'Tri-state decision & headless fallback: supports ApproveOnce, ApproveForSession (cached by rule_key for the current session), and Deny { reason } (fed back as a ToolResult so the model continues); defaults to auto_deny when no frontend is connected.',
    ],
  },
  walkthrough: [
    {
      heading: '1. PendingApproval: one request paired with one oneshot channel',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'PendingApproval::channel(request) creates a paired request payload and oneshot::Receiver<ApprovalDecision>. The frontend does not need to poll; once the user presses a shortcut, calling pending.respond(decision) wakes up that exact suspended tool call.',
      pitfall:
        'When awaiting the oneshot, you must select! against CancellationToken; otherwise pressing Ctrl+C to cancel the task leaves the tool coroutine leaked in the background.',
    },
    {
      heading: '2. Session-scoped allowlist isolated by session_id',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'ApprovalBroker maintains `HashMap<String, BTreeSet<String>>` internally. When the user chooses ApproveForSession, only that rule_key is recorded in the current session_id\'s set, never polluting permission boundaries across other sessions.',
      pitfall:
        'rule_key must be scoped accurately to a risk category or command prefix—never use a coarse global `allow_all` key that swallows all future high-risk operations.',
    },
  ],
  changesFromPrev: [
    'Layered deterministic application-level risk classification (CommandGuard) and tri-state async approval coordination (ApprovalBroker) on top of the s08 kernel sandbox.',
    'Unified the approval protocol across TUI, ACP IDE, and headless modes, supporting in-session rule caching and denial-reason feedback.',
  ],
  tryIt: {
    description: 'Run the risk classification and tri-state async approval tests in orangeagent-sandbox:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-sandbox approval',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/execpolicy/src/lib.rs',
      'codex-rs/core/src/tools/approvals.rs',
    ],
    keySymbols: [
      'Policy',
      'PrefixRule',
      'ApprovalContext',
      'GuardianReviewContext',
    ],
    githubLinks: [
      {
        label: 'codex-rs/execpolicy/src/lib.rs',
        url: codexBlobUrl('codex-rs/execpolicy/src/lib.rs'),
      },
      {
        label: 'codex-rs/core/src/tools/approvals.rs',
        url: codexBlobUrl('codex-rs/core/src/tools/approvals.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) extracts command rule evaluation into a dedicated `codex-execpolicy` crate, using Starlark/policy files to define `PrefixRule` entries that decide whether a command is allowed, forbidden, or requires approval.',
      'In `codex-rs/core/src/tools/approvals.rs`, tool execution constructs an `ApprovalContext` carrying `exec_requirement` and `GuardianReviewContext`. When approval is required, Codex can route the request to a human frontend (TUI/App Server) or enable `Guardian` auto-review—where a separate lightweight LLM inspects the high-risk operation context and assesses risk.',
      'OrangeAgent keeps local rule evaluation 100% deterministic (`CommandGuard`) + tri-state `ApprovalBroker`, introducing zero extra LLM approval latency while defaulting to safe auto-denial in headless mode.',
    ],
    codexSnippet: {
      filename: 'codex-rs/core/src/tools/approvals.rs',
      code: `pub(crate) struct ApprovalContext {
    pub(crate) exec_requirement: Option<ExecApprovalRequirement>,
    pub(crate) review_context: GuardianReviewContext,
    pub(crate) cancellation_token: Option<CancellationToken>,
    pub(crate) call_id: String,
    pub(crate) tool_name: ToolName,
    pub(crate) strict_auto_review: bool,
    pub(crate) approval_reason: Option<String>,
    pub(crate) network_approval_context: Option<NetworkApprovalContext>,
}`,
    },
    architectureContrast: [
      {
        dimension: 'Rule Engine',
        orangeAgent: 'Deterministic CommandGuard risk classification + in-session BTreeSet allowlist',
        codexCli: 'Dedicated codex-execpolicy crate (supports PrefixRule policy files)',
      },
      {
        dimension: 'Approval Adjudicator',
        orangeAgent: 'Tri-state ApprovalBroker (ApproveOnce / ApproveForSession / Deny)',
        codexCli: 'Supports human frontend approval as well as LLM Guardian auto-review',
      },
      {
        dimension: 'Async Wakeup Primitive',
        orangeAgent: 'mpsc::UnboundedSender<PendingApproval> + oneshot::Receiver',
        codexCli: 'Flows through the Session Submission/Event Actor protocol',
      },
    ],
    tradeOffs: [
      'Codex\'s `execpolicy` + `Guardian` fits enterprise policy customization and semi-automated unattended review;',
      'OrangeAgent\'s `CommandGuard` + `ApprovalBroker` is lightweight, deterministic, incurs zero extra inference cost, and feeds denial reasons straight back to the main model for closed-loop self-correction.',
    ],
  },
  deepDive: {
    dataFlow: [
      'Before tool execution, CommandGuard evaluates risk and generates a rule_key.',
      'ApprovalBroker checks the current session_id\'s BTreeSet allowlist first, returning AllowedBySessionRule immediately on a hit.',
      'On a miss, it creates a PendingApproval (with a oneshot channel), pushes it to the frontend, and either wakes the task or feeds back the Deny reason.',
    ],
    contracts: [
      {
        symbol: 'ApprovalBroker',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: 'Manages the async approval queue, session-scoped rule allowlists, and headless auto-deny',
      },
      {
        symbol: 'ApprovalDecision',
        kind: 'Enum',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: 'Represents the ApproveOnce / ApproveForSession / Deny tri-state decision',
      },
      {
        symbol: 'PendingApproval',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: 'Binds an ApprovalRequest with a oneshot::Sender callback handle',
      },
    ],
    decisions: [
      {
        question: 'Why return Deny as a ToolResult instead of terminating the entire AgentLoop?',
        choice: 'Feed the denial reason back to the model as normal tool feedback',
        rationale: 'Users usually only object to one specific dangerous approach (like force-pushing or dropping a database); once told why, the model can immediately switch to a safe alternative.',
        tradeOff: 'If the model stubbornly retries the same denied command, outer max_iterations or user cancellation must intervene.',
      },
    ],
  },
};
