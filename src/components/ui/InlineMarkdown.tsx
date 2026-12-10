import { Fragment, type ReactNode } from 'react';
import { parseInlineMarkdown, type InlineToken } from '@/lib/inline-markdown';

function renderTokens(tokens: InlineToken[], keyPrefix = ''): ReactNode {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}${idx}`;
    switch (token.type) {
      case 'text':
        return <Fragment key={key}>{token.value}</Fragment>;
      case 'code':
        return (
          <code
            key={key}
            className="mx-0.5 rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--text-primary)]"
          >
            {token.value}
          </code>
        );
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-[var(--text-primary)]">
            {renderTokens(token.children, `${key}-`)}
          </strong>
        );
    }
  });
}

export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderTokens(parseInlineMarkdown(text))}</>;
}
