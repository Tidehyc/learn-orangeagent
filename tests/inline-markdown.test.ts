import { describe, expect, it } from 'vitest';
import { parseInlineMarkdown } from '@/lib/inline-markdown';

describe('parseInlineMarkdown', () => {
  it('returns plain text as a single text token', () => {
    expect(parseInlineMarkdown('Plain text without formatting')).toEqual([
      { type: 'text', value: 'Plain text without formatting' },
    ]);
  });

  it('parses inline code and bold in mixed Chinese/English prose', () => {
    const input =
      'OpenAI Codex（`codex-rs`）采用的是**后台提炼 + 主动注入**的记忆管线';
    expect(parseInlineMarkdown(input)).toEqual([
      { type: 'text', value: 'OpenAI Codex（' },
      { type: 'code', value: 'codex-rs' },
      { type: 'text', value: '）采用的是' },
      {
        type: 'bold',
        children: [{ type: 'text', value: '后台提炼 + 主动注入' }],
      },
      { type: 'text', value: '的记忆管线' },
    ]);
  });

  it('parses inline code nested inside bold spans', () => {
    const input = '集中在**路由粘性**与**缓存键（`prompt_cache_key`）**控制上。';
    expect(parseInlineMarkdown(input)).toEqual([
      { type: 'text', value: '集中在' },
      { type: 'bold', children: [{ type: 'text', value: '路由粘性' }] },
      { type: 'text', value: '与' },
      {
        type: 'bold',
        children: [
          { type: 'text', value: '缓存键（' },
          { type: 'code', value: 'prompt_cache_key' },
          { type: 'text', value: '）' },
        ],
      },
      { type: 'text', value: '控制上。' },
    ]);
  });

  it('keeps asterisks literal inside inline code spans', () => {
    expect(parseInlineMarkdown('Use `a ** b` or `*mut T`')).toEqual([
      { type: 'text', value: 'Use ' },
      { type: 'code', value: 'a ** b' },
      { type: 'text', value: ' or ' },
      { type: 'code', value: '*mut T' },
    ]);
  });

  it('treats unclosed or empty markers as literal text', () => {
    expect(parseInlineMarkdown('unclosed `code and **bold')).toEqual([
      { type: 'text', value: 'unclosed `code and **bold' },
    ]);
    expect(parseInlineMarkdown('empty `` and ****')).toEqual([
      { type: 'text', value: 'empty `` and ****' },
    ]);
  });
});
