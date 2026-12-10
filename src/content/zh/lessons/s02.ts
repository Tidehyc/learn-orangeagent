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
    'Agent 的能力边界不在模型本身，而在工具注册表：只要实现统一的 Tool Trait 并注册进确定性 ToolRegistry，主循环无需改动一行代码就能按名分发、并发读与安全写。',
  keySymbols: ['Tool', 'ToolRegistry', 'ConcurrencyMode', 'ReadTool', 'EditTool', 'BashTool'],
  coreSkeleton: `// ToolRegistry 用 BTreeMap 保证导出顺序稳定，防止 Prompt Cache 抖动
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
    title: 'Tool Dispatch 与防盲写守卫剧场',
    subtitle: '点击 Next，观察模型如何通过 ToolRegistry 调度 read / edit / bash，并触发先读后写守卫',
    stages: ['模型选工具', '查注册表分发', '防盲写拦截', '先读再改成功', '执行验证收口'],
    steps: [
      {
        id: 'tool-1',
        title: '1. 模型未读文件就尝试直接调用 edit',
        caption: '模型在第一轮直接猜了 src/lib.rs 的内容并调用 edit。ToolRegistry 按名称路由给 EditTool。',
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
            content: 'Error: must call `read` on src/lib.rs before editing it.',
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
        title: '3. 模型自纠：先调用 read 记录文件哈希',
        caption: '模型收到报错后立刻改调 read("src/lib.rs")。ReadTool 返回带行号的文本，同时把文件哈希写入 read_tracker。',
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
          { label: 'ReadFileTracker', value: '已记录 fnv1a_64(src/lib.rs)', tone: 'success' },
          { label: '工具数量', value: '6+2 黄金工具集', tone: 'default' },
        ],
        logLine: 'ReadTool recorded content hash for src/lib.rs',
      },
      {
        id: 'tool-4',
        title: '4. 再次 edit 原子落盘，并用 bash 跑测收口',
        caption: 'EditTool 校验哈希一致后在内存完成精确/模糊缩进替换并原子写盘；随后模型调用 bash 跑测试，拿到通过结果后输出纯文本总结。',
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
            content: '已先读取确认 src/lib.rs 第 12 行，将 DEFAULT_TIMEOUT_MS 修改为 10000，并通过 cargo test（12 passed）。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '写入方式', value: 'atomic_write_file', tone: 'success' },
          { label: 'Bash 隔离', value: 'PGID 进程组超时回收', tone: 'accent' },
          { label: 'Loop 结果', value: 'Completed', tone: 'success' },
        ],
        logLine: 'EditTool committed atomically; BashTool passed 12 tests',
      },
    ],
  },
  problem: {
    summary:
      '如果只给 Agent 一个大而全的 bash 工具，虽然理论上什么都能做，但在工程上很快会撞上四堵墙：',
    painPoints: [
      '编辑脆弱：模型用 sed/cat 改大文件极易破坏缩进与引号，一旦中途出错很难局部回退，也拿不到干净的 Unified Diff。',
      '盲写覆盖：模型常在未读文件、或文件刚被外部编辑器修改的情况下直接覆盖写入，造成静默丢代码。',
      '循环膨胀与缓存失效：每加一个新工具就去改主循环的 match 分支会让核心循环迅速膨胀，且工具顺序稍有变化就会击穿前缀缓存。',
      '并行踩踏与进程泄漏：模型单轮吐出多个工具调用时若缺乏读写隔离会互相踩踏状态；而 bash 命令超时或取消若只杀父进程，后台派生子进程会成为孤儿泄漏。',
    ],
  },
  solution: {
    summary:
      '保持 s01 的主循环一行不改，围绕“6+2 黄金工具集 + 先读后改 + 统一注册表 + 并发与进程隔离”收口工具系统：',
    keyIdeas: [
      '6+2 黄金工具集与结构化编辑：拆分出 read/write/edit/bash/glob/grep 与 ask_user/subagent 专用工具；其中 EditTool 采用扁平的 { path, old_text, new_text, replace_all? } 结构化入参，在内存完成唯一性校验与匹配（精确匹配失败时自动降级为缩进模糊匹配），再经临时文件 rename 原子落盘并返回 Unified Diff。',
      'ReadFileTracker 防盲写与冲突拦截：ReadTool 返回带行号内容时记录路径与内容哈希到 ReadFileTracker，EditTool / WriteTool 落盘前必须校验“已读且哈希未漂移”，未读或被外部改过即直接报错拒绝。',
      '统一 Tool Trait 与 BTreeMap 确定性注册表：所有工具实现 name / parameters_schema / execute，新增工具只需注册进 ToolRegistry 而不改主循环；注册表刻意用 BTreeMap 而非 HashMap，保证每次导出的 tools[] 永远按字母序排列，守住 Prompt Cache。',
      '并发安全契约与 PGID 进程组回收：ConcurrencyMode 默认保守设为 ExclusiveSequential，仅 read / grep / glob 等纯只读工具显式声明 ReadOnlyParallel；BashTool 为每次命令创建独立 PGID 进程组，超时或取消时连同后台子进程整组回收。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 用 BTreeMap 锁死工具导出顺序',
      filePath: 'crates/orangeagent-core/src/tool.rs',
      explanation:
        '在 ToolRegistry 中，工具按名称存入 BTreeMap<String, Arc<dyn Tool>>。这意味着无论程序启动时注册顺序如何，发送给大模型的 tools[] 数组永远保持字母序稳定。',
      pitfall:
        '如果使用标准库 HashMap，每次进程启动随机化 HashSeed 都会打乱 tools[] 顺序，直接导致昂贵的 Prompt Cache 全部失效。',
    },
    {
      heading: '2. ReadFileTracker：先读后改与外部冲突检测',
      filePath: 'crates/orangeagent-harness/src/tools/read.rs',
      explanation:
        'ReadTool 在返回带行号文件内容的同时，会把路径与当前内容哈希写进 WorkspaceContext::read_tracker。后续 EditTool 或 WriteTool 覆盖已有文件时必须校验该记录，若文件被外部编辑器改动过则立刻报错拒绝。',
      pitfall:
        '不要把二进制文件喂进上下文：ReadTool 会先嗅探前 8KB 字节，发现 NUL 字节立即拒读并提示模型，避免乱码污染上下文。',
    },
    {
      heading: '3. 扁平结构化模糊缩进编辑与 PGID 安全 Shell',
      filePath: 'crates/orangeagent-harness/src/tools/edit.rs',
      explanation:
        'EditTool 对外暴露扁平的 { path, old_text, new_text, replace_all? } 必填契约（禁用多余字段），先在内存验证唯一性并完成替换（精确匹配失败时降级到忽略行首尾空白的缩进模糊匹配，且自动保留文件原有缩进与换行符），确认有实际改动后再通过临时文件 rename 原子落盘。BashTool 则为每次命令创建独立进程组（PGID），超时或用户取消时连同后台子进程整组回收。',
      pitfall:
        '当 old_text 在文件中命中多处且未显式传入 replace_all: true 时必须直接报错拒绝，绝不能靠猜去替换第一处；所有校验与替换都在内存完成后再原子替换文件。',
    },
  ],
  changesFromPrev: [
    '在 s01 主循环保持不变的前提下，引入 Tool Trait 与 BTreeMap 确定性 ToolRegistry。',
    '落地 6+2 黄金工具集（read/write/edit/bash/glob/grep + ask_user/subagent）与 ReadFileTracker 防盲写守卫。',
  ],
  tryIt: {
    description: '运行工具集测试，验证模糊缩进编辑、防盲写拦截与 PGID 超时回收：',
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
        orangeAgent: 'Tool 声明 ConcurrencyMode，主循环将连续只读工具打包进 join_all',
        codexCli: 'ToolCallRuntime 内部使用 tokio::sync::RwLock<()> 动态申请读/写锁',
      },
      {
        dimension: '代码编辑原语',
        orangeAgent: '扁平 edit/write JSON 工具（old_text/new_text）+ 内存缩进模糊匹配 + ReadFileTracker',
        codexCli: '专用 apply-patch crate 解析自由格式多文件补丁协议',
      },
      {
        dimension: '注册表确定性',
        orangeAgent: 'BTreeMap 保证每次导出 ToolDefinition 字母序一致',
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
      '模型返回 ToolCall（name + JSON arguments）后，主循环按 ConcurrencyMode 分批调度。',
      'ToolRegistry::get(name) 查表定位对应 Arc<dyn Tool>，未命中则返回结构化未知工具错误。',
      'EditTool/WriteTool 检查 ReadFileTracker 哈希一致后，内存完成替换并原子写盘，返回 Unified Diff。',
    ],
    contracts: [
      {
        symbol: 'Tool',
        kind: 'Trait',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '统一工具名称、Schema、并发声明与异步执行接口',
      },
      {
        symbol: 'ToolRegistry',
        kind: 'Struct',
        file: 'crates/orangeagent-core/src/tool.rs',
        responsibility: '基于 BTreeMap 的确定性工具注册与按名路由表',
      },
      {
        symbol: 'ReadTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/read.rs',
        responsibility: '带行号分页读取 UTF-8 文件并写入 ReadFileTracker 哈希记录',
      },
      {
        symbol: 'EditTool',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/tools/edit.rs',
        responsibility: '强制先读后写、单块唯一性校验/模糊缩进匹配与原子写盘',
      },
    ],
    decisions: [
      {
        question: '为什么 ConcurrencyMode 默认值是 ExclusiveSequential 而不是 ReadOnlyParallel？',
        choice: '默认保守串行，只读工具显式 opt-in 并发',
        rationale: '以后新增工具时即使开发者忘了覆盖 concurrency_mode()，也不会意外引入并发写竞争。',
        tradeOff: '新写的只读工具若忘记显式声明 ReadOnlyParallel，会少享受一批并发加速。',
      },
    ],
  },
};
