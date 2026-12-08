'use client';

import { useState } from 'react';
import { ChevronDown, Scale } from 'lucide-react';
import type { TradeOffItem } from '@/types/eval';
import { getDict, type Locale } from '@/lib/i18n';

interface TradeOffAccordionProps {
  items: TradeOffItem[];
  locale?: Locale;
}

export function TradeOffAccordion({ items, locale = 'zh' }: TradeOffAccordionProps) {
  const dict = getDict(locale);
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-[var(--bg-muted)]/50"
            >
              <div className="flex items-center gap-3">
                <Scale className="h-4 w-4 shrink-0 text-orange-500" />
                <span className="text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </span>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isOpen && (
              <div className="space-y-4 border-t border-[var(--border-color)] bg-[var(--bg-muted)]/30 px-6 py-5 text-sm leading-7">
                <div>
                  <span className="font-semibold text-orange-700 dark:text-orange-400">
                    {dict.eval.decision}
                  </span>
                  <span className="text-[var(--text-primary)]">{item.decision}</span>
                </div>

                <div>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {dict.eval.whyNotAlternatives}
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-[var(--text-secondary)]">
                    {item.whyNotAlternatives.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {dict.eval.costAndMitigation}
                  </span>
                  {item.costAndMitigation}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
