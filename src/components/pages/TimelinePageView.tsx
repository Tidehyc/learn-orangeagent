import Link from 'next/link';
import { ArrowRight, GitCommit, GitCompare, Sparkles } from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import { getLearningStages, getLayerMeta, type LayerId } from '@/lib/layers';
import type { Locale } from '@/lib/i18n';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import type { EvolutionId } from '@/types/evolution';

const MILESTONE_TO_EVOLUTIONS: Record<string, EvolutionId[]> = {
  s15: ['e01', 'e02', 'e03', 'e04'],
  s16: ['e01', 'e02', 'e03', 'e04', 'e05', 'e06'],
  s17: ['e02', 'e05', 'e06'],
  s18: ['e03', 'e04'],
};

export function TimelinePageView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const prefix = `/${locale}`;
  const stages = getLearningStages(locale);

  const milestoneToLesson = new Map<string, { id: string; title: string }>();
  for (const stage of stages) {
    for (const item of stage.items) {
      milestoneToLesson.set(item.milestoneId, { id: item.id, title: item.title });
    }
  }

  const maxLoc = Math.max(...manifest.lessons.map((l) => l.rustLoc), 1);
  const evolutions = isEn ? EVOLUTIONS_EN : EVOLUTIONS_ZH;
  const evolutionMap = new Map(evolutions.map((e) => [e.id, e]));
  const latestLoc = manifest.lessons[manifest.lessons.length - 1]?.rustLoc ?? 65223;
  const latestDate = manifest.lessons[manifest.lessons.length - 1]?.commitDate ?? '2026-12-20';
  const totalCount = manifest.lessons.length;

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {isEn
            ? `Git Evolution Timeline (${totalCount} Real Milestones up to ${latestDate})`
            : `Git 演进时间线（截至 ${latestDate} 的 ${totalCount} 个真实里程碑）`}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isEn
            ? `Trace OrangeAgent’s growth in real commit order—from day-1 streaming foundations (1,934 LOC) to full Harness hardening & Span-frozen compaction (${latestLoc.toLocaleString()} LOC).`
            : `从首日流式协议地基（1,934 LOC）到全链路 Harness 加固与 Span 冻结压缩（${latestLoc.toLocaleString()} LOC），按真实 Git 提交顺序回溯 OrangeAgent 的生长轨迹。`}
        </p>
      </header>

      <div className="relative space-y-6 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-[var(--border-color)] sm:before:left-6">
        {manifest.lessons.map((m, idx) => {
          const layer = getLayerMeta(m.layer as LayerId, locale);
          const lesson = milestoneToLesson.get(m.id);
          const prevId = idx > 0 ? manifest.lessons[idx - 1].id : m.id;
          const pct = Math.max(6, Math.round((m.rustLoc / maxLoc) * 100));

          return (
            <div key={m.id} className="relative pl-11 sm:pl-14">
              <span
                className={`absolute top-5 left-2.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--bg-primary)] sm:left-4.5 ${layer.dotClasses}`}
              />

              <article className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
                      {m.id}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[13px] font-medium ${layer.badgeClasses}`}
                    >
                      {layer.shortTitle}
                    </span>
                    {m.phase === 'evolution' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/10 px-2 py-0.5 text-[12px] font-semibold text-orange-700 dark:text-orange-400">
                        <Sparkles className="h-3 w-3" />
                        {isEn ? 'Evolution' : '生产演进'}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono text-[13px] text-[var(--text-secondary)]">
                      <GitCommit className="h-3.5 w-3.5" />
                      {m.commitShort} · {m.commitDate}
                    </span>
                  </div>

                  <span className="font-mono text-[13px] font-semibold text-[var(--text-primary)]">
                    {m.rustLoc.toLocaleString()} Rust LOC
                  </span>
                </div>

                <h2 className="mt-2.5 text-lg font-semibold text-[var(--text-primary)]">
                  {m.title}
                </h2>
                <p className="mt-1 font-mono text-[13px] text-[var(--text-secondary)]">
                  {m.commitSubject}
                </p>

                {/* LOC bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                  <div
                    className={`h-full rounded-full ${layer.dotClasses}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {m.crates.map((c) => (
                      <span
                        key={c}
                        className="rounded border border-[var(--border-color)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[13px] text-[var(--text-secondary)]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {idx > 0 && (
                      <Link
                        href={`${prefix}/compare/?from=${prevId}&to=${m.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] hover:border-orange-500/40"
                      >
                        <GitCompare className="h-3.5 w-3.5" />
                        <span>Diff ({prevId}→{m.id})</span>
                      </Link>
                    )}
                    {lesson ? (
                      <Link
                        href={`${prefix}/lessons/${lesson.id}/`}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-500/10 px-3 py-1.5 text-[13px] font-semibold text-orange-700 hover:bg-orange-500/20 dark:text-orange-400"
                      >
                        <span>
                          {isEn
                            ? `Lesson ${lesson.id}: ${lesson.title}`
                            : `对应课程 ${lesson.id}: ${lesson.title}`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : MILESTONE_TO_EVOLUTIONS[m.id] ? (
                      <div className="flex flex-wrap gap-1.5">
                        {MILESTONE_TO_EVOLUTIONS[m.id].map((evoId) => {
                          const evo = evolutionMap.get(evoId);
                          return (
                            <Link
                              key={evoId}
                              href={`${prefix}/evolution/${evoId}/`}
                              className="inline-flex items-center gap-1 rounded-lg bg-orange-500/10 px-2.5 py-1.5 text-[12px] font-semibold text-orange-700 hover:bg-orange-500/20 dark:text-orange-400"
                            >
                              <span className="font-mono">{evoId}</span>
                              {evo && <span className="hidden sm:inline">· {evo.title}</span>}
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)]">
                        {isEn
                          ? 'Merged into Lesson s13 (Concurrency & Daemon)'
                          : '并发调度内容并入对应课程 s13'}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </main>
  );
}
