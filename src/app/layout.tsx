import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/layout/ThemeProvider';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const siteUrl = `https://tidehyc.github.io${basePath}`;
const title = 'Learn OrangeAgent — 纯 Rust 生产级 Coding Agent 交互式源码教程';
const description =
  '从 0 到 1 用纯 Rust 构建生产级 Coding Agent：13 课递进机制、6 大 Harness 生产演进与 18 个真实 Git Commit 里程碑，交互式架构步进器，并与 OpenAI Codex CLI (codex-rs) 深度对照。';

export const metadata: Metadata = {
  metadataBase: new URL('https://tidehyc.github.io'),
  title,
  description,
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    url: `${siteUrl}/zh/`,
    siteName: 'Learn OrangeAgent',
    title,
    description,
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [`${siteUrl}/og-image.png`],
  },
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem('learn-orangeagent-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = saved ? saved === 'dark' : prefersDark;
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased selection:bg-orange-500/20 selection:text-orange-700 dark:selection:text-orange-300">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
