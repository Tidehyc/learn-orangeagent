import Link from 'next/link';
import { getDict, type Locale } from '@/lib/i18n';

export function Footer({ locale = 'zh' }: { locale?: Locale }) {
  const dict = getDict(locale);
  const prefix = `/${locale}`;
  return (
    <footer className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] py-8 text-sm text-[var(--text-secondary)]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-medium text-[var(--text-primary)]">
            {dict.brand} — {dict.footer.tagline}
          </p>
          <p className="mt-1 text-[13px]">{dict.footer.repoNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <Link href={`${prefix}/evolution/`} className="hover:text-orange-500">
            Evolution
          </Link>
          <Link href={`${prefix}/timeline/`} className="hover:text-orange-500">
            Timeline
          </Link>
          <Link href={`${prefix}/layers/`} className="hover:text-orange-500">
            Layers
          </Link>
          <Link href={`${prefix}/compare/`} className="hover:text-orange-500">
            Compare
          </Link>
          <Link href={`${prefix}/eval/`} className="hover:text-orange-500">
            Eval Lab
          </Link>
        </div>
      </div>
    </footer>
  );
}
