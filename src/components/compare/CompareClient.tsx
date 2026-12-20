'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowLeftRight, Columns2, FileCode2, GitCommit, Rows3 } from 'lucide-react';
import manifest from '@/data/generated/manifest.json';
import { computeDiff } from '@/lib/diff';
import type { Locale } from '@/lib/i18n';

interface SnapshotFileEntry {
  content: string;
  lines: number;
}

interface SnapshotPayload {
  id: string;
  files: Record<string, SnapshotFileEntry | string>;
}

function extractContent(entry: SnapshotFileEntry | string | undefined): string {
  if (!entry) return '';
  return typeof entry === 'string' ? entry : entry.content ?? '';
}


const RUST_KEYWORDS = new Set(['fn','let','mut','pub','struct','enum','impl','trait','for','in','if','else','match','return','async','await','move','ref','self','Self','super','crate','use','mod','const','static','where','type','loop','while','break','continue','as','dyn','unsafe','true','false','Some','None','Ok','Err']);
const TOKEN_RE = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(\b\d[\d_]*(?:\.\d+)?(?:usize|u8|u16|u32|u64|i32|i64|f32|f64)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|(.)/g;

function HighlightedLine({ content }: { content: string }) {
  const parts: React.ReactNode[] = [];
  let m: RegExpExecArray | null;
  let key = 0;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(content)) !== null) {
    const [tok, comment, str, num, word] = m;
    let cls = '';
    if (comment) cls = 'italic text-stone-500 dark:text-stone-400';
    else if (str) cls = 'text-emerald-700 dark:text-emerald-300';
    else if (num) cls = 'text-amber-700 dark:text-amber-300';
    else if (word && RUST_KEYWORDS.has(word)) cls = 'font-semibold text-purple-700 dark:text-purple-300';
    else if (word && /^[A-Z]/.test(word)) cls = 'text-blue-700 dark:text-blue-300';
    parts.push(cls ? <span key={key++} className={cls}>{tok}</span> : tok);
    if (tok === '') TOKEN_RE.lastIndex++;
  }
  return <>{parts}</>;
}

const VALID_IDS = new Set(manifest.lessons.map((l) => l.id));

function safeMilestone(value: string | null, fallback: string): string {
  if (value && VALID_IDS.has(value)) return value;
  return fallback;
}

export function CompareClient({ locale = 'zh' }: { locale?: Locale }) {
  const isEn = locale === 'en';
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialFrom = safeMilestone(
    searchParams.get('from') ?? searchParams.get('a'),
    's01',
  );
  const initialTo = safeMilestone(
    searchParams.get('to') ?? searchParams.get('b'),
    's02',
  );
  const initialFile = searchParams.get('file') ?? '';

  const [fromId, setFromId] = useState(initialFrom);
  const [toId, setToId] = useState(initialTo);
  const [requestedFile, setRequestedFile] = useState(initialFile);
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [onlyChanged, setOnlyChanged] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string>(initialFile);
  const [snapshots, setSnapshots] = useState<Record<string, SnapshotPayload>>({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFromId(
      safeMilestone(searchParams.get('from') ?? searchParams.get('a'), 's01'),
    );
    setToId(
      safeMilestone(searchParams.get('to') ?? searchParams.get('b'), 's02'),
    );
    const urlFile = searchParams.get('file') ?? '';
    setRequestedFile(urlFile);
    if (urlFile) {
      setSelectedFile(urlFile);
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    const needed = Array.from(new Set([fromId, toId])).filter(
      (id) => !snapshots[id],
    );
    if (needed.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    Promise.all(
      needed.map(async (id) => {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/data/snapshots/${id}.json`);
        if (!res.ok) {
          throw new Error(
            isEn
              ? `Failed to load snapshot ${id} (${res.status})`
              : `加载快照 ${id} 失败 (${res.status})`,
          );
        }
        const json = (await res.json()) as SnapshotPayload;
        return [id, json] as const;
      }),
    )
      .then((entries) => {
        if (cancelled) return;
        setSnapshots((prev) => {
          const next = { ...prev };
          for (const [id, data] of entries) next[id] = data;
          return next;
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isEn
                ? 'Failed to load snapshots'
                : '快照加载失败',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fromId, toId, snapshots]);

  const bothLoaded = Boolean(snapshots[fromId] && snapshots[toId]);

  const updateRoute = (nextFrom: string, nextTo: string) => {
    setFromId(nextFrom);
    setToId(nextTo);
    setRequestedFile('');
    router.replace(`/${locale}/compare/?from=${nextFrom}&to=${nextTo}`, { scroll: false });
  };

  const fileEntries = useMemo(() => {
    if (!bothLoaded) return [];
    const leftFiles = snapshots[fromId]?.files ?? {};
    const rightFiles = snapshots[toId]?.files ?? {};
    const allPaths = Array.from(
      new Set([...Object.keys(leftFiles), ...Object.keys(rightFiles)]),
    ).sort();

    return allPaths.map((path) => {
      const l = leftFiles[path];
      const r = rightFiles[path];
      const lText = extractContent(l);
      const rText = extractContent(r);
      const status: 'added' | 'removed' | 'modified' | 'unchanged' =
        l === undefined
          ? 'added'
          : r === undefined
            ? 'removed'
            : lText !== rText
              ? 'modified'
              : 'unchanged';
      return { path, status };
    });
  }, [bothLoaded, snapshots, fromId, toId]);

  const visibleFiles = useMemo(
    () =>
      onlyChanged
        ? fileEntries.filter((f) => f.status !== 'unchanged')
        : fileEntries,
    [fileEntries, onlyChanged],
  );

  useEffect(() => {
    if (fileEntries.length === 0) {
      setSelectedFile('');
      return;
    }
    if (requestedFile) {
      const matched = fileEntries.find((f) => f.path === requestedFile);
      if (matched) {
        if (matched.status === 'unchanged' && onlyChanged) {
          setOnlyChanged(false);
        }
        if (selectedFile !== matched.path) {
          setSelectedFile(matched.path);
        }
        setRequestedFile('');
        return;
      }
    }
    const pool = visibleFiles.length > 0 ? visibleFiles : fileEntries;
    const stillValid = pool.some((f) => f.path === selectedFile);
    if (!stillValid) {
      setSelectedFile(pool[0].path);
    }
  }, [fileEntries, visibleFiles, selectedFile, requestedFile, onlyChanged]);

  const diffResult = useMemo(() => {
    if (!bothLoaded || !selectedFile) return null;
    const leftText = extractContent(snapshots[fromId]?.files[selectedFile]);
    const rightText = extractContent(snapshots[toId]?.files[selectedFile]);
    return computeDiff(leftText, rightText);
  }, [bothLoaded, snapshots, fromId, toId, selectedFile]);

  const changedCount = fileEntries.filter((f) => f.status !== 'unchanged').length;
  const fromMeta = manifest.lessons.find((l) => l.id === fromId);
  const toMeta = manifest.lessons.find((l) => l.id === toId);

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-3 sm:w-auto">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">From</span>
            <select
              value={fromId}
              onChange={(e) => updateRoute(e.target.value, toId)}
              aria-label="From milestone"
              className="min-w-0 max-w-[calc(100vw-7rem)] flex-1 truncate rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1.5 font-mono text-sm text-[var(--text-primary)] sm:max-w-xs"
            >
              {manifest.lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} · {l.commitShort} · {l.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => updateRoute(toId, fromId)}
            title={isEn ? 'Swap comparison direction' : '交换对比方向'}
            className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">To</span>
            <select
              value={toId}
              onChange={(e) => updateRoute(fromId, e.target.value)}
              aria-label="To milestone"
              className="min-w-0 max-w-[calc(100vw-7rem)] flex-1 truncate rounded-lg border border-[var(--border-color)] bg-[var(--bg-muted)] px-3 py-1.5 font-mono text-sm text-[var(--text-primary)] sm:max-w-xs"
            >
              {manifest.lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} · {l.commitShort} · {l.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyChanged((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
              onlyChanged
                ? 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400'
                : 'border-[var(--border-color)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
            }`}
          >
            {onlyChanged
              ? isEn
                ? 'Changed only'
                : '仅变更文件'
              : isEn
                ? 'All files'
                : '全部文件'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('unified')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
              viewMode === 'unified'
                ? 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400'
                : 'border-[var(--border-color)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
            }`}
          >
            <Rows3 className="h-3.5 w-3.5" />
            <span>Unified</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
              viewMode === 'split'
                ? 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400'
                : 'border-[var(--border-color)] bg-[var(--bg-muted)] text-[var(--text-secondary)]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Split</span>
          </button>
        </div>
      </div>

      {/* Milestone summary */}
      {fromMeta && toMeta && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-sm">
            <div className="flex items-center gap-2 font-mono text-[13px] text-[var(--text-secondary)]">
              <GitCommit className="h-3.5 w-3.5 text-orange-500" />
              <span>
                Base: {fromMeta.id} ({fromMeta.commitShort}) · {fromMeta.rustLoc.toLocaleString()} LOC
              </span>
            </div>
            <p className="mt-1 font-medium text-[var(--text-primary)]">{fromMeta.title}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-sm">
            <div className="flex items-center gap-2 font-mono text-[13px] text-[var(--text-secondary)]">
              <GitCommit className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                Target: {toMeta.id} ({toMeta.commitShort}) · {toMeta.rustLoc.toLocaleString()} LOC
              </span>
            </div>
            <p className="mt-1 font-medium text-[var(--text-primary)]">{toMeta.title}</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-400">
          {errorMsg}
        </div>
      )}

      {/* Main diff grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        {/* File tree */}
        <aside className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
          <div className="mb-3 flex items-center justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
            <span>
              {isEn ? 'Changed files' : '变更文件'} ({changedCount} / {fileEntries.length})
            </span>
            {loading && (
              <span className="text-orange-500">
                {isEn ? 'Loading...' : '加载中...'}
              </span>
            )}
          </div>
          <div className="max-h-[560px] space-y-1 overflow-y-auto pr-1">
            {visibleFiles.length === 0 && bothLoaded ? (
              <div className="py-6 text-center text-[13px] text-[var(--text-secondary)]">
                {isEn ? 'No file differences between these two milestones' : '两个里程碑之间无文件差异'}
              </div>
            ) : (
              visibleFiles.map((file) => {
                const active = file.path === selectedFile;
                const badgeColor =
                  file.status === 'added'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : file.status === 'removed'
                      ? 'text-rose-700 dark:text-rose-400'
                      : file.status === 'modified'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-[var(--text-secondary)]';
                const tag =
                  file.status === 'added'
                    ? 'A'
                    : file.status === 'removed'
                      ? 'D'
                      : file.status === 'modified'
                        ? 'M'
                        : '·';

                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedFile(file.path)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left font-mono text-[13px] transition-colors ${
                      active
                        ? 'bg-orange-500/10 text-orange-700 dark:text-orange-400'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="min-w-0 truncate" title={file.path}>
                      {file.path.split('/').pop()}{' '}
                      <span className="text-[var(--text-secondary)]">
                        ({file.path.replace(/^crates\//, '').split('/').slice(0, -1).join('/')})
                      </span>
                    </span>
                    <span className={`shrink-0 font-bold ${badgeColor}`}>{tag}</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Diff viewer */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-muted)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2 font-mono text-[13px] text-[var(--text-primary)]">
              <FileCode2 className="h-4 w-4 text-orange-500" />
              <span className="min-w-0 truncate" title={selectedFile || undefined}>
                {selectedFile || (isEn ? 'No file selected' : '未选择文件')}
              </span>
            </div>
            {diffResult && (
              <div className="flex items-center gap-3 font-mono text-[13px]">
                <span className="text-emerald-700 dark:text-emerald-400">
                  +{diffResult.additions}
                </span>
                <span className="text-rose-700 dark:text-rose-400">
                  -{diffResult.deletions}
                </span>
              </div>
            )}
          </div>

          {diffResult ? (
            viewMode === 'unified' ? (
              <div className="code-scroll max-h-[620px] overflow-auto font-mono text-[13px] leading-5">
                {diffResult.unified.map((line, idx) => {
                  const rowBg =
                    line.type === 'added'
                      ? 'bg-emerald-500/10 text-[var(--text-primary)]'
                      : line.type === 'removed'
                        ? 'bg-rose-500/10 text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]';
                  const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';
                  return (
                    <div key={idx} className={`flex w-max min-w-full ${rowBg}`}>
                      <span className="w-11 shrink-0 select-none border-r border-[var(--border-color)] px-2 text-right opacity-60">
                        {line.oldLine ?? ''}
                      </span>
                      <span className="w-11 shrink-0 select-none border-r border-[var(--border-color)] px-2 text-right opacity-60">
                        {line.newLine ?? ''}
                      </span>
                      <span className="w-6 shrink-0 select-none text-center font-bold">
                        {sign}
                      </span>
                      <pre className="whitespace-pre px-2"><HighlightedLine content={line.content} /></pre>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="code-scroll max-h-[620px] overflow-auto font-mono text-[13px] leading-5">
                <table className="w-full min-w-[720px] table-fixed border-collapse">
                  <tbody>
                    {diffResult.split.map((row, idx) => {
                      const leftBg =
                        row.left.type === 'removed'
                          ? 'bg-rose-500/10 text-[var(--text-primary)]'
                          : row.left.type === 'empty'
                            ? 'bg-[var(--bg-muted)]/50'
                            : 'text-[var(--text-secondary)]';
                      const rightBg =
                        row.right.type === 'added'
                          ? 'bg-emerald-500/10 text-[var(--text-primary)]'
                          : row.right.type === 'empty'
                            ? 'bg-[var(--bg-muted)]/50'
                            : 'text-[var(--text-secondary)]';
                      return (
                        <tr key={idx} className="border-b border-[var(--border-color)]/30">
                          <td className={`w-10 select-none border-r border-[var(--border-color)] px-2 text-right opacity-60 ${leftBg}`}>
                            {row.left.lineNumber ?? ''}
                          </td>
                          <td className={`w-1/2 border-r border-[var(--border-color)] px-2 whitespace-pre ${leftBg}`}>
                            <HighlightedLine content={row.left.content} />
                          </td>
                          <td className={`w-10 select-none border-r border-[var(--border-color)] px-2 text-right opacity-60 ${rightBg}`}>
                            {row.right.lineNumber ?? ''}
                          </td>
                          <td className={`w-1/2 px-2 whitespace-pre ${rightBg}`}>
                            <HighlightedLine content={row.right.content} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            bothLoaded ? (
              <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
                {isEn ? 'Select a file on the left to inspect diff' : '请选择左侧文件查看差异'}
              </div>
            ) : (
              <div className="space-y-2 p-4" role="status" aria-label={isEn ? 'Loading snapshot data' : '正在加载快照数据'}>
                <div className="sr-only">{isEn ? 'Loading snapshot data...' : '正在加载快照数据...'}</div>
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="flex animate-pulse items-center gap-3" aria-hidden="true">
                    <div className="h-3.5 w-10 shrink-0 rounded bg-[var(--bg-muted)]" />
                    <div className="h-3.5 rounded bg-[var(--bg-muted)]" style={{ width: `${45 + ((i * 17) % 50)}%` }} />
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
