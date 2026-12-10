import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S09: LessonContent = {
  id: 's09',
  layer: 'L4',
  milestoneId: 's10',
  title: 'Approvals',
  subtitle: '确定性 CommandGuard 风险分级 + 三态异步 ApprovalBroker（单次放行 / 会话白名单 / 拒绝回填）',
  motto: 'Gate high-risk intent, never spam the user — 安全动作静默放行，高危动作挂起等 oneshot 审批。',
  oneLineInsight:
    '如果每条只读命令都弹窗确认，开发者很快就会陷入“审批疲劳”并盲目全点允许；用确定性 CommandGuard 把低风险只读直接放行，只对高危/不可逆命令挂起当前协程等待 oneshot 三态审批（ApproveOnce / ApproveForSession / Deny），就能在安全与效率间取得最优平衡。',
  keySymbols: ['ApprovalBroker', 'ApprovalDecision', 'ApprovalOutcome', 'PendingApproval', 'CommandGuard'],
  coreSkeleton: `pub enum ApprovalDecision {
    ApproveOnce,
    ApproveForSession { rule_key: String }, // 缓存规则键，本会话同类命令免再问
    Deny { reason: String },              // 拒绝原因作为 ToolResult 喂回模型改方案
}

// CommandGuard 命中高危规则时，通过 oneshot 通道挂起等待 TUI/ACP 前端裁决
let (pending, rx) = PendingApproval::channel(req);
sender.send(pending)?;
let decision = tokio::select! { _ = cancel.cancelled() => return Cancelled, d = rx => d? };`,
  simulator: {
    title: '三态异步审批与风险分级剧场',
    subtitle: '点击 Next，观察只读命令如何零打扰直通，而高危命令如何通过 oneshot 挂起审批、缓存会话规则或把拒绝原因喂回模型',
    stages: ['低危直通', '命中高危规则', '挂起等待裁决', '会话白名单复用', '拒绝并回填模型'],
    steps: [
      {
        id: 'app-1',
        title: '1. 低危只读命令（git status）静默放行',
        caption: 'CommandGuard 对命令做确定性词法/规则评估，判定 git status 为 Allow，直接返回 Allowed，不打扰用户。',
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
          { label: 'CommandGuard', value: 'Allow（静默放行）', tone: 'success' },
          { label: '弹窗次数', value: '0', tone: 'success' },
          { label: 'ApprovalOutcome', value: 'Allowed', tone: 'default' },
        ],
        logLine: 'CommandGuard("git status --short") -> Allow -> Allowed',
      },
      {
        id: 'app-2',
        title: '2. 遇到高危命令（cargo publish / rm -rf），挂起等待 oneshot 审批',
        caption: 'CommandGuard 识别到不可逆/高风险操作，ApprovalBroker 构造 PendingApproval 推给前端并 await oneshot::Receiver。',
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
            content: 'PendingApproval { rule_key: "bash:rm_rf", summary: "删除目录 target/tmp_cache" } -> 等待用户选择 [Once / Session / Deny]',
            isNew: true,
          },
        ],
        metrics: [
          { label: '风险判定', value: 'RequireApproval', tone: 'warning' },
          { label: '协程状态', value: '挂起等待 oneshot rx', tone: 'accent' },
          { label: '取消安全', value: '支持 CancellationToken', tone: 'default' },
        ],
        logLine: 'ApprovalBroker::check_and_request(id=1, rule_key="bash:rm_rf") -> awaiting oneshot',
      },
      {
        id: 'app-3',
        title: '3. 用户选择 ApproveForSession，后续同规则免弹窗',
        caption: '前端发回 ApprovalDecision::ApproveForSession { rule_key: "bash:rm_rf" }。Broker 将其写入当前会话 BTreeSet 白名单，后续同规则命令直接 AllowedBySessionRule。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'User Decision · ApproveForSession',
            content: '已批准并加入会话白名单: session_rules["sess_01"].insert("bash:rm_rf")',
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
          { label: 'ApprovalOutcome', value: 'Allowed（后续命中返回 AllowedBySessionRule）', tone: 'success' },
          { label: '白名单作用域', value: '仅限当前 session_id', tone: 'accent' },
          { label: '审批疲劳', value: '同类操作不再重复弹窗', tone: 'success' },
        ],
        logLine: 'ApprovalDecision::ApproveForSession -> cached "bash:rm_rf"',
      },
      {
        id: 'app-4',
        title: '4. 用户拒绝 git push --force，拒绝理由回填给模型改方案',
        caption: '面对 git push --force，用户选择 Deny { reason: "禁止强推主分支，请改用安全分支" }。Denied 作为 ToolResult 喂回模型，Agent 不会崩溃而是顺势调整策略。',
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
            content: 'Approval denied by user: 禁止强推主分支，请改用安全分支',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Adapted',
            content: '明白，我已改用新建特性分支 `fix/cache-guard` 推送，不触碰 main 分支。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'ApprovalOutcome', value: 'Denied', tone: 'danger' },
          { label: '主循环状态', value: '收到拒绝反馈后继续推理', tone: 'success' },
          { label: '无头模式默认', value: 'auto_deny（安全兜底）', tone: 'default' },
        ],
        logLine: 'ApprovalDecision::Deny -> surfaced reason to LLM -> adapted',
      },
    ],
  },
  problem: {
    summary:
      'OS 沙箱管住了“工作区之外不能碰”，但工作区之内的破坏性操作（如 `git reset --hard`、批量删文件、外部发布命令）依然需要人类把关。审批系统最怕走极端：',
    painPoints: [
      '什么操作都弹窗确认，用户连续点十次“允许”后就会彻底麻木，真正危险的命令混在其中也会被顺手点过。',
      '审批逻辑和 TUI 终端输入强耦合，一旦切换到 Daemon 后台或 IDE 插件（ACP），整套审批流就得重写。',
      '用户点“拒绝”后如果直接抛异常中断整个 Agent，之前 10 轮的推理进度全白费，其实模型只需换个安全方案即可。',
    ],
  },
  solution: {
    summary:
      '把“风险判定”和“异步审批通道”彻底解耦，做成可跨 TUI / Gateway / 无头 CI 复用的 ApprovalBroker：',
    keyIdeas: [
      '确定性 CommandGuard 分级：按命令语义与参数结构返回 Allow 或 RequireApproval，安全操作直接放行，绝不制造审批疲劳。',
      'mpsc + oneshot 异步解耦：ApprovalBroker 通过 unbounded mpsc 把 ApprovalRequest 推给任意前端（TUI、IDE 或远程 Web），工具协程只在 oneshot::Receiver 上挂起等待。',
      '三态裁决与无头兜底：支持 ApproveOnce、ApproveForSession（按 rule_key 缓存到当前会话）与 Deny { reason }（将拒绝理由作为 ToolResult 喂回模型继续对话）；无前端连接时默认 auto_deny。',
    ],
  },
  walkthrough: [
    {
      heading: '1. PendingApproval：一条请求配对一个 oneshot 通道',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'PendingApproval::channel(request) 生成成对的请求体与 oneshot::Receiver<ApprovalDecision>。前端收到请求后无需轮询，用户按下快捷键后调用 pending.respond(decision) 即可精确唤醒被挂起的那个工具调用。',
      pitfall:
        '等待 oneshot 时必须同时 select! 监听 CancellationToken，否则用户按 Ctrl+C 取消任务时工具协程会永久泄露在后台。',
    },
    {
      heading: '2. 按 session_id 隔离的会话级白名单',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'ApprovalBroker 内部维护 `HashMap<String, BTreeSet<String>>`，当用户选择 ApproveForSession 时，只把该 rule_key 记入当前 session_id 的集合中，不会跨会话污染其他任务的权限边界。',
      pitfall:
        'rule_key 必须精确到风险类别或命令前缀，不能粗暴地用一个全局 `allow_all` 键吞掉所有后续高危操作。',
    },
  ],
  changesFromPrev: [
    '在 s08 内核沙箱之上，补齐应用层确定性风险分级（CommandGuard）与三态异步审批协调器（ApprovalBroker）。',
    '打通 TUI、ACP IDE 与无头模式统一的审批协议，支持会话内规则缓存与拒绝原因回填。',
  ],
  tryIt: {
    description: '运行 orangeagent-sandbox 的风险分级与三态异步审批测试：',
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
      'OpenAI Codex（`codex-rs`）把“命令规则判定”拆成了独立的 `codex-execpolicy` crate，通过 Starlark/规则文件定义 `PrefixRule` 来决定命令是直接放行、禁止还是需要审批。',
      '在 `codex-rs/core/src/tools/approvals.rs` 中，工具执行前会构造包含 `exec_requirement` 与 `GuardianReviewContext` 的 `ApprovalContext`。当需要审批时，Codex 除了支持把请求路由给人工前端（TUI/App Server），还支持开启 `Guardian` 自动审查——由一个独立的轻量 LLM 审核高危操作上下文并给出风险评估。',
      'OrangeAgent 则保持完全确定性的本地规则判定（`CommandGuard`）+ 三态 `ApprovalBroker`，不额外引入 LLM 审批延迟，同时在无头模式下自动安全拒绝。',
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
        dimension: '规则引擎',
        orangeAgent: '确定性 CommandGuard 风险分级 + 会话内 BTreeSet 白名单',
        codexCli: '独立 codex-execpolicy crate（支持 PrefixRule 策略文件）',
      },
      {
        dimension: '审批裁决者',
        orangeAgent: '三态 ApprovalBroker（ApproveOnce / ApproveForSession / Deny）',
        codexCli: '支持人工前端审批，也支持 LLM Guardian 自动安全审查',
      },
      {
        dimension: '异步唤醒原语',
        orangeAgent: 'mpsc::UnboundedSender<PendingApproval> + oneshot::Receiver',
        codexCli: '集成在 Session Submission/Event Actor 协议中流转',
      },
    ],
    tradeOffs: [
      'Codex 的 `execpolicy` + `Guardian` 适合企业级复杂策略定制与半自动无人值守审查；',
      'OrangeAgent 的 `CommandGuard` + `ApprovalBroker` 轻量直观、零额外推理成本，且拒绝原因直接回填给主模型形成闭环自纠。',
    ],
  },
  deepDive: {
    dataFlow: [
      '工具执行前调用 CommandGuard 评估风险并生成 rule_key。',
      'ApprovalBroker 先查当前 session_id 的 BTreeSet 白名单，命中则直接返回 AllowedBySessionRule。',
      '未命中则创建 PendingApproval（带 oneshot 通道）推给前端，收到裁决后唤醒协程或回填 Deny 原因。',
    ],
    contracts: [
      {
        symbol: 'ApprovalBroker',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '管理异步审批队列、会话级规则白名单与无头自动拒绝',
      },
      {
        symbol: 'ApprovalDecision',
        kind: 'Enum',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '表示 ApproveOnce / ApproveForSession / Deny 三态裁决',
      },
      {
        symbol: 'PendingApproval',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '绑定 ApprovalRequest 与 oneshot::Sender 回调句柄',
      },
    ],
    decisions: [
      {
        question: '为什么 Deny 不直接终止整个 AgentLoop，而是转成 ToolResult 返回？',
        choice: '把拒绝原因作为正常工具反馈喂回模型',
        rationale: '用户往往只是不同意某一种危险实现（比如强推或删库），把理由告诉模型后它通常能立刻改用安全替代方案。',
        tradeOff: '模型若固执地反复重试同一个被拒命令，需要依赖外层 max_iterations 或用户主动取消。',
      },
    ],
  },
};
