import { Activity, FlaskConical, GitCommit } from 'lucide-react';
import * as evalZh from '@/content/zh/eval';
import * as evalEn from '@/content/en/eval';
import type { Locale } from '@/lib/i18n';
import { MetricComparisonChart } from '@/components/eval/MetricComparisonChart';
import { TradeOffAccordion } from '@/components/eval/TradeOffAccordion';

export function EvalPageView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const { AGENT_MATRIX, EVAL_KPIS, EVAL_VERSIONS, TRADE_OFFS } = isEn
    ? evalEn
    : evalZh;

  return (
    <main className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-8">
      {/* Header */}
      <header className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-[13px] font-medium text-orange-700 dark:text-orange-400">
          <FlaskConical className="h-3.5 w-3.5" />
          <span>Evaluation-Driven Development (EDD)</span>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isEn
            ? 'Eval Lab · Evaluation-Driven Evolution & Trade-offs'
            : 'Eval Lab · 评测驱动演进与横向取舍'}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--text-secondary)]">
          {isEn ? (
            <>
              Every major refactoring in OrangeAgent is driven by real open-source benchmarks (<code>SWE-bench_Verified</code>, <code>BurstGPT v2.0</code>, <code>LongMemEval-S</code>, <code>OpenHands</code>, <code>AgentDojo</code>): expose bottleneck → redesign architecture → re-verify net delta.
            </>
          ) : (
            <>
              OrangeAgent 的每一轮关键重构都由真实开源基准（<code>SWE-bench_Verified</code>、
              <code>BurstGPT v2.0</code>、<code>LongMemEval-S</code>、<code>OpenHands</code>、
              <code>AgentDojo</code>）驱动：暴露瓶颈 → 架构改造 → 复验量化净收益。
            </>
          )}
        </p>
      </header>

      {/* KPI Comparison Charts */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {isEn ? 'Measured Before / After KPIs' : '核心实测 KPI 前后对照'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'All metrics come from matched-budget, matched-dataset live API and host benchmarks.'
              : '所有指标均来自同预算/同数据集的真 API 与宿主机实测前后对比。'}
          </p>
        </div>
        <MetricComparisonChart kpis={EVAL_KPIS} locale={locale} />
      </section>

      {/* EDD v0 -> v5 Timeline */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {isEn
              ? 'Six-Generation EDD Evolution (v0 → v5)'
              : '六代评测驱动演进路线（v0 → v5）'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'Complete ledger from deterministic offline baselines to Harness hardening, Span-frozen compaction, and cross-session constraint sync.'
              : '从确定性离线基线到 Harness 加固、Span 冻结压缩与跨会话约束同步的完整账本。'}
          </p>
        </div>

        <div className="space-y-4">
          {EVAL_VERSIONS.map((ver) => (
            <article
              key={ver.version}
              className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1 font-mono text-[13px] font-bold text-white">
                    <Activity className="h-3.5 w-3.5" />
                    {ver.version}
                  </span>
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    {ver.title}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ver.commits.map((sha) => (
                    <span
                      key={sha}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[13px] text-[var(--text-secondary)]"
                    >
                      <GitCommit className="h-3 w-3" />
                      {sha}
                    </span>
                  ))}
                </div>
              </div>

              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {isEn ? 'Bottleneck Trigger: ' : '驱动瓶颈：'}
                </span>
                {ver.trigger}
              </p>

              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
                {ver.changes.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-[var(--text-primary)]">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {isEn ? 'Measured Outcome: ' : '实测结果：'}
                </span>
                {ver.outcome}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6-Agent Horizontal Matrix */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {isEn
              ? '6-Agent Engineering Comparison Matrix'
              : '六大开源 Coding Agent 横向对比矩阵'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'Comparing Pi, CodeFlow, Codex, OpenCode, Claude Code, and OrangeAgent across seven engineering dimensions.'
              : '对比 Pi、CodeFlow、Codex、OpenCode、Claude Code 与 OrangeAgent 在七个工程维度上的取舍。'}
          </p>
        </div>

        <div className="code-scroll max-h-[75vh] overflow-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
          <table className="w-full min-w-[860px] border-separate border-spacing-0 text-left text-[13px] sm:text-sm">
            <thead>
              <tr className="text-[var(--text-primary)] [&>th]:sticky [&>th]:top-0 [&>th]:z-20 [&>th]:border-b [&>th]:border-[var(--border-color)] [&>th]:bg-[var(--bg-muted)]">
                <th className="left-0 z-30 min-w-[150px] whitespace-nowrap px-4 py-3 font-semibold" style={{ position: 'sticky' }}>
                  {isEn ? 'Dimension' : '工程维度'}
                </th>
                <th className="px-4 py-3 font-semibold">Pi</th>
                <th className="px-4 py-3 font-semibold">CodeFlow</th>
                <th className="px-4 py-3 font-semibold">Codex</th>
                <th className="px-4 py-3 font-semibold">OpenCode</th>
                <th className="px-4 py-3 font-semibold">Claude Code</th>
                <th className="px-4 py-3 font-bold text-orange-700 dark:text-orange-400">
                  OrangeAgent
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {AGENT_MATRIX.map((row) => (
                <tr key={row.dimension} className="align-top">
                  <td className="sticky left-0 z-10 min-w-[150px] break-keep bg-[var(--bg-secondary)] px-4 py-3 font-semibold text-[var(--text-primary)]">
                    {row.dimension}
                  </td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{row.pi}</td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{row.codeFlow}</td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{row.codex}</td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{row.openCode}</td>
                  <td className="px-4 py-3 text-stone-700 dark:text-stone-300">{row.claudeCode}</td>
                  <td className="bg-orange-500/5 px-4 py-3 font-medium text-[var(--text-primary)]">
                    {row.orangeAgent}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6 Core Trade-Offs */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {isEn ? 'Six Core Architecture Trade-offs' : '六大核心架构取舍（Trade-offs）'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'Expand each decision to inspect why alternatives were rejected, along with costs and mitigations.'
              : '展开查看每个关键设计决策的原因、放弃的替代方案以及对应代价与兜底。'}
          </p>
        </div>
        <TradeOffAccordion items={TRADE_OFFS} locale={locale} />
      </section>
    </main>
  );
}
