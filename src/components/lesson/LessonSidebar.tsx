'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, ChevronRight, List } from 'lucide-react';
import { LAYERS } from '@/lib/layers';
import manifest from '@/data/generated/manifest.json';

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
    <div className="space-y-5">
      {LAYERS.map((layer) => {
        const layerLessons = manifest.lessons.filter(
          (l) => l.layer === layer.id
        );
        return (
          <div key={layer.id}>
            <div className="mb-1.5 flex items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <span className={`h-2 w-2 rounded-full ${layer.dotClasses}`} />
              <span>{layer.title}</span>
            </div>
            <ul className="space-y-0.5">
              {layerLessons.map((lesson) => {
                const active = lesson.id === activeSlug;
                const enabled = !availableSet || availableSet.has(lesson.id);
                if (!enabled) {
                  return (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-secondary)]/55"
                      title="待后续阶段补齐"
                    >
                      <span className="truncate">
                        <span className="mr-1.5 font-mono text-[11px]">
                          {lesson.id}
                        </span>
                        {lesson.title}
                      </span>
                      <span className="ml-2 shrink-0 text-[10px]">Soon</span>
                    </li>
                  );
                }

                return (
                  <li key={lesson.id}>
                    <Link
                      href={`/zh/lessons/${lesson.id}/`}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? 'bg-orange-500/12 font-semibold text-orange-600 dark:text-orange-400'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="font-mono text-[11px] opacity-80">
                        {lesson.id}
                      </span>
                      <span className="truncate">{lesson.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Mobile collapsible bar */}
      <div className="mb-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs font-medium"
        >
          <span className="flex items-center gap-2">
            <List className="h-4 w-4 text-orange-500" />
            <span>课程目录（{activeSlug} / 14 课）</span>
          </span>
          {mobileOpen ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        {mobileOpen && (
          <div className="mt-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3">
            {content}
          </div>
        )}
      </div>

      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block lg:w-68 lg:shrink-0">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3.5">
          {content}
        </div>
      </aside>
    </>
  );
}
