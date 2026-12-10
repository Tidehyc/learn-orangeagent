'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, GitCompare } from 'lucide-react';
import type { CodexComparison } from '@/types/lesson';
import { getDict, type Locale } from '@/lib/i18n';
import { CodeBlock } from '@/components/code/CodeBlock';
import { InlineMarkdown } from '@/components/ui/InlineMarkdown';

interface CodexDrawerProps {
  data: CodexComparison;
  codexSnippetHtml?: string;
  locale?: Locale;
}

export function CodexDrawer({ data, codexSnippetHtml, locale = 'zh' }: CodexDrawerProps) {
  const dict = getDict(locale);
  const [open, setOpen] = useState(true);

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-[var(--bg-muted)]/50"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900">
            <GitCompare className="h-4 w-4" />
          </span>
          <div>
            <div className="text-base font-semibold text-[var(--text-primary)]">
              {dict.lesson.codexTitle}
            </div>
            <div className="text-[13px] sm:text-sm text-[var(--text-secondary)]">
              {dict.lesson.codexSubtitle} · Pinned{' '}
              <code className="font-mono">{data.pinnedCommit.slice(0, 7)}</code>
            </div>
          </div>
        </div>
        {open ? (
          <ChevronDown className="h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
        ) : (
          <ChevronRight className="h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
        )}
      </button>

      {open && (
        <div className="space-y-6 border-t border-[var(--border-color)] p-6 text-sm sm:text-base">
          {/* Verified links & symbols */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {data.githubLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1.5 font-mono text-[13px] text-[var(--text-primary)] hover:border-orange-500/50 hover:text-orange-500"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                </a>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {data.keySymbols.map((sym) => (
                <code
                  key={sym}
                  className="rounded-md bg-[var(--bg-muted)] px-2.5 py-0.5 font-mono text-[13px] text-[var(--text-secondary)]"
                >
                  {sym}
                </code>
              ))}
            </div>
          </div>

          {/* Deep explanation of how Codex works */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {dict.lesson.codexWorksTitle}
            </h4>
            <div className="space-y-2.5 text-sm leading-7 text-[var(--text-secondary)] sm:text-base">
              {data.howCodexWorks.map((para, idx) => (
                <p key={idx}>
                  <InlineMarkdown text={para} />
                </p>
              ))}
            </div>
          </div>

          {/* Real codex-rs code excerpt */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {dict.lesson.codexSnippetTitle}
            </h4>
            <CodeBlock
              code={data.codexSnippet.code}
              html={codexSnippetHtml}
              filename={data.codexSnippet.filename}
              showLineNumbers={false}
            />
          </div>

          {/* Contrast table */}
          <div className="code-scroll overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full min-w-[560px] text-left text-[13px] sm:text-sm">
              <thead className="bg-[var(--bg-muted)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">{dict.lesson.contrastCols.dimension}</th>
                  <th className="px-4 py-3 font-semibold text-orange-700 dark:text-orange-400">
                    {dict.lesson.contrastCols.orangeAgent}
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    {dict.lesson.contrastCols.codexCli}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {data.architectureContrast.map((row) => (
                  <tr key={row.dimension}>
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                      <InlineMarkdown text={row.dimension} />
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-[var(--text-secondary)]">
                      <InlineMarkdown text={row.orangeAgent} />
                    </td>
                    <td className="px-4 py-3 leading-relaxed text-[var(--text-secondary)]">
                      <InlineMarkdown text={row.codexCli} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Trade-offs */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {dict.lesson.codexTradeOffsTitle}
            </h4>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-[var(--text-secondary)]">
              {data.tradeOffs.map((item, idx) => (
                <li key={idx}>
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
