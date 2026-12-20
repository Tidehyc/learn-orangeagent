'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  GitCompare,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import type { EvolutionTrack } from '@/types/evolution';
import type { HighlightedFile } from '@/components/lesson/LessonTabs';
import { getDict, type Locale } from '@/lib/i18n';
import { CodeBlock } from '@/components/code/CodeBlock';
import { InlineMarkdown } from '@/components/ui/InlineMarkdown';

interface EvolutionTabsProps {
  track: EvolutionTrack;
  commit: string;
  repoUrl: string;
  featuredFiles: HighlightedFile[];
  upgradeCodeHtml: Record<number, string>;
  locale?: Locale;
}

type TabId = 'upgrades' | 'source' | 'verification';

export function EvolutionTabs({
  track,
  commit,
  repoUrl,
  featuredFiles,
  upgradeCodeHtml,
  locale = 'zh',
}: EvolutionTabsProps) {
  const dict = getDict(locale);
  const [activeTab, setActiveTab] = useState<TabId>('upgrades');
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [openDecisionIdx, setOpenDecisionIdx] = useState<number | null>(0);

  const activeFile = featuredFiles[selectedFileIdx] ?? featuredFiles[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 p-1">
        {(
          [
            { id: 'upgrades', label: dict.evolution.tabs.upgrades, icon: Layers },
            { id: 'source', label: dict.evolution.tabs.source, icon: Code2 },
            {
              id: 'verification',
              label: dict.evolution.tabs.verification,
              icon: BarChart3,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors sm:text-sm ${
                active
                  ? 'bg-[var(--bg-secondary)] text-orange-700 shadow-xs dark:text-orange-400'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Upgrades */}
      {activeTab === 'upgrades' && (
        <div className="space-y-6">
          {track.upgrades.map((up, idx) => (
            <article
              key={idx}
              className="space-y-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-7"
            >
              <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                <InlineMarkdown text={up.heading} />
              </h3>

              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {dict.evolution.triggerLabel}
                </span>
                <InlineMarkdown text={up.trigger} />
              </div>

              <p className="text-base leading-7 text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {dict.evolution.mechanismLabel}
                </span>
                <InlineMarkdown text={up.mechanism} />
              </p>

              {up.code && (
                <CodeBlock
                  code={up.code}
                  html={upgradeCodeHtml[idx]}
                  filename={up.filePath ?? `${track.id}.rs`}
                  showLineNumbers={false}
                />
              )}

              {up.pitfall && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-sm leading-relaxed text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <span className="font-semibold">
                      {dict.evolution.pitfallLabel}
                    </span>
                    <InlineMarkdown text={up.pitfall} />
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Tab 2: Source */}
      {activeTab === 'source' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {featuredFiles.map((file, idx) => {
                const selected = idx === selectedFileIdx;
                const shortName = file.path.replace(/^crates\//, '');
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFileIdx(idx)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-[13px] transition-colors ${
                      selected
                        ? 'border-orange-500/50 bg-orange-500/10 font-semibold text-orange-700 dark:text-orange-400'
                        : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {shortName}
                    <span className="ml-1.5 opacity-60">({file.lines}L)</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {track.compareLinks.map((link) => (
                <Link
                  key={`${link.from}-${link.to}-${link.file}`}
                  href={`/${locale}/compare/?from=${link.from}&to=${link.to}&file=${encodeURIComponent(link.file)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-[13px] font-medium text-orange-700 hover:bg-orange-500/20 dark:text-orange-400"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  <span>{link.label}</span>
                </Link>
              ))}
              {activeFile && (
                <a
                  href={`${repoUrl}/blob/${commit}/${activeFile.path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {activeFile && (
            <CodeBlock
              code={activeFile.content}
              html={activeFile.html}
              filename={activeFile.path}
              showLineNumbers
            />
          )}
        </div>
      )}

      {/* Tab 3: Verification */}
      {activeTab === 'verification' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {dict.evolution.metricsTitle}
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {track.metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5"
                >
                  <div className="space-y-2">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {m.label}
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1 text-[13px]">
                      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 p-3">
                        <div className="text-[12px] text-[var(--text-secondary)]">
                          Before
                        </div>
                        <div className="mt-1 font-mono font-medium text-[var(--text-primary)]">
                          {m.before}
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                        <div className="text-[12px] text-emerald-700 dark:text-emerald-400">
                          After
                        </div>
                        <div className="mt-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                          {m.after}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3 text-[13px]">
                    <span className="font-medium text-orange-700 dark:text-orange-400">
                      {m.delta}
                    </span>
                    <span className="font-mono text-[12px] text-[var(--text-secondary)]">
                      {m.source}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {dict.evolution.invariantsTitle}
            </h2>
            <div className="space-y-3">
              {track.invariants.map((inv, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5"
                >
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                  <div className="space-y-1 text-sm">
                    <div className="font-semibold text-[var(--text-primary)]">
                      <InlineMarkdown text={inv.rule} />
                    </div>
                    <p className="leading-6 text-[var(--text-secondary)]">
                      <InlineMarkdown text={inv.enforcement} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {dict.evolution.decisionsTitle}
            </h2>
            <div className="space-y-3">
              {track.decisions.map((d, idx) => {
                const open = openDecisionIdx === idx;
                return (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenDecisionIdx(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/50"
                    >
                      <span>{d.question}</span>
                      {open ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-orange-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                      )}
                    </button>
                    {open && (
                      <div className="space-y-2.5 border-t border-[var(--border-color)] px-5 py-4 text-sm leading-6 text-[var(--text-secondary)]">
                        <p>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {dict.lesson.decisionChoice}
                          </span>
                          <InlineMarkdown text={d.choice} />
                        </p>
                        <p>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {dict.lesson.decisionRationale}
                          </span>
                          <InlineMarkdown text={d.rationale} />
                        </p>
                        <p>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {dict.lesson.decisionTradeOff}
                          </span>
                          <InlineMarkdown text={d.tradeOff} />
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
