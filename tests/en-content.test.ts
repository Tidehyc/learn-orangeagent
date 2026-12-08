import { describe, expect, it } from 'vitest';
import { LESSONS_EN } from '@/content/en/lessons';
import * as evalEn from '@/content/en/eval';
import { getDict } from '@/lib/i18n';
import { getLayers, getLearningStages } from '@/lib/layers';
import manifest from '@/data/generated/manifest.json';

const CJK_RE = /[\u4e00-\u9fff]/;

describe('English content & localization (s01-s13)', () => {
  it('exports all 13 EN lessons matching LEARNING_STAGES_EN order and milestoneIds', () => {
    const expected = getLearningStages('en').flatMap((stage) => stage.items);
    expect(LESSONS_EN.map((l) => l.id)).toEqual(expected.map((e) => e.id));

    const manifestIds = new Set(manifest.lessons.map((m) => m.id));
    for (const item of expected) {
      const lesson = LESSONS_EN.find((l) => l.id === item.id);
      expect(lesson).toBeDefined();
      expect(lesson?.layer).toBe(item.layer);
      expect(lesson?.milestoneId).toBe(item.milestoneId);
      expect(manifestIds.has(item.milestoneId)).toBe(true);
    }
  });

  it('has >= 4 simulator steps and zero Chinese characters across EN lessons, eval, layers, and UI dict', () => {
    for (const lesson of LESSONS_EN) {
      expect(lesson.simulator.steps.length, `${lesson.id} simulator steps`).toBeGreaterThanOrEqual(4);
      expect(lesson.simulator.stages.length, `${lesson.id} simulator stages`).toBeGreaterThanOrEqual(3);
      expect(CJK_RE.test(JSON.stringify(lesson)), `${lesson.id} CJK check`).toBe(false);
    }

    expect(CJK_RE.test(JSON.stringify(evalEn))).toBe(false);
    expect(CJK_RE.test(JSON.stringify(getLayers('en')))).toBe(false);
    expect(CJK_RE.test(JSON.stringify(getLearningStages('en')))).toBe(false);

    const enDict = getDict('en');
    const { langZh: _ignoredZhLabel, ...restNav } = enDict.nav;
    expect(CJK_RE.test(JSON.stringify(restNav))).toBe(false);
    expect(CJK_RE.test(JSON.stringify(enDict.eval))).toBe(false);
    expect(CJK_RE.test(JSON.stringify(enDict.footer))).toBe(false);
  });
});
