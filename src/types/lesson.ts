import type { LayerId } from '@/lib/layers';

export type StepperNodeKind =
  | 'input'
  | 'llm'
  | 'engine'
  | 'tool'
  | 'store'
  | 'guard'
  | 'output';

export interface StepperNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: StepperNodeKind;
  /** SVG coordinate in a 720x260 viewBox */
  x: number;
  y: number;
  w?: number;
  h?: number;
}

export interface StepperEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface StepperStateCard {
  label: string;
  value: string;
  tone?: 'default' | 'accent' | 'success' | 'warning' | 'danger';
  mono?: boolean;
}

export interface StepperStep {
  id: string;
  title: string;
  caption: string;
  activeNodes: string[];
  activeEdges: string[];
  stateTitle: string;
  stateCards: StepperStateCard[];
  logLine?: string;
}

export interface StepperConfig {
  title: string;
  subtitle: string;
  nodes: StepperNode[];
  edges: StepperEdge[];
  steps: StepperStep[];
}

export interface WalkthroughBlock {
  heading: string;
  explanation: string;
  filePath?: string;
  code?: string;
  analogy?: string;
  pitfall?: string;
}

export interface CodexComparison {
  pinnedCommit: string;
  modulePaths: string[];
  keySymbols: string[];
  githubLinks: { label: string; url: string }[];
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
  title: string;
  subtitle: string;
  oneLineInsight: string;
  keySymbols: string[];
  stepper: StepperConfig;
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
