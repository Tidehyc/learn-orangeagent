'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { ExecutionSimulatorConfig, SimMessageRole } from '@/types/lesson';
import type { Locale } from '@/lib/i18n';
import {
  clampStepIndex,
  nextStepIndex,
  prevStepIndex,
} from './stepper-utils';

interface ExecutionSimulatorProps {
  config: ExecutionSimulatorConfig;
  accentColor?: string;
  locale?: Locale;
}

function roleBadgeStyle(role: SimMessageRole): string {
  switch (role) {
    case 'user':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30';
    case 'assistant':
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30';
    case 'tool_use':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30';
    case 'tool_result':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30';
    case 'system':
      return 'bg-stone-500/15 text-stone-600 dark:text-stone-400 border-stone-500/30';
  }
}

function metricToneStyle(tone?: string): string {
  switch (tone) {
    case 'accent':
      return 'border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300';
    case 'success':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'warning':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300';
    case 'danger':
      return 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300';
    default:
      return 'border-[var(--border-color)] bg-[var(--bg-muted)]/60 text-[var(--text-primary)]';
  }
}

export function ExecutionSimulator({
  config,
  accentColor = '#f97316',
  locale = 'zh',
}: ExecutionSimulatorProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);

  const total = config.steps.length;
  const safeIdx = clampStepIndex(stepIdx, total);
  const currentStep = config.steps[safeIdx];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [config]);

  // Keep the newest message in view inside the capped messages pane.
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [safeIdx]);

  useEffect(() => {
    if (!playing || total <= 1) return;
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= total - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [playing, total]);

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-sm">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-color)] bg-[var(--bg-muted)]/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {config.title}
          </h3>
          <p className="text-[13px] text-[var(--text-secondary)] sm:text-sm">
            {config.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            aria-label="Reset simulator"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => prevStepIndex(i, total));
            }}
            disabled={safeIdx === 0}
            aria-label="Previous step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] disabled:opacity-40 hover:text-[var(--text-primary)]"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (safeIdx >= total - 1 && !playing) {
                setStepIdx(0);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
            style={{ backgroundColor: accentColor }}
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Auto-play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => nextStepIndex(i, total));
            }}
            disabled={safeIdx >= total - 1}
            aria-label="Next step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] disabled:opacity-40 hover:text-[var(--text-primary)]"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Execution Stage Track */}
      <div className="border-b border-[var(--border-color)] bg-[var(--bg-primary)]/40 px-4 py-3.5 sm:px-6">
        <div className="code-scroll flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2 sm:overflow-visible">
          {config.stages.map((stage, idx) => {
            const isActive = idx === currentStep?.activeStageIndex;
            const isPast = idx < (currentStep?.activeStageIndex ?? 0);
            return (
              <div key={stage} className="flex min-w-[132px] flex-1 items-center gap-1.5 sm:min-w-0 sm:gap-2">
                <div
                  title={stage}
                  className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-center text-[12px] font-medium transition-colors sm:text-[13px] ${
                    isActive
                      ? 'border-orange-500 bg-orange-500/15 font-semibold text-orange-700 dark:text-orange-400'
                      : isPast
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="shrink-0 font-mono text-[12px] sm:text-[13px]">
                    {idx + 1}
                  </span>
                  <span className="truncate">{stage}</span>
                </div>
                {idx < config.stages.length - 1 && (
                  <span className="shrink-0 text-[11px] text-[var(--text-secondary)]">
                    →
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Theater: Live messages[] on Left + Runtime State on Right */}
      <div className="grid grid-cols-1 divide-y divide-[var(--border-color)] lg:h-[600px] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Live messages[] array */}
        <div className="flex min-h-0 min-w-0 flex-col gap-3 p-4 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="whitespace-nowrap font-mono text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {locale === 'en'
                ? `messages[] (Live context · ${currentStep?.messages.length ?? 0})`
                : `messages[]（实时上下文数组 · ${currentStep?.messages.length ?? 0} 条）`}
            </span>
            <span className="whitespace-nowrap font-mono text-[13px] text-[var(--text-secondary)]">
              Step {safeIdx + 1} / {total}
            </span>
          </div>

          <div
            ref={messagesRef}
            className="code-scroll max-h-[440px] min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 lg:max-h-none"
          >
            {currentStep?.messages.map((msg, i) => (
              <div
                key={`${msg.role}-${i}`}
                className={`rounded-xl border p-3 transition-all ${
                  msg.isNew
                    ? 'border-orange-500/60 bg-orange-500/5 shadow-xs'
                    : 'border-[var(--border-color)] bg-[var(--bg-primary)]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[13px] font-semibold ${roleBadgeStyle(msg.role)}`}
                    >
                      {msg.label}
                    </span>
                    <span className="font-mono text-[13px] text-[var(--text-secondary)]">
                      messages[{i}]
                    </span>
                  </div>
                  {msg.isNew && (
                    <span className="rounded bg-orange-500 px-1.5 py-0.5 font-mono text-[13px] font-bold text-white">
                      NEW
                    </span>
                  )}
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap break-words font-mono text-[13px] leading-5 text-[var(--text-primary)]">
                  {msg.content}
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Runtime State & Explanation */}
        <div className="code-scroll flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-4 sm:p-6 lg:col-span-6">
          <div className="flex min-h-0 flex-1 flex-col gap-4">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-muted)]/40 p-4">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {currentStep?.title}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {currentStep?.caption}
              </p>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2.5">
              <div className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {locale === 'en' ? 'Runtime State' : '运行时状态'}
              </div>
              {currentStep?.metrics.map((m, idx) => (
                <div
                  key={`${m.label}-${idx}`}
                  className={`flex flex-1 flex-col justify-center rounded-xl border px-4 py-3 ${metricToneStyle(m.tone)}`}
                >
                  <div className="text-[13px] font-medium">{m.label}</div>
                  <div className="mt-0.5 font-mono text-[13px] font-semibold sm:text-sm">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {currentStep?.logLine && (
            <div className="mt-auto rounded-xl border border-[var(--border-color)] bg-stone-950 px-4 py-3 font-mono text-[13px] text-emerald-400">
              $ {currentStep.logLine}
            </div>
          )}
        </div>
      </div>

      {/* Footer Step Dots */}
      <div className="flex items-center justify-between border-t border-[var(--border-color)] bg-[var(--bg-muted)]/35 px-6 py-3">
        <span className="text-[13px] text-[var(--text-secondary)]">
          {locale === 'en'
            ? 'Step through or press Auto-play to watch context grow across turns'
            : '点击步进或 Auto-play 观察每轮循环如何驱动上下文生长'}
        </span>
        <div className="flex items-center gap-2">
          {config.steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Jump to step ${idx + 1}: ${s.title}`}
              onClick={() => {
                setPlaying(false);
                setStepIdx(idx);
              }}
              className={`h-2.5 rounded-full transition-all ${
                idx === safeIdx
                  ? 'w-6'
                  : 'w-2.5 bg-stone-400/50 hover:bg-stone-400'
              }`}
              style={
                idx === safeIdx ? { backgroundColor: accentColor } : undefined
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
}
