'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, GitCompare } from 'lucide-react';
import type { CodexComparison } from '@/types/lesson';
import { getDict } from '@/lib/i18n';

const dict = getDict('zh');

export function CodexDrawer({ data }: { data: CodexComparison }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--bg-muted)]/50"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900">
            <GitCompare className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              {dict.lesson.codexTitle}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {dict.lesson.codexSubtitle} · Pinned{' '}
              <code className="font-mono">{data.pinnedCommit.slice(0, 7)}</code>
            </div>
          </div>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-[var(--border-color)] p-4 text-sm">
          {/* Verified links & symbols */}
          <div className="flex flex-wrap items-center gap-2">
            {data.githubLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-muted)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-orange-500/50 hover:text-orange-500"
              >
                <span>{link.label}</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {data.keySymbols.map((sym) => (
              <code
                key={sym}
                className="rounded bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]"
              >
                {sym}
              </code>
            ))}
          </div>

          {/* Contrast table */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-muted)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">对比维度</th>
                  <th className="px-3 py-2 font-semibold text-orange-600 dark:text-orange-400">
                    OrangeAgent（教学精炼版）
                  </th>
                  <th className="px-3 py-2 font-semibold">
                    Codex CLI (`codex-rs`)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {data.architectureContrast.map((row) => (
                  <tr key={row.dimension}>
                    <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                      {row.dimension}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                      {row.orangeAgent}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                      {row.codexCli}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Trade-offs */}
          <div>
            <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              设计取舍总结
            </h4>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {data.tradeOffs.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
