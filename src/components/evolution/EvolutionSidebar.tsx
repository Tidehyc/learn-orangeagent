'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, List, Sparkles } from 'lucide-react';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import { getLayerMeta } from '@/lib/layers';
import { getDict, type Locale } from '@/lib/i18n';

interface EvolutionSidebarProps {
  activeSlug: string;
  locale?: Locale;
}

export function EvolutionSidebar({
  activeSlug,
  locale = 'zh',
}: EvolutionSidebarProps) {
  const dict = getDict(locale);
  const tracks = locale === 'en' ? EVOLUTIONS_EN : EVOLUTIONS_ZH;
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${locale}/evolution/`}
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-orange-500/50"
        >
          <Sparkles className="h-4 w-4 text-orange-500" />
          <span>{dict.evolution.backToOverview}</span>
        </Link>
      </div>

      <div>
        <div className="mb-2.5 px-3 text-[13px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {dict.evolution.sidebarTitle}
        </div>
        <ul className="space-y-1">
          {tracks.map((track) => {
            const active = track.id === activeSlug;
            const layer = getLayerMeta(track.layer, locale);
            return (
              <li key={track.id}>
                <Link
                  href={`/${locale}/evolution/${track.id}/`}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] leading-snug transition-colors ${
                    active
                      ? 'bg-orange-500/12 font-semibold text-orange-700 dark:text-orange-400'
                      : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${layer.dotClasses}`}
                  />
                  <span className="font-mono text-[13px] opacity-80">
                    {track.id}
                  </span>
                  <span>{track.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="border-t border-[var(--border-color)] pt-4">
        <Link
          href={`/${locale}/lessons/s01/`}
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2 px-3 text-sm text-[var(--text-secondary)] hover:text-orange-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.evolution.backToFoundation}</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <div className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3 text-sm font-medium"
        >
          <span className="flex items-center gap-2">
            <List className="h-4 w-4 text-orange-500" />
            <span>{dict.evolution.sidebarDrawerLabel(activeSlug)}</span>
          </span>
          {mobileOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {mobileOpen && <div className="mt-3 pb-2">{content}</div>}
      </div>

      <aside className="hidden lg:block lg:w-[340px] lg:shrink-0 lg:border-r lg:border-[var(--border-color)] lg:bg-[var(--bg-secondary)]/50">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto px-5 py-8">
          {content}
        </div>
      </aside>
    </>
  );
}
