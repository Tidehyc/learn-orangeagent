import { describe, expect, it } from 'vitest';
import { LAYERS, getLayerMeta } from '@/lib/layers';

describe('LAYERS configuration', () => {
  it('defines all 5 orthogonal architectural layers', () => {
    expect(LAYERS.map((l) => l.id)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5']);
    expect(LAYERS.map((l) => l.colorName)).toEqual([
      'blue',
      'emerald',
      'purple',
      'amber',
      'rose',
    ]);
  });

  it('covers all 7 OrangeAgent Rust crates across layers', () => {
    const covered = new Set(LAYERS.flatMap((l) => l.crates));
    const expected = [
      'orangeagent-ai',
      'orangeagent-core',
      'orangeagent-context',
      'orangeagent-sandbox',
      'orangeagent-spine',
      'orangeagent-harness',
      'orangeagent-cli',
    ];
    for (const crate of expected) {
      expect(covered.has(crate)).toBe(true);
    }
  });

  it('resolves layer metadata by id', () => {
    expect(getLayerMeta('L1').hex).toBe('#3b82f6');
    expect(getLayerMeta('L4').colorName).toBe('amber');
  });
});
