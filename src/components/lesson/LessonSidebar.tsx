'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ChevronRight, List } from 'lucide-react';
import { getLearningStages, getLayerMeta } from '@/lib/layers';
import { getDict, type Locale } from '@/lib/i18n';

interface LessonSidebarProps {
  activeSlug: string;
  availableSlugs?: string[];
  locale?: Locale;
}

export function LessonSidebar({
  activeSlug,
  availableSlugs,
  locale = 'zh',
}: LessonSidebarProps) {
  const dict = getDict(locale);
  const stages = getLearningStages(locale);
  const [mobileOpen, setMobileOpen] = useState(false);
  const availableSet = availableSlugs ? new Set(availableSlugs) : null;

  const content = (
    <div className="space-y-7">
      {stages.map((stage) => (
        <div key={stage.id}>
          <div className="mb-2.5 px-3 text-[13px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {stage.title}
          </div>
          <ul className="space-y-1">
            {stage.items.map((item) => {
              const active = item.id === activeSlug;
              const enabled = !availableSet || availableSet.has(item.id);
              const layer = getLayerMeta(item.layer);

              if (!enabled) {
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] text-[var(--text-secondary)]"
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${layer.dotClasses} opacity-45`}
                      />
                      <span className="font-mono text-[13px]">{item.id}</span>
                      <span>{item.title}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-[13px]">Soon</span>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <Link
                    href={`/${locale}/lessons/${item.id}/`}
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
                      {item.id}
                    </span>
                    <span>{item.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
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
            <span>{dict.lesson.sidebarDrawerLabel(activeSlug)}</span>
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
