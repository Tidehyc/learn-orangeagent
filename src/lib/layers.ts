import type { Locale } from './i18n';

export type LayerId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export interface LayerMeta {
  id: LayerId;
  title: string;
  shortTitle: string;
  description: string;
  colorName: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose';
  hex: string;
  badgeClasses: string;
  borderClasses: string;
  dotClasses: string;
  crates: string[];
}

export const LAYERS: LayerMeta[] = [
  {
    id: 'L1',
    title: 'L1 · 核心循环与工具内核',
    shortTitle: '核心循环',
    description: 'SSE 流式协议、VCR 确定性回放、ReAct 事件循环、工具并发分批与 6+2 黄金工具集',
    colorName: 'blue',
    hex: '#3b82f6',
    badgeClasses:
      'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
    borderClasses: 'border-blue-500/30 hover:border-blue-500/60',
    dotClasses: 'bg-blue-500',
    crates: ['orangeagent-ai', 'orangeagent-core', 'orangeagent-harness'],
  },
  {
    id: 'L2',
    title: 'L2 · 存储、调度与记忆',
    shortTitle: '存储与调度',
    description: '树状 Append-only JSONL、双池并发调度、flock 防重入与 SQLite WAL FTS5 派生索引',
    colorName: 'emerald',
    hex: '#10b981',
    badgeClasses:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    borderClasses: 'border-emerald-500/30 hover:border-emerald-500/60',
    dotClasses: 'bg-emerald-500',
    crates: ['orangeagent-spine', 'orangeagent-cli'],
  },
  {
    id: 'L3',
    title: 'L3 · 上下文与缓存引擎',
    shortTitle: '上下文与缓存',
    description: 'Anthropic 四断点缓存、静态前缀校验、30KB 落盘指针与 75% 原子闭包压缩',
    colorName: 'purple',
    hex: '#a855f7',
    badgeClasses:
      'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25',
    borderClasses: 'border-purple-500/30 hover:border-purple-500/60',
    dotClasses: 'bg-purple-500',
    crates: ['orangeagent-ai', 'orangeagent-context'],
  },
  {
    id: 'L4',
    title: 'L4 · 原生沙箱与时光机',
    shortTitle: '安全与时光机',
    description: '零 unsafe Linux Landlock/Seccomp 与 macOS Seatbelt、三态异步审批与 Shadow-Git 回滚',
    colorName: 'amber',
    hex: '#f59e0b',
    badgeClasses:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    borderClasses: 'border-amber-500/30 hover:border-amber-500/60',
    dotClasses: 'bg-amber-500',
    crates: ['orangeagent-sandbox', 'orangeagent-harness', 'orangeagent-cli'],
  },
  {
    id: 'L5',
    title: 'L5 · 交互扩展与多端协议',
    shortTitle: '交互与多端',
    description: '双模 Subagent 与 Worktree 隔离、Skills/Hooks/BM25 MCP/LSP、Daemon 与 ACP IDE 协议',
    colorName: 'rose',
    hex: '#f43f5e',
    badgeClasses:
      'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    borderClasses: 'border-rose-500/30 hover:border-rose-500/60',
    dotClasses: 'bg-rose-500',
    crates: ['orangeagent-harness', 'orangeagent-spine', 'orangeagent-cli'],
  },
];

export const LAYERS_EN: LayerMeta[] = [
  {
    id: 'L1',
    title: 'L1 · Core Loop & Tool Kernel',
    shortTitle: 'Core Loop',
    description: 'SSE streaming protocol, VCR deterministic replay, ReAct loop, concurrent tool batching, and the 6+2 core toolset',
    colorName: 'blue',
    hex: '#3b82f6',
    badgeClasses:
      'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25',
    borderClasses: 'border-blue-500/30 hover:border-blue-500/60',
    dotClasses: 'bg-blue-500',
    crates: ['orangeagent-ai', 'orangeagent-core', 'orangeagent-harness'],
  },
  {
    id: 'L2',
    title: 'L2 · Storage, Scheduling & Memory',
    shortTitle: 'Storage & Ops',
    description: 'Append-only JSONL session tree, dual-pool concurrency scheduler, flock re-entrancy guard, and SQLite WAL FTS5 index',
    colorName: 'emerald',
    hex: '#10b981',
    badgeClasses:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25',
    borderClasses: 'border-emerald-500/30 hover:border-emerald-500/60',
    dotClasses: 'bg-emerald-500',
    crates: ['orangeagent-spine', 'orangeagent-cli'],
  },
  {
    id: 'L3',
    title: 'L3 · Context & Cache Engine',
    shortTitle: 'Context & Cache',
    description: '4-breakpoint Anthropic prompt caching, static prefix guard, 30KB spill-to-disk pointers, and 75% atomic compaction',
    colorName: 'purple',
    hex: '#a855f7',
    badgeClasses:
      'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25',
    borderClasses: 'border-purple-500/30 hover:border-purple-500/60',
    dotClasses: 'bg-purple-500',
    crates: ['orangeagent-ai', 'orangeagent-context'],
  },
  {
    id: 'L4',
    title: 'L4 · OS Sandbox & Time Machine',
    shortTitle: 'Safety & Rollback',
    description: 'Zero-unsafe Linux Landlock/Seccomp & macOS Seatbelt, tri-state async approvals, and Shadow-Git rollback',
    colorName: 'amber',
    hex: '#f59e0b',
    badgeClasses:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25',
    borderClasses: 'border-amber-500/30 hover:border-amber-500/60',
    dotClasses: 'bg-amber-500',
    crates: ['orangeagent-sandbox', 'orangeagent-harness', 'orangeagent-cli'],
  },
  {
    id: 'L5',
    title: 'L5 · Extensions & Multi-Client',
    shortTitle: 'Extensions & ACP',
    description: 'Dual-mode Subagent & Worktree isolation, Skills/Hooks/BM25 MCP/LSP, Daemon mode, and ACP IDE protocol',
    colorName: 'rose',
    hex: '#f43f5e',
    badgeClasses:
      'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    borderClasses: 'border-rose-500/30 hover:border-rose-500/60',
    dotClasses: 'bg-rose-500',
    crates: ['orangeagent-harness', 'orangeagent-spine', 'orangeagent-cli'],
  },
];

export function getLayers(locale: Locale = 'zh'): LayerMeta[] {
  return locale === 'en' ? LAYERS_EN : LAYERS;
}

export function getLayerMeta(id: LayerId, locale: Locale = 'zh'): LayerMeta {
  const found = getLayers(locale).find((l) => l.id === id);
  if (!found) {
    throw new Error(`Unknown layer id: ${id}`);
  }
  return found;
}

export interface CurriculumItem {
  id: string;
  title: string;
  layer: LayerId;
  milestoneId: string;
}

export interface LearningStage {
  id: string;
  title: string;
  description: string;
  items: CurriculumItem[];
}

export const LEARNING_STAGES: LearningStage[] = [
  {
    id: 'stage-1',
    title: '阶段 1 · 最小内核',
    description: '从 ReAct 主循环出发，加上结构化工具与流式回放',
    items: [
      { id: 's01', title: 'The Agent Loop', layer: 'L1', milestoneId: 's02' },
      { id: 's02', title: 'Tool Use', layer: 'L1', milestoneId: 's03' },
      { id: 's03', title: 'Streaming & Replay', layer: 'L1', milestoneId: 's01' },
    ],
  },
  {
    id: 'stage-2',
    title: '阶段 2 · 记忆与上下文',
    description: '树状会话、前缀缓存、按需记忆与原子压缩',
    items: [
      { id: 's04', title: 'Session Tree', layer: 'L2', milestoneId: 's04' },
      { id: 's05', title: 'Prompt Cache', layer: 'L3', milestoneId: 's05' },
      { id: 's06', title: 'Memory Search', layer: 'L2', milestoneId: 's07' },
      { id: 's07', title: 'Context Compact', layer: 'L3', milestoneId: 's08' },
    ],
  },
  {
    id: 'stage-3',
    title: '阶段 3 · 安全与时光机',
    description: '内核沙箱隔离、异步审批流与同步时光机',
    items: [
      { id: 's08', title: 'OS Sandbox', layer: 'L4', milestoneId: 's09' },
      { id: 's09', title: 'Approvals', layer: 'L4', milestoneId: 's10' },
      { id: 's10', title: 'Time Machine', layer: 'L4', milestoneId: 's11' },
    ],
  },
  {
    id: 'stage-4',
    title: '阶段 4 · 协作与扩展',
    description: '子智能体隔离、技能/Hooks/MCP 与常驻守护',
    items: [
      { id: 's11', title: 'Subagent & Worktree', layer: 'L5', milestoneId: 's12' },
      { id: 's12', title: 'Skills, Hooks & MCP', layer: 'L5', milestoneId: 's13' },
      { id: 's13', title: 'Concurrency & Daemon', layer: 'L5', milestoneId: 's14' },
    ],
  },
];

export const LEARNING_STAGES_EN: LearningStage[] = [
  {
    id: 'stage-1',
    title: 'Stage 1 · Minimal Kernel',
    description: 'Start from the ReAct loop, then add structured tools and streaming replay',
    items: LEARNING_STAGES[0].items,
  },
  {
    id: 'stage-2',
    title: 'Stage 2 · Memory & Context',
    description: 'Tree-structured sessions, prefix caching, on-demand memory, and atomic compaction',
    items: LEARNING_STAGES[1].items,
  },
  {
    id: 'stage-3',
    title: 'Stage 3 · Safety & Time Machine',
    description: 'Kernel sandbox isolation, async approval flow, and synchronous rollback',
    items: LEARNING_STAGES[2].items,
  },
  {
    id: 'stage-4',
    title: 'Stage 4 · Collaboration & Extensions',
    description: 'Subagent worktree isolation, Skills/Hooks/MCP, and persistent daemon',
    items: LEARNING_STAGES[3].items,
  },
];

export function getLearningStages(locale: Locale = 'zh'): LearningStage[] {
  return locale === 'en' ? LEARNING_STAGES_EN : LEARNING_STAGES;
}
