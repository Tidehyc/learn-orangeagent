import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S02: LessonContent = {
  id: 's02',
  layer: 'L1',
  milestoneId: 's03',
  title: 'Tool Use',
  subtitle: '主循环一行不改：把新能力抽象成标准化 Trait 与确定性分发映射，一个 Handler 就是一把新工具',
  motto: 'Adding a tool means adding one handler — 循环不变，能力随工具表线性生长。',
  oneLineInsight:
    'Agent 的能力边界不在模型本身，而在工具注册表：实现统一的 Tool Trait（含参数级 is_concurrency_safe）并注册进 BTreeMap 确定性 ToolRegistry，主循环无需改动一行代码就能按名分发、并发读与安全写。',
  keySymbols: [
    'Tool',
    'ToolRegistry',
    'ConcurrencyMode',
    'ReadFileTracker',
    'ReadTool',
    'EditTool',
    'BashTool',
    'BashTaskTool',
    'CompactTool',
    'ExpandSpanTool',
    'TodoWriteTool',
    'SubagentTool',
  ],
  coreSkeleton: `// ToolRegistry 用 BTreeMap 保证导出顺序稳定，防止 Prompt Cache 抖动
pub struct ToolRegistry {
    tools: BTreeMap<String, Arc<dyn Tool>>,
}

async fn dispatch_tool(registry: &ToolRegistry, call: &ToolCall, ctx: &ToolContext) -> ToolOutput {
    let Some(tool) = registry.get(&call.name) else {
        return ToolOutput::error(format!("Unknown tool \`{}\`", call.name));
    };
    tool.execute(call.arguments.clone(), ctx).await
}`,
  simulator: {
    title: 'Tool Dispatch 与防盲写守卫剧场',
    subtitle: '点击 Next，观察模型如何通过 ToolRegistry 调度 read / edit / bash，触发先读后写守卫与去重',
    stages: ['模型选工具', '查注册表分发', '防盲写拦截', '先读再改成功', '执行验证收口'],
    steps: [
      {
        id: 'tool-1',
        title: '1. 模型未读文件就尝试直接调用 edit',
        caption: '模型在第一轮直接猜了 src/lib.rs 的内容并调用 edit。ToolRegistry 按名称路由给 EditTool（公开 Schema 为扁平的 path / old_text / new_text）。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '把 src/lib.rs 里的 timeout_ms 默认值从 5000 改成 10000，并跑一次测试。',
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
          { label: '分发目标', value: 'EditTool::execute', tone: 'accent' },
          { label: 'ConcurrencyMode', value: 'ExclusiveSequential', tone: 'warning' },
          { label: 'ReadFileTracker', value: '未记录 src/lib.rs', tone: 'danger' },
        ],
        logLine: 'ToolRegistry::get("edit") -> EditTool (ExclusiveSequential)',
      },
      {
        id: 'tool-2',
        title: '2. ReadFileTracker 拦截盲写，返回结构化报错',
        caption: 'EditTool 检查 WorkspaceContext::read_tracker，发现文件从未被 read 过，直接拒绝写入并把错误作为 ToolResult 喂回模型。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '把 src/lib.rs 里的 timeout_ms 默认值从 5000 改成 10000，并跑一次测试。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: edit(path = "src/lib.rs", ...)',
          },
          {
            role: 'tool_result',
            label: 'ToolResult · call_01 (is_error)',
            content: 'refusing to edit `src/lib.rs` before reading it; call `read` first',
            isNew: true,
          },
        ],
        metrics: [
          { label: '拦截结果', value: 'ToolOutput::error', tone: 'danger' },
          { label: '磁盘改动', value: '0 bytes（安全未触盘）', tone: 'success' },
          { label: '主循环状态', value: '错误回填，继续下一轮', tone: 'default' },
        ],
        logLine: 'EditTool rejected blind write -> returned ToolOutput::error',
      },
      {
        id: 'tool-3',
        title: '3. 模型自纠：先调用 read 记录 FNV-1a 指纹与行范围',
        caption: 'ReadTool 返回带行号文本（默认 limit=200，上限 2000），同时写入 FNV-1a 64 位哈希及 (path, offset, limit) 范围摘要；若后续重复读未变更区间，会返回 FILE_UNCHANGED_STUB。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'tool_result',
            label: 'ToolResult · call_01 (is_error)',
            content: 'refusing to edit `src/lib.rs` before reading it; call `read` first',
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
            content: '  12 | pub const DEFAULT_TIMEOUT_MS: u64 = 5000;',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'ConcurrencyMode', value: 'ReadOnlyParallel', tone: 'accent' },
          { label: 'ReadFileTracker', value: '已记录 fnv1a_64(src/lib.rs)', tone: 'success' },
          { label: '内置工具规模', value: '12 文件 / 14 工具（含扩展）', tone: 'default' },
        ],
        logLine: 'ReadTool recorded FNV-1a hash & range digest for src/lib.rs',
      },
      {
        id: 'tool-4',
        title: '4. 再次 edit 原子落盘，并用 bash 跑测收口',
        caption: 'EditTool 校验哈希一致后在内存完成替换（精确→模糊缩进匹配）并原子写盘；随后模型调用 bash 跑测试（长任务可设 run_in_background=true 并由 bash_task 管理），拿到通过结果后输出纯文本总结。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_03: edit("src/lib.rs", "5000", "10000") -> edited (1 hunk(s))',
            isNew: true,
          },
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_04: bash(command = "cargo test") -> ok（教学示例输出）',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: '已先读取确认 src/lib.rs 第 12 行，将 DEFAULT_TIMEOUT_MS 修改为 10000，并通过 cargo test（示例）。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '写入方式', value: 'atomic_write_file', tone: 'success' },
          { label: 'Bash 守卫', value: 'PGID 回收 + 45s 无输出看门狗', tone: 'accent' },
          { label: 'Loop 结果', value: 'Completed', tone: 'success' },
        ],
        logLine: 'EditTool committed atomically; BashTool exited 0',
      },
    ],
  },
  problem: {
    summary:
      '如果只给 Agent 一个大而全的 bash 工具，虽然理论上什么都能做，但在工程上很快会撞上三堵墙：',
    painPoints: [
      '模型用 sed/cat 改大文件极易破坏缩进与引号，一旦写错很难自动局部回退或拿到干净的 Unified Diff。',
      '盲写与并发踩踏风险：模型常在不读文件或文件刚被外部修改的情况下直接覆盖写入；多会话 Daemon 若共享读状态还会彼此污染。',
      '每加一个新工具就去改主循环的 match 分支，会让核心循环迅速膨胀，且工具顺序稍有变化就会击穿前缀缓存。',
    ],
  },
  solution: {
    summary:
      '保持 s01 主循环一行不改，把工具系统演进为“统一 Trait + BTreeMap 注册表 + 分层工具生态（12 个 harness 工具文件 / 14 个内置工具 + 跨 crate 扩展）”：',
    keyIdeas: [
      '统一 Tool Trait 与参数级并发：ConcurrencyMode 默认保守设为 ExclusiveSequential；BashTool 与 BashTaskTool 覆写 is_concurrency_safe(&Value)，让只读 shell 命令与 list/status 查询安全并发。',
      'BTreeMap 确定性注册表 + MCP 懒披露：ToolRegistry 确保 tools[] 顺序永远字母序稳定；外部 MCP 工具总数 <= 8 时直连注册，超过 8 个自动切换为固定 tool_search（BM25）+ tool_call 双元工具保护前缀缓存。',
      'ReadFileTracker 去重与会话隔离：基于 64 位 FNV-1a 记录全文件哈希与 (path, offset, limit) 范围摘要，支持防盲写、FILE_UNCHANGED_STUB 去重、压缩后 clear_ranges() 失效去重（保留防盲写哈希），以及 Daemon 内通过 for_new_session() 按会话隔离。',
      '后台 Bash 与卡死看门狗：支持 run_in_background: true 异步执行，搭配 bash_task（list/status/stop PGID 终止）与 45s 无输出/交互提示检测看门狗。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 用 BTreeMap 锁死工具导出顺序',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        'ToolRegistry 将工具按名称存入 BTreeMap<String, Arc<dyn Tool>>。无论程序启动时注册顺序如何，发送给大模型的 tools[] 数组永远保持字母序稳定。当前 orangeagent-harness/src/tools/ 下包含 12 个工具文件、14 个内置 Tool：read / write / edit / bash / bash_task / grep / glob / ask_user / subagent / compact / expand_span / todo_write / enter_worktree / exit_worktree（register_core_tools_with_session_runtime 注册其中 8 个核心工具）；跨 crate 还有 memory_search、task（TaskGraphTool）、MCP 懒加载工具及 Daemon 的 schedule_cron / list_crons / cancel_cron。',
      pitfall:
        '如果使用标准库 HashMap，每次进程启动随机化 HashSeed 都会打乱 tools[] 顺序，直接击穿 Prompt Cache。（注：`74d12cc` 已将 `lib.rs` 注释从“6 core coding tools”对齐为“8 core coding tools”。）',
    },
    {
      heading: '2. ReadFileTracker：FNV-1a 防盲写、FILE_UNCHANGED_STUB 与 Daemon 隔离',
      filePath: 'crates/orangeagent-harness/src/workspace.rs',
      explanation:
        'ReadTool 嗅探前 8192 字节拒绝二进制后，将文件 64 位 FNV-1a 摘要写入 ReadFileTracker::hashes，同时把 (path, offset, limit) 摘要写入 ranges。重复读取同一未改动区间时直接返回 FILE_UNCHANGED_STUB。上下文压缩后通过 clear_ranges() 清空去重缓存但保留 hashes，确保防盲写不失效。在 Daemon 中，ManagedSession::open 调用 workspace.for_new_session() 为每个会话创建独立 ReadFileTracker，避免跨会话串读或误放行盲写。',
      pitfall:
        '切忌误以为使用的是 SHA-256；源码实际为确定性 64 位 FNV-1a（fnv1a_64）。Fork 子智能体则使用 snapshot_clone() 或 worktree 路径重映射的 snapshot_clone_remapped() 继承读状态但不反向污染父会话。',
    },
    {
      heading: '3. EditTool 扁平公开 Schema 与内存原子替换',
      filePath: 'crates/orangeagent-harness/src/tools/edit.rs',
      explanation:
        '为降低模型调用 JSON 出错率，EditTool::parameters_schema() 对外暴露单一扁平必填 Schema：path / old_text / new_text（可选 replace_all，additionalProperties: false，不含 edits）。运行时 EditArgs 内部仍兼容接收 edits: Vec<EditHunk>（与顶层 old_text/new_text 互斥），全部 hunk 在内存中按“精确→忽略行首尾空白的缩进模糊匹配”应用完毕后，再经 atomic_write_file（同目录临时文件 sync_all + persist）原子替换。',
      pitfall:
        '多 hunk 绝不能改一半失败就留在磁盘上；公开 Schema 保持扁平可显著降低弱模型参数幻觉（单测 edit_schema_is_single_required_flat_shape 强制校验）。',
    },
    {
      heading: '4. 参数级并发 Bash、后台任务与 45s 无输出看门狗',
      filePath: 'crates/orangeagent-harness/src/tools/bash.rs',
      explanation:
        'BashTool 默认超时 120s（上限 600s）、输出截断 30 KiB，静态声明 ExclusiveSequential，但覆写 is_concurrency_safe 让非后台且通过 is_read_only_shell_command 校验的只读命令可并发。传入 run_in_background: true 时立即返回 task_id，配合 bash_task（list/status 并发安全，stop 走 PGID 整组终止）管理。后台任务内置 45s 无输出看门狗，结合 detect_interactive_prompt 识别 (y/n) / password: 等阻塞提示并投递 <task_notification>。',
      pitfall:
        '只读命令解析器会保守拒绝重定向、命令替换（$ / 反引号）、换行符及后台符，宁可退回串行也绝不把潜在写命令放进并发批次。',
    },
  ],
  changesFromPrev: [
    '在 s01 主循环保持不变的前提下，引入 Tool Trait（含参数级 is_concurrency_safe）与 BTreeMap 确定性 ToolRegistry。',
    '工具集从早期“6+2”扩展为 12 个 harness 工具文件 / 14 个内置工具（核心注册 8 个）及 memory_search / task / MCP 懒披露 / cron 工具。',
    '固化 EditTool 扁平公开 Schema、ReadFileTracker（FNV-1a + FILE_UNCHANGED_STUB + Daemon 会话隔离；`dd31013` 优化为单次摘要 + 零拷贝读）与后台 Bash 45s 看门狗（`dd31013` 实测 16 路并发只读 1.96x、PGID 强杀 max 114.96ms / 0 孤儿）。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行工具集与 Daemon 会话隔离回归测试：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-harness tools::',
      'cargo test -p orangeagent-cli audit2_daemon_sessions_isolate_read_file_tracker_and_blind_edit',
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
      '在 OpenAI Codex（`codex-rs`）中，模型吐出的工具调用统一由 `ToolRouter` 解析成带来源标记的 `ToolCall`（区分普通函数、MCP 工具还是自定义工具），再交给 `ToolCallRuntime` 调度执行。',
      '并发控制上，Codex 没有在主循环里手工把工具切分成连续批次，而是在 `ToolCallRuntime` 内部维护了一把 `Arc<RwLock<()>>`（`parallel_execution`）。当 `router.tool_supports_parallel(&call)` 为真时，调用方获取 `.read()` 共享锁并发执行；遇到不支持并行的变更工具，则获取 `.write()` 独占锁自然形成屏障。',
      '文件修改层面，Codex 把代码补丁做成了独立的 `codex-apply-patch` crate：模型一次输出类似 Unified Diff 的多文件补丁（`*** Begin Patch`），由专用解析器校验并一次性应用新增、删除、重命名与修改。而 OrangeAgent 采用结构化 JSON 工具（`edit` / `write`）配合 `ReadFileTracker` 强制先读后写，更符合通用 Function Calling 模型习惯。',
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
        dimension: '并发准入控制',
        orangeAgent: '静态 ConcurrencyMode + 参数级 is_concurrency_safe(&Value)（如只读 bash 与 bash_task list/status 可并发）',
        codexCli: 'ToolCallRuntime 内部使用 tokio::sync::RwLock<()> 动态申请读/写锁',
      },
      {
        dimension: '代码编辑原语',
        orangeAgent: '扁平公开 Schema 的 edit/write 工具（内部兼容多 hunk）+ 缩进模糊匹配 + ReadFileTracker(FNV-1a)',
        codexCli: '专用 apply-patch crate 解析自由格式多文件补丁协议',
      },
      {
        dimension: '注册表确定性',
        orangeAgent: 'BTreeMap 保证导出顺序稳定；MCP 工具 > 8 个自动切换 tool_search + tool_call 懒披露',
        codexCli: 'ToolRegistry 按配置能力动态装配工具列表并缓存',
      },
    ],
    tradeOffs: [
      'Codex 的 `RwLock` + `apply-patch` 适合高吞吐异步任务流与训练过专门补丁格式的模型，一次可跨多文件批量改代码；',
      'OrangeAgent 的 `ReadFileTracker` + 结构化 `edit` 对通用开源/商用模型更友好，能把“盲写”和“外部改冲突”在工具层直接拦截成清晰报错。',
    ],
  },
  deepDive: {
    dataFlow: [
      '模型返回 ToolCall（name + JSON arguments）后，主循环按参数级 is_concurrency_safe 分批调度（或由 StreamingToolExecutor 流式预执行）。',
      'ToolRegistry::get(name) 查表定位对应 Arc<dyn Tool>，未命中则返回结构化未知工具错误（Unknown tool `...`）。',
      'ReadTool 命中未变更区间返回 FILE_UNCHANGED_STUB；EditTool/WriteTool 校验 ReadFileTracker FNV-1a 哈希一致后内存应用并原子落盘；后台 Bash 由 bash_task 与 45s 看门狗监控。',
    ],
    contracts: [
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '统一工具名称、Schema、静态并发模式、参数级 is_concurrency_safe 与异步执行接口',
      },
      {
        symbol: 'ToolRegistry',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '基于 BTreeMap 的确定性工具注册与按名路由表',
      },
      {
        symbol: 'ReadFileTracker',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/workspace.rs',
        responsibility: 'FNV-1a 哈希防盲写、范围级 FILE_UNCHANGED_STUB 去重、压缩 clear_ranges() 与 Daemon 按会话隔离',
      },
      {
        symbol: 'EditTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/edit.rs',
        responsibility: '扁平公开 Schema（内部兼容多 hunk）、强制先读后写、缩进模糊匹配与原子写盘',
      },
      {
        symbol: 'BashTool / BashTaskTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/bash.rs',
        responsibility: '只读命令参数级并发、PGID 进程组回收、run_in_background 异步管理与 45s 无输出看门狗',
      },
    ],
    decisions: [
      {
        question: '为什么 ConcurrencyMode 默认值是 ExclusiveSequential，同时又增加 is_concurrency_safe(&Value)？',
        choice: '静态默认保守串行，支持细粒度并发的工具按调用参数显式 opt-in',
        rationale: '新工具忘记覆写时绝不会误引入写竞争，同时只读 bash 与 bash_task list/status 仍能享受并发加速。',
        tradeOff: '只读 shell 命令识别必须保守拒绝管道重定向/变量替换，部分无害复杂命令会退回串行。',
      },
    ],
  },
};
