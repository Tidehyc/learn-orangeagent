import { describe, expect, it } from 'vitest';
import { LESSONS_ZH } from '@/content/zh/lessons';
import { CODEX_PINNED_COMMIT } from '@/content/codex-pinned';
import { LEARNING_STAGES } from '@/lib/layers';
import manifest from '@/data/generated/manifest.json';

const FORBIDDEN_PRIVATE_KEYWORDS = [
  '简历与面试复盘',
  '求职',
  '面经',
  '面试话术',
  'hr 自我介绍',
  '薪资',
];

describe('content integrity (s01-s13)', () => {
  it('exports all 13 lessons matching LEARNING_STAGES order and milestoneIds', () => {
    const expected = LEARNING_STAGES.flatMap((stage) => stage.items);
    expect(LESSONS_ZH.map((l) => l.id)).toEqual(expected.map((e) => e.id));

    const manifestIds = new Set(manifest.lessons.map((m) => m.id));
    for (const item of expected) {
      const lesson = LESSONS_ZH.find((l) => l.id === item.id);
      expect(lesson).toBeDefined();
      expect(lesson?.layer).toBe(item.layer);
      expect(lesson?.milestoneId).toBe(item.milestoneId);
      expect(manifestIds.has(item.milestoneId)).toBe(true);
    }
  });

  it('ensures every lesson has >= 4 simulator steps, coreSkeleton, and valid Codex comparison', () => {
    for (const lesson of LESSONS_ZH) {
      expect(lesson.coreSkeleton.trim().length, `${lesson.id} coreSkeleton`).toBeGreaterThan(20);
      expect(lesson.simulator.steps.length, `${lesson.id} simulator steps`).toBeGreaterThanOrEqual(4);
      expect(lesson.simulator.stages.length, `${lesson.id} simulator stages`).toBeGreaterThanOrEqual(3);

      for (const step of lesson.simulator.steps) {
        expect(step.messages.length, `${lesson.id}/${step.id} messages`).toBeGreaterThanOrEqual(1);
        expect(step.metrics.length, `${lesson.id}/${step.id} metrics`).toBeGreaterThanOrEqual(1);
      }

      expect(lesson.codexComparison.pinnedCommit).toBe(CODEX_PINNED_COMMIT);
      expect(lesson.codexComparison.codexSnippet.code.trim().length).toBeGreaterThan(20);
      expect(lesson.codexComparison.howCodexWorks.length).toBeGreaterThanOrEqual(2);
      expect(lesson.codexComparison.githubLinks.length).toBeGreaterThanOrEqual(1);

      for (const link of lesson.codexComparison.githubLinks) {
        expect(link.url).toContain(CODEX_PINNED_COMMIT);
      }
    }
  });

  it('contains zero private resume/interview-coaching keywords', () => {
    const serialized = JSON.stringify(LESSONS_ZH).toLowerCase();
    for (const kw of FORBIDDEN_PRIVATE_KEYWORDS) {
      expect(serialized).not.toContain(kw.toLowerCase());
    }
  });
});
