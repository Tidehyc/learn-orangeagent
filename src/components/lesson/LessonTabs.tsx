'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  Lightbulb,
  Terminal,
} from 'lucide-react';
import type { LessonContent } from '@/types/lesson';
import { getDict } from '@/lib/i18n';
import { CodeBlock } from '@/components/code/CodeBlock';
import { CodexDrawer } from './CodexDrawer';

const dict = getDict('zh');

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
}

type TabId = 'learn' | 'code' | 'deepDive';

export function LessonTabs({
  lesson,
  commit,
  repoUrl,
  featuredFiles,
  walkthroughHtml,
}: LessonTabsProps) {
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
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                active
                  ? 'bg-[var(--bg-secondary)] text-orange-600 shadow-xs dark:text-orange-400'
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
        <div className="space-y-8">
          {/* Problem & Solution */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                问题场景（The Problem）
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {lesson.problem.summary}
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                {lesson.problem.painPoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                架构方案（The Solution）
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {lesson.solution.summary}
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                {lesson.solution.keyIdeas.map((idea, i) => (
                  <li key={i}>{idea}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* Walkthrough */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Rust 关键实现走读（How It Works）
            </h2>
            <div className="space-y-5">
              {lesson.walkthrough.map((block, idx) => (
                <article
                  key={idx}
                  className="space-y-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5"
                >
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {block.heading}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {block.explanation}
                  </p>

                  {block.code && (
                    <CodeBlock
                      code={block.code}
                      html={walkthroughHtml[idx]}
                      filename={block.filePath ?? `${lesson.id}.rs`}
                      showLineNumbers={false}
                    />
                  )}

                  {block.analogy && (
                    <div className="flex items-start gap-2 rounded-lg border border-blue-500/20 bg-blue-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-blue-700 dark:text-blue-300">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div>
                        <span className="font-semibold">C++ / Go 类比：</span>
                        {block.analogy}
                      </div>
                    </div>
                  )}

                  {block.pitfall && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div>
                        <span className="font-semibold">防踩坑提示：</span>
                        {block.pitfall}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Changes from prev + Try It */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                相对上一课的变化
              </h2>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                {lesson.changesFromPrev.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  动手验证（Try It）
                </h2>
              </div>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                {lesson.tryIt.description}
              </p>
              <pre className="mt-2.5 overflow-x-auto rounded-lg bg-stone-950 p-3 font-mono text-xs text-emerald-400">
                {lesson.tryIt.commands.join('\n')}
              </pre>
            </section>
          </div>

          {/* Codex CLI Drawer */}
          <CodexDrawer data={lesson.codexComparison} />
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
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                    selected
                      ? 'border-orange-500 bg-orange-500/10 font-semibold text-orange-600 dark:text-orange-400'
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
              执行数据流摘要
            </h2>
            <ol className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
              {lesson.deepDive.dataFlow.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500/15 font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <div className="border-b border-[var(--border-color)] px-5 py-3.5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                核心类型与 Trait 契约表
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-muted)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">符号</th>
                    <th className="px-4 py-2.5 font-semibold">类型</th>
                    <th className="px-4 py-2.5 font-semibold">所在文件</th>
                    <th className="px-4 py-2.5 font-semibold">职责说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {lesson.deepDive.contracts.map((row) => (
                    <tr key={row.symbol}>
                      <td className="px-4 py-2.5 font-mono font-medium text-orange-600 dark:text-orange-400">
                        {row.symbol}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                        {row.kind}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                        {row.file}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                        {row.responsibility}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              设计取舍（Design Decisions）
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
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="space-y-2 border-t border-[var(--border-color)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                      <div>
                        <span className="font-semibold text-orange-600 dark:text-orange-400">
                          选型结论：
                        </span>
                        {item.choice}
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          工程依据：
                        </span>
                        {item.rationale}
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          代价与兜底：
                        </span>
                        {item.tradeOff}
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
