export function clampStepIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  if (index < 0) return 0;
  if (index >= total) return total - 1;
  return index;
}

export function nextStepIndex(current: number, total: number): number {
  return clampStepIndex(current + 1, total);
}

export function prevStepIndex(current: number, total: number): number {
  return clampStepIndex(current - 1, total);
}
