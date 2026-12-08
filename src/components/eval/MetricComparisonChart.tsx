'use client';

import { TrendingDown, TrendingUp } from 'lucide-react';
import type { EvalKpi } from '@/types/eval';
import { getDict, type Locale } from '@/lib/i18n';

interface MetricComparisonChartProps {
  kpis: EvalKpi[];
  locale?: Locale;
}

export function MetricComparisonChart({ kpis, locale = 'zh' }: MetricComparisonChartProps) {
  const dict = getDict(locale);
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {kpis.map((kpi) => {
        const maxVal = Math.max(kpi.beforeValue, kpi.afterValue, 1);
        const beforePct = Math.max(8, Math.round((kpi.beforeValue / maxVal) * 100));
        const afterPct = Math.max(8, Math.round((kpi.afterValue / maxVal) * 100));

        return (
          <article
            key={kpi.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {kpi.label}
                  </h3>
                  <p className="mt-0.5 font-mono text-[13px] text-[var(--text-secondary)]">
                    {kpi.benchmark}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {kpi.lowerIsBetter ? (
                    <TrendingDown className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" />
                  )}
                  {kpi.deltaText}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {/* Before bar */}
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[13px] text-[var(--text-secondary)]">
                    <span>{kpi.beforeLabel}</span>
                    <span>
                      {kpi.beforeValue}{kpi.unit === '%' ? '' : ' '}{kpi.unit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full bg-zinc-400 dark:bg-zinc-600"
                      style={{ width: `${beforePct}%` }}
                    />
                  </div>
                </div>

                {/* After bar */}
                <div className="space-y-1">
                  <div className="flex justify-between font-mono text-[13px] font-semibold text-[var(--text-primary)]">
                    <span>{kpi.afterLabel}</span>
                    <span className="text-orange-700 dark:text-orange-400">
                      {kpi.afterValue}{kpi.unit === '%' ? '' : ' '}{kpi.unit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500"
                      style={{ width: `${afterPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3 font-mono text-[13px] text-[var(--text-secondary)]">
              <span>{dict.eval.verifiedCommit}</span>
              <span className="rounded bg-[var(--bg-muted)] px-2 py-0.5 text-[var(--text-primary)]">
                {kpi.commitRef}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
