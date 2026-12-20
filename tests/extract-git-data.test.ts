import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import manifest from '@/data/generated/manifest.json';

describe('generated git manifest & snapshots', () => {
  it('contains 18 lessons s01..s18 with strictly increasing Rust LOC and phase tags', () => {
    expect(manifest.lessons).toHaveLength(18);
    let prevLoc = 0;
    manifest.lessons.forEach((lesson, idx) => {
      const expectedId = `s${String(idx + 1).padStart(2, '0')}`;
      expect(lesson.id).toBe(expectedId);
      expect(lesson.phase).toBe(idx < 14 ? 'foundation' : 'evolution');
      expect(lesson.rustLoc).toBeGreaterThan(prevLoc);
      prevLoc = lesson.rustLoc;
    });
  });

  it('has valid snapshot JSON files for all 18 lessons containing every featuredFile', () => {
    for (const lesson of manifest.lessons) {
      const snapPath = path.join(
        process.cwd(),
        'public',
        'data',
        'snapshots',
        `${lesson.id}.json`
      );
      expect(fs.existsSync(snapPath)).toBe(true);
      const raw = JSON.parse(fs.readFileSync(snapPath, 'utf8'));
      expect(raw.id).toBe(lesson.id);
      expect(raw.commit).toBe(lesson.commit);
      for (const file of lesson.featuredFiles) {
        expect(raw.files[file]).toBeDefined();
        expect(raw.files[file].lines).toBeGreaterThan(0);
        expect(raw.files[file].content.length).toBeGreaterThan(0);
      }
    }
  });
});
