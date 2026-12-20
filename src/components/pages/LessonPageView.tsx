import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import {
  LESSONS_ZH,
  getAdjacentLessons as getAdjacentZh,
  getLessonBySlug as getLessonZh,
} from '@/content/zh/lessons';
import {
  LESSONS_EN,
  getAdjacentLessons as getAdjacentEn,
  getLessonBySlug as getLessonEn,
} from '@/content/en/lessons';
import { getEvolutionsForLesson as getEvolutionsForLessonZh } from '@/content/zh/evolutions';
import { getEvolutionsForLesson as getEvolutionsForLessonEn } from '@/content/en/evolutions';
import { getDict, type Locale } from '@/lib/i18n';
import { getLayerMeta } from '@/lib/layers';
import { highlightCode } from '@/lib/shiki';
import { LessonSidebar } from '@/components/lesson/LessonSidebar';
import { LessonHeader } from '@/components/lesson/LessonHeader';
import { ExecutionSimulator } from '@/components/stepper/ExecutionSimulator';
import {
  LessonTabs,
  type HighlightedFile,
} from '@/components/lesson/LessonTabs';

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

export async function LessonPageView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const dict = getDict(locale);
  const lessons = locale === 'en' ? LESSONS_EN : LESSONS_ZH;
  const lesson = locale === 'en' ? getLessonEn(slug) : getLessonZh(slug);
  const meta = manifest.lessons.find(
    (l) => l.id === (lesson?.milestoneId ?? slug)
  );

  if (!lesson || !meta) {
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
    meta.featuredFiles.map(async (filePath) => {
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

  const walkthroughHtml: Record<number, string> = {};
  await Promise.all(
    lesson.walkthrough.map(async (block, idx) => {
      if (block.code) {
        walkthroughHtml[idx] = await highlightCode(block.code, 'rust');
      }
    })
  );
  const coreSkeletonHtml = await highlightCode(lesson.coreSkeleton, 'rust');
  const codexSnippetHtml = await highlightCode(
    lesson.codexComparison.codexSnippet.code,
    'rust'
  );

  const layer = getLayerMeta(lesson.layer, locale);
  const { prev, next } =
    locale === 'en' ? getAdjacentEn(slug) : getAdjacentZh(slug);
  const availableSlugs = lessons.map((l) => l.id);
  const relatedEvolutions =
    locale === 'en'
      ? getEvolutionsForLessonEn(slug)
      : getEvolutionsForLessonZh(slug);

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col lg:flex-row">
      <LessonSidebar
        activeSlug={slug}
        availableSlugs={availableSlugs}
        locale={locale}
      />

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          <LessonHeader
            lesson={lesson}
            commit={meta.commit}
            commitShort={meta.commitShort}
            commitDate={meta.commitDate}
            rustLoc={meta.rustLoc}
            repoUrl={manifest.repoUrl}
            locale={locale}
          />

          <ExecutionSimulator
            config={lesson.simulator}
            accentColor={layer.hex}
            locale={locale}
          />

          <LessonTabs
            lesson={lesson}
            commit={meta.commit}
            repoUrl={manifest.repoUrl}
            featuredFiles={featuredFiles}
            walkthroughHtml={walkthroughHtml}
            coreSkeletonHtml={coreSkeletonHtml}
            codexSnippetHtml={codexSnippetHtml}
            locale={locale}
          />

          {relatedEvolutions.length > 0 && (
            <section className="rounded-2xl border border-orange-500/25 bg-orange-500/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Sparkles className="h-4 w-4 text-orange-500" />
                  <span>{dict.evolution.lessonBacklinkTitle}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {relatedEvolutions.map((evo) => (
                    <Link
                      key={evo.id}
                      href={`/${locale}/evolution/${evo.id}/`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/35 bg-[var(--bg-secondary)] px-3 py-1.5 text-[13px] font-medium text-orange-700 hover:border-orange-500 dark:text-orange-400"
                    >
                      <span className="font-mono font-bold">{evo.id}</span>
                      <span>{evo.title}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Prev / Next navigation */}
          <nav className="flex flex-col gap-3 border-t border-[var(--border-color)] pt-6 sm:flex-row sm:justify-between">
            {prev ? (
              <Link
                href={`/${locale}/lessons/${prev.id}/`}
                className="group flex items-center gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-[13px] hover:border-orange-500/50"
              >
                <ArrowLeft className="h-4 w-4 text-[var(--text-secondary)] group-hover:text-orange-500" />
                <div>
                  <div className="text-[13px] text-[var(--text-secondary)]">
                    {dict.lesson.prev}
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
                href={`/${locale}/lessons/${next.id}/`}
                className="group flex items-center justify-end gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-right text-[13px] hover:border-orange-500/50"
              >
                <div>
                  <div className="text-[13px] text-[var(--text-secondary)]">
                    {dict.lesson.next}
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
