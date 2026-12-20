import type { EvolutionTrack } from '@/types/evolution';
import { EVOLUTION_E01 } from './e01';
import { EVOLUTION_E02 } from './e02';
import { EVOLUTION_E03 } from './e03';
import { EVOLUTION_E04 } from './e04';
import { EVOLUTION_E05 } from './e05';
import { EVOLUTION_E06 } from './e06';

export const EVOLUTIONS_ZH: EvolutionTrack[] = [
  EVOLUTION_E01,
  EVOLUTION_E02,
  EVOLUTION_E03,
  EVOLUTION_E04,
  EVOLUTION_E05,
  EVOLUTION_E06,
];

export function getEvolutionBySlug(slug: string): EvolutionTrack | undefined {
  return EVOLUTIONS_ZH.find((e) => e.id === slug);
}

export function getAdjacentEvolutions(slug: string): {
  prev?: EvolutionTrack;
  next?: EvolutionTrack;
} {
  const idx = EVOLUTIONS_ZH.findIndex((e) => e.id === slug);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? EVOLUTIONS_ZH[idx - 1] : undefined,
    next: idx < EVOLUTIONS_ZH.length - 1 ? EVOLUTIONS_ZH[idx + 1] : undefined,
  };
}

export function getEvolutionsForLesson(lessonId: string): EvolutionTrack[] {
  return EVOLUTIONS_ZH.filter((e) => e.relatedLessons.includes(lessonId));
}
