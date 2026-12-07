import Link from 'next/link';
import { ArrowRight, Flame, Layers } from 'lucide-react';
import { LEARNING_STAGES, getLayerMeta } from '@/lib/layers';

export default function ZhHomePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-8 sm:py-16">
      {/* Hero */}
      <section className="rounded-3xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 sm:p-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-medium text-orange-600 dark:text-orange-400">
          <Flame className="h-3.5 w-3.5" />
          <span>s01: The Agent Loop 样板已就绪（实时 messages[] 执行剧场）</span>
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
          Learn OrangeAgent
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-[var(--text-secondary)] sm:text-lg">
          从 0 到 1 掌握生产级 Coding Agent 的通用工程原理——以纯 Rust
          可运行项目作为参考实现，并与 OpenAI Codex CLI（<code>codex-rs</code>）逐层对照。
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5 font-mono text-xs sm:text-sm">
          {[
            '12.7 MB 单二进制',
            '< 3 ms 冷启动',
            '#![forbid(unsafe_code)]',
            'SWE-bench 50%',
          ].map((badge) => (
            <span
              key={badge}
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3.5 py-1.5 text-[var(--text-primary)]"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link
            href="/zh/lessons/s01/"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 sm:text-base"
          >
            <span>进入 s01 · The Agent Loop</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 13-lesson progressive stages */}
      <section className="space-y-10">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            课程路线图（13 课通用 Agent 进阶）
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            对标 learn.shareai.run 节奏：每课只聚焦 1 个核心机制，当前 s01 已上线供验收。
          </p>
        </div>

        <div className="space-y-10">
          {LEARNING_STAGES.map((stage) => (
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
                  const layer = getLayerMeta(item.layer);
                  const isReady = item.id === 's01';
                  const cardBody = (
                    <div
                      className={`flex h-full flex-col justify-between rounded-2xl border bg-[var(--bg-secondary)] p-6 transition-colors ${
                        isReady
                          ? 'border-orange-500/45 hover:border-orange-500'
                          : 'border-[var(--border-color)] opacity-65'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-sm font-bold text-orange-600 dark:text-orange-400">
                            {item.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-medium ${layer.badgeClasses}`}
                          >
                            <Layers className="h-3 w-3" />
                            {layer.shortTitle}
                          </span>
                        </div>
                        <h4 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </h4>
                      </div>
                      <div className="mt-4 font-mono text-xs text-[var(--text-secondary)]">
                        {isReady ? '已上线 · 点击进入' : '待 s01 验收后铺开'}
                      </div>
                    </div>
                  );

                  return isReady ? (
                    <Link key={item.id} href={`/zh/lessons/${item.id}/`}>
                      {cardBody}
                    </Link>
                  ) : (
                    <div key={item.id}>{cardBody}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
