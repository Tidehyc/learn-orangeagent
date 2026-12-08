'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  html?: string;
  filename: string;
  githubUrl?: string;
  showLineNumbers?: boolean;
}

export function CodeBlock({
  code,
  html,
  filename,
  githubUrl,
  showLineNumbers = true,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failures in restricted contexts
    }
  };

  const lines = code.split('\n');

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-sm">
      {/* macOS terminal chrome */}
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-muted)] px-3.5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="truncate font-mono text-[13px] text-[var(--text-secondary)]">
            {filename}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-secondary)] hover:text-orange-500"
            >
              <ExternalLink className="h-3 w-3" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-500">已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>复制</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code body */}
      <div className="code-scroll flex overflow-x-auto text-[13px] leading-6 sm:text-[13px]">
        {showLineNumbers && (
          <div
            aria-hidden="true"
            className="select-none border-r border-[var(--border-color)] bg-[var(--bg-muted)]/40 px-3 py-3 text-right font-mono text-[13px] leading-6 text-[var(--text-secondary)]"
          >
            {lines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
        )}
        <div className="min-w-0 flex-1 p-3 font-mono">
          {html ? (
            <div
              className="[&_pre]:!m-0 [&_pre]:!bg-transparent [&_pre]:!p-0 [&_code]:!font-mono"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="m-0 whitespace-pre text-[var(--text-primary)]">
              <code>{code}</code>
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
