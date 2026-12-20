import Link from 'next/link';
import { ArrowRight, Box, Layers, Sparkles } from 'lucide-react';
import { getLayers, getLearningStages } from '@/lib/layers';
import type { Locale } from '@/lib/i18n';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';

export function LayersPageView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const prefix = `/${locale}`;
  const layers = getLayers(locale);
  const allItems = getLearningStages(locale).flatMap((s) => s.items);
  const allEvolutions = isEn ? EVOLUTIONS_EN : EVOLUTIONS_ZH;

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {isEn
            ? '5-Layer Architecture × 7 Rust Crates'
            : '5 层架构 × 7 个 Rust Crate 全景图'}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isEn
            ? 'From the L1 streaming loop kernel up to L5 extensions and multi-client daemons—each layer has strict responsibility boundaries and unidirectional dependencies across 7 workspace crates.'
            : '从最底层的 L1 流式循环内核到 L5 交互与多端守护，每层职责边界清晰、依赖单向收敛，对应 OrangeAgent 工作区中的 7 个独立 Crate。'}
        </p>
      </header>

      <div className="space-y-6">
        {layers.map((layer) => {
          const layerLessons = allItems.filter((item) => item.layer === layer.id);
          const layerEvolutions = allEvolutions.filter((evo) => evo.layer === layer.id);
          return (
            <section
              key={layer.id}
              className={`rounded-2xl border bg-[var(--bg-secondary)] p-6 transition-colors ${layer.borderClasses}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[13px] font-semibold ${layer.badgeClasses}`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      {layer.id}
                    </span>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {layer.title}
                    </h2>
                  </div>
                  <p className="max-w-3xl text-sm leading-6 text-[var(--text-secondary)]">
                    {layer.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {layer.crates.map((crateName) => (
                    <span
                      key={crateName}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1 font-mono text-[13px] text-[var(--text-primary)]"
                    >
                      <Box className="h-3.5 w-3.5 text-orange-500" />
                      {crateName}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {layerLessons.map((lesson) => (
                  <Link
                    key={lesson.id}
                    href={`${prefix}/lessons/${lesson.id}/`}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 px-4 py-3 text-sm transition-colors hover:border-orange-500/50 hover:bg-[var(--bg-muted)]"
                  >
                    <div>
                      <span className="font-mono text-[13px] font-bold text-orange-700 dark:text-orange-400">
                        {lesson.id}
                      </span>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {lesson.title}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
                  </Link>
                ))}
              </div>

              {layerEvolutions.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-color)] pt-4">
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)]">
                    <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                    <span>{isEn ? 'Harness Evolution:' : '生产演进：'}</span>
                  </span>
                  {layerEvolutions.map((evo) => (
                    <Link
                      key={evo.id}
                      href={`${prefix}/evolution/${evo.id}/`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/5 px-3 py-1 text-[13px] font-medium text-orange-700 hover:border-orange-500 dark:text-orange-400"
                    >
                      <span className="font-mono font-bold">{evo.id}</span>
                      <span>{evo.title}</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
