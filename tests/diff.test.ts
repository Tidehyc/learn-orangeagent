import { describe, expect, it } from 'vitest';
import { computeDiff } from '@/lib/diff';

describe('computeDiff', () => {
  it('computes unified and split diffs with accurate line numbers and counts', () => {
    const oldText = ['fn main() {', '    let a = 1;', '    println!("{a}");', '}'].join('\n');
    const newText = ['fn main() {', '    let a = 2;', '    let b = 3;', '    println!("{a}");', '}'].join('\n');

    const result = computeDiff(oldText, newText);
    expect(result.additions).toBe(2);
    expect(result.deletions).toBe(1);
    expect(result.unchanged).toBe(3);

    expect(result.unified.map((l) => l.type)).toEqual([
      'context',
      'removed',
      'added',
      'added',
      'context',
      'context',
    ]);

    expect(result.split).toHaveLength(5);
    expect(result.split[1].left.type).toBe('removed');
    expect(result.split[1].right.type).toBe('added');
    expect(result.split[2].left.type).toBe('empty');
    expect(result.split[2].right.type).toBe('added');
  });

  it('handles identical inputs with zero additions and deletions', () => {
    const text = 'pub struct AgentLoop;\n';
    const result = computeDiff(text, text);
    expect(result.additions).toBe(0);
    expect(result.deletions).toBe(0);
    expect(result.unchanged).toBe(1);
  });
});
