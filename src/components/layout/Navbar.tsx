'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, Github, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from './ThemeProvider';
import { getDict, type Locale } from '@/lib/i18n';

function getNavLinks(locale: Locale) {
  const dict = getDict(locale);
  const prefix = `/${locale}`;
  return [
    { href: `${prefix}/`, label: dict.nav.home, sub: 'Home', exact: true },
    {
      href: `${prefix}/lessons/s01/`,
      label: dict.nav.lessons,
      sub: 'Lessons',
      match: `${prefix}/lessons/`,
    },
    {
      href: `${prefix}/evolution/`,
      label: dict.nav.evolution,
      sub: 'Evolution',
      match: `${prefix}/evolution/`,
    },
    { href: `${prefix}/timeline/`, label: dict.nav.timeline, sub: 'Timeline' },
    { href: `${prefix}/layers/`, label: dict.nav.layers, sub: 'Layers' },
    { href: `${prefix}/compare/`, label: dict.nav.compare, sub: 'Compare' },
    { href: `${prefix}/eval/`, label: dict.nav.eval, sub: 'Eval Lab' },
  ];
}

function switchLocalePath(pathname: string | null, target: Locale): string {
  if (!pathname) return `/${target}/`;
  if (/^\/(zh|en)(\/|$)/.test(pathname)) {
    const replaced = pathname.replace(/^\/(zh|en)(?=\/|$)/, `/${target}`);
    return replaced.endsWith('/') ? replaced : `${replaced}/`;
  }
  return `/${target}/`;
}

function isActive(
  pathname: string | null,
  item: ReturnType<typeof getNavLinks>[number],
) {
  if (!pathname) return false;
  if ('exact' in item && item.exact) return pathname === item.href;
  return pathname.startsWith('match' in item && item.match ? item.match : item.href);
}

export function Navbar({ locale = 'zh' }: { locale?: Locale }) {
  const dict = getDict(locale);
  const navLinks = getNavLinks(locale);
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const zhHref = switchLocalePath(pathname, 'zh');
  const enHref = switchLocalePath(pathname, 'en');

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href={`/${locale}/`}
          className="flex items-center gap-2 font-semibold tracking-tight text-[var(--text-primary)]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 32 32"
            className="h-7 w-7 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="navOrangeBody" cx="38%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="55%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#ea580c" />
              </radialGradient>
              <linearGradient id="navLeafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="100%" stopColor="#16a34a" />
              </linearGradient>
            </defs>
            <path
              d="M16 7.5 C16 5.2, 16.8 3.8, 18.2 3"
              fill="none"
              stroke="#78350f"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M16.2 6.8 C18.5 3.6, 22.8 3.6, 24.4 5.8 C22.4 8.2, 18.4 8.6, 16.2 6.8 Z"
              fill="url(#navLeafGrad)"
            />
            <circle cx="16" cy="18" r="11" fill="url(#navOrangeBody)" />
            <path
              d="M10.5 14.2 A7.2 7.2 0 0 1 15.8 10.6"
              fill="none"
              stroke="#fff7ed"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.65"
            />
          </svg>
          <span className="whitespace-nowrap text-sm sm:text-base">{dict.brand}</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label={locale === 'en' ? 'Main navigation' : '主导航'}>
          {navLinks.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                <span className="ml-1 hidden text-[13px] font-normal opacity-70 xl:inline">{item.sub}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="hidden items-center rounded-md border border-[var(--border-color)] bg-[var(--bg-muted)] p-0.5 text-[13px] sm:flex"
            role="group"
            aria-label={locale === 'en' ? 'Language switcher' : '语言切换'}
          >
            <Link
              href={zhHref}
              className={`rounded px-2 py-0.5 transition-colors ${
                locale === 'zh'
                  ? 'bg-[var(--bg-secondary)] font-medium text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {dict.nav.langZh}
            </Link>
            <Link
              href={enHref}
              className={`rounded px-2 py-0.5 transition-colors ${
                locale === 'en'
                  ? 'bg-[var(--bg-secondary)] font-medium text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {dict.nav.langEn}
            </Link>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dict.nav.toggleTheme}
            title={dict.nav.toggleTheme}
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
            className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{dict.nav.github}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-color)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  {item.label}
                  <span className="ml-1.5 text-[13px] font-normal opacity-70">{item.sub}</span>
                </Link>
              );
            })}
            <div className="mt-2 flex items-center gap-2 border-t border-[var(--border-color)] pt-2 sm:hidden">
              <Link
                href={zhHref}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-1.5 text-[13px] ${
                  locale === 'zh'
                    ? 'bg-orange-500/10 font-semibold text-orange-700 dark:text-orange-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {dict.nav.langZh}
              </Link>
              <Link
                href={enHref}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-1.5 text-[13px] ${
                  locale === 'en'
                    ? 'bg-orange-500/10 font-semibold text-orange-700 dark:text-orange-400'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {dict.nav.langEn}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
