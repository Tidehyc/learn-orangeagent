import type { EvolutionTrack } from '@/types/evolution';

export const EVOLUTION_E06: EvolutionTrack = {
  id: 'e06',
  layer: 'L5',
  title: '多端运维、协议扩展与可观测性',
  subtitle: '从“基础 Daemon/ACP”演进到“弹性调度生产默认 + 动态 Cron/MCP 自愈 + 会话 CLI 与轻量观测”',
  tagline: 'serve 默认启用 OriginPools(6+2+2) 与空闲 Lane 回收，补齐 Cron 防惊群、MCP 断连重连、sessions CLI 与 13.88 MB / 6.94 ms 发布基线。',
  headlineMetric: '单二进制 13.88 MB · 冷启动 6.94 ms',
  relatedLessons: ['s12', 's13'],
  snapshotId: 's18',
  featuredFiles: [
    'crates/orangeagent-cli/src/daemon.rs',
    'crates/orangeagent-cli/src/cron.rs',
    'crates/orangeagent-cli/src/sessions_cmd.rs',
    'crates/orangeagent-harness/src/mcp/transport.rs',
  ],
  compareLinks: [
    {
      from: 's14',
      to: 's17',
      file: 'crates/orangeagent-cli/src/daemon.rs',
      label: '对比 daemon.rs 演进 (s14 → s17)',
    },
    {
      from: 's14',
      to: 's17',
      file: 'crates/orangeagent-cli/src/cron.rs',
      label: '对比 cron.rs 演进 (s14 → s17)',
    },
  ],
  keySymbols: [
    'PoolConfig::server_default',
    'LaneReaper',
    'schedule_cron',
    'tools/list_changed',
    'sessions_cmd',
    'Theme::default',
  ],
  baselineSummary:
    '0→1 基线已经跑通 UDS+HTTP/SSE Daemon、ACP stdio 协议、静态 --cron-config 与 rmcp 懒披露，但在多租户并发、长驻运维稳定性与可观测性上还需要生产化打磨。',
  baselinePoints: [
    'serve 默认使用保守池配置，未把 BurstGPT 验证最优的 Elastic(6+2+2) 设为生产默认，也缺空闲 Lane 自动回收。',
    'Cron 仅支持启动时静态加载配置，缺少运行时增删查工具、防惊群 Jitter 与过期清理。',
    'MCP 服务端断连或工具列表热更新时，缺乏自动重连、目录刷新与优雅信号退出的完整闭环。',
    'CLI 缺少查询/统计本地会话账本的子命令，TUI 也缺少运行时事件观测与自适应终端配色。',
  ],
  painPoints: [
    {
      title: '长期运行 Daemon 内存与连接状态累积',
      detail: '空闲会话 Lane 不回收、整点 Cron 并发惊群、MCP 子进程僵尸残留，都会拖垮长驻守护进程稳定性。',
    },
    {
      title: '缓存漂移、压缩触发与 Token 成本缺乏直观观测',
      detail: '后台如果悄悄发生了前缀漂移或上下文压缩，终端用户与开发者无从感知也难以核算真实 USD 成本。',
    },
  ],
  simulator: {
    title: '弹性池调度、Cron 防惊群、MCP 自愈与可观测性剧场',
    subtitle: '点击 Next，看 Daemon 如何在高并发、定时任务、外部 MCP 断连与终端交互下保持稳态',
    stages: ['Elastic 6+2+2', 'Cron Jitter', 'MCP 自动重连', '观测与 Sessions CLI'],
    steps: [
      {
        id: 'e06-1',
        title: '1. serve 默认启用 OriginPools::elastic(6+2+2) 与空闲 Lane 回收',
        caption: '前台保留 6 槽、后台 2 槽外加 2 个弹性溢出槽，BurstGPT 2,000 请求下后台 P95 降 59.9%、前台降 69.6%；空闲 Lane 由后台 Reaper 定时清理。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'OriginPools::server_default() + LaneReaper',
            content: 'Elastic(6+2+2) active | 吞吐 27.56 行/s | 峰值 RSS 104 MB | 空闲 Lane 自动回收',
            isNew: true,
          },
        ],
        metrics: [
          { label: '后台 P95 延迟', value: '-59.9% (1,262.99ms)', tone: 'success' },
          { label: '前台 P95 延迟', value: '-69.6% (245.86ms)', tone: 'success' },
        ],
        logLine: 'Daemon: Elastic(6+2+2) & idle lane reaper active',
      },
      {
        id: 'e06-2',
        title: '2. 运行时 Cron 工具 + 确定性防惊群 Jitter + 7 天自动过期',
        caption: 'Agent 可在运行中调用 schedule_cron / list_crons / cancel_cron；调度器基于 task_id 计算确定性 Jitter（≤10% 周期、上限 15m）打散整点洪峰。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'tool_use',
            label: 'schedule_cron("0 * * * *", "检查构建状态")',
            content: 'Jitter=+47s (deterministic hash) | TTL=7d auto-expiry | flock re-entrancy guard',
            isNew: true,
          },
        ],
        metrics: [
          { label: '防惊群', value: '确定性 Hash Jitter', tone: 'accent' },
          { label: '僵尸任务清理', value: '7 天自动过期', tone: 'default' },
        ],
        logLine: 'Cron: scheduled with deterministic jitter & 7d TTL',
      },
      {
        id: 'e06-3',
        title: '3. MCP 连续 3 次终端错误自动重连 + tools/list_changed 刷新',
        caption: '外部 MCP 工具列表变化时自动刷新 BM25 索引，遇到传输异常最多重连 3 次；退出时严格按 SIGINT → SIGTERM → SIGKILL 优雅收尾。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'MCP Transport & BM25 Catalog',
            content: 'tools/list_changed -> 增量重建 Bm25ToolIndex (不改写静态 tools[] 缓存) | 优雅退出 SIGINT->SIGTERM->SIGKILL',
            isNew: true,
          },
        ],
        metrics: [
          { label: '断连恢复', value: '3 次自动重连', tone: 'success' },
          { label: '优雅退出', value: 'SIGINT->SIGTERM->SIGKILL', tone: 'default' },
        ],
        logLine: 'MCP: refreshed BM25 index on tools/list_changed',
      },
      {
        id: 'e06-4',
        title: '4. sessions CLI、TUI /rename、自适应主题与事件遥测',
        caption: '提供 orangeagent sessions list/show/usage/rename/rebuild；TUI 实时渲染 PrefixDrifted 与 ContextCompacted 事件，并通过 Theme::default() 自适应终端色彩。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'assistant',
            label: 'orangeagent sessions usage & TUI Telemetry',
            content: 'AgentEvent::ContextCompacted | AgentEvent::PrefixDrifted surfaced\nRelease Binary: 13.88 MB | Cold Start P50: 6.94 ms (P95 7.92 ms)',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Release 体积', value: '13.88 MB (<20 MB)', tone: 'success' },
          { label: '冷启动 P50', value: '6.94 ms (<10 ms)', tone: 'success' },
        ],
        logLine: 'Release baseline verified: 13.88 MB, 6.94 ms cold-start P50',
      },
    ],
  },
  upgrades: [
    {
      heading: '1. Elastic(6+2+2) 默认调度池与空闲 Lane 回收',
      trigger: '高并发后台流量下硬隔离导致后台 P95 恶化至 3.15s，且长驻 Daemon 的空闲会话 Lane 长期驻留内存。',
      mechanism:
        '`orangeagent serve` 默认启用 `PoolConfig::server_default()`（`Elastic(6, 2, 2)`，支持 `--user-concurrency`/`--system-concurrency`/`--shared-concurrency` 覆盖），同时保持本地 TUI 轻量化默认配置；在 `scheduler.rs` 增加后台 `LaneReaper` 定期回收空闲会话通道。',
      filePath: 'crates/orangeagent-cli/src/daemon.rs',
    },
    {
      heading: '2. 运行时 Cron、MCP 自愈与优雅进程退出',
      trigger: '静态启动配置无法满足运行时动态定时巡检需求，外部 MCP 进程断连或异常退出易留僵尸进程。',
      mechanism:
        '① `cron.rs` 开放运行时 `schedule_cron`/`list_crons`/`cancel_cron`，施加基于 ID 哈希的确定性防惊群 Jitter（≤10% 周期、上限 15m）和 7 天自动过期；② MCP `transport.rs` 增加连续 3 次终端错误重连、`tools/list_changed` 动态刷新 `Bm25ToolIndex` 以及 `SIGINT → SIGTERM → SIGKILL` 阶梯式优雅退出。',
      filePath: 'crates/orangeagent-harness/src/mcp/transport.rs',
    },
    {
      heading: '3. sessions 管理 CLI、TUI /rename、自适应主题与可观测事件',
      trigger: '多会话成本账本与后台压缩/前缀漂移状态缺少直接查询与终端反馈通道。',
      mechanism:
        '新增 `orangeagent sessions <list|show|usage|rename|rebuild>` 子命令支持从 JSONL 秒级重建 `index.sqlite` 并核算 Token/Cache/USD；TUI 增加 `/rename` 命令、`Theme::default()`（自动降级 `NO_COLOR` / ANSI256 / truecolor），并在终端与 JSONL 流中显式呈现 `AgentEvent::PrefixDrifted` 与 `AgentEvent::ContextCompacted`。',
      filePath: 'crates/orangeagent-cli/src/sessions_cmd.rs',
      code: `pub enum SessionsSubcommand {
    List,
    Show { session_id: String },
    Usage { session_id: Option<String> },
    Rename { session_id: String, title: String },
    Rebuild,
}`,
    },
  ],
  metrics: [
    {
      label: 'BurstGPT 2,000 请求并发调度 (10 槽)',
      before: 'Hard(8+2) 后台 P95 3,149.29 ms / 共享池前台 809.67 ms',
      after: 'Elastic(6+2+2) 前台 245.86 ms / 后台 1,262.99 ms',
      delta: '前台 P95 -69.6% · 后台 P95 -59.9%（27.56 行/s）',
      source: 'BurstGPT 压测 (aba900f / f8386fa)',
    },
    {
      label: '高并发三方横向对比 (VPS 1.5 vCPU / 6 GB)',
      before: 'OpenCode 3.20 行/s (737 MB) / Pi 1.74 行/s (1,285 MB)',
      after: 'OrangeAgent 27.56 行/s (峰值 RSS 104 MB)',
      delta: '吞吐 8.6x – 15.8x · 前台 P95 降 88.5% – 93.8%',
      source: 'BurstGPT 2,000 条实测',
    },
    {
      label: 'Release 单二进制体积与冷启动延迟 (n=20)',
      before: '12.74 MB / P50 8.64 ms (M4 基线)',
      after: '13.88 MB / P50 6.94 ms (P95 7.92 ms)',
      delta: '功能大幅扩容下体积仅 +1.14 MB，冷启动更快',
      source: 'm4-eval --runs 20 (b79fa12)',
    },
  ],
  invariants: [
    {
      rule: 'MCP 工具动态更新绝不直接撑大主 tools[] 数组',
      enforcement: 'tools/list_changed 仅增量刷新 Bm25ToolIndex，主请求工具定义字节保持稳定以保护 Prompt Cache。',
    },
    {
      rule: '二进制体积与冷启动性能红线',
      enforcement: 'Release 单二进制严格保持 < 20 MB、--help 冷启动 P50 < 10 ms。',
    },
  ],
  decisions: [
    {
      question: '为什么 MCP 工具热更新时只刷新 BM25 索引，而不把新工具直接注入系统 tools[] 数组？',
      choice: '维持固定 tool_search + tool_call 入口，动态目录变更仅更新本地 Bm25ToolIndex。',
      rationale: 'Anthropic 与 OpenAI 的前缀缓存对 tools[] 数组字节敏感；任何动态增删都会在下一轮直接击穿全量缓存。',
      tradeOff: '使用新发现的 MCP 工具前模型需先调一次 tool_search，换来全天候零缓存击穿。',
    },
  ],
};
