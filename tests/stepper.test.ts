import { describe, expect, it } from 'vitest';
import {
  clampStepIndex,
  nextStepIndex,
  prevStepIndex,
} from '@/components/stepper/stepper-utils';

describe('stepper-utils', () => {
  it('clamps step indices within [0, total - 1]', () => {
    expect(clampStepIndex(-2, 5)).toBe(0);
    expect(clampStepIndex(0, 5)).toBe(0);
    expect(clampStepIndex(4, 5)).toBe(4);
    expect(clampStepIndex(9, 5)).toBe(4);
    expect(clampStepIndex(2, 0)).toBe(0);
  });

  it('advances and rewinds without overflowing bounds', () => {
    expect(nextStepIndex(0, 4)).toBe(1);
    expect(nextStepIndex(3, 4)).toBe(3);
    expect(prevStepIndex(2, 4)).toBe(1);
    expect(prevStepIndex(0, 4)).toBe(0);
  });
});
