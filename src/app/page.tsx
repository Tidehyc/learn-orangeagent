'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RootRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/zh/');
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <meta
        httpEquiv="refresh"
        content={`0;url=${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/zh/`}
      />
      <h1 className="text-xl font-semibold">Learn OrangeAgent</h1>
      <p className="text-sm text-[var(--text-secondary)]">
        正在跳转至中文学习主站…
      </p>
      <Link
        href="/zh/"
        className="rounded-md bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
      >
        进入 Learn OrangeAgent
      </Link>
    </main>
  );
}
