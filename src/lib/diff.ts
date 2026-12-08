import { diffLines } from 'diff';

export type DiffLineType = 'context' | 'added' | 'removed' | 'empty';

export interface UnifiedDiffLine {
  type: 'context' | 'added' | 'removed';
  oldLine: number | null;
  newLine: number | null;
  content: string;
}

export interface SplitDiffCell {
  type: DiffLineType;
  lineNumber: number | null;
  content: string;
}

export interface SplitDiffRow {
  left: SplitDiffCell;
  right: SplitDiffCell;
}

export interface ComputedDiff {
  unified: UnifiedDiffLine[];
  split: SplitDiffRow[];
  additions: number;
  deletions: number;
  unchanged: number;
}

function splitChangeLines(value: string): string[] {
  const normalized = value.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

export function computeDiff(oldText: string, newText: string): ComputedDiff {
  const parts = diffLines(oldText, newText);
  const unified: UnifiedDiffLine[] = [];
  const split: SplitDiffRow[] = [];

  let oldLine = 1;
  let newLine = 1;
  let additions = 0;
  let deletions = 0;
  let unchanged = 0;

  let i = 0;
  while (i < parts.length) {
    const part = parts[i];
    const lines = splitChangeLines(part.value);

    if (part.removed && i + 1 < parts.length && parts[i + 1].added) {
      const nextLines = splitChangeLines(parts[i + 1].value);
      for (const line of lines) {
        unified.push({ type: 'removed', oldLine, newLine: null, content: line });
        deletions += 1;
        oldLine += 1;
      }
      for (const line of nextLines) {
        unified.push({ type: 'added', oldLine: null, newLine, content: line });
        additions += 1;
        newLine += 1;
      }

      const maxLen = Math.max(lines.length, nextLines.length);
      let leftNum = oldLine - lines.length;
      let rightNum = newLine - nextLines.length;
      for (let k = 0; k < maxLen; k += 1) {
        const hasLeft = k < lines.length;
        const hasRight = k < nextLines.length;
        split.push({
          left: hasLeft
            ? { type: 'removed', lineNumber: leftNum++, content: lines[k] }
            : { type: 'empty', lineNumber: null, content: '' },
          right: hasRight
            ? { type: 'added', lineNumber: rightNum++, content: nextLines[k] }
            : { type: 'empty', lineNumber: null, content: '' },
        });
      }
      i += 2;
      continue;
    }

    if (part.removed) {
      for (const line of lines) {
        unified.push({ type: 'removed', oldLine, newLine: null, content: line });
        split.push({
          left: { type: 'removed', lineNumber: oldLine, content: line },
          right: { type: 'empty', lineNumber: null, content: '' },
        });
        deletions += 1;
        oldLine += 1;
      }
    } else if (part.added) {
      for (const line of lines) {
        unified.push({ type: 'added', oldLine: null, newLine, content: line });
        split.push({
          left: { type: 'empty', lineNumber: null, content: '' },
          right: { type: 'added', lineNumber: newLine, content: line },
        });
        additions += 1;
        newLine += 1;
      }
    } else {
      for (const line of lines) {
        unified.push({ type: 'context', oldLine, newLine, content: line });
        split.push({
          left: { type: 'context', lineNumber: oldLine, content: line },
          right: { type: 'context', lineNumber: newLine, content: line },
        });
        unchanged += 1;
        oldLine += 1;
        newLine += 1;
      }
    }

    i += 1;
  }

  return { unified, split, additions, deletions, unchanged };
}
