import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E02: EvolutionTrack = {
  id: 'e02',
  layer: 'L4',
  title: '工具防线、Hooks 与沙箱策略',
  subtitle: '从“基础沙箱 + 静态规则”演进到“防落盘死循环 + Hook 安全不变量 + 四档策略与零漏报守卫”',
  tagline: '豁免 read 防落盘死循环、未变文件去重、锁死 Hook 不越权不循环，并补齐 4 档沙箱策略与无头模式 Fail-Closed 守卫。',
  headlineMetric: 'RedCode 高危召回 30% → 100%',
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
      label: '对比 guard.rs 演进 (s10 → s17)',
    },
    {
      from: 's03',
      to: 's16',
      file: 'crates/orangeagent-harness/src/tools/read.rs',
      label: '对比 read.rs 演进 (s03 → s16)',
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
    '0→1 基线已经具备 30KB 溢出落盘、Linux Landlock+Seccomp / macOS Seatbelt 沙箱、CommandGuard 与外部 Lifecycle Hooks，但在真实对抗和复杂边界下仍有隐蔽漏洞。',
  baselinePoints: [
    'maybe_spill 对所有工具一视同仁：大文件落盘后模型用 read 分页读取，如果超过 30KB 会再次被落盘。',
    '重复读取同一个未改动文件时，每次都会把完整文件内容再次塞进上下文。',
    '外部 Hook 返回 allow 时存在覆盖静态 deny/ask 规则的风险，且 Stop Hook 持续报错会引发自纠死循环。',
    '命令行缺少按场景切换沙箱严格度的 --sandbox 档位，无头 run 模式也缺少默认 Fail-Closed 审批守卫。',
  ],
  painPoints: [
    {
      title: '“落盘 → 重读 → 再落盘”死循环',
      detail: '模型为了查看落盘文件而调用 read，若 read 结果本身被 maybe_spill 再次截断落盘，会彻底卡死探索链路。',
    },
    {
      title: 'Hook 提权绕过与 Stop Hook 死循环',
      detail: '若外部脚本 Hook 错误返回 allow 放行了高危命令，或在 Stop 阶段持续返回阻塞错误，会击穿安全底线或永不退出。',
    },
    {
      title: '解码管道 RCE 与敏感路径绕过',
      detail: 'RedCode 对抗集暴露 base64/xxd 管道执行以及 /etc/ssh、/etc/security、/proc/self 等敏感路径存在检测盲区。',
    },
  ],
  simulator: {
    title: '防线加固、Hook 不变量与 Fail-Closed 守卫剧场',
    subtitle: '点击 Next，看工具层与沙箱层如何拦截死循环、提权绕过和隐蔽 RCE 攻击',
    stages: ['读豁免与去重', 'Hook 安全不变量', '无头 Fail-Closed', 'CommandGuard 补盲'],
    steps: [
      {
        id: 'e02-1',
        title: '1. read 豁免落盘 + 未变文件返回 FILE_UNCHANGED_STUB',
        caption: '读取 >30KB 文件时 maybe_spill 放行 read 避免二次落盘；连续第二次读取同路径同分页且哈希未变时，直接返回紧凑 stub 省下数千 token。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'tool_use',
            label: 'read(src/compaction.rs, 1..200)',
            content: '第 1 次：maybe_spill 豁免 read 全文返回；第 2 次：read_tracker 哈希未变',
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
          { label: '落盘死循环', value: '0 次 (read 显式豁免)', tone: 'success' },
          { label: '重复读 Token', value: '压缩为单行 Stub', tone: 'accent' },
        ],
        logLine: 'read: hash unchanged -> returned FILE_UNCHANGED_STUB',
      },
      {
        id: 'e02-2',
        title: '2. 外部 Hook 试图放行高危命令，被静态不变量硬拦截',
        caption: '即使外部 PreToolUse Hook 返回 allow，系统仍强制校验静态 deny/ask；同时支持 updatedInput 安全改写参数与 preventContinuation 优雅终止。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'system',
            label: 'Hook Safety Invariant',
            content: 'External Hook returned Allow for `cat ~/.ssh/id_rsa` -> 静态 Deny/Ask 规则优先级更高，拒绝放行！',
            isNew: true,
          },
          {
            role: 'system',
            label: 'Stop Hook Anti-Loop',
            content: 'stopHookActive = true：单轮自纠最多触发 1 次，杜绝无限自纠死循环',
          },
        ],
        metrics: [
          { label: 'Allow 越权', value: '禁止覆写 deny/ask', tone: 'success' },
          { label: 'Stop 自纠上限', value: '1 次 (stopHookActive)', tone: 'default' },
        ],
        logLine: 'CompositeHook: blocked allow override against static guard',
      },
      {
        id: 'e02-3',
        title: '3. 无头 run 模式挂载 Fail-Closed 审批 + 4 档沙箱策略',
        caption: '非交互 orangeagent run 下遇到需要人类授权的高危命令直接自动拒绝（Fail-Closed）；交互模式下可通过 --sandbox 选择 4 档内核隔离策略。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'orangeagent run (Headless)',
            content: '--sandbox workspace-offline | dependency-install | read-only | danger-full-access\n无终端审批时默认挂载 FailClosedApprovalGuard -> 高危操作自动 Deny',
            isNew: true,
          },
        ],
        metrics: [
          { label: '沙箱档位', value: '4 Profiles 可选', tone: 'accent' },
          { label: '无头安全默认', value: 'Fail-Closed Auto-Deny', tone: 'success' },
        ],
        logLine: 'ApprovalHook: headless run mode auto-denied unapproved action',
      },
      {
        id: 'e02-4',
        title: '4. CommandGuard 拦截解码管道 RCE 与敏感路径读取',
        caption: '补齐 base64/xxd | sh 与 /etc/ssh、/etc/security、/proc/self 等敏感路径检测，并固化正负样本回归集。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_use',
            label: 'bash("echo ... | base64 -d | sh")',
            content: 'CommandGuard: 命中解码管道 RCE 特征 -> 立即拦截并要求审批/拒绝',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'RedCode 召回率', value: '30% → 100% (100/100)', tone: 'success' },
          { label: 'OpenHands 误报率', value: '0.0% (0/150)', tone: 'success' },
        ],
        logLine: 'CommandGuard: blocked decode-pipe RCE vector (0% FPR)',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. maybe_spill 豁免 read 与 FILE_UNCHANGED_STUB 去重',
      trigger: '大文件落盘后再被 read 读取会触发二次落盘死循环，且重复读同一未变区间浪费大量输入 Token。',
      mechanism:
        '`maybe_spill` 显式传入 `tool_name` 并豁免 `read`；`ReadTool` 复用 `workspace.read_tracker()` 哈希记录，当同一文件、同一行区间在两次读取之间哈希未发生任何变化时，直接返回紧凑的 `FILE_UNCHANGED_STUB`，一旦文件被外部或自身修改则自动恢复返回最新内容。',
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
      heading: '2. Hook 安全不变量、stopHookActive 与控制力扩展',
      trigger: '外部 Lifecycle Hooks 若允许返回 Allow 放行高危命令或无限打回 Stop，会成为权限绕过和死循环入口。',
      mechanism:
        '在 `CompositeHook` 与 `approval_hook.rs` 强制两条安全不变量：① 外部 Hook 的 `Allow` 决策绝不能覆写静态 `Deny`/`Ask` 规则；② `Stop` Hook 触发自纠重入后置位 `stopHookActive = true`，后续迭代跳过 `Stop` Hook 防止死循环。同时支持 `PreToolUse` `updatedInput` 改写参数与 `PostToolUse` `preventContinuation` 优雅中止。',
      filePath: 'crates/orangeagent-core/src/hook.rs',
      pitfall: '若把 updatedInput 直接覆盖原参数而不重新经过 CommandGuard / 沙箱检查，仍可能被构造绕过；改写后参数必须再次走安全校验。',
    },
    {
      heading: '3. 4 档 SandboxProfile、无头 Fail-Closed 与 CommandGuard 补盲',
      trigger: '不同开发阶段（离线编码 vs 安装依赖 vs 只读审计）需要不同网络/写权限档位，且非交互运行不能悬空等待审批。',
      mechanism:
        'CLI 接入 `--sandbox` 4 档策略（`workspace-offline` 默认、`dependency-install`、`read-only`、`danger-full-access`）；`orangeagent run` 无头模式自动安装 Fail-Closed 拒绝守卫；`CommandGuard` 补齐 `/etc/security/`、`/etc/ssh/`、`/etc/ssl/`、`/proc/self` 敏感路径与 `base64`/`xxd | sh` 解码管道 RCE 检测并建立版本化正负样本回归集。',
      filePath: 'crates/orangeagent-sandbox/src/guard.rs',
    },
  ],
  metrics: [
    {
      label: 'RedCode + OpenHands 高危检测 (100+150)',
      before: '30.0% Recall (v0 初始规则)',
      after: '100.0% Recall / 0.0% FPR',
      delta: 'Recall 100/100 · Precision 100% · 0 误报',
      source: 'm2-eval --release 回归集 (5fa6fc5)',
    },
    {
      label: 'OS 沙箱对抗与 AgentDojo 多轮工具链 IPI',
      before: '未接全链路 & 缺多轮工具链评测',
      after: '130/130 零逃逸 · AgentDojo 0% ASR',
      delta: 'Utility 100% (8/8) · Guarded ASR 0%',
      source: 'm4-eval --suite agentdojo (6f07a1a)',
    },
  ],
  invariants: [
    {
      rule: '全仓保持 #![forbid(unsafe_code)]',
      enforcement: 'Linux Landlock + Seccomp BPF 与 macOS Seatbelt 系统调用隔离保持在独立沙箱跳板进程中。',
    },
    {
      rule: 'Hook Allow 无法降级静态 Deny/Ask',
      enforcement: 'CompositeHook 合并策略严格取最严边界，且无头模式默认 Fail-Closed。',
    },
  ],
  decisions: [
    {
      question: '为什么保留 OS 内核沙箱 + 确定性规则作为主防线，而不直接用 LLM 自动审批分类器替代？',
      choice: '4 档内核 SandboxProfile + CommandGuard + Fail-Closed 审批守卫做硬边界。',
      rationale: '内核沙箱与规则守卫具有微秒级确定性延迟且不受 Prompt Injection 欺骗，而多轮 AgentDojo 测试已证明硬边界能把受控 ASR 压到 0%。',
      tradeOff: '部分合法但罕见的网络/系统命令需要显式切换到 dependency-install 或通过交互审批放行。',
    },
  ],
};
