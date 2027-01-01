import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S12: LessonContent = {
  id: 's12',
  layer: 'L5',
  milestoneId: 's13',
  title: 'Skills, Hooks & MCP',
  subtitle: '层级 AGENTS.md 规则、渐进披露技能、确定性外部 Hooks 与 rmcp + BM25 懒加载 MCP：能力无限扩展，静态前缀保持稳定',
  motto: 'Discover instructions hierarchically, load skills on demand, index MCP lazily, enforce hooks deterministically — 规则逐级收敛，能力按需加载，前缀缓存稳如磐石。',
  oneLineInsight:
    '如果把几十个 `SKILL.md` 和上百个外部 MCP 工具全量塞进首轮系统提示词与 `tools[]`，不仅上下文被迅速撑爆，增删插件还会击穿 Prompt Cache。OrangeAgent 通过四件套收口扩展体系：层级 `AGENTS.md`/`CLAUDE.md` 注入（`InstructionBundle`）、只放摘要按需 `read` 正文的 `SKILL.md` 渐进披露（`SkillCatalog`）、基于 `rmcp` + Okapi BM25 的懒加载 MCP 元工具（`tool_search` + `tool_call`），以及带安全不变量的 Shell/HTTP 生命周期 Hooks 与可选写后 LSP 诊断。',
  keySymbols: ['InstructionBundle', 'SkillMetadata', 'SkillCatalog', 'Bm25ToolIndex', 'McpToolEntry', 'RmcpSession', 'ReconnectableSession', 'HookPhase', 'HookDecision', 'ExternalHooksRunner', 'LspDiagnosticsHook'],
  coreSkeleton: `// 1. 层级规则 + Skills：WorkspaceExtensions 拼入静态系统提示词，SKILL.md 正文由模型按需 read()
let extensions = WorkspaceExtensions::discover(workspace_root, Some(data_dir));
let static_prompt = extensions.compose_system_prompt(base_prompt);

// 2. MCP：外部工具 > 8 个时切到 Bm25ToolIndex，主 tools[] 只暴露稳定的 tool_search + tool_call
let hits = bm25_index.search("postgres query", None, 6);

// 3. Hooks：6 个生命周期阶段触发 Shell/HTTP（FailOpen 静默放行 / FailClosed 拦截）
match hooks.dispatch(&event).await {
    HookDecision::PassThrough | HookDecision::Allow => {} // Allow 不会覆写后续 Deny/ShortCircuit
    HookDecision::Modify(next_payload) => args = next_payload,
    HookDecision::Deny(reason) => return ToolOutput::error(reason),
    HookDecision::ShortCircuit(reason) => return SingleToolOutcome::ShortCircuit(reason),
}`,
  simulator: {
    title: '渐进披露与 BM25 懒加载剧场',
    subtitle: '点击 Next，观察 MCP 工具与 Skills 如何在不膨胀静态前缀的情况下被精准按需激活（工具/Skill 数量为教学模拟示意，非实测基准；标注 dd31013 的数字为本地实测）',
    stages: ['静态目录挂起', 'BM25 搜索 MCP', '按需 read 技能', 'Hook 拦截校验', '稳定收口'],
    steps: [
      {
        id: 'ext-1',
        title: '1. 启动态：层级规则合并，MCP 工具进 BM25 索引，Skills 只放摘要',
        caption: 'InstructionBundle 按 UserGlobal -> RepositoryAncestor -> WorkspaceLocal 合并 AGENTS.md/CLAUDE.md（单文件 16 KiB / 总计 32 KiB）；SkillCatalog 仅放 frontmatter 摘要（教学模拟示意，非实测基准）；外部 MCP 工具总数超过 8 个时入 Bm25ToolIndex，主 tools[] 仅保留 8 个核心工具与固定 tool_search + tool_call，tools[] 不再随新增 MCP 工具膨胀，<mcp_status> 置于 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix · Constant Size',
            content: '<project_instructions> 层级规则已合并 | <available_skills> 一行摘要（教学模拟示意） | tools[]: 8 个核心工具 + tool_search + tool_call（新增 MCP 工具不再膨胀）',
            isNew: true,
          },
          {
            role: 'user',
            label: 'User',
            content: '帮我查一下线上 Postgres 测试库里 users 表的索引，并按团队规范写迁移脚本。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '外部 MCP 工具', value: '50 个（教学模拟示意，已入 BM25 索引）', tone: 'accent' },
          { label: '元工具开销', value: '固定 tool_search + tool_call（恒定）', tone: 'success' },
          { label: 'Skill 披露模式', value: 'Metadata Only', tone: 'default' },
        ],
        logLine: 'Bm25ToolIndex indexed MCP tools; static prefix frozen',
      },
      {
        id: 'ext-2',
        title: '2. 模型调 tool_search 检索 Postgres 相关 MCP 工具',
        caption: '模型调 tool_search(query = "postgres sql schema index", limit = 6)（默认 limit 6、上限 20，可带 server 过滤与 refresh: true 触发 refresh_catalog() 按需刷新目录）；Bm25ToolIndex（k1=1.5, b=0.75）对加权字段打分返回匹配定义与 input_schema。dd31013 独立微基准：5 参数典型 50 工具 Direct 12,221 -> LazySearch 358 est. tokens，省 97.1%；35 工具省 95.8%。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'Assistant · tool_use',
            content: 'call_01: tool_search(query = "postgres sql schema index", limit = 6)',
            isNew: true,
          },
          {
            role: 'tool_result',
            label: 'ToolResult · Bm25SearchHit',
            content: 'mcp__postgres__query_* (top score: 2.3278，dd31013 本地实测，N=50；N=35 时 top 为 2.4165 / 2.3959)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'BM25 算法', value: 'Okapi (k1=1.5, b=0.75)', tone: 'default' },
          { label: 'Schema 节省', value: '省 97.1%（12,221 -> 358 est. tokens，dd31013 本地实测）', tone: 'success' },
          { label: '主 tools[]', value: '依然未修改（真 API 缓存命中率【待真API测】）', tone: 'success' },
        ],
        logLine: 'Bm25ToolIndex::search("postgres query", None, 6) -> top 2.3278 (dd31013)',
      },
      {
        id: 'ext-3',
        title: '3. 模型按需 read(".orangeagent/skills/db-migration/SKILL.md") 加载规范',
        caption: '看到摘要里的 db-migration 技能后，模型用 read 工具按需读入完整迁移规范正文；同名技能由 WorkspaceLocal 覆盖 UserGlobal，无需提前塞满系统提示词。',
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
            content: '# DB Migration Skill\n1. 所有 DDL 必须包含并发索引选项与回滚脚本...',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Skill 作用域', value: 'WorkspaceLocal > UserGlobal', tone: 'accent' },
          { label: '按需加载', value: '仅加载命中的 1 份正文', tone: 'success' },
          { label: '前缀缓存', value: 'PrefixGuard 单测已验证；真 API 命中率【待真API测】', tone: 'success' },
        ],
        logLine: 'Loaded SKILL.md body on demand via ReadTool',
      },
      {
        id: 'ext-4',
        title: '4. BeforeToolUse Hook 安全校验与写后 LSP 诊断',
        caption: 'BeforeToolUse 执行 Shell/HTTP Hook：exit 0 空输出 -> PassThrough；JSON permissionDecision: "allow" -> Allow，但不能覆写后续静态 deny/ask；updatedInput -> Modify；exit 2 或 403/422 -> Deny；preventContinuation: true -> ShortCircuit。写工具成功（is_error == false）后 AfterToolUse 的 LspDiagnosticsHook（超时 300ms，最多 20 条）附加 <lsp_diagnostics>（教学模拟示意，非实测基准）；AfterTurn 的 Stop Hook 受 stopHookActive 单次锁保护，防止自纠死循环。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Hook · BeforeToolUse (FailClosed)',
            content: 'run("scripts/check-migration.sh") -> exit 0 空输出 (PassThrough) | LSP diagnostics -> 0 errors（教学模拟示意）',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Final',
            content: '已通过 MCP 查询 users 表索引，并严格遵循 db-migration 技能规范生成无锁并发迁移脚本，Hook 与 LSP 校验全部通过。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Hook 策略', value: 'FailClosed（安全拦截）', tone: 'accent' },
          { label: 'LSP 联动', value: '0 errors / 0 warnings（教学模拟示意）', tone: 'success' },
          { label: '扩展隔离', value: '全程未破坏主前缀', tone: 'success' },
        ],
        logLine: 'HookPhase::BeforeToolUse PassThrough; task completed',
      },
    ],
  },
  problem: {
    summary:
      '现代 Coding Agent 需同时接入团队规则（`AGENTS.md`）、技能规范（`SKILL.md`）、合规脚本（Hooks）与大量外部服务（MCP）。全量平铺加载会遇到三个瓶颈：',
    painPoints: [
      '大量 MCP 工具的 JSON Schema 全放进 `tools[]` 会抬高首轮 Token 开销（`dd31013` 独立微基准：5 参数 35 工具 `8,554` est. tokens、50 工具 `12,221` est. tokens，极简 1 参数 35 工具 `1,660` est. tokens），且易造成选错工具。',
      '中途动态改动 `tools[]` 或系统提示词正文，会击穿 s05 保护的 Prompt Cache。',
      '仅靠提示词叮嘱模型运行 lint/安全检查并不可靠，工程红线需由确定性 Hooks 兜底，且外部 Hook 不得绕过静态审批规则。',
    ],
  },
  solution: {
    summary:
      '用“层级规则 + 渐进披露 + `rmcp` / BM25 懒加载 + 带安全不变量的 Hooks + 可选 LSP”收口扩展能力：',
    keyIdeas: [
      '层级 `AGENTS.md` / `CLAUDE.md`（`instructions.rs`）：按 `UserGlobal -> RepositoryAncestor -> WorkspaceLocal` 发现并做 symlink 去重（单文件 `16 KiB` / 总预算 `32 KiB`）。',
      'Skills 两层渐进披露（`skills.rs`）：扫描最大深度 `4`，启动只注 YAML frontmatter 摘要，正文由 `ReadTool` 按需加载；`WorkspaceLocal` 覆盖同名 `UserGlobal`。',
      '原生 `rmcp` + Okapi BM25 懒加载（`mcp/`）：支持 stdio 与 Streamable HTTP；工具总数 `> 8` 时切为固定 `tool_search` + `tool_call`，默认返回 `6` 条（上限 `20`）。连续 `3` 次非校验传输错误自动 `reconnect()` 并重试；退出时 `svc.cancel()`（`2s`）并执行 `SIGINT -> SIGTERM -> SIGKILL`（各 `250ms`）。目录刷新当前通过 `refresh_catalog()` 按需触发（`tool_search(refresh: true)` 或 TUI 命令）；`tools/list_changed` 服务端推送自动刷新在 `dd31013` 源码中尚未实现。',
      'Shell / HTTP Hooks + 安全不变量（`hook.rs` / `hooks.rs` / `loop_runner.rs`）：覆盖 `BeforeTurn` / `BeforeModelCall` / `AfterModelCall` / `BeforeToolUse` / `AfterToolUse` / `AfterTurn` 六阶段，默认超时 `10s`（`100ms..=120s`）。`FailOpen` 静默 `PassThrough`，`FailClosed` 返回 `Deny`；强制遵守 `allow` 不覆写静态 `deny`/`ask`、`stopHookActive` 防 Stop 自纠循环、`updatedInput` 改写参数、`preventContinuation` 短路收口。',
    ],
  },
  walkthrough: [
    {
      heading: '1. InstructionBundle：层级 AGENTS.md / CLAUDE.md 发现',
      filePath: 'crates/orangeagent-harness/src/instructions.rs',
      explanation:
        '`InstructionBundle` 按作用域升序拼接 `<project_instructions>`，按 canonical path 去重 symlink，避免 `CLAUDE.md -> AGENTS.md` 重复注入。',
      pitfall:
        '单文件 16 KiB、总预算 32 KiB 的上限必须先截断再拼接，否则超大规则文件会挤占静态前缀。',
    },
    {
      heading: '2. SkillCatalog：只放摘要，正文按需 read',
      filePath: 'crates/orangeagent-harness/src/skills.rs',
      explanation:
        '`SkillCatalog` 以 `BTreeMap` 按名排序输出 `<available_skills>`，记录 `body_start_line` 与 `display_path`，`WorkspaceLocal` 稳定覆盖 `UserGlobal`。',
      pitfall:
        '同名技能存在冲突时，WorkspaceLocal 必须稳定覆盖 UserGlobal，确保项目级规范优先于个人默认配置。',
    },
    {
      heading: '3. Bm25ToolIndex 与 register_mcp_tools：超过 8 个外部工具自动切换懒加载',
      filePath: 'crates/orangeagent-harness/src/mcp/bm25.rs',
      explanation:
        '`mcp__<server>__<tool>` 命名清洗与加权分词（支持驼峰/蛇形/CJK）；超过 `8` 个工具时注册 `tool_search` + `tool_call`，主 `tools[]` 不再随新增 MCP 工具膨胀。',
      pitfall:
        '对外部 server 与 tool 名称必须做 segment 清洗（sanitize_tool_segment），避免连字符、空格或斜杠导致函数名不合法。',
    },
    {
      heading: '4. RmcpSession 与 ReconnectableSession：原生 rmcp 客户端',
      filePath: 'crates/orangeagent-harness/src/mcp/transport.rs',
      explanation:
        '基于官方 `rmcp` SDK 接入 stdio / Streamable HTTP，封装连续 3 次非校验传输错误自动重连与 `SIGINT -> SIGTERM -> SIGKILL` 分级信号优雅退出；目录刷新走按需 `refresh_catalog()`，`tools/list_changed` 推送自动刷新尚未实现。',
      pitfall:
        '不要宣称支持 `tools/list_changed` 推送刷新——dd31013 源码中无此处理器，只能按需 `tools/list` 刷新。',
    },
    {
      heading: '5. ExternalHooksRunner 与 LspDiagnosticsHook：确定性校验与写后诊断',
      filePath: 'crates/orangeagent-harness/src/hooks.rs',
      explanation:
        '兼容 Claude Code `settings.json` 与原生 JSON 配置；`allow` 不覆写静态 `deny`/`ask`、`stopHookActive` 单次锁、`updatedInput` 改写参数、`preventContinuation` 短路；写工具成功后再按 `300ms` 超时附加最多 `20` 条 LSP 诊断。',
      pitfall:
        '`exit 0` 且 stdout 为空或非 JSON 是 `PassThrough` 而非 `Allow`；只有 JSON 显式 `permissionDecision: "allow"`（无 `updatedInput`）才是 `Allow`。',
    },
  ],
  changesFromPrev: [
    '落地层级 `AGENTS.md`/`CLAUDE.md` 发现（`instructions.rs`）、`SKILL.md` 两层渐进披露（`skills.rs`）、Shell/HTTP Hooks 及四项安全不变量（`hook.rs`/`hooks.rs`/`loop_runner.rs`）与可选写后 LSP 诊断（`lsp.rs`）。',
    '实现基于官方 `rmcp` SDK 的 stdio / Streamable HTTP MCP 客户端、连续 3 次错误自动重连、`SIGINT->SIGTERM->SIGKILL` 优雅退出与 Okapi BM25 懒加载索引（`mcp/`）；明确 `tools/list_changed` 推送通知处理器待后续补齐。',
  ],
  tryIt: {
    description: '在仓库根目录运行扩展脚手架测试（覆盖 instructions、skills、hooks、mcp 与 lsp）：',
    commands: [
      'cd <orangeagent-repo>',
      'cargo test -p orangeagent-harness instructions',
      'cargo test -p orangeagent-harness skills',
      'cargo test -p orangeagent-harness hooks',
      'cargo test -p orangeagent-harness mcp',
      'cargo test -p orangeagent-harness lsp',
      'cargo test -p orangeagent-core stop_hook_active',
      'cargo test -p orangeagent-cli allow_hook_cannot_bypass',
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
      'OpenAI Codex（`codex-rs`）把扩展体系拆成了多个独立 crate：`codex-skills` 负责多根目录扫描与 `SKILL.md` 缓存；`codex-hooks` 定义了完整 14 种生命周期事件（`PreToolUse`、`PostToolUse`、`PreCompact`、`SessionStart` 等，其中 9 种支持 matcher 精确匹配工具名）；`codex-rmcp-client` 则实现了带 OAuth 认证支持的官方 Rust MCP 客户端（`RmcpClient`）。',
      '两者在核心理念上高度一致：**Skill 正文不提前塞满提示词**、**生命周期关键点用确定性 Hook 兜底**。不同之处在于，OrangeAgent 同样基于官方 `rmcp` SDK 接入 MCP，并针对多外部 MCP 工具场景专门内置了 Okapi BM25 懒加载索引（`Bm25ToolIndex`），把外部 Schema 对主前缀的影响压到固定元工具开销（真 API 缓存命中率【待真API测】）。',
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
        dimension: 'MCP 工具扩展',
        orangeAgent: '`rmcp` 原生客户端（stdio / Streamable HTTP + 3 次错误重连 + `SIGINT/SIGTERM/SIGKILL` 退出）+ 超过 `8` 个工具切 `Bm25ToolIndex` 懒加载（固定 `tool_search` + `tool_call`）；暂未实现 OAuth 与 `tools/list_changed` 推送',
        codexCli: 'codex-rmcp-client (RmcpClient) 完整协议栈 + OAuth 支持',
      },
      {
        dimension: 'Hook 事件体系',
        orangeAgent: '6 个内部 `HookPhase`（兼容 Claude Code `UserPromptSubmit`/`PreToolUse`/`PostToolUse`/`Stop` 名称）+ Shell/HTTP + `FailOpen`/`FailClosed` + `allow`/防循环/`updatedInput`/`preventContinuation` 不变量',
        codexCli: '14 个标准 Hook 事件（9 个支持 matcher），覆盖模型/工具/压缩/会话',
      },
      {
        dimension: 'Skill 与规则加载',
        orangeAgent: '`InstructionBundle` 层级 `AGENTS.md`/`CLAUDE.md` + `SkillCatalog` frontmatter 摘要按需 `read`',
        codexCli: 'codex-skills 多根目录发现与缓存加载',
      },
    ],
    tradeOffs: [
      'Codex 的 14 事件 Hook + OAuth MCP 客户端生态完备度极高，开箱适配企业级远程 MCP Server；',
      'OrangeAgent 的 `rmcp` + `Bm25ToolIndex` 懒加载在挂载大量本地/开发 MCP 工具时，能更极致地节省上下文并守住 Prompt Cache（dd31013 本地实测 5 参数 50 工具省 97.1% Schema est. tokens）。',
    ],
  },
  deepDive: {
    dataFlow: [
      '启动时 WorkspaceExtensions 合并层级 AGENTS.md/CLAUDE.md 与 SKILL.md 摘要，外部 MCP > 8 个时构建 Bm25ToolIndex，主 tools[] 只保留 8 个核心工具与固定 tool_search + tool_call。',
      '模型先通过摘要/BM25 定位目标技能或工具，再按需 read 正文或经 tool_call 调用外部工具；目录刷新走 tool_search(refresh: true) 按需 refresh_catalog()。',
      '工具执行前后由 Hooks 触发确定性外部脚本（FailOpen 静默 PassThrough / FailClosed 拦截，allow 不覆写静态 deny/ask），写后由 LSP 补充诊断反馈。',
    ],
    contracts: [
      {
        symbol: 'InstructionBundle',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/instructions.rs',
        responsibility: '按 UserGlobal -> RepositoryAncestor -> WorkspaceLocal 层级发现并合并 AGENTS.md/CLAUDE.md（16 KiB / 32 KiB 上限，symlink 去重）',
      },
      {
        symbol: 'SkillCatalog',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/skills.rs',
        responsibility: '扫描与渲染渐进披露的 SKILL.md 元数据目录',
      },
      {
        symbol: 'Bm25ToolIndex',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/mcp/bm25.rs',
        responsibility: '对外部 MCP 工具建立 Okapi BM25 索引实现懒加载检索（search 三参：query / server_filter / limit）',
      },
      {
        symbol: 'RmcpSession',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/mcp/transport.rs',
        responsibility: '基于官方 rmcp SDK 的 stdio / Streamable HTTP MCP 会话',
      },
      {
        symbol: 'ReconnectableSession',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/mcp/transport.rs',
        responsibility: '连续 3 次非校验传输错误自动 reconnect 并重试，退出时 SIGINT -> SIGTERM -> SIGKILL 优雅终止',
      },
      {
        symbol: 'HookPhase',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/hook.rs',
        responsibility: '定义 6 个生命周期拦截点（BeforeTurn / BeforeModelCall / AfterModelCall / BeforeToolUse / AfterToolUse / AfterTurn）',
      },
      {
        symbol: 'HookDecision',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/hook.rs',
        responsibility: 'PassThrough / Allow / Modify / Deny / ShortCircuit 裁决；Allow 不覆写后续 Deny/ShortCircuit',
      },
      {
        symbol: 'ExternalHooksRunner',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/hooks.rs',
        responsibility: '执行 Shell/HTTP 外部 Hooks，含 HookFailMode（FailOpen 静默 PassThrough / FailClosed Deny）与 updatedInput/preventContinuation 解析',
      },
      {
        symbol: 'LspDiagnosticsHook',
        kind: 'Struct',
        file: 'crates/orangeagent-harness/src/lsp.rs',
        responsibility: '写工具成功后 AfterToolUse 附加 LSP 诊断（300ms 超时，最多 20 条）',
      },
    ],
    decisions: [
      {
        question: '为什么超过 8 个外部 MCP 工具就切到 BM25 懒加载，而不是全部注册进 ToolRegistry？',
        choice: '固定主 tools[]，外部工具统一通过 Bm25ToolIndex 按需检索',
        rationale: '外部 MCP 动辄几十个工具，全量注入既浪费 Token（dd31013 本地实测 5 参数 50 工具 12,221 est. tokens，懒加载固定 358，省 97.1%）又会因为插件开关频繁改动主前缀、击穿 Prompt Cache；真 provider cached_tokens 命中率【待真API测】。',
        tradeOff: '模型首次使用冷门 MCP 工具前需要多一次检索调用。',
      },
    ],
  },
};
