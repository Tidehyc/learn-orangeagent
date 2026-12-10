import Link from 'next/link';
import { ExternalLink, GitCommit, Layers, Sparkles } from 'lucide-react';
import { getLayerMeta } from '@/lib/layers';
import { getDict, type Locale } from '@/lib/i18n';
import type { LessonContent } from '@/types/lesson';
import { InlineMarkdown } from '@/components/ui/InlineMarkdown';

interface LessonHeaderProps {
  lesson: LessonContent;
  commit: string;
  commitShort: string;
  commitDate: string;
  rustLoc: number;
  repoUrl: string;
  locale?: Locale;
}

export function LessonHeader({
  lesson,
  commit,
  commitShort,
  commitDate,
  rustLoc,
  repoUrl,
  locale = 'zh',
}: LessonHeaderProps) {
  const dict = getDict(locale);
  const layer = getLayerMeta(lesson.layer, locale);

  return (
    <header className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5 text-[13px] sm:text-sm">
        <span className="rounded-lg bg-orange-500/15 px-3 py-1 font-mono font-semibold text-orange-700 dark:text-orange-400">
          {lesson.id}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-medium ${layer.badgeClasses}`}
        >
          <Layers className="h-3.5 w-3.5" />
          {layer.title}
        </span>
        <a
          href={`${repoUrl}/commit/${commit}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1 font-mono text-[var(--text-secondary)] hover:border-orange-500/50 hover:text-orange-500"
        >
          <GitCommit className="h-3.5 w-3.5" />
          <span>{commitShort}</span>
          <span className="opacity-60">({commitDate})</span>
          <ExternalLink className="h-3.5 w-3.5 opacity-60" />
        </a>
        <span className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1 font-mono text-[var(--text-secondary)]">
          {dict.lesson.locLabel(rustLoc)}
        </span>
      </div>

      <div className="space-y-2.5">
        <p className="font-mono text-sm font-medium italic text-orange-700 dark:text-orange-400">
          “{lesson.motto}”
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {lesson.title}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          <InlineMarkdown text={lesson.subtitle} />
        </p>
      </div>

      {/* Key symbols */}
      <div className="flex flex-wrap items-center gap-2">
        {lesson.keySymbols.map((sym) => (
          <code
            key={sym}
            className="rounded-md border border-[var(--border-color)] bg-[var(--bg-muted)] px-2.5 py-1 font-mono text-[13px] text-[var(--text-primary)]"
          >
            {sym}
          </code>
        ))}
      </div>

      {/* One-line insight */}
      <div className="rounded-2xl border border-orange-500/25 bg-orange-500/5 px-5 py-4 text-sm leading-relaxed sm:text-base">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-1 h-4 w-4 shrink-0 text-orange-500" />
          <div>
            <span className="font-semibold text-orange-700 dark:text-orange-400">
              {dict.lesson.insightLabel}
            </span>
            <span className="text-[var(--text-primary)]">
              <InlineMarkdown text={lesson.oneLineInsight} />
            </span>
          </div>
        </div>
      </div>

      {/* Optional Eval Lab backlink */}
      {lesson.evalEvolutionRefs && lesson.evalEvolutionRefs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {lesson.evalEvolutionRefs.map((ref) => (
            <Link
              key={ref.title}
              href={`/${locale}/eval/`}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[13px] text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
            >
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono font-semibold">
                {ref.version}
              </span>
              <span className="font-medium">{dict.lesson.evalBacklinkPrefix}{ref.title}</span>
              <span className="opacity-75">→ Eval Lab</span>
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
