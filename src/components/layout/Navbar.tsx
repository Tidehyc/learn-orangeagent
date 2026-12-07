'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, Github, Flame, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from './ThemeProvider';
import { getDict } from '@/lib/i18n';

const dict = getDict('zh');

const NAV_LINKS = [
  { href: '/zh/timeline/', label: dict.nav.timeline },
  { href: '/zh/layers/', label: dict.nav.layers },
  { href: '/zh/compare/', label: dict.nav.compare },
  { href: '/zh/eval/', label: dict.nav.eval },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/zh/"
          className="flex items-center gap-2 font-semibold tracking-tight text-[var(--text-primary)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm">
            <Flame className="h-4 w-4" />
          </span>
          <span className="text-sm sm:text-base">{dict.brand}</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="hidden items-center rounded-md border border-[var(--border-color)] bg-[var(--bg-muted)] p-0.5 text-xs sm:flex"
            title="English version coming in v2"
          >
            <span className="rounded bg-[var(--bg-secondary)] px-2 py-0.5 font-medium text-[var(--text-primary)] shadow-xs">
              {dict.nav.langZh}
            </span>
            <span className="cursor-not-allowed px-2 py-0.5 text-[var(--text-secondary)] opacity-75">
              {dict.nav.langEnSoon}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dict.nav.toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            {mounted ? (
              theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )
            ) : (
              <Sun className="h-4 w-4 opacity-50" />
            )}
          </button>

          <a
            href="https://github.com/Tidehyc/orangeagent"
            target="_blank"
            rel="noreferrer"
            aria-label="OrangeAgent GitHub Repository"
            className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{dict.nav.github}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
