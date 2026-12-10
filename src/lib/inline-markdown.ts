export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; children: InlineToken[] };

function findClosingBold(input: string, start: number): number {
  let j = start;
  while (j < input.length) {
    if (input[j] === '`') {
      const closeCode = input.indexOf('`', j + 1);
      if (closeCode > j + 1) {
        j = closeCode + 1;
        continue;
      }
    }
    if (input.startsWith('**', j)) {
      return j > start ? j : -1;
    }
    j += 1;
  }
  return -1;
}

export function parseInlineMarkdown(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let textBuf = '';
  let i = 0;

  const flushText = () => {
    if (textBuf) {
      tokens.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '`') {
      const close = input.indexOf('`', i + 1);
      if (close > i + 1) {
        flushText();
        tokens.push({ type: 'code', value: input.slice(i + 1, close) });
        i = close + 1;
        continue;
      }
      textBuf += input[i];
      i += 1;
      continue;
    }

    if (input.startsWith('**', i)) {
      const closeBold = findClosingBold(input, i + 2);
      if (closeBold !== -1) {
        flushText();
        tokens.push({
          type: 'bold',
          children: parseInlineMarkdown(input.slice(i + 2, closeBold)),
        });
        i = closeBold + 2;
        continue;
      }
      textBuf += '**';
      i += 2;
      continue;
    }

    textBuf += input[i];
    i += 1;
  }

  flushText();
  return tokens;
}
