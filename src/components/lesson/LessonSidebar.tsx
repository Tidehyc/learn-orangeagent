'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ChevronRight, List } from 'lucide-react';
import { LEARNING_STAGES, getLayerMeta } from '@/lib/layers';

interface LessonSidebarProps {
  activeSlug: string;
  availableSlugs?: string[];
}

export function LessonSidebar({
  activeSlug,
  availableSlugs,
}: LessonSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const availableSet = availableSlugs ? new Set(availableSlugs) : null;

  const content = (
    <div className="space-y-6">
      {LEARNING_STAGES.map((stage) => (
        <div key={stage.id}>
          <div className="mb-2 px-2 text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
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
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-[var(--text-secondary)]/55"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${layer.dotClasses} opacity-50`}
                      />
                      <span className="font-mono">{item.id}</span>
                      <span className="truncate">{item.title}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-[10px]">Soon</span>
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <Link
                    href={`/zh/lessons/${item.id}/`}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm leading-snug transition-colors ${
                      active
                        ? 'bg-orange-500/12 font-semibold text-orange-600 dark:text-orange-400'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${layer.dotClasses}`}
                    />
                    <span className="font-mono text-xs opacity-80">
                      {item.id}
                    </span>
                    <span className="leading-snug">{item.title}</span>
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
      <div className="mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-sm font-medium"
        >
          <span className="flex items-center gap-2">
            <List className="h-4 w-4 text-orange-500" />
            <span>课程目录（{activeSlug} / 13 课）</span>
          </span>
          {mobileOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {mobileOpen && (
          <div className="mt-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
            {content}
          </div>
        )}
      </div>

      <aside className="hidden lg:block lg:w-80 lg:shrink-0">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
          {content}
        </div>
      </aside>
    </>
  );
}
