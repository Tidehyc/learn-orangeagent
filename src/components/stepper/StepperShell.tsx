'use client';

import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import type { StepperConfig, StepperNodeKind } from '@/types/lesson';
import {
  clampStepIndex,
  nextStepIndex,
  prevStepIndex,
} from './stepper-utils';

interface StepperShellProps {
  config: StepperConfig;
  accentColor?: string;
}

function kindBadgeColor(kind: StepperNodeKind): string {
  switch (kind) {
    case 'input':
      return '#64748b';
    case 'llm':
      return '#8b5cf6';
    case 'engine':
      return '#f97316';
    case 'tool':
      return '#3b82f6';
    case 'store':
      return '#10b981';
    case 'guard':
      return '#f59e0b';
    case 'output':
      return '#ec4899';
  }
}

function toneClasses(tone?: string): string {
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

export function StepperShell({
  config,
  accentColor = '#f97316',
}: StepperShellProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const total = config.steps.length;
  const safeIdx = clampStepIndex(stepIdx, total);
  const currentStep = config.steps[safeIdx];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [config]);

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
    }, 1800);
    return () => clearInterval(timer);
  }, [playing, total]);

  const nodeMap = new Map(config.nodes.map((n) => [n.id, n]));
  const activeNodeSet = new Set(currentStep?.activeNodes ?? []);
  const activeEdgeSet = new Set(currentStep?.activeEdges ?? []);

  return (
    <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-color)] bg-[var(--bg-muted)]/50 px-6 py-4">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {config.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {config.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            aria-label="Reset stepper"
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] disabled:opacity-40 hover:text-[var(--text-primary)]"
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
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90"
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] disabled:opacity-40 hover:text-[var(--text-primary)]"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main spacious vertical layout: Large SVG Diagram + 3-col Live State Panel */}
      <div className="divide-y divide-[var(--border-color)]">
        {/* Top: Full-width Large SVG Architecture Diagram */}
        <div className="bg-[var(--bg-primary)]/40 p-6 sm:p-8">
          <svg
            viewBox="0 0 800 300"
            className="mx-auto h-auto w-full max-w-4xl select-none"
            role="img"
            aria-label={config.title}
          >
            <defs>
              <marker
                id="arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#78716c" opacity="0.55" />
              </marker>
              <marker
                id="arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={accentColor} />
              </marker>
            </defs>

            {/* Edges */}
            {config.edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const fw = fromNode.w ?? 165;
              const fh = fromNode.h ?? 66;
              const tw = toNode.w ?? 165;
              const th = toNode.h ?? 66;

              const x1 = fromNode.x + fw / 2;
              const y1 = fromNode.y + fh / 2;
              const x2 = toNode.x + tw / 2;
              const y2 = toNode.y + th / 2;

              const dx = x2 - x1;
              const dy = y2 - y1;
              const dist = Math.hypot(dx, dy) || 1;
              const padStart = Math.min(fw, fh) * 0.5;
              const padEnd = Math.min(tw, th) * 0.56;
              const sx = x1 + (dx / dist) * padStart;
              const sy = y1 + (dy / dist) * padStart;
              const ex = x2 - (dx / dist) * padEnd;
              const ey = y2 - (dy / dist) * padEnd;

              const isActive = activeEdgeSet.has(edge.id);

              return (
                <g key={edge.id}>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke={isActive ? accentColor : '#78716c'}
                    strokeOpacity={isActive ? 1 : 0.35}
                    strokeWidth={isActive ? 3 : 1.75}
                    strokeDasharray={isActive ? undefined : '5 4'}
                    markerEnd={
                      isActive ? 'url(#arrow-active)' : 'url(#arrow-muted)'
                    }
                  />
                  {edge.label && (
                    <text
                      x={(sx + ex) / 2}
                      y={(sy + ey) / 2 - 8}
                      textAnchor="middle"
                      fontSize="11.5"
                      fill={isActive ? accentColor : '#78716c'}
                      fontWeight={isActive ? '600' : '500'}
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {config.nodes.map((node) => {
              const w = node.w ?? 165;
              const h = node.h ?? 66;
              const isActive = activeNodeSet.has(node.id);
              const barColor = kindBadgeColor(node.kind);

              return (
                <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                  <rect
                    width={w}
                    height={h}
                    rx={12}
                    fill="var(--bg-secondary)"
                    stroke={isActive ? accentColor : 'var(--border-color)'}
                    strokeWidth={isActive ? 2.5 : 1.4}
                  />
                  <rect
                    x={0}
                    y={0}
                    width={6}
                    height={h}
                    rx={3}
                    fill={isActive ? accentColor : barColor}
                  />
                  <text
                    x={16}
                    y={node.sublabel ? 27 : 38}
                    fontSize="14"
                    fontWeight="600"
                    fill="var(--text-primary)"
                  >
                    {node.label}
                  </text>
                  {node.sublabel && (
                    <text
                      x={16}
                      y={48}
                      fontSize="11.5"
                      fill="var(--text-secondary)"
                      fontFamily="var(--font-mono)"
                    >
                      {node.sublabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom: Spacious Live Internal State Panel */}
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {currentStep?.stateTitle ?? 'Internal State'}
            </span>
            <span className="rounded-md bg-[var(--bg-muted)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">
              Step {safeIdx + 1} / {total}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {currentStep?.stateCards.map((card, i) => (
              <div
                key={`${card.label}-${i}`}
                className={`rounded-xl border px-4 py-3 text-sm ${toneClasses(card.tone)}`}
              >
                <div className="text-xs font-medium opacity-80">
                  {card.label}
                </div>
                <div
                  className={`mt-1 break-words leading-relaxed ${
                    card.mono !== false ? 'font-mono text-xs sm:text-[13px]' : ''
                  }`}
                >
                  {card.value}
                </div>
              </div>
            ))}
          </div>

          {currentStep?.logLine && (
            <div className="rounded-xl border border-[var(--border-color)] bg-stone-950 px-4 py-2.5 font-mono text-xs text-emerald-400">
              $ {currentStep.logLine}
            </div>
          )}
        </div>
      </div>

      {/* Footer: Step caption & dots */}
      <div className="border-t border-[var(--border-color)] bg-[var(--bg-muted)]/35 px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm leading-relaxed">
            <span className="font-semibold text-[var(--text-primary)]">
              {currentStep?.title}：
            </span>
            <span className="text-[var(--text-secondary)]">
              {currentStep?.caption}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {config.steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Jump to step ${idx + 1}: ${s.title}`}
                onClick={() => {
                  setPlaying(false);
                  setStepIdx(idx);
                }}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIdx
                    ? 'w-5'
                    : 'w-2 bg-stone-400/50 hover:bg-stone-400'
                }`}
                style={
                  idx === safeIdx ? { backgroundColor: accentColor } : undefined
                }
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
