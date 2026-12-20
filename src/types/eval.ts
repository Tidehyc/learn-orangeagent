export interface EvalVersion {
  version: 'v0' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5';
  title: string;
  commits: string[];
  trigger: string;
  changes: string[];
  outcome: string;
}

export interface EvalKpi {
  id: string;
  label: string;
  benchmark: string;
  beforeLabel: string;
  beforeValue: number;
  afterLabel: string;
  afterValue: number;
  unit: string;
  deltaText: string;
  lowerIsBetter?: boolean;
  commitRef: string;
}

export interface AgentMatrixRow {
  dimension: string;
  pi: string;
  codeFlow: string;
  codex: string;
  openCode: string;
  claudeCode: string;
  orangeAgent: string;
}

export interface TradeOffItem {
  id: string;
  title: string;
  decision: string;
  whyNotAlternatives: string[];
  costAndMitigation: string;
}
