import type { LessonContent } from '@/types/lesson';
import { LESSON_S01 } from './s01';
import { LESSON_S02 } from './s02';
import { LESSON_S03 } from './s03';
import { LESSON_S04 } from './s04';
import { LESSON_S05 } from './s05';
import { LESSON_S06 } from './s06';
import { LESSON_S07 } from './s07';
import { LESSON_S08 } from './s08';
import { LESSON_S09 } from './s09';
import { LESSON_S10 } from './s10';
import { LESSON_S11 } from './s11';
import { LESSON_S12 } from './s12';
import { LESSON_S13 } from './s13';

export const LESSONS_ZH: LessonContent[] = [
  LESSON_S01,
  LESSON_S02,
  LESSON_S03,
  LESSON_S04,
  LESSON_S05,
  LESSON_S06,
  LESSON_S07,
  LESSON_S08,
  LESSON_S09,
  LESSON_S10,
  LESSON_S11,
  LESSON_S12,
  LESSON_S13,
];

export function getLessonBySlug(slug: string): LessonContent | undefined {
  return LESSONS_ZH.find((l) => l.id === slug);
}

export function getAdjacentLessons(slug: string): {
  prev?: LessonContent;
  next?: LessonContent;
} {
  const idx = LESSONS_ZH.findIndex((l) => l.id === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? LESSONS_ZH[idx - 1] : undefined,
    next: idx < LESSONS_ZH.length - 1 ? LESSONS_ZH[idx + 1] : undefined,
  };
}
