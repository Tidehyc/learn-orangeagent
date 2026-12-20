import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  GitCommit,
  GitCompare,
  History,
  Layers,
} from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import {
  getAdjacentEvolutions as getAdjacentZh,
  getEvolutionBySlug as getEvolutionZh,
} from '@/content/zh/evolutions';
import {
  getAdjacentEvolutions as getAdjacentEn,
  getEvolutionBySlug as getEvolutionEn,
} from '@/content/en/evolutions';
import { getDict, type Locale } from '@/lib/i18n';
import { getLayerMeta } from '@/lib/layers';
import { highlightCode } from '@/lib/shiki';
import { ExecutionSimulator } from '@/components/stepper/ExecutionSimulator';
import { EvolutionSidebar } from '@/components/evolution/EvolutionSidebar';
import { EvolutionTabs } from '@/components/evolution/EvolutionTabs';
import type { HighlightedFile } from '@/components/lesson/LessonTabs';

interface SnapshotFile {
  content: string;
  lines: number;
}

interface SnapshotPayload {
  id: string;
  commit: string;
  featuredFiles: string[];
  files: Record<string, SnapshotFile>;
}

export async function EvolutionDetailView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const dict = getDict(locale);
  const track = locale === 'en' ? getEvolutionEn(slug) : getEvolutionZh(slug);
  const meta = manifest.lessons.find((l) => l.id === (track?.snapshotId ?? 's18'));

  if (!track || !meta) {
    notFound();
  }

  const snapPath = path.join(
    process.cwd(),
    'public',
    'data',
    'snapshots',
    `${meta.id}.json`
  );
  const snapshot = JSON.parse(
    fs.readFileSync(snapPath, 'utf8')
  ) as SnapshotPayload;

  const featuredFiles: HighlightedFile[] = await Promise.all(
    track.featuredFiles.map(async (filePath) => {
      const fileData = snapshot.files[filePath] ?? { content: '', lines: 0 };
      const html = await highlightCode(fileData.content, 'rust');
      return {
        path: filePath,
        content: fileData.content,
        lines: fileData.lines,
        html,
      };
    })
  );

  const upgradeCodeHtml: Record<number, string> = {};
  await Promise.all(
    track.upgrades.map(async (up, idx) => {
      if (up.code) {
        upgradeCodeHtml[idx] = await highlightCode(up.code, 'rust');
      }
    })
  );

  const layer = getLayerMeta(track.layer, locale);
  const { prev, next } =
    locale === 'en' ? getAdjacentEn(slug) : getAdjacentZh(slug);
  const primaryCompare = track.compareLinks[0];

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col lg:flex-row">
      <EvolutionSidebar activeSlug={slug} locale={locale} />

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          {/* Header */}
          <header className="space-y-4 border-b border-[var(--border-color)] pb-8">
            <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
              <span className="rounded-lg bg-orange-500 px-2.5 py-1 font-mono font-bold text-white">
                {track.id}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium ${layer.badgeClasses}`}
              >
                <Layers className="h-3.5 w-3.5" />
                {layer.title}
              </span>
              <a
                href={`${manifest.repoUrl}/commit/${meta.commit}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-2.5 py-1 font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <GitCommit className="h-3.5 w-3.5" />
                <span>
                  {meta.commitShort} · {meta.commitDate}
                </span>
              </a>
              <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                {track.headlineMetric}
              </span>
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {track.title}
              </h1>
              <p className="mt-2 text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
                {track.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-medium text-[var(--text-secondary)]">
                  {dict.evolution.buildsOnLabel}
                </span>
                {track.relatedLessons.map((lessonId) => (
                  <Link
                    key={lessonId}
                    href={`/${locale}/lessons/${lessonId}/`}
                    className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono font-semibold text-orange-700 hover:border-orange-500/50 dark:text-orange-400"
                  >
                    {lessonId}
                  </Link>
                ))}
              </div>

              {primaryCompare && (
                <Link
                  href={`/${locale}/compare/?from=${primaryCompare.from}&to=${primaryCompare.to}&file=${encodeURIComponent(primaryCompare.file)}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-orange-600"
                >
                  <GitCompare className="h-4 w-4" />
                  <span>{dict.evolution.compareDiffBtn}</span>
                </Link>
              )}
            </div>
          </header>

          {/* Before vs Production Failure Modes */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[var(--text-secondary)]" />
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {dict.evolution.baselineTitle}
                </h2>
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {track.baselineSummary}
              </p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--text-secondary)]">
                {track.baselinePoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-6">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-rose-500" />
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {dict.evolution.painPointsTitle}
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {track.painPoints.map((pp, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-rose-500/20 bg-[var(--bg-secondary)]/80 p-3.5"
                  >
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {pp.title}
                    </div>
                    <p className="mt-1 text-[13px] leading-6 text-[var(--text-secondary)]">
                      {pp.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Interactive Simulator */}
          <ExecutionSimulator
            config={track.simulator}
            accentColor={layer.hex}
            locale={locale}
          />

          {/* 3-Tab Deep Dive */}
          <EvolutionTabs
            track={track}
            commit={meta.commit}
            repoUrl={manifest.repoUrl}
            featuredFiles={featuredFiles}
            upgradeCodeHtml={upgradeCodeHtml}
            locale={locale}
          />

          {/* Prev / Next */}
          <nav className="flex flex-col gap-3 border-t border-[var(--border-color)] pt-6 sm:flex-row sm:justify-between">
            {prev ? (
              <Link
                href={`/${locale}/evolution/${prev.id}/`}
                className="group flex items-center gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-[13px] hover:border-orange-500/50"
              >
                <ArrowLeft className="h-4 w-4 text-[var(--text-secondary)] group-hover:text-orange-500" />
                <div>
                  <div className="text-[13px] text-[var(--text-secondary)]">
                    {dict.evolution.prev}
                  </div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {prev.id} · {prev.title}
                  </div>
                </div>
              </Link>
            ) : (
              <div />
            )}

            {next ? (
              <Link
                href={`/${locale}/evolution/${next.id}/`}
                className="group flex items-center justify-end gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-right text-[13px] hover:border-orange-500/50"
              >
                <div>
                  <div className="text-[13px] text-[var(--text-secondary)]">
                    {dict.evolution.next}
                  </div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {next.id} · {next.title}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--text-secondary)] group-hover:text-orange-500" />
              </Link>
            ) : (
              <div />
            )}
          </nav>
        </div>
      </main>
    </div>
  );
}
