import Link from 'next/link';
import { getDict } from '@/lib/i18n';

const dict = getDict('zh');

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] py-8 text-sm text-[var(--text-secondary)]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-medium text-[var(--text-primary)]">
            {dict.brand} — {dict.footer.tagline}
          </p>
          <p className="mt-1 text-[13px]">{dict.footer.repoNote}</p>
        </div>
        <div className="flex items-center gap-4 text-[13px]">
          <Link href="/zh/timeline/" className="hover:text-orange-500">
            Timeline
          </Link>
          <Link href="/zh/layers/" className="hover:text-orange-500">
            Layers
          </Link>
          <Link href="/zh/compare/" className="hover:text-orange-500">
            Compare
          </Link>
          <Link href="/zh/eval/" className="hover:text-orange-500">
            Eval Lab
          </Link>
        </div>
      </div>
    </footer>
  );
}
