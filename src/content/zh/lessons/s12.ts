import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S12: LessonContent = {
  id: 's12',
  layer: 'L5',
  milestoneId: 's13',
  title: 'Skills, Hooks & MCP',
  subtitle: '渐进披露技能、确定性外部 Hooks 与 BM25 懒加载 MCP 工具：能力无限扩展，静态前缀依然纹丝不动',
  motto: 'Load skills on demand, index MCP lazily, enforce hooks deterministically — 能力按需按次加载，前缀缓存始终稳如磐石。',
  oneLineInsight:
    '如果把几十个 SKILL.md 和上百个外部 MCP 工具全量塞进首轮系统提示词与 tools[]，不仅上下文瞬间被撑爆，每次增删插件还会击穿 Prompt Cache；用两层渐进披露（只放技能摘要 + read 按需加载正文）配合 BM25 懒加载工具索引（tool_search），再用确定性 Hooks 拦截关键生命周期，就能兼顾无限扩展性与缓存稳定性。',
  keySymbols: ['SkillMetadata', 'SkillCatalog', 'Bm25ToolIndex', 'McpToolEntry', 'HookPhase'],
  coreSkeleton: `// 1. Skills：启动仅注 YAML frontmatter 摘要，正文由模型按需 read(SKILL.md)
// 2. MCP：外部工具 > 8 个时进 Okapi BM25 索引，主 tools[] 只暴露稳定的 tool_search + tool_call
let hits = bm25_index.search("postgres query", None, 5);

// 3. Hooks：生命周期关键点触发外部 Shell/HTTP（区分 FailOpen 与 FailClosed）
if let HookDecision::Deny(reason) = hooks.dispatch(&event).await {
    return ToolOutput::error(reason);
}`,
  simulator: {
    title: '渐进披露与 BM25 懒加载剧场',
    subtitle: '点击 Next，观察 50 个 MCP 工具与 20 个 Skills 如何在不膨胀静态前缀的情况下被精准按需激活',
    stages: ['静态目录挂起', 'BM25 搜索 MCP', '按需 read 技能', 'Hook 拦截校验', '稳定收口'],
    steps: [
      {
        id: 'ext-1',
        title: '1. 启动态：50 个 MCP 工具进 BM25 索引，20 个 Skills 只放一句摘要',
        caption: '主 tools[] 仅固定包含 6+2 核心工具与 tool_search + tool_call，无论外部挂了多少 MCP Server，tools[] 字节数恒定不变。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix · Constant Size',
            content: '<available_skills> 20 条一行摘要 (1.1 KB) | tools[]: 6+2 + tool_search + tool_call (0 个外部 MCP 膨胀)',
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
          { label: '外部 MCP 工具', value: '50 个（已入 BM25 索引）', tone: 'accent' },
          { label: '主前缀开销', value: '+0 bytes（防破缓存）', tone: 'success' },
          { label: 'Skill 披露模式', value: 'Metadata Only', tone: 'default' },
        ],
        logLine: 'Bm25ToolIndex indexed 50 MCP tools; static prefix frozen',
      },
      {
        id: 'ext-2',
        title: '2. 模型调 tool_search 检索 Postgres 相关 MCP 工具',
        caption: 'Bm25ToolIndex 对 name/server/description/schema 做 Okapi BM25 打分，只返回最相关的 2 个工具定义进入当轮 ToolResult。',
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
          { label: 'BM25 算法', value: 'Okapi (k1=1.5, b=0.75)', tone: 'default' },
          { label: '召回工具', value: '2 / 50（省 96% Schema）', tone: 'success' },
          { label: '主 tools[]', value: '依然未修改（缓存命中）', tone: 'success' },
        ],
        logLine: 'Bm25ToolIndex::search("postgres sql") -> 2 hits',
      },
      {
        id: 'ext-3',
        title: '3. 模型按需 read("skills/db-migration/SKILL.md") 加载规范',
        caption: '看到摘要里的 db-migration 技能后，模型用 read 工具按需读入完整迁移规范正文，无需提前塞满系统提示词。',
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
          { label: '前缀缓存', value: '100% 稳定', tone: 'success' },
        ],
        logLine: 'Loaded SKILL.md body on demand via ReadTool',
      },
      {
        id: 'ext-4',
        title: '4. BeforeToolUse Hook 确定性校验迁移脚本格式',
        caption: '在写入迁移文件前，外部 Shell Hook（FailClosed 策略）自动检查 SQL 是否包含禁用锁表语句，随后 AfterToolUse 触发 LSP 诊断收口。',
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
            content: '已通过 MCP 查询 users 表索引，并严格遵循 db-migration 技能规范生成无锁并发迁移脚本，Hook 与 LSP 校验全部通过。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Hook 策略', value: 'FailClosed（安全拦截）', tone: 'accent' },
          { label: 'LSP 联动', value: '0 errors / 0 warnings', tone: 'success' },
          { label: '扩展隔离', value: '全程未破坏主前缀', tone: 'success' },
        ],
        logLine: 'HookPhase::BeforeToolUse allowed; task completed',
      },
    ],
  },
  problem: {
    summary:
      '现代 Coding Agent 往往要接入团队规范（Skills）、几十上百个外部服务（MCP）和合规检查脚本（Hooks）。如果直接“全量平铺”或“中途插入”，立刻会撞上三个瓶颈：',
    painPoints: [
      'Skills 正文过重且动态注入伤缓存：启动时把所有 SKILL.md 全文拼入 System Prompt 会迅速膨胀上下文；中途用到了再动态塞回头部又会直接击穿 s05 保住的 Prompt Cache。',
      '海量 MCP 工具挤爆 tools[]：把 50 个外部工具的 JSON Schema 全放进 tools[] 首轮就要吃掉上万 Token 且容易在相似工具中选错，中途动态增删 tools[] 同样会击穿前缀缓存。',
      '仅靠提示词约束并不可靠：在提示词里叮嘱模型“记得跑 lint、做安全检查或核对诊断”很容易被模型遗忘，工程红线必须由确定性机制兜底。',
    ],
  },
  solution: {
    summary:
      '用“Skills 渐进披露 + MCP BM25 懒加载 + 确定性 Hooks”把无限扩展能力收口到固定大小的静态前缀里：',
    keyIdeas: [
      'Skills 两层渐进披露：SkillCatalog 扫描用户全局与工作区本地的 SKILL.md（最大深度 4），启动时只提取 YAML frontmatter 的 name/description 与路径写入静态摘要；完整正文由模型用 ReadTool 按需加载，既省 Token 又零前缀漂移。',
      'MCP Okapi BM25 懒加载：当外部 MCP 工具超过懒加载阈值（> 8 个）时，不修改主 ToolRegistry，而是建立内存 Bm25ToolIndex，通过固定搜索接口按需检索再调用，主 tools[] 永远不变。',
      '外部 Shell / HTTP Hooks（联动 LSP 诊断）：在 BeforeTurn / BeforeToolUse / AfterToolUse 等生命周期挂载外部脚本或 Webhook，按关键程度配置 FailOpen（告警放行）或 FailClosed（失败即拦截），并可配合 LSP 提供确定性检查反馈。',
    ],
  },
  walkthrough: [
    {
      heading: '1. SkillCatalog：只放摘要，正文按需 read',
      filePath: 'crates/orangeagent-harness/src/skills.rs',
      explanation:
        'SkillDiscoveryConfig 扫描 UserGlobal 与 WorkspaceLocal 目录中的 SKILL.md，记录 body_start_line 与 display_path。渲染系统提示词时只输出排序后的极简列表，模型需要某项技能时再调 read(path) 读正文。',
      pitfall:
        '同名技能存在冲突时，WorkspaceLocal 必须稳定覆盖 UserGlobal，确保项目级规范优先于个人默认配置。',
    },
    {
      heading: '2. Bm25ToolIndex：超过 8 个外部工具自动切换懒加载',
      filePath: 'crates/orangeagent-harness/src/mcp/bm25.rs',
      explanation:
        'McpToolEntry 将外部工具规范化为 `mcp__<server>__<tool>`。当总数 > 8 时，Bm25ToolIndex 对工具名、所属 server、描述与 schema 字段建立 Okapi BM25 索引（k1=1.5, b=0.75），模型先搜再调，既省 Token 又绝对不改动主 ToolRegistry 前缀。',
      pitfall:
        '对外部 server 与 tool 名称必须做 segment 清洗（sanitize_tool_segment），避免连字符、空格或斜杠导致函数名不合法。',
    },
  ],
  changesFromPrev: [
    '落地 SKILL.md 扫描与两层渐进披露（skills.rs）、外部 Shell/HTTP Hooks（hooks.rs）与 LSP 诊断联动（lsp.rs）。',
    '实现基于 Okapi BM25 的 MCP 工具懒加载索引（mcp/bm25.rs），彻底避免外部工具膨胀击穿 Prompt Cache。',
  ],
  tryIt: {
    description: '运行 Skills 渐进披露、Hooks 策略与 MCP BM25 索引测试：',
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
      'OpenAI Codex（`codex-rs`）把扩展体系拆成了多个独立 crate：`codex-skills` 负责多根目录扫描与 `SKILL.md` 缓存；`codex-hooks` 定义了完整 14 种生命周期事件（`PreToolUse`、`PostToolUse`、`PreCompact`、`SessionStart` 等，其中 9 种支持 matcher 精确匹配工具名）；`codex-rmcp-client` 则实现了带 OAuth 认证支持的官方 Rust MCP 客户端（`RmcpClient`）。',
      '两者在核心理念上高度一致：**Skill 正文不提前塞满提示词**、**生命周期关键点用确定性 Hook 兜底**。不同之处在于，OrangeAgent 针对多外部 MCP 工具场景专门内置了 Okapi BM25 懒加载索引（`Bm25ToolIndex`），进一步把外部 Schema 对主前缀缓存的影响压到零。',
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
        orangeAgent: '超过 8 个工具自动进 Bm25ToolIndex 懒加载，主 tools[] 恒定',
        codexCli: 'codex-rmcp-client (RmcpClient) 完整协议栈 + OAuth 支持',
      },
      {
        dimension: 'Hook 事件体系',
        orangeAgent: 'Shell / HTTP Hooks + FailOpen / FailClosed 策略',
        codexCli: '14 个标准 Hook 事件（9 个支持 matcher），覆盖模型/工具/压缩/会话',
      },
      {
        dimension: 'Skill 加载',
        orangeAgent: 'SkillCatalog 扫描 frontmatter 摘要，正文由 ReadTool 按需读取',
        codexCli: 'codex-skills 多根目录发现与缓存加载',
      },
    ],
    tradeOffs: [
      'Codex 的 14 事件 Hook + OAuth MCP 客户端生态完备度极高，开箱适配企业级远程 MCP Server；',
      'OrangeAgent 的 `Bm25ToolIndex` 懒加载在挂载大量本地/开发 MCP 工具时，能更极致地节省上下文并守住 Prompt Cache。',
    ],
  },
  deepDive: {
    dataFlow: [
      '启动时 SkillCatalog 扫描全局与工作区 SKILL.md 摘要，外部 MCP > 8 个时构建 Bm25ToolIndex。',
      '模型先通过摘要/BM25 定位目标技能或工具，再按需 read 正文或调用外部工具。',
      '工具执行前后由 Hooks 触发确定性外部脚本（FailOpen/FailClosed），写后由 LSP 补充诊断反馈。',
    ],
    contracts: [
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
        responsibility: '对外部 MCP 工具建立 Okapi BM25 索引实现懒加载检索',
      },
      {
        symbol: 'HookPhase',
        kind: 'Enum',
        file: 'crates/orangeagent-core/src/hook.rs',
        responsibility: '定义生命周期拦截点并支持 FailOpen / FailClosed 裁决',
      },
    ],
    decisions: [
      {
        question: '为什么超过 8 个外部 MCP 工具就切到 BM25 懒加载，而不是全部注册进 ToolRegistry？',
        choice: '固定主 tools[]，外部工具统一通过 Bm25ToolIndex 按需检索',
        rationale: '外部 MCP 动辄几十个工具，全量注入既浪费 Token 又会因为插件开关频繁改动主前缀、击穿 Prompt Cache。',
        tradeOff: '模型首次使用冷门 MCP 工具前需要多一次检索调用。',
      },
    ],
  },
};
