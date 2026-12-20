import Link from 'next/link';
import { ArrowRight, Flame, GitCompare, Layers, Sparkles, Terminal } from 'lucide-react';
import { getLayers, getLayerMeta, getLearningStages } from '@/lib/layers';
import type { Locale } from '@/lib/i18n';
import { LESSON_S01 as LESSON_S01_ZH } from '@/content/zh/lessons/s01';
import { LESSON_S01 as LESSON_S01_EN } from '@/content/en/lessons/s01';
import { EVOLUTIONS_ZH } from '@/content/zh/evolutions';
import { EVOLUTIONS_EN } from '@/content/en/evolutions';
import { ExecutionSimulator } from '@/components/stepper/ExecutionSimulator';

export function HomePageView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const prefix = `/${locale}`;
  const layers = getLayers(locale);
  const stages = getLearningStages(locale);
  const lessonS01 = isEn ? LESSON_S01_EN : LESSON_S01_ZH;
  const evolutions = isEn ? EVOLUTIONS_EN : EVOLUTIONS_ZH;

  const loopSteps = isEn
    ? [
        ['Feed Context', 'Send the full messages[] array to the model'],
        ['Check Response', 'Enter tool execution whenever tool_calls are returned'],
        ['Append Results', 'Push tool outputs back into messages[] and loop'],
        ['Conclude', 'Finish the turn when the model emits plain text'],
      ]
    : [
        ['喂上下文', '把 messages[] 整体发给模型'],
        ['看返回', '有 tool_calls 就进入工具执行'],
        ['回填结果', '工具输出追加回 messages[] 再循环'],
        ['收口', '模型输出纯文本，本轮结束'],
      ];

  const badges = isEn
    ? [
        '13.88 MB Single Binary',
        '6.94 ms Cold Start P50',
        '#! [forbid(unsafe_code)]'.replace('! [', '!['),
        'SWE-bench 46% (23/50)',
      ]
    : [
        '13.88 MB 单二进制',
        '6.94 ms 冷启动 P50',
        '#! [forbid(unsafe_code)]'.replace('! [', '!['),
        'SWE-bench 46% (23/50)',
      ];

  return (
    <main className="mx-auto max-w-[1440px] space-y-14 px-4 py-10 sm:px-8 sm:py-14">
      {/* Hero */}
      <section className="grid grid-cols-1 items-stretch gap-10 rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:p-12">
        <div className="flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-[13px] font-medium text-orange-700 dark:text-orange-400">
            <Flame className="h-3.5 w-3.5" />
            <span>
              {isEn
                ? '13 lessons (s01–s13) + 6 Harness evolutions (e01–e06) · 18 Git milestones up to 2026-12-20'
                : '13 课（s01–s13）+ 6 大 Harness 演进（e01–e06）· 截至 2026-12-20 共 18 个 Git 里程碑'}
            </span>
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Learn OrangeAgent
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-[var(--text-secondary)] sm:text-lg">
            {isEn ? (
              <>
                Master the universal engineering principles of production Coding Agents from 0 to 1—using a runnable pure-Rust reference implementation contrasted layer by layer against OpenAI Codex CLI (<code>codex-rs</code>).
              </>
            ) : (
              <>
                从 0 到 1 掌握生产级 Coding Agent 的通用工程原理——以纯 Rust
                可运行项目作为参考实现，并与 OpenAI Codex CLI（<code>codex-rs</code>）逐层对照。
              </>
            )}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={`${prefix}/lessons/s01/`}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 sm:text-base"
            >
              <span>
                {isEn
                  ? 'Start with s01 · The Agent Loop'
                  : '从 s01 · The Agent Loop 开始'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`${prefix}/compare/?from=s01&to=s02`}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-orange-500/40 sm:text-base"
            >
              <GitCompare className="h-4 w-4 text-orange-500" />
              <span>{isEn ? 'Browse Commit Diff' : '浏览 Commit Diff'}</span>
            </Link>
          </div>
        </div>
        <div className="grid h-full auto-rows-fr grid-cols-2 grid-rows-[1fr_1fr] gap-3 self-stretch font-mono text-[13px] sm:text-sm">
          {badges.map((badge) => (
            <span
              key={badge}
              className="flex h-full min-h-20 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-muted)] px-4 py-4 text-center font-semibold text-[var(--text-primary)]"
            >
              {badge}
            </span>
          ))}
        </div>
      </section>

      {/* Core Pattern */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[0.8fr_1.5fr]">
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 sm:p-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-[13px] font-semibold text-orange-700 dark:text-orange-400">
              <Terminal className="h-4 w-4" />
              <span>CORE PATTERN</span>
            </div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">
              {isEn
                ? 'Every Coding Agent Beats to a Single Loop'
                : '所有 Coding Agent 的心脏只有一个循环'}
            </h2>
            <p className="text-sm leading-7 text-[var(--text-secondary)]">
              {isEn ? (
                <>
                  Whether it is a 100-line prototype or a 40k-line production Rust Agent, the driving skeleton is always a dozen lines: feed <code>messages[]</code> to the model, execute tools whenever <code>tool_calls</code> are returned, and loop until the model responds with plain text.
                </>
              ) : (
                <>
                  无论是几百行的教学原型，还是上万行的生产级 Rust Agent，最核心的驱动骨架永远只有十几行：把{' '}
                  <code>messages[]</code> 喂给模型，只要返回了 <code>tool_calls</code> 就执行工具并回填结果，直到模型输出纯文本收口。
                </>
              )}
            </p>
          </div>
          <ol className="mt-6 space-y-3">
            {loopSteps.map(([title, desc], i) => (
              <li key={title} className="flex gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/60 px-4 py-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-500 font-mono text-[13px] font-bold text-white">{i + 1}</span>
                <span className="text-sm leading-6 text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">{title}</strong> · {desc}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)] p-4 font-mono text-[13px] leading-6 text-[var(--text-primary)]">
            <pre className="overflow-x-auto">{lessonS01.coreSkeleton}</pre>
          </div>
        </div>

        {/* Live Message & Batch Visualizer */}
        <ExecutionSimulator
          locale={locale}
          config={{
            ...lessonS01.simulator,
            stages: isEn
              ? ['User Prompt', 'Think & Tool Call', 'Run Tool', 'Append & Reason', 'Finish Loop']
              : ['User 提问', '思考调工具', '执行工具', '回填再推理', '结束循环'],
          }}
        />
      </section>

      {/* 13-lesson progressive stages */}
      <section className="space-y-10">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {isEn
              ? 'Curriculum Roadmap (13 Progressive Agent Lessons)'
              : '课程路线图（13 课通用 Agent 进阶）'}
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            {isEn ? (
              <>
                Each lesson focuses on one core engineering mechanism: live execution theater, minimal pattern, source walkthrough, and <code>codex-rs</code> comparison.
              </>
            ) : (
              <>
                每课聚焦 1 个核心工程机制：实时执行剧场、极简骨架、源码走读与{' '}
                <code>codex-rs</code> 实仓对照。
              </>
            )}
          </p>
        </div>

        <div className="space-y-10">
          {stages.map((stage) => (
            <div key={stage.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] pb-3">
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {stage.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  {stage.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {stage.items.map((item) => {
                  const layer = getLayerMeta(item.layer, locale);
                  return (
                    <Link key={item.id} href={`${prefix}/lessons/${item.id}/`}>
                      <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 transition-colors hover:border-orange-500/60">
                        <div>
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
                              {item.id}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[13px] font-medium ${layer.badgeClasses}`}
                            >
                              <Layers className="h-3 w-3" />
                              {layer.shortTitle}
                            </span>
                          </div>
                          <h4 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                            {item.title}
                          </h4>
                        </div>
                        <div className="mt-4 flex items-center justify-between font-mono text-[13px] text-[var(--text-secondary)]">
                          <span>{isEn ? 'Available · Enter' : '已上线 · 点击进入'}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-orange-500" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Harness Production Evolution (6 Subsystems) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[13px] font-semibold text-orange-700 dark:text-orange-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isEn ? '1 → N PRODUCTION HARDENING' : '1 → N 生产级演进'}</span>
            </div>
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">
              {isEn
                ? 'Harness Production Evolution (6 Subsystems)'
                : 'Harness 生产演进（6 大组成子系统）'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {isEn
                ? 'Organized by Agent Harness component granularity—dissecting real failure modes and verified upgrades beyond the 0→1 baseline.'
                : '按 Agent Harness 组成粒度拆解 0→1 之后的真实生产暗礁与工程升级：从流式并发、防死循环到 Span 冻结压缩与双轨记忆。'}
            </p>
          </div>
          <Link
            href={`${prefix}/evolution/`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
          >
            <span>{isEn ? 'View Evolution Overview' : '查看演进总览'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {evolutions.map((track) => {
            const layer = getLayerMeta(track.layer, locale);
            return (
              <Link key={track.id} href={`${prefix}/evolution/${track.id}/`}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-6 transition-colors hover:border-orange-500/60">
                  <div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-mono text-sm font-bold text-orange-700 dark:text-orange-400">
                        {track.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[13px] font-medium ${layer.badgeClasses}`}
                      >
                        <Layers className="h-3 w-3" />
                        {layer.shortTitle}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                      {track.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-6 text-[var(--text-secondary)]">
                      {track.tagline}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3 font-mono text-[12px]">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {track.headlineMetric}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-orange-500" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5 Layers overview */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">
              {isEn ? '5-Layer Architecture (L1–L5)' : '5 层架构全景（L1–L5）'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {isEn
                ? '7 Rust crates organized by responsibility—click to inspect layer boundaries and matching lessons.'
                : '按职责分层的 7 个 Rust Crate，点击查看每层模块边界与对应课程。'}
            </p>
          </div>
          <Link
            href={`${prefix}/layers/`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:underline dark:text-orange-400"
          >
            <span>{isEn ? 'View Full Matrix' : '查看完整架构矩阵'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          {layers.map((layer) => (
            <Link
              key={layer.id}
              href={`${prefix}/layers/`}
              className={`rounded-2xl border bg-[var(--bg-secondary)] p-5 transition-colors ${layer.borderClasses}`}
            >
              <span
                className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[13px] font-semibold ${layer.badgeClasses}`}
              >
                {layer.id}
              </span>
              <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                {layer.shortTitle}
              </h3>
              <p className="mt-1.5 text-[13px] leading-5 text-[var(--text-secondary)]">
                {layer.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
