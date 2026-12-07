import type { LessonContent } from '@/types/lesson';
import { LESSON_S01 } from './s01';

export const LESSONS_ZH: LessonContent[] = [LESSON_S01];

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
