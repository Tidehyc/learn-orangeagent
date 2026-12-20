import type { LayerId } from '@/lib/layers';
import type { DecisionItem, ExecutionSimulatorConfig } from '@/types/lesson';

export type EvolutionId = 'e01' | 'e02' | 'e03' | 'e04' | 'e05' | 'e06';

export interface EvolutionPainPoint {
  title: string;
  detail: string;
}

export interface EvolutionUpgradeBlock {
  heading: string;
  trigger: string;
  mechanism: string;
  filePath?: string;
  code?: string;
  pitfall?: string;
}

export interface EvolutionMetricDelta {
  label: string;
  before: string;
  after: string;
  delta: string;
  source: string;
}

export interface EvolutionInvariant {
  rule: string;
  enforcement: string;
}

export interface EvolutionCompareLink {
  from: string;
  to: string;
  file: string;
  label: string;
}

export interface EvolutionTrack {
  id: EvolutionId;
  layer: LayerId;
  title: string;
  subtitle: string;
  tagline: string;
  headlineMetric: string;
  relatedLessons: string[];
  snapshotId: 's18';
  featuredFiles: string[];
  compareLinks: EvolutionCompareLink[];
  keySymbols: string[];
  baselineSummary: string;
  baselinePoints: string[];
  painPoints: EvolutionPainPoint[];
  simulator: ExecutionSimulatorConfig;
  upgrades: EvolutionUpgradeBlock[];
  metrics: EvolutionMetricDelta[];
  invariants: EvolutionInvariant[];
  decisions: DecisionItem[];
}
