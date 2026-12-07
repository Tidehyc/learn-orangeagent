import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import { getLayerMeta } from '@/lib/layers';

export default function ZhHomePage() {
  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
      {/* Hero */}
      <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-medium text-orange-600 dark:text-orange-400">
          <Flame className="h-3.5 w-3.5" />
          <span>Phase 2 最小垂直切片样板（s01 已上线）</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
          Learn OrangeAgent
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          从 0 到 1 用纯 Rust 构建生产级 Coding Agent，并对照 OpenAI Codex CLI
          深入每个底层机制。
        </p>

        <div className="mt-5 flex flex-wrap gap-2 text-xs font-mono">
          {[
            '12.7 MB 单二进制',
            '< 3 ms 冷启动',
            '#![forbid(unsafe_code)]',
            'SWE-bench 50%',
          ].map((badge) => (
            <span
              key={badge}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1.5 text-[var(--text-primary)]"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/zh/lessons/s01/"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
          >
            <span>进入 s01 样板课</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 14-lesson preview grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          14 课演进蓝图（当前已精做 s01，s02–s14 将在 Phase 3 补齐）
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {manifest.lessons.map((lesson) => {
            const layer = getLayerMeta(lesson.layer as 'L1' | 'L2' | 'L3' | 'L4' | 'L5');
            const isReady = lesson.id === 's01';
            const cardBody = (
              <div
                className={`flex h-full flex-col justify-between rounded-2xl border bg-[var(--bg-secondary)] p-4 transition-colors ${
                  isReady
                    ? 'border-orange-500/40 hover:border-orange-500'
                    : 'border-[var(--border-color)] opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                      {lesson.id}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium ${layer.badgeClasses}`}
                    >
                      {layer.shortTitle}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    {lesson.title}
                  </h3>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
                  <span>{lesson.commitShort}</span>
                  <span>{lesson.rustLoc.toLocaleString()} LOC</span>
                </div>
              </div>
            );

            return isReady ? (
              <Link key={lesson.id} href={`/zh/lessons/${lesson.id}/`}>
                {cardBody}
              </Link>
            ) : (
              <div key={lesson.id}>{cardBody}</div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
