import Link from 'next/link';
import { ArrowRight, GitCompare, Layers, Sparkles } from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import { getDict, type Locale } from '@/lib/i18n';
import { getLayerMeta } from '@/lib/layers';

export function EvolutionOverviewView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const prefix = `/${locale}`;
  const dict = getDict(locale);
  const tracks = isEn ? EVOLUTIONS_EN : EVOLUTIONS_ZH;

  const s14 = manifest.lessons.find((l) => l.id === 's14');
  const s18 = manifest.lessons.find((l) => l.id === 's18');
  const foundationLoc = s14?.rustLoc ?? 41589;
  const evolutionLoc = s18?.rustLoc ?? 65223;

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-8">
      {/* Header */}
      <header className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-[13px] font-medium text-orange-700 dark:text-orange-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{dict.evolution.overviewBadge}</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {dict.evolution.overviewTitle}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--text-secondary)]">
          {dict.evolution.overviewSubtitle}
        </p>

        {/* 0->1 vs 1->N contrast */}
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 p-5">
            <div className="font-mono text-[13px] font-semibold text-[var(--text-secondary)]">
              {isEn
                ? '0 → 1 FOUNDATION · s01–s13'
                : '0 → 1 基础主干 · s01–s13'}
            </div>
            <div className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
              {foundationLoc.toLocaleString()} LOC Rust ·{' '}
              {isEn ? '10 Core Tools' : '10 核心工具'}
            </div>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              {isEn
                ? 'Streaming loop, 6+2 toolset, JSONL + SQLite FTS5, 4-breakpoint CachePlan, Landlock/Seatbelt sandbox, Shadow-Git, and Daemon/ACP.'
                : 'ReAct 循环、6+2 工具集、JSONL+SQLite、四断点缓存、内核沙箱、Shadow-Git 时光机与 Daemon/ACP。'}
            </p>
          </div>

          <div className="rounded-2xl border border-orange-500/35 bg-orange-500/5 p-5">
            <div className="font-mono text-[13px] font-semibold text-orange-700 dark:text-orange-400">
              {isEn
                ? '1 → N HARNESS EVOLUTION · e01–e06'
                : '1 → N 生产演进 · e01–e06'}
            </div>
            <div className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
              {evolutionLoc.toLocaleString()} LOC Rust ·{' '}
              {isEn ? '13.88 MB · 6.94 ms P50' : '13.88 MB · 冷启动 6.94 ms'}
            </div>
            <p className="mt-1.5 text-sm leading-6 text-[var(--text-secondary)]">
              {isEn
                ? 'Streaming dispatch & failover, spill/Hook invariants, Span-frozen compaction v5 (0% 3-round decay), dual-track memory, Fork subagents, and Elastic 6+2+2 ops.'
                : '流式并发与降级、防死循环与 Hook 不变量、Span 冻结压缩（3 轮 0 衰减）、双轨记忆同步、Fork 子智能体与弹性调度。'}
            </p>
          </div>
        </div>
      </header>

      {/* 6 Harness Subsystem Cards */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {dict.evolution.foundationVsEvolutionTitle}
          </h2>
          <Link
            href={`${prefix}/compare/?from=s14&to=s18`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
          >
            <GitCompare className="h-4 w-4" />
            <span>
              {isEn
                ? 'Compare Full Diff (s14 → s18)'
                : '查看全量演进 Diff (s14 → s18)'}
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tracks.map((track) => {
            const layer = getLayerMeta(track.layer, locale);
            return (
              <Link
                key={track.id}
                href={`${prefix}/evolution/${track.id}/`}
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 transition-colors hover:border-orange-500/60"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
                      {track.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[13px] font-medium ${layer.badgeClasses}`}
                    >
                      <Layers className="h-3 w-3" />
                      {layer.shortTitle}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[var(--text-primary)] group-hover:text-orange-600 dark:group-hover:text-orange-400">
                    {track.title}
                  </h3>

                  <p className="text-sm leading-6 text-[var(--text-secondary)]">
                    {track.tagline}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-[var(--border-color)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-emerald-500/10 px-2.5 py-1 font-mono text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {track.headlineMetric}
                    </span>
                    <span className="font-mono text-[12px] text-[var(--text-secondary)]">
                      {dict.evolution.buildsOnLabel}{' '}
                      {track.relatedLessons.join(', ')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[13px] text-[var(--text-secondary)]">
                    <span>{dict.evolution.enterTrack}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-orange-500 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
