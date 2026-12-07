import type { LayerId } from '@/lib/layers';

export type SimMessageRole =
  | 'system'
  | 'user'
  | 'assistant'
  | 'tool_use'
  | 'tool_result';

export interface SimMessage {
  role: SimMessageRole;
  label: string;
  content: string;
  isNew?: boolean;
}

export interface SimMetric {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
}

export interface ExecutionStep {
  id: string;
  title: string;
  caption: string;
  activeStageIndex: number;
  messages: SimMessage[];
  metrics: SimMetric[];
  logLine?: string;
}

export interface ExecutionSimulatorConfig {
  title: string;
  subtitle: string;
  stages: string[];
  steps: ExecutionStep[];
}

export interface WalkthroughBlock {
  heading: string;
  explanation: string;
  filePath?: string;
  code?: string;
  pitfall?: string;
}

export interface CodexComparison {
  pinnedCommit: string;
  modulePaths: string[];
  keySymbols: string[];
  githubLinks: { label: string; url: string }[];
  howCodexWorks: string[];
  codexSnippet: {
    filename: string;
    code: string;
  };
  architectureContrast: {
    dimension: string;
    orangeAgent: string;
    codexCli: string;
  }[];
  tradeOffs: string[];
}

export interface ContractRow {
  symbol: string;
  kind: 'Trait' | 'Struct' | 'Enum' | 'Fn';
  file: string;
  responsibility: string;
}

export interface DecisionItem {
  question: string;
  choice: string;
  rationale: string;
  tradeOff: string;
}

export interface EvalEvolutionRef {
  version: string;
  title: string;
  summary: string;
}

export interface LessonContent {
  id: string;
  layer: LayerId;
  milestoneId: string;
  title: string;
  subtitle: string;
  motto: string;
  oneLineInsight: string;
  keySymbols: string[];
  coreSkeleton: string;
  simulator: ExecutionSimulatorConfig;
  problem: {
    summary: string;
    painPoints: string[];
  };
  solution: {
    summary: string;
    keyIdeas: string[];
  };
  walkthrough: WalkthroughBlock[];
  changesFromPrev: string[];
  tryIt: {
    description: string;
    commands: string[];
  };
  evalEvolutionRefs?: EvalEvolutionRef[];
  codexComparison: CodexComparison;
  deepDive: {
    dataFlow: string[];
    contracts: ContractRow[];
    decisions: DecisionItem[];
  };
}
