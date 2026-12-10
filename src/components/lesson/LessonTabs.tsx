'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  Terminal,
} from 'lucide-react';
import type { LessonContent } from '@/types/lesson';
import { getDict, type Locale } from '@/lib/i18n';
import { CodeBlock } from '@/components/code/CodeBlock';
import { InlineMarkdown } from '@/components/ui/InlineMarkdown';
import { CodexDrawer } from './CodexDrawer';

export interface HighlightedFile {
  path: string;
  content: string;
  lines: number;
  html: string;
}

interface LessonTabsProps {
  lesson: LessonContent;
  commit: string;
  repoUrl: string;
  featuredFiles: HighlightedFile[];
  walkthroughHtml: Record<number, string>;
  coreSkeletonHtml?: string;
  codexSnippetHtml?: string;
  locale?: Locale;
}

type TabId = 'learn' | 'code' | 'deepDive';

export function LessonTabs({
  lesson,
  commit,
  repoUrl,
  featuredFiles,
  walkthroughHtml,
  coreSkeletonHtml,
  codexSnippetHtml,
  locale = 'zh',
}: LessonTabsProps) {
  const dict = getDict(locale);
  const [activeTab, setActiveTab] = useState<TabId>('learn');
  const [selectedFileIdx, setSelectedFileIdx] = useState(0);
  const [openDecisionIdx, setOpenDecisionIdx] = useState<number | null>(0);

  const activeFile = featuredFiles[selectedFileIdx] ?? featuredFiles[0];

  return (
    <div className="space-y-6">
      {/* Tab switcher */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 p-1">
        {(
          [
            { id: 'learn', label: dict.lesson.tabs.learn, icon: BookOpen },
            { id: 'code', label: dict.lesson.tabs.code, icon: Code2 },
            { id: 'deepDive', label: dict.lesson.tabs.deepDive, icon: Compass },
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

      {/* Tab 1: Learn */}
      {activeTab === 'learn' && (
        <div className="space-y-10">
          {/* Core minimal skeleton (learn.shareai.run style) */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {dict.lesson.coreSkeletonTitle}
            </h2>
            <CodeBlock
              code={lesson.coreSkeleton}
              html={coreSkeletonHtml}
              filename={`${lesson.id}_pattern.rs`}
              showLineNumbers={false}
            />
          </section>

          {/* Problem & Solution */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-7">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {dict.lesson.problemTitle}
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
                <InlineMarkdown text={lesson.problem.summary} />
              </p>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-7 text-[var(--text-secondary)]">
                {lesson.problem.painPoints.map((pt, i) => (
                  <li key={i}>
                    <InlineMarkdown text={pt} />
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-7">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {dict.lesson.solutionTitle}
              </h2>
              <p className="mt-3 text-base leading-7 text-[var(--text-secondary)]">
                <InlineMarkdown text={lesson.solution.summary} />
              </p>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-7 text-[var(--text-secondary)]">
                {lesson.solution.keyIdeas.map((idea, i) => (
                  <li key={i}>
                    <InlineMarkdown text={idea} />
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Walkthrough */}
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              {dict.lesson.walkthroughTitle}
            </h2>
            <div className="space-y-6">
              {lesson.walkthrough.map((block, idx) => (
                <article
                  key={idx}
                  className="space-y-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-7"
                >
                  <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                    <InlineMarkdown text={block.heading} />
                  </h3>
                  <p className="text-base leading-7 text-[var(--text-secondary)]">
                    <InlineMarkdown text={block.explanation} />
                  </p>

                  {block.code && (
                    <CodeBlock
                      code={block.code}
                      html={walkthroughHtml[idx]}
                      filename={block.filePath ?? `${lesson.id}.rs`}
                      showLineNumbers={false}
                    />
                  )}

                  {block.pitfall && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-sm leading-relaxed text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <span className="font-semibold">{dict.lesson.pitfallLabel}</span>
                        <InlineMarkdown text={block.pitfall} />
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Changes from prev + Try It */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {dict.lesson.changesFromPrevTitle}
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {lesson.changesFromPrev.map((c, i) => (
                  <li key={i}>
                    <InlineMarkdown text={c} />
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-orange-500" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {dict.lesson.tryItTitle}
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                <InlineMarkdown text={lesson.tryIt.description} />
              </p>
              <pre className="mt-3 code-scroll overflow-x-auto rounded-xl bg-stone-950 p-4 font-mono text-[13px] leading-6 text-emerald-400">
                {lesson.tryIt.commands.join('\n')}
              </pre>
            </section>
          </div>

          {/* Codex CLI Drawer */}
          <CodexDrawer
            data={lesson.codexComparison}
            codexSnippetHtml={codexSnippetHtml}
            locale={locale}
          />
        </div>
      )}

      {/* Tab 2: Code */}
      {activeTab === 'code' && activeFile && (
        <div className="space-y-4">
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
                      ? 'border-orange-500 bg-orange-500/10 font-semibold text-orange-700 dark:text-orange-400'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {shortName}{' '}
                  <span className="opacity-60">({file.lines}L)</span>
                </button>
              );
            })}
          </div>

          <CodeBlock
            code={activeFile.content}
            html={activeFile.html}
            filename={activeFile.path}
            githubUrl={`${repoUrl}/blob/${commit}/${activeFile.path}`}
          />
        </div>
      )}

      {/* Tab 3: Deep Dive */}
      {activeTab === 'deepDive' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {dict.lesson.dataFlowTitle}
            </h2>
            <ol className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              {lesson.deepDive.dataFlow.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500/15 font-mono text-[13px] font-semibold text-orange-700 dark:text-orange-400">
                    {i + 1}
                  </span>
                  <span>
                    <InlineMarkdown text={step} />
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <div className="border-b border-[var(--border-color)] px-5 py-3.5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {dict.lesson.contractsTitle}
              </h2>
            </div>
            <div className="code-scroll overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead className="bg-[var(--bg-muted)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">{dict.lesson.contractsCols.symbol}</th>
                    <th className="px-4 py-2.5 font-semibold">{dict.lesson.contractsCols.kind}</th>
                    <th className="px-4 py-2.5 font-semibold">{dict.lesson.contractsCols.file}</th>
                    <th className="px-4 py-2.5 font-semibold">{dict.lesson.contractsCols.responsibility}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {lesson.deepDive.contracts.map((row) => (
                    <tr key={row.symbol}>
                      <td className="px-4 py-2.5 font-mono font-medium text-orange-700 dark:text-orange-400">
                        {row.symbol}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                        {row.kind}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                        {row.file}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        <InlineMarkdown text={row.responsibility} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {dict.lesson.decisionsTitle}
            </h2>
            {lesson.deepDive.decisions.map((item, idx) => {
              const isOpen = openDecisionIdx === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDecisionIdx(isOpen ? null : idx)
                    }
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-muted)]/40"
                  >
                    <span>
                      <InlineMarkdown text={item.question} />
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="space-y-2 border-t border-[var(--border-color)] px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      <div>
                        <span className="font-semibold text-orange-700 dark:text-orange-400">
                          {dict.lesson.decisionChoice}
                        </span>
                        <InlineMarkdown text={item.choice} />
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {dict.lesson.decisionRationale}
                        </span>
                        <InlineMarkdown text={item.rationale} />
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {dict.lesson.decisionTradeOff}
                        </span>
                        <InlineMarkdown text={item.tradeOff} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
}
