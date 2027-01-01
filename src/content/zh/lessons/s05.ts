import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S05: LessonContent = {
  id: 's05',
  layer: 'L3',
  milestoneId: 's05',
  title: 'Prompt Cache',
  subtitle: '四断点滚动缓存、动态边界隔离、FNV-1a 前缀守卫与会话级缓存键：不改静态前缀一个字节，并配分层定价与角色路由',
  motto: 'Cache hits are engineered, not hoped for — 锁死静态前缀、隔离动态边界，才是缓存命中的全部秘密。',
  oneLineInsight:
    'Prompt Cache 严格按前缀字节匹配：把不变的 tools + 静态 system 锁在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之前，把易变上下文隔离在边界之后或用户消息尾注里，Anthropic 侧配合 4 断点 CachePlan（可选 --cache-ttl-1h），OpenAI Responses 侧注入会话级 prompt_cache_key，就能为高缓存命中率提供字节级前缀稳定性保障（真实 API 命中率【待真API测】；离线合成 12 轮公式核验为 89.0%）。',
  keySymbols: [
    'CachePlan',
    'CacheTtl',
    'SYSTEM_PROMPT_DYNAMIC_BOUNDARY',
    'StaticPrefixSpec',
    'PrefixGuard',
    'AgentEvent::PrefixDrifted',
    'PricingCatalog',
    'RoleModelProfile',
  ],
  coreSkeleton: `// Anthropic Messages API 最多支持 4 个显式 cache_control 断点：
// 1. ToolsEnd   2. SystemEnd（仅边界前静态块）   3. HistoryPenultimate   4. HistoryLatest
let plan = CachePlan::for_anthropic(has_tools, has_static_system, &cacheable_indices, cache_ttl);

// 每轮发送前校验静态前缀 (static_part, tools) 的 FNV-1a 指纹，漂移时去重发射 PrefixDrifted
match prefix_guard.verify(system_prompt.as_deref(), &tools) {
    PrefixCheck::Pinned(_) | PrefixCheck::Stable(_) => send_with_cache(plan),
    PrefixCheck::Drifted { expected, actual, system_changed, tools_changed } => {
        emit(AgentEvent::PrefixDrifted { .. });
    }
}`,
  simulator: {
    title: '四断点滚动缓存与前缀守卫剧场',
    subtitle: '点击 Next，观察 4 个 cache_control 断点如何随着对话推进向前滚动，以及动态内容误入 System Prompt 时如何击穿缓存',
    stages: ['锁定静态前缀', 'Turn 1 建立缓存', 'Turn 2 滚动命中', '动态尾注隔离', '前缀漂移对比'],
    steps: [
      {
        id: 'cache-1',
        title: '1. Turn 1：锁定 Tools + System 静态前缀并打上断点 #1/#2',
        caption: 'StaticPrefixSpec 按字母序渲染技能摘要，ToolRegistry 按 BTreeMap 排序导出 tools[]。FNV-1a 记录基线指纹。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix · ToolsEnd + SystemEnd [BP #1, #2]',
            content: 'tools[]（8 个核心工具，register_core_tools_with_session_runtime 注册数，含扩展/MCP 后更多；BTreeMap 排序）+ core_instructions + <project_instructions> + <available_skills>',
            isNew: true,
          },
          {
            role: 'user',
            label: 'User · Turn 1 [BP #3]',
            content: '帮我检查 Cargo.toml 并优化构建配置。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Pinned (fnv1a: 8a4f...)', tone: 'accent' },
          { label: 'Cache Write', value: '3,200 tokens（教学模拟示意，非实测基准；真实值【待真API测】）', tone: 'warning' },
          { label: 'Cache Read', value: '0 tokens（冷启动）', tone: 'default' },
        ],
        logLine: 'CachePlan: mark_last_tool=true, mark_system=true, msg_idx=[0]',
      },
      {
        id: 'cache-2',
        title: '2. Turn 2：前缀零改动，Tools + System + Turn 1 全部命中缓存',
        caption: '新工具结果追加在末尾，断点 #3/#4 向前滚动覆盖倒数第二轮与最新轮，前缀直接走廉价 Cache Read（本步 token 数均为教学模拟示意，非实测基准）。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix [CACHE HIT 100%]',
            content: 'tools[] + system（与 Turn 1 字节完全一致）',
          },
          {
            role: 'tool_result',
            label: 'Turn 1 History [BP #3 · Penultimate]',
            content: 'read("Cargo.toml") -> [package] name = "demo" ...',
          },
          {
            role: 'user',
            label: 'Turn 2 Append [BP #4 · Latest]',
            content: '<turn_meta>branch=main cwd=/repo</turn_meta>\n顺便看看 build.rs。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Stable（零漂移）', tone: 'success' },
          { label: 'Cache Read', value: '3,650 tokens（94% 命中，教学模拟示意，非实测基准；真实值【待真API测】）', tone: 'success' },
          { label: 'Uncached Input', value: '210 tokens（教学模拟示意，非实测基准）', tone: 'accent' },
        ],
        logLine: 'PrefixCheck::Stable -> cache read hit（94% 为教学模拟示意，真实命中率【待真API测】）',
      },
      {
        id: 'cache-3',
        title: '3. 动态信息双轨隔离：边界之后或末尾尾注，绝不回写静态前缀',
        caption: '运行时动态信息（<environment>、<memory_index>、<memory_dir>、<mcp_status>）放在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 哨兵之后且不加 cache_control，临时提醒经 attach_dynamic_reminder 追加到 User 消息尾部；两者都不触发前缀漂移告警。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix [CACHE HIT 100%]',
            content: '边界前静态 System 始终冻结；<environment> / <memory_dir> 等动态块在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后，不打 cache_control',
          },
          {
            role: 'user',
            label: 'Turn 3 Tail Injection [BP #4]',
            content: '<runtime_hint>now=2026-12-08, dirty_files=1</runtime_hint>\n继续修复 build.rs。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '缓存命中率', value: '【待真API测】（离线合成 12 轮公式核验 89.0%）', tone: 'success' },
          { label: 'TTL 策略', value: 'Ephemeral5m / --cache-ttl-1h', tone: 'default' },
          { label: 'PrefixCheck', value: 'Stable', tone: 'success' },
        ],
        logLine: 'Dynamic context appended to tail -> static prefix untouched',
      },
      {
        id: 'cache-4',
        title: '4. 反例告警：若中途往 System 插入新技能正文，缓存瞬间归零',
        caption: '如果在第 4 轮突然把完整 SKILL.md 塞进边界前静态 System，prefix_guard.verify 立即检测到 Drifted 并去重发出 AgentEvent::PrefixDrifted，该断点之后的所有历史缓存全部失效重算。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'PrefixGuard · DRIFTED [CACHE BUSTED!]',
            content: 'system_hash changed: 8a4f... -> c19b...（禁止把按需读取的内容塞回 System！）',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'PrefixCheck', value: 'Drifted (Cache Busted)', tone: 'danger' },
          { label: 'Cache Read', value: '0 tokens（全部重算）', tone: 'danger' },
          { label: '正确做法', value: '通过 read 工具在尾部读取', tone: 'success' },
        ],
        logLine: 'PrefixCheck::Drifted -> AgentEvent::PrefixDrifted emitted, cache invalidated',
      },
    ],
  },
  problem: {
    summary:
      'Coding Agent 动辄连续运行 20~50 轮（经验场景约数，非实测分布），每轮都要把几千行系统指令、工具 Schema 和历史对话重新发给模型。如果没有工程化的缓存策略，账单和首字延迟都会失控：',
    painPoints: [
      '静态前缀不稳：System Prompt 里只要混入实时时间、随机 UUID 或未排序工具列表，或者中途把新工具/新文档塞回头部，就会从修改点开始轮轮击穿 Prompt Cache。',
      '多轮对话断点受限：随着对话推进，历史消息每轮都在变长，既需要把新积累的历史纳入缓存，又不能超过 Anthropic 单次最多 4 个 cache_control 断点的硬性上限。',
      '缓存失效缺少可观测性：哪怕某个模块悄悄改动了一个字节，沉默的缓存击穿也要等几天后看账单暴涨才发现。',
      '多 Provider 与多角色并存时更难：Anthropic 要显式断点、OpenAI Responses 靠会话级缓存键粘性路由，explore / compactor / fallback 还各有模型与定价，任一处抖动都会放大成本。',
    ],
  },
  solution: {
    summary:
      '在 orangeagent-ai 与 orangeagent-context 中建立“静态前缀冻结 + 动态边界隔离 + 四断点滚动计划 + 指纹漂移守卫”，并配分层定价与角色路由：',
    keyIdeas: [
      'StaticPrefixSpec 冻结头部、动态双轨隔离：系统指令、AGENTS.md 与按字母序排列的 Skill 摘要在启动时一次性冻结在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之前；<environment>、<memory_index>、<memory_dir>、<mcp_status> 等动态块放在边界之后（不加 cache_control），临时提醒以尾注追加到 User 消息末尾。',
      'CachePlan 四断点滚动布局：严格适配 Anthropic 4 断点上限（MAX_ANTHROPIC_CACHE_BREAKPOINTS = 4），断点落到 ToolsEnd、SystemEnd（仅边界前静态块）、HistoryPenultimate 与 HistoryLatest；--cache-ttl-1h 可把 TTL 从 Ephemeral5m 升级为 1h 并注入 extended-cache-ttl beta 头。',
      'OpenAI Responses 会话级 prompt_cache_key：按 session_id 注入稳定缓存键，让同一会话的多轮与多迭代请求路由到同一缓存分片；发送前剥离边界哨兵。',
      'PrefixGuard 实时守卫：每轮发送前对 (static_part, tools) 计算 64 位 FNV-1a 指纹，漂移时按 combined_hash 去重发出 AgentEvent::PrefixDrifted，第一时间暴露击穿来源。',
      '分层 PricingCatalog 与角色路由：定价零网络三层加载（嵌入快照 → models.dev.json → pricing_overrides.json，--refresh-pricing 才联网）；RoleModelProfile 区分 main / explore_subagent / compactor / fallbacks，fallback 覆盖连续 529、非 529 瞬时错误耗尽与 Auth 错误三条路径。',
    ],
  },
  walkthrough: [
    {
      heading: '1. CachePlan 四断点与 --cache-ttl-1h',
      filePath: 'crates/orangeagent-ai/src/cache.rs',
      explanation:
        'CachePlan::for_anthropic 根据是否存在 tools、边界前静态 system 与可缓存消息索引，把最多 4 个断点分配到 ToolsEnd、SystemEnd（仅边界前静态块）、HistoryPenultimate 与 HistoryLatest，后两个随对话自然前滚。默认 CacheTtl::Ephemeral5m 序列化为 {"type": "ephemeral"}；启用 --cache-ttl-1h 后升级为 Ephemeral1h（{"type": "ephemeral", "ttl": "1h"}）并自动添加 anthropic-beta: extended-cache-ttl-2025-04-11 请求头。',
      pitfall:
        'Anthropic API 硬性限制单次请求最多 4 个 cache_control 断点；盲目给每条消息都加断点会直接报 400 参数错误。',
    },
    {
      heading: '2. SYSTEM_PROMPT_DYNAMIC_BOUNDARY 双轨动态隔离',
      filePath: 'crates/orangeagent-cli/src/runner.rs',
      explanation:
        '运行时动态信息（<environment>、<memory_index>、<memory_dir>、<mcp_status>）经 compose_system_prompt_with_boundary 放在哨兵 <!-- SYSTEM_PROMPT_DYNAMIC_BOUNDARY --> 之后：Anthropic Wire 渲染只给边界前静态块打 SystemEnd cache_control，边界后块无 cache_control；OpenAI Responses 侧用 strip_system_prompt_boundary 剥离哨兵；临时提醒则经 attach_dynamic_reminder 追加到 Role::User 尾部。PrefixFingerprint::compute 与 detect_volatile_system_prompt 也只校验/扫描边界前的 static_part。',
      pitfall:
        '绝对不要把 git status、时间戳等易变内容放进边界前静态前缀；放进边界之后或尾注，缓存与指纹都不会被惊动。',
    },
    {
      heading: '3. FNV-1a PrefixGuard 与 AgentEvent::PrefixDrifted',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
      explanation:
        '会话第一轮钉住 (static_part, tools) 的 FNV-1a 指纹，后续每轮发送前调用 prefix_guard.verify 比对；漂移时 ContextGovernance::emit_prefix_drift_if_needed 按 combined_hash 去重发出 AgentEvent::PrefixDrifted { expected_hash, actual_hash, system_changed, tools_changed }，能立刻定位是 system 还是 tools 被改。ToolRegistry 用 BTreeMap 排序导出 tools[]，JSON 哈希走流式 Fnv1aWriter 零中间 String 分配。',
      pitfall:
        'JSON 序列化键序也会影响 tools_hash；工具导出顺序不稳定等于每轮自爆缓存，排序必须是确定性的。',
    },
    {
      heading: '4. OpenAI Responses 会话级 prompt_cache_key',
      filePath: 'crates/orangeagent-ai/src/providers/openai_responses.rs',
      explanation:
        'OrangeAgent 自己的 OpenAiResponsesProvider 已支持 prompt_cache_key：runner 按 store.session_id() → default_session_id(path) → make_turn_id() 的顺序注入会话级稳定键，提高同一会话多轮与多迭代请求路由到同一缓存分片的粘性。',
      pitfall:
        '缓存键必须会话内稳定、跨会话可区分；每轮换新键等于主动放弃服务端前缀缓存的路由粘性。',
    },
    {
      heading: '5. 分层 PricingCatalog 与 models.dev 刷新',
      filePath: 'crates/orangeagent-ai/src/pricing.rs',
      explanation:
        'PricingCatalog::layered 零网络按优先级加载三层：编译期嵌入的 EMBEDDED_MODELS_DEV_SNAPSHOT → <data_dir>/models.dev.json → <data_dir>/pricing_overrides.json；只有显式执行 --refresh-pricing（默认 https://models.dev/api.json，HTTP 超时 15s）才联网并原子替换本地缓存，让 cache read/write 的成本核算始终有据可依。',
      pitfall:
        '定价表过期会让成本报表系统性失真；本地覆盖层 pricing_overrides.json 优先级最高，排查价格异常先看它。',
    },
    {
      heading: '6. 角色路由与 fallback 全路径',
      filePath: 'crates/orangeagent-ai/src/router.rs',
      explanation:
        'RoleModelProfile 定义 main（会话内锁定防缓存抖动）、explore_subagent、compactor 与有序 fallbacks，跨协议家族或自定义端点独立构建 provider。fallback 并非仅在 529 时触发，而是覆盖三条路径：连续 529 达到 overloaded_fallback_threshold（默认 3）立即切换；非 529 可重试瞬时错误（429 / 5xx / 网络错误）耗尽 max_transient_retries（默认 5）后切换；不可重试但符合 supports_fallback 的 ErrorCategory::Auth 错误（401/403）在 max_total_attempts_per_call（默认 16）内立即切换。',
      pitfall:
        '源码 loop_runner.rs 与 cli.rs 的旧注释仍写“仅连续 529”，读者应以 recovery.rs 与 loop_runner 实际分支为准——非 529 错误同样可达 fallback。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-ai 中落地 CachePlan、CacheTtl（5m / --cache-ttl-1h）与 Anthropic 四断点序列化，OpenAI Responses 侧注入会话级 prompt_cache_key。',
    '在 orangeagent-context 中实现 StaticPrefixSpec、SYSTEM_PROMPT_DYNAMIC_BOUNDARY 双轨隔离与 FNV-1a PrefixGuard 漂移守卫（AgentEvent::PrefixDrifted）。',
    '新增分层 PricingCatalog（models.dev 三层加载）与 RoleModelProfile 角色路由，fallback 覆盖 529 / 瞬时错误耗尽 / Auth 三条路径。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行缓存断点、前缀守卫、路由与恢复策略测试：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-ai cache && cargo test -p orangeagent-ai router && cargo test -p orangeagent-ai pricing',
      'cargo test -p orangeagent-context prefix && cargo test -p orangeagent-core recovery',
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
      'OpenAI Codex（`codex-rs`）主要面向 OpenAI Responses API，由于 OpenAI 采用自动服务端前缀缓存而非显式断点标记，Codex 的核心工作集中在**路由粘性**与**缓存键（`prompt_cache_key`）**控制上。',
      '在 `codex-rs/core/src/client.rs` 中，`session_derived_cache_key` 会为主会话生成基于 `session_id` 的稳定 `prompt_cache_key`；对于派生的子智能体，则拼接 `"{source}:{parent_thread_id}"` 作为缓存键，同时配合响应头里的 `x-codex-turn-state` 把同一会话的多轮请求路由到同一台后端缓存节点。',
      'OrangeAgent 因为需要同时支持 Anthropic 与 OpenAI 生态，除了保持前缀与工具顺序稳定外，还必须显式编排 Anthropic 的 4 个 `cache_control` 断点（`CachePlan`，可选 `--cache-ttl-1h`），用 `SYSTEM_PROMPT_DYNAMIC_BOUNDARY` 隔离动态块、用 `PrefixGuard` 在本地提前拦截前缀漂移并发出 `AgentEvent::PrefixDrifted`；同时它自己也为 OpenAI Responses 实现了会话级 `prompt_cache_key`，按 `session_id` 注入稳定缓存键。',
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
        dimension: '缓存触发机制',
        orangeAgent: 'Anthropic 显式 4 断点 CachePlan（5m / --cache-ttl-1h）+ 动态边界隔离；OpenAI Responses 侧同样注入会话级 prompt_cache_key',
        codexCli: 'OpenAI 自动前缀缓存 + prompt_cache_key 与 x-codex-turn-state 粘性路由',
      },
      {
        dimension: '前缀漂移检测',
        orangeAgent: 'PrefixGuard 本地计算 FNV-1a 哈希，Drifted 时去重发出 AgentEvent::PrefixDrifted 事件',
        codexCli: '在客户端遥测中记录 prompt_cache_key_changed 等变更原因',
      },
      {
        dimension: '子智能体缓存',
        orangeAgent: 'RoleModelProfile 角色路由（main / explore_subagent / compactor / fallbacks）+ 独立静态前缀',
        codexCli: '通过 "{source}:{parent_thread_id}" 派生子智能体专属缓存键',
      },
    ],
    tradeOffs: [
      'Codex 的 `prompt_cache_key` + 粘性路由非常适合 OpenAI 集群化推理调度，开发者无需手工管理断点位置；',
      'OrangeAgent 的显式 4 断点、动态边界隔离与本地 FNV-1a 指纹守卫则把缓存可控性拉满，并配分层 PricingCatalog 核算成本；真实 API 缓存命中率【待真API测】，离线合成 12 轮计费公式核验为 89.0%。',
    ],
  },
  deepDive: {
    dataFlow: [
      '会话启动时由 StaticPrefixSpec 生成排序后的静态 System，动态块经 compose_system_prompt_with_boundary 放在 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后，PrefixGuard 记录基准指纹。',
      '每次请求前 prefix_guard.verify 校验 (static_part, tools)，漂移时去重发出 AgentEvent::PrefixDrifted。',
      'Anthropic 侧由 CachePlan::for_anthropic 计算 4 个断点位置（SystemEnd 仅打边界前静态块）注入 wire JSON；OpenAI Responses 侧剥离哨兵并注入会话级 prompt_cache_key。',
      '用量经分层 PricingCatalog 计价；主模型连续 529、瞬时错误耗尽或 Auth 错误时按 RoleModelProfile.fallbacks 切换。',
    ],
    contracts: [
      {
        symbol: 'CachePlan',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/cache.rs',
        responsibility: '生成不超过 4 个断点的 Anthropic cache_control 布局方案（含 CacheTtl 5m/1h）',
      },
      {
        symbol: 'StaticPrefixSpec',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: '按确定性顺序组装边界前静态系统指令、AGENTS.md 与技能摘要',
      },
      {
        symbol: 'PrefixGuard',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: 'verify 校验 (static_part, tools) 的 64 位 FNV-1a 指纹并报告漂移侧',
      },
      {
        symbol: 'PricingCatalog',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/pricing.rs',
        responsibility: '三层零网络加载 models.dev 定价，--refresh-pricing 才联网原子替换',
      },
      {
        symbol: 'RoleModelProfile',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/router.rs',
        responsibility: '定义 main / explore_subagent / compactor / fallbacks 角色路由与 supports_fallback 判定',
      },
    ],
    decisions: [
      {
        question: '为什么不把所有 Skill 文档在启动时全量塞进 System Prompt，反正缓存很便宜？',
        choice: '启动时只放排序后的 Skill 名称与一句话摘要，正文按需 read',
        rationale: '全量注入会撑爆有效注意力窗口并抬高每次 Cache Write 成本；按需读取既保持前缀极简，又能精确加载当前任务所需的技能。',
        tradeOff: '模型用到特定技能时需要多花 1 轮 read 调用去读取对应 SKILL.md。',
      },
      {
        question: '动态信息为什么既放边界之后、又放 User 尾注，而不是二选一？',
        choice: '会话级动态块（environment/memory/mcp 状态）放 SYSTEM_PROMPT_DYNAMIC_BOUNDARY 之后，轮次级提醒经 attach_dynamic_reminder 追加到 User 尾部',
        rationale: '边界后块仍属 system 语义但不打 cache_control、不进指纹；尾注随轮次走、压缩时可剥离。双轨让两种生命周期各归其位，静态前缀零污染。',
        tradeOff: '组装逻辑多一条哨兵约定，OpenAI Responses 侧必须记得 strip_system_prompt_boundary。',
      },
      {
        question: 'fallback 为什么不能只认 529 过载？',
        choice: '三条路径都可切 fallback：连续 529 达阈值、非 529 瞬时错误耗尽重试、Auth 等不可重试错误立即切换',
        rationale: '429/5xx/网络错误重试耗尽后继续死磕主模型只会浪费时间；401/403 重试无意义，立刻换备用模型才能保住任务。',
        tradeOff: '切换模型会改变窗口与缓存分片，需要 sync_route_budget 跟踪预算变化（见 s07）。',
      },
    ],
  },
};
