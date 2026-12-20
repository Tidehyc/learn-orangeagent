import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import { LESSONS_ZH } from '@/content/zh/lessons';
import { getDict } from '@/lib/i18n';
import manifest from '@/data/generated/manifest.json';

const CJK_RE = /[\u4e00-\u9fff]/;
const INTERNAL_SPRINT_RE = /\bM5(\.5)?\b|\bStep\s+(2[89]|3\d|4[0-6])\b/i;
const FORBIDDEN_PRIVATE_KEYWORDS = [
  '简历与面试复盘',
  '求职',
  '面经',
  '面试话术',
  'hr 自我介绍',
  '薪资',
];

describe('Harness Evolution content (e01-e06)', () => {
  const expectedIds = ['e01', 'e02', 'e03', 'e04', 'e05', 'e06'];
  const lessonIds = new Set(LESSONS_ZH.map((l) => l.id));
  const manifestIds = new Set(manifest.lessons.map((m) => m.id));
  const s18Path = path.join(
    process.cwd(),
    'public',
    'data',
    'snapshots',
    's18.json'
  );
  const s18 = JSON.parse(fs.readFileSync(s18Path, 'utf8')) as {
    files: Record<string, { content: string; lines: number }>;
  };

  it('exports e01..e06 in both ZH and EN with valid layers and lesson backlinks', () => {
    expect(EVOLUTIONS_ZH.map((e) => e.id)).toEqual(expectedIds);
    expect(EVOLUTIONS_EN.map((e) => e.id)).toEqual(expectedIds);

    for (const track of [...EVOLUTIONS_ZH, ...EVOLUTIONS_EN]) {
      expect(['L1', 'L2', 'L3', 'L4', 'L5']).toContain(track.layer);
      expect(track.relatedLessons.length).toBeGreaterThanOrEqual(1);
      for (const lessonId of track.relatedLessons) {
        expect(lessonIds.has(lessonId)).toBe(true);
      }
      expect(track.simulator.steps.length).toBeGreaterThanOrEqual(4);
      expect(track.simulator.stages.length).toBeGreaterThanOrEqual(3);
      expect(track.upgrades.length).toBeGreaterThanOrEqual(3);
      expect(track.metrics.length).toBeGreaterThanOrEqual(1);
      expect(track.invariants.length).toBeGreaterThanOrEqual(1);
      expect(track.decisions.length).toBeGreaterThanOrEqual(1);
      expect(INTERNAL_SPRINT_RE.test(track.title)).toBe(false);
      expect(INTERNAL_SPRINT_RE.test(track.subtitle)).toBe(false);
    }
  });

  it('references valid s18 snapshot files and valid compare deep-links', () => {
    for (const track of [...EVOLUTIONS_ZH, ...EVOLUTIONS_EN]) {
      for (const file of track.featuredFiles) {
        expect(s18.files[file], `${track.id} missing ${file}`).toBeDefined();
        expect(s18.files[file].lines).toBeGreaterThan(0);
      }
      expect(track.compareLinks.length).toBeGreaterThanOrEqual(1);
      for (const link of track.compareLinks) {
        expect(manifestIds.has(link.from)).toBe(true);
        expect(manifestIds.has(link.to)).toBe(true);
        expect(s18.files[link.file]).toBeDefined();
      }
    }
  });

  it('contains zero private keywords and zero CJK characters in EN evolution content', () => {
    const allSerialized = JSON.stringify([EVOLUTIONS_ZH, EVOLUTIONS_EN]).toLowerCase();
    for (const kw of FORBIDDEN_PRIVATE_KEYWORDS) {
      expect(allSerialized).not.toContain(kw.toLowerCase());
    }

    for (const track of EVOLUTIONS_EN) {
      expect(CJK_RE.test(JSON.stringify(track)), `${track.id} EN CJK check`).toBe(false);
    }
    expect(CJK_RE.test(JSON.stringify(getDict('en').evolution))).toBe(false);
  });
});
