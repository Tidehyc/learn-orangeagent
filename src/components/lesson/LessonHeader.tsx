import Link from 'next/link';
import { ExternalLink, GitCommit, Layers, Sparkles } from 'lucide-react';
import { getLayerMeta } from '@/lib/layers';
import type { LessonContent } from '@/types/lesson';

interface LessonHeaderProps {
  lesson: LessonContent;
  commit: string;
  commitShort: string;
  commitDate: string;
  rustLoc: number;
  repoUrl: string;
}

export function LessonHeader({
  lesson,
  commit,
  commitShort,
  commitDate,
  rustLoc,
  repoUrl,
}: LessonHeaderProps) {
  const layer = getLayerMeta(lesson.layer);

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-md bg-orange-500/15 px-2.5 py-1 font-mono font-semibold text-orange-600 dark:text-orange-400">
          {lesson.id}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium ${layer.badgeClasses}`}
        >
          <Layers className="h-3 w-3" />
          {layer.title}
        </span>
        <a
          href={`${repoUrl}/commit/${commit}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[var(--text-secondary)] hover:border-orange-500/50 hover:text-orange-500"
        >
          <GitCommit className="h-3 w-3" />
          <span>{commitShort}</span>
          <span className="opacity-60">({commitDate})</span>
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
        <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1 font-mono text-[var(--text-secondary)]">
          累计 {rustLoc.toLocaleString()} LOC Rust
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)] sm:text-base">
          {lesson.subtitle}
        </p>
      </div>

      {/* Key symbols */}
      <div className="flex flex-wrap items-center gap-1.5">
        {lesson.keySymbols.map((sym) => (
          <code
            key={sym}
            className="rounded border border-[var(--border-color)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]"
          >
            {sym}
          </code>
        ))}
      </div>

      {/* One-line insight */}
      <div className="rounded-xl border border-orange-500/25 bg-orange-500/5 px-4 py-3 text-sm">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
          <div>
            <span className="font-semibold text-orange-600 dark:text-orange-400">
              核心洞察：
            </span>
            <span className="text-[var(--text-primary)]">
              {lesson.oneLineInsight}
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
              href="/zh/eval/"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
            >
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono font-semibold">
                {ref.version}
              </span>
              <span className="font-medium">后续评测演进：{ref.title}</span>
              <span className="opacity-75">→ Eval Lab</span>
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
