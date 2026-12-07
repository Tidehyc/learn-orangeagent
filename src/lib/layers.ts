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
      'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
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
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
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
      'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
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
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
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
      'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    borderClasses: 'border-rose-500/30 hover:border-rose-500/60',
    dotClasses: 'bg-rose-500',
    crates: ['orangeagent-harness', 'orangeagent-spine', 'orangeagent-cli'],
  },
];

export function getLayerMeta(id: LayerId): LayerMeta {
  const found = LAYERS.find((l) => l.id === id);
  if (!found) {
    throw new Error(`Unknown layer id: ${id}`);
  }
  return found;
}
