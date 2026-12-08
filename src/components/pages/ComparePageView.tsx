import { Suspense } from 'react';
import { CompareClient } from '@/components/compare/CompareClient';
import type { Locale } from '@/lib/i18n';

export function ComparePageView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {isEn ? 'Commit Diff Comparator' : 'Commit Diff 对比器'}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isEn ? (
            <>
              Inspect line-by-line Rust code evolution across OrangeAgent&apos;s 14 real Git milestones (<code>s01</code>–<code>s14</code>) in Unified or Split view.
            </>
          ) : (
            <>
              基于 OrangeAgent 真实 14 个 Git 里程碑（<code>s01</code>–<code>s14</code>）源码快照，支持 Unified / Split 视图逐行查看 Rust 代码演进。
            </>
          )}
        </p>
      </header>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 text-sm text-[var(--text-secondary)]">
            {isEn ? 'Initializing diff comparator...' : '正在初始化对比器...'}
          </div>
        }
      >
        <CompareClient locale={locale} />
      </Suspense>
    </main>
  );
}
