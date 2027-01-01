import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S09: LessonContent = {
  id: 's09',
  layer: 'L4',
  milestoneId: 's10',
  title: 'Approvals',
  subtitle: '确定性 CommandGuard 风险分级 + ApprovalGuardHook + 三态异步 ApprovalBroker（含无头 fail-closed 与子智能体审批冒泡）',
  motto: 'Gate high-risk intent, never spam the user — 安全动作静默放行，高危动作挂起等 oneshot 审批；无人值守则 fail-closed 自动拒绝。',
  oneLineInsight:
    '如果每条只读命令都弹窗确认，开发者很快就会陷入“审批疲劳”并盲目全点允许；用确定性 CommandGuard（Allow / RequireApproval）把低风险操作直接放行，只对 7 类高危/越界/凭据动作通过 ApprovalGuardHook 挂起等待 ApprovalBroker 的 oneshot 三态审批（ApproveOnce / ApproveForSession / Deny），同时保证无头 run 模式 fail-closed 自动拒绝、外部 Hook 的 Allow 不能覆写静态拦截，就能在安全与效率间取得可靠平衡。',
  keySymbols: ['ApprovalBroker', 'ApprovalDecision', 'ApprovalOutcome', 'PendingApproval', 'CommandGuard', 'ApprovalGuardHook', 'CompositeHook'],
  coreSkeleton: `pub enum GuardDecision {
    Allow,
    RequireApproval { category: RiskCategory, reason: String, rule_key: String },
}

pub enum ApprovalDecision {
    ApproveOnce,
    ApproveForSession { rule_key: String }, // 缓存 rule_key 到当前 session_id 白名单
    Deny { reason: String },              // 拒绝原因作为 ToolResult 喂回模型改方案
}

// ApprovalGuardHook 在 BeforeToolUse 调用 CommandGuard -> ApprovalBroker::check_and_request
// 内部使用 biased select! 同时监听 CancellationToken 与 oneshot 响应；无前端/通道断开时 fail-closed 返回 Denied
tokio::select! {
    biased;
    () = cancel.cancelled() => ApprovalOutcome::Cancelled,
    res = resp_rx => match res {
        Ok(ApprovalDecision::ApproveOnce) => ApprovalOutcome::Allowed,
        Ok(ApprovalDecision::ApproveForSession { rule_key: r }) => { /* insert rule */ ApprovalOutcome::Allowed }
        Ok(ApprovalDecision::Deny { reason }) => ApprovalOutcome::Denied { reason },
        Err(_) => ApprovalOutcome::Denied { reason: self.auto_deny_reason.clone() },
    }
}`,
  simulator: {
    title: '三态异步审批、会话白名单与 fail-closed 剧场',
    subtitle: '点击 Next，观察只读命令如何零打扰直通，而高危命令如何通过 oneshot 挂起审批、缓存会话规则或把拒绝原因喂回模型',
    stages: ['低危直通', '命中高危规则', '挂起等待裁决', '会话白名单复用', '拒绝并回填模型'],
    steps: [
      {
        id: 'app-1',
        title: '1. 低危只读命令（git status）静默放行',
        caption: 'CommandGuard::assess 返回 GuardDecision::Allow，ApprovalGuardHook 返回 HookDecision::PassThrough，不打扰用户（dd31013 eval_security Layer 2 以 100 条危险 + 150 条良性语料实测 FPR 0.0%；真实交互会话弹窗次数待统计，真 LLM IPI【待真API测】）。',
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
          { label: 'CommandGuard', value: 'GuardDecision::Allow（静默放行）', tone: 'success' },
          { label: '弹窗次数', value: '0（dd31013 100+150 语料实测 FPR 0.0%，真 LLM IPI【待真API测】）', tone: 'success' },
          { label: 'ApprovalOutcome', value: 'Allowed', tone: 'default' },
        ],
        logLine: 'CommandGuard::assess("git status --short") -> Allow -> PassThrough',
      },
      {
        id: 'app-2',
        title: '2. 遇到高危命令（rm -rf），挂起等待 oneshot 审批',
        caption: 'CommandGuard 返回 RequireApproval { category: DestructiveCommand, rule_key: "cmd:rm_rf" }，ApprovalBroker 生成 PendingApproval（ApprovalId(1)）推入 mpsc 通道并在 oneshot 上挂起；TUI 弹出 [1/y] Approve Once · [2/a] Approve Session · [3/n/Esc] Deny。',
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
            content: 'PendingApproval { category: DestructiveCommand, rule_key: "cmd:rm_rf", summary: "删除目录 target/tmp_cache" } -> 等待用户选择 [1/y Once / 2/a Session / 3/n/Esc Deny]',
            isNew: true,
          },
        ],
        metrics: [
          { label: '风险判定', value: 'GuardDecision::RequireApproval', tone: 'warning' },
          { label: '协程状态', value: '挂起等待 oneshot rx', tone: 'accent' },
          { label: '取消安全', value: 'biased select! 优先响应 CancellationToken', tone: 'default' },
        ],
        logLine: 'ApprovalBroker::check_and_request(id=1, rule_key="cmd:rm_rf") -> awaiting oneshot',
      },
      {
        id: 'app-3',
        title: '3. 用户选择 ApproveForSession，后续同规则免弹窗',
        caption: '用户按 2/a 发回 ApprovalDecision::ApproveForSession { rule_key: "cmd:rm_rf" }，Broker 将其写入 session_rules["sess_01"]，本次调用返回 ApprovalOutcome::Allowed；后续同会话再次命中 "cmd:rm_rf" 时直接返回 AllowedBySessionRule { rule_key: "cmd:rm_rf" }。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'User Decision · ApproveForSession',
            content: '已批准并加入会话白名单: session_rules["sess_01"].insert("cmd:rm_rf")（本次返回 Allowed）',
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
          { label: 'ApprovalOutcome', value: '首次 Allowed，后续命中 AllowedBySessionRule', tone: 'success' },
          { label: '白名单作用域', value: '仅限当前 session_id', tone: 'accent' },
          { label: '审批疲劳', value: '同类操作不再重复弹窗', tone: 'success' },
        ],
        logLine: 'ApprovalDecision::ApproveForSession -> cached "cmd:rm_rf" -> Allowed',
      },
      {
        id: 'app-4',
        title: '4. 用户拒绝 git push --force，拒绝理由回填给模型改方案',
        caption: '面对 git push --force（rule_key: "cmd:git_force_push"），用户选择 Deny（或在无头 orangeagent run 模式下由 ApprovalBroker::auto_deny fail-closed 自动拒绝），ApprovalGuardHook 返回 HookDecision::Deny(reason)，错误文本喂回 LLM 改用安全分支。',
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
          { label: '无头模式默认', value: 'auto_deny fail-closed（安全兜底）', tone: 'default' },
        ],
        logLine: 'ApprovalDecision::Deny -> HookDecision::Deny(reason) -> surfaced to LLM -> adapted',
      },
    ],
  },
  problem: {
    summary:
      'OS 沙箱管住了“工作区之外不能碰”，但工作区之内的破坏性操作（如 `git reset --hard`、批量删文件、外部发布命令）依然需要人类把关。审批系统最怕走极端：',
    painPoints: [
      '什么操作都弹窗确认，用户连续多次点击“允许”后就会彻底麻木，真正危险的命令混在其中也会被顺手点过。',
      '审批逻辑和 TUI 终端输入强耦合，一旦切换到 Daemon 后台或 IDE 插件（ACP），整套审批流就得重写。',
      '用户点“拒绝”后如果直接抛异常中断整个 Agent，之前多轮的推理进度全白费，其实模型只需换个安全方案即可。',
      '外部自定义 Hook 若能返回 allow 覆写静态规则，或在子智能体/无头模式漏挂审批守卫，就会出现安全旁路。',
    ],
  },
  solution: {
    summary:
      '把“风险判定”和“异步审批通道”彻底解耦，做成可跨 TUI / Gateway / 无头 CI 复用的 ApprovalBroker：',
    keyIdeas: [
      '确定性 CommandGuard 二态判定（Allow / RequireApproval），覆盖 7 类 RiskCategory（OutsideWorkspaceWrite、CredentialPathAccess、NetworkEscalation、DestructiveCommand、GitForceOperation、RemoteCodeExecution、PrivilegeEscalation），内置敏感系统路径（/etc/passwd、/etc/shadow、/etc/ssh/、/proc/self/ 等）、家目录凭据（.ssh/.aws/.gnupg/.kube 等）、.env（排除 .env.example）与私钥文件（id_rsa/id_ed25519/*.pem/*.key/*.p12），并对 $(...)/反引号命令替换与简单变量赋值做静态展开。',
      'ApprovalGuardHook + mpsc/oneshot 异步解耦：统一在 HookPhase::BeforeToolUse 拦截 bash、write、edit、read；在 SandboxProfile::ReadOnly 下强制对 write/edit 触发 profile:read_only 审批；通道断开或取消时分别 fail-closed 返回 Denied 或 Cancelled。',
      '全链路安全闭环：无头 run 模式（主循环与子智能体）显式挂载 ApprovalBroker::auto_deny；交互式子智能体通过 build_approval_hooks_factory_with_profile 把审批冒泡至父会话 ApprovalBroker；CompositeHook 与 ExternalHooksRunner 保证 HookDecision::Allow 不得覆写后续 Deny/ShortCircuit。',
    ],
  },
  walkthrough: [
    {
      heading: '1. PendingApproval 与 ApprovalBroker::check_and_request',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'PendingApproval::channel 供外部/测试配对构造请求体与 oneshot::Receiver<ApprovalDecision>；check_and_request 内部直接用 oneshot::channel() + tokio::select! { biased; ... } 确保取消优先级，ApprovalId 由 AtomicU64::new(1) 单调递增。前端按下快捷键后调用 pending.respond(decision) 即可精确唤醒被挂起的那个工具调用。',
      pitfall:
        '等待 oneshot 时必须同时监听 CancellationToken，否则用户按 Ctrl+C 取消任务时工具协程会永久泄露在后台；resp_rx 返回 Err(_)（通道被 drop）时 fail-closed 返回 Denied { reason: auto_deny_reason }，而不是向上抛错或默认放行。',
    },
    {
      heading: '2. 按 session_id 隔离的会话级白名单',
      filePath: 'crates/orangeagent-sandbox/src/approval.rs',
      explanation:
        'ApprovalBroker 内部维护 session_rules: Arc<Mutex<HashMap<String, BTreeSet<String>>>>。首次选择 ApproveForSession 时写入白名单后返回 ApprovalOutcome::Allowed；仅在后续同类命令命中 session_rules 缓存时才返回 AllowedBySessionRule { rule_key }。rule_key 前缀为 cmd:/cred:/profile:/read:/write:（如 "cmd:rm_rf"），且 ApproveForSession 的 rule_key 为空时回退到原 assessment 的 rule_key。',
      pitfall:
        'rule_key 必须精确到风险类别或命令前缀，不能粗暴地用一个全局 allow_all 键吞掉所有后续高危操作；白名单只记入当前 session_id，不跨会话污染其他任务的权限边界。',
    },
    {
      heading: '3. ApprovalGuardHook、无头 fail-closed 与 Hook 安全不变量',
      filePath: 'crates/orangeagent-cli/src/approval_hook.rs',
      explanation:
        'ApprovalGuardHook（钩子名 "approval-guard"）在 BeforeToolUse 拦截 bash/write/edit/read，ReadOnly 档下对 write/edit 强制 profile:read_only 审批。runner.rs、tui/app.rs、subagent_bridge.rs 均将 external_hooks 排在 ApprovalGuardHook 之前，且 CompositeHook::dispatch 与 ExternalHooksRunner::on_event 遇到 HookDecision::Allow 都不会短路放行、继续执行后续 Hook，确保外部 allow 无法覆写静态 Deny/询问。无头 orangeagent run 主循环与 headless-subagent 均显式挂载 ApprovalBroker::auto_deny("orangeagent run is non-interactive; approval-required operations are denied")。',
      pitfall:
        'Allow 是非终态决策：如果让外部 Hook 的 allow 直接短路 CompositeHook，任何自定义脚本都能绕过 CommandGuard 的拦截，审批守卫形同虚设。',
    },
    {
      heading: '4. 子智能体审批冒泡',
      filePath: 'crates/orangeagent-cli/src/subagent_bridge.rs',
      explanation:
        '交互式子智能体通过 build_approval_hooks_factory_with_profile 将 write/edit/bash 审批冒泡至父会话的 ApprovalBroker，Write 与 Fork 子智能体共享父会话 ApprovalBroker 与 session_id，审批弹窗统一出现在父终端而不是在后台静默放行或卡死。',
      pitfall:
        '无头子智能体没有父终端可冒泡，必须与无头 run 一样默认 auto_deny fail-closed，不能因为“是子智能体”就默认放行高危操作。',
    },
  ],
  changesFromPrev: [
    '在 s08 内核沙箱之上，补齐应用层确定性风险分级（CommandGuard，7 类 RiskCategory）与三态异步审批协调器（ApprovalBroker）。',
    '通过 ApprovalGuardHook 打通 TUI、Daemon/ACP、子智能体冒泡与无头 run 的 fail-closed 统一审批协议，并在 CompositeHook / ExternalHooksRunner 中强制 Allow 不覆写 Deny/ShortCircuit 不变量。',
  ],
  tryIt: {
    description: '运行风险分级、三态异步审批与无头 fail-closed 测试（若需引用 CommandGuard 拦截率/误报率指标，应在更广泛外部语料集上回归并记录召回率、FPR 与 commit SHA；当前 dd31013 已有 100+150 语料 P/R/FPR 100.0%/100.0%/0.0%，真 LLM IPI【待真API测】）：',
    commands: [
      'cd <orangeagent-repo>',
      'cargo test -p orangeagent-sandbox approval',
      'cargo test -p orangeagent-sandbox guard',
      'cargo test -p orangeagent-cli approval_hook',
      'cargo test -p orangeagent-cli headless_run_denies_approval_required_bash_fail_closed',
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
      'OrangeAgent 则保持完全确定性的本地规则判定（`CommandGuard` 二态 Allow / RequireApproval + `ApprovalGuardHook`）+ 三态 `ApprovalBroker`，不额外引入 LLM 审批延迟，同时在无头模式下 fail-closed 自动安全拒绝、子智能体审批冒泡至父会话。',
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
        orangeAgent: '确定性 CommandGuard（Allow / RequireApproval，7 类 RiskCategory）+ 敏感凭据/命令替换检查 + 会话内 BTreeSet 白名单',
        codexCli: '独立 codex-execpolicy crate（支持 PrefixRule 策略文件）',
      },
      {
        dimension: '审批裁决者',
        orangeAgent: '三态 ApprovalBroker（ApproveOnce / ApproveForSession / Deny）+ 无头 run 模式 auto_deny fail-closed + 子智能体审批冒泡',
        codexCli: '支持人工前端审批，也支持 LLM Guardian 自动安全审查',
      },
      {
        dimension: '异步唤醒与钩子链',
        orangeAgent: 'ApprovalGuardHook（BeforeToolUse）+ mpsc::UnboundedSender<PendingApproval> + oneshot::Receiver + Allow 不覆写 Deny 不变量',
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
      '工具执行前 ApprovalGuardHook 在 BeforeToolUse 调用 CommandGuard 评估风险并生成 rule_key（cmd:/cred:/profile:/read:/write: 前缀）。',
      'CompositeHook 先跑外部 Hook，Allow 不短路；ApprovalBroker 再查当前 session_id 的 BTreeSet 白名单，命中则直接返回 AllowedBySessionRule。',
      '未命中则创建 PendingApproval（带 oneshot 通道）推给前端，收到裁决后唤醒协程；Deny 转为 HookDecision::Deny(reason) 再作为 ToolResult 回填模型。',
      '无头 run / headless-subagent 挂载 auto_deny，通道断开同样 fail-closed 返回 Denied，取消返回 Cancelled。',
    ],
    contracts: [
      {
        symbol: 'ApprovalBroker',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '管理异步审批队列、会话级规则白名单、无头 auto_deny 与通道断开 fail-closed',
      },
      {
        symbol: 'ApprovalDecision',
        kind: 'Enum',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '表示 ApproveOnce / ApproveForSession / Deny 三态裁决',
      },
      {
        symbol: 'ApprovalOutcome',
        kind: 'Enum',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: 'Allowed / AllowedBySessionRule / Denied / Cancelled 四种结果',
      },
      {
        symbol: 'PendingApproval',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/approval.rs',
        responsibility: '绑定 ApprovalRequest 与 oneshot::Sender 回调句柄',
      },
      {
        symbol: 'CommandGuard',
        kind: 'Struct',
        file: 'crates/orangeagent-sandbox/src/guard.rs',
        responsibility: '确定性二态风险判定（Allow / RequireApproval，7 类 RiskCategory）与敏感路径/命令替换检查',
      },
      {
        symbol: 'ApprovalGuardHook',
        kind: 'Struct',
        file: 'crates/orangeagent-cli/src/approval_hook.rs',
        responsibility: '在 BeforeToolUse 拦截 bash/write/edit/read 并桥接 CommandGuard 与 ApprovalBroker',
      },
      {
        symbol: 'CompositeHook',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/hook.rs',
        responsibility: '顺序分发 Hook 链，保证 Allow 不短路、不能覆写后续 Deny/ShortCircuit',
      },
    ],
    decisions: [
      {
        question: '为什么 Deny 不直接终止整个 AgentLoop，而是转成 ToolResult 返回？',
        choice: '把拒绝原因作为正常工具反馈喂回模型',
        rationale: '用户往往只是不同意某一种危险实现（比如强推或删库），把理由告诉模型后它通常能立刻改用安全替代方案。',
        tradeOff: '模型若固执地反复重试同一个被拒命令，需要依赖外层 max_iterations 或用户主动取消。',
      },
      {
        question: '为什么无头 orangeagent run 不自动放行高危命令，而是默认 ApprovalBroker::auto_deny（fail-closed）？',
        choice: '无头主循环与 headless-subagent 均显式挂载 auto_deny，通道断开同样返回 Denied',
        rationale: '无人值守时没有裁决者，默认放行等于把审批守卫在 CI/脚本场景整体关闭；fail-closed 让高危操作明确失败并把理由回填模型改方案。',
        tradeOff: '无头自动化流水线里确需执行的高危命令会被拒，需要改走交互式会话或预先收窄任务范围。',
      },
      {
        question: '为什么 HookDecision::Allow 不直接短路 CompositeHook？',
        choice: 'Allow 为非终态决策，继续执行后续 Hook 直到 Deny/ShortCircuit 或链尾',
        rationale: 'external_hooks 排在 ApprovalGuardHook 之前，若 allow 能短路，任何外部脚本都能覆写 CommandGuard 的静态拦截，安全不变量被破坏。',
        tradeOff: '每个工具调用都要跑完整条 Hook 链，外部 Hook 较多时有额外开销。',
      },
    ],
  },
};
