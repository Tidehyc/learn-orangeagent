import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S05: LessonContent = {
  id: 's05',
  layer: 'L3',
  milestoneId: 's05',
  title: 'Prompt Cache',
  subtitle: '四断点滚动缓存与静态前缀 FNV-1a 校验：不改前文一个字节，才能把长对话输入成本打下来',
  motto: 'Cache hits are engineered, not hoped for — 锁死静态前缀、追加动态尾注，才是缓存命中的全部秘密。',
  oneLineInsight:
    'Prompt Cache 严格按前缀字节匹配：系统提示词里哪怕插入一个变化的时间戳或打乱工具定义顺序，整段缓存都会从断点处全部失效；把不变的 tools + system 锁死在头部，把动态状态放到用户消息末尾的轻量尾注里，再放上 4 个滚动断点，缓存命中率就能稳定维持在 90% 以上。',
  keySymbols: ['CachePlan', 'CacheBreakpointSlot', 'CacheTtl', 'StaticPrefixSpec', 'PrefixFingerprint'],
  coreSkeleton: `// Anthropic Messages API 最多支持 4 个显式 cache_control 断点：
// 1. ToolsEnd   2. SystemEnd   3. HistoryPenultimate   4. HistoryLatest
let plan = CachePlan::for_anthropic(has_tools, has_system, &cacheable_indices, CacheTtl::Ephemeral5m);

// 每轮发送前校验 (system, tools) 的 FNV-1a 指纹，一旦漂移立即告警
match prefix_guard.verify(system_prompt.as_deref(), &tools) {
    PrefixCheck::Pinned(_) | PrefixCheck::Stable(_) => send_with_cache(plan),
    PrefixCheck::Drifted { .. } => warn!("static prefix drifted -> cache busted!"),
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
            content: 'tools[] (8 tools sorted) + core_instructions + <project_instructions> + <available_skills>',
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
          { label: 'Cache Write', value: '3,200 tokens', tone: 'warning' },
          { label: 'Cache Read', value: '0 tokens（冷启动）', tone: 'default' },
        ],
        logLine: 'CachePlan: mark_last_tool=true, mark_system=true, msg_idx=[0]',
      },
      {
        id: 'cache-2',
        title: '2. Turn 2：前缀零改动，Tools + System + Turn 1 全部命中缓存',
        caption: '新工具结果追加在末尾，断点 #3/#4 向前滚动覆盖倒数第二轮与最新轮，前 3,200+ tokens 直接走廉价 Cache Read。',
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
          { label: 'Cache Read', value: '3,650 tokens (94% 命中)', tone: 'success' },
          { label: 'Uncached Input', value: '210 tokens', tone: 'accent' },
        ],
        logLine: 'PrefixCheck::Stable -> 94% cache read hit',
      },
      {
        id: 'cache-3',
        title: '3. 动态信息只放末尾尾注，绝不回写 System Prompt',
        caption: '当前时间、Git 分支状态或记忆提示等易变信息，绝不插回 System Prompt，而是作为当前 User 消息前的动态尾注追加。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'Static Prefix [CACHE HIT 100%]',
            content: 'System Prompt 始终保持冻结，不含 timestamp / git status',
          },
          {
            role: 'user',
            label: 'Turn 3 Tail Injection [BP #4]',
            content: '<runtime_hint>now=2026-12-08, dirty_files=1</runtime_hint>\n继续修复 build.rs。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '缓存命中率', value: '95%+', tone: 'success' },
          { label: 'TTL 策略', value: 'Ephemeral5m / 1h', tone: 'default' },
          { label: 'PrefixCheck', value: 'Stable', tone: 'success' },
        ],
        logLine: 'Dynamic context appended to tail -> static prefix untouched',
      },
      {
        id: 'cache-4',
        title: '4. 反例告警：若中途往 System 插入新技能正文，缓存瞬间归零',
        caption: '如果在第 4 轮突然把完整 SKILL.md 塞进 System Prompt，PrefixFingerprint 立即检测到 Drifted，该断点之后的所有历史缓存全部失效重算。',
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
        logLine: 'PrefixCheck::Drifted -> warning emitted, cache invalidated',
      },
    ],
  },
  problem: {
    summary:
      'Coding Agent 动辄连续运行 20~50 轮，每轮都要把几千行系统指令、工具 Schema 和历史对话重新发给模型。如果没有工程化的缓存策略，账单和首字延迟都会失控：',
    painPoints: [
      '静态前缀不稳：System Prompt 里只要混入实时时间、随机 UUID 或未排序工具列表，或者中途把新工具/新文档塞回头部，就会从修改点开始轮轮击穿 Prompt Cache。',
      '多轮对话断点受限：随着对话推进，历史消息每轮都在变长，既需要把新积累的历史纳入缓存，又不能超过 Anthropic 单次最多 4 个 cache_control 断点的硬性上限。',
      '缓存失效缺少可观测性：哪怕某个模块悄悄改动了一个字节，沉默的缓存击穿也要等几天后看账单暴涨才发现。',
    ],
  },
  solution: {
    summary:
      '在 orangeagent-ai 与 orangeagent-context 中建立“静态前缀冻结 + 四断点滚动计划 + 指纹漂移守卫”三件套：',
    keyIdeas: [
      'StaticPrefixSpec 冻结头部与尾注外置：系统指令、AGENTS.md 与按字母序排列的 Skill 摘要在启动时一次性冻结（完整 Skill 正文按需 read，动态状态以尾注形式追加到用户消息末尾而非改写头部）。',
      'CachePlan 四断点滚动布局：严格适配 Anthropic 4 断点上限，把断点精确落到 ToolsEnd、SystemEnd、倒数第二轮 HistoryPenultimate 与最新轮 HistoryLatest，随对话自然前滚。',
      'PrefixFingerprint 实时守卫：每轮发送前对 (system, tools) 计算 64 位 FNV-1a 指纹，一旦发生 Drifted 立即暴露问题根源。',
    ],
  },
  walkthrough: [
    {
      heading: '1. CachePlan：四断点精确落位',
      filePath: 'crates/orangeagent-ai/src/cache.rs',
      explanation:
        'CachePlan::for_anthropic 根据当前是否存在 tools、system 与可缓存消息索引，自动把 4 个断点分配到最后一个 Tool、最后一个 System 块以及历史消息的倒数第二条和最后一条。随着对话增长，后两个断点自然向前滚动。',
      pitfall:
        'Anthropic API 硬性限制单次请求最多 4 个 cache_control 断点；如果盲目给每条消息都加断点会直接报 400 参数错误。',
    },
    {
      heading: '2. StaticPrefixSpec：排序与按需加载',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
      explanation:
        'StaticPrefixSpec::render_system_prompt 会先对 skills 按名称字母序排序，再输出轻量摘要列表（name + description）。这样即使底层文件系统遍历顺序不同，渲染出的系统提示词也保证逐字节一致。',
      pitfall:
        '绝对不要把当前工作区 git status 或时间戳放进 StaticPrefixSpec；动态上下文应作为用户消息末尾的临时标签注入，且在压缩或下一轮时可安全剥离。',
    },
    {
      heading: '3. PrefixFingerprint：用 FNV-1a 捕获隐形缓存击穿',
      filePath: 'crates/orangeagent-context/src/prefix.rs',
      explanation:
        '会话第一轮会计算并钉住 system_hash 与 tools_hash。后续每一轮发出请求前再次比对，只要返回 PrefixCheck::Drifted，开发者就能第一时间在日志和评测报告里定位是哪个模块悄悄改动了前缀。',
      pitfall:
        '注意 JSON 序列化键序也会影响 tools_hash；Rust 中配合 BTreeMap（ToolRegistry）才能保证序列化字节完全稳定。',
    },
  ],
  changesFromPrev: [
    '在 orangeagent-ai 中落地 CachePlan、CacheTtl（5m / 1h）与 Anthropic 四断点序列化。',
    '在 orangeagent-context 中实现 StaticPrefixSpec 与基于 FNV-1a 的 PrefixCheck 漂移守卫。',
  ],
  tryIt: {
    description: '运行缓存断点规划与前缀指纹稳定性测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-ai cache && cargo test -p orangeagent-context prefix',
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
      'OrangeAgent 因为需要同时支持 Anthropic 与 OpenAI 生态，除了保持前缀与工具顺序稳定外，还必须显式编排 Anthropic 的 4 个 `cache_control` 断点（`CachePlan`），并用 `PrefixFingerprint` 在本地提前拦截任何前缀漂移。',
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
        orangeAgent: 'Anthropic 显式 4 断点 CachePlan（5m / 1h TTL）+ 静态前缀冻结',
        codexCli: 'OpenAI 自动前缀缓存 + prompt_cache_key 与 x-codex-turn-state 粘性路由',
      },
      {
        dimension: '前缀漂移检测',
        orangeAgent: 'PrefixFingerprint 本地计算 FNV-1a 哈希并在 Drifted 时显式告警',
        codexCli: '在客户端遥测中记录 prompt_cache_key_changed 等变更原因',
      },
      {
        dimension: '子智能体缓存',
        orangeAgent: '独立 StaticPrefixSpec + 按需工具集',
        codexCli: '通过 "{source}:{parent_thread_id}" 派生子智能体专属缓存键',
      },
    ],
    tradeOffs: [
      'Codex 的 `prompt_cache_key` + 粘性路由非常适合 OpenAI 集群化推理调度，开发者无需手工管理断点位置；',
      'OrangeAgent 的显式 4 断点与本地 FNV-1a 指纹守卫则把缓存可控性拉满，在 Anthropic 及多 Provider 场景下也能确保高命中率。',
    ],
  },
  deepDive: {
    dataFlow: [
      '会话启动时由 StaticPrefixSpec 生成排序后的 System Prompt，PrefixFingerprint 记录基准哈希。',
      '每次请求前校验 PrefixCheck，确认静态前缀未被动态上下文污染。',
      'CachePlan::for_anthropic 计算 4 个断点位置，由 AnthropicProvider 注入到 wire JSON。',
    ],
    contracts: [
      {
        symbol: 'CachePlan',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/cache.rs',
        responsibility: '生成不超过 4 个断点的 Anthropic cache_control 布局方案',
      },
      {
        symbol: 'StaticPrefixSpec',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: '按确定性顺序组装系统指令、AGENTS.md 与技能摘要',
      },
      {
        symbol: 'PrefixFingerprint',
        kind: 'Struct',
        file: 'crates/orangeagent-context/src/prefix.rs',
        responsibility: '计算并校验 system 与 tools 的 64 位 FNV-1a 哈希',
      },
    ],
    decisions: [
      {
        question: '为什么不把所有 Skill 文档在启动时全量塞进 System Prompt，反正缓存很便宜？',
        choice: '启动时只放排序后的 Skill 名称与一句话摘要，正文按需 read',
        rationale: '全量注入会撑爆有效注意力窗口并抬高每次 Cache Write 成本；按需读取既保持前缀极简，又能精确加载当前任务所需的技能。',
        tradeOff: '模型用到特定技能时需要多花 1 轮 read 调用去读取对应 SKILL.md。',
      },
    ],
  },
};
