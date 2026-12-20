#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ORANGEAGENT_REPO_PATH =
  process.env.ORANGEAGENT_REPO_PATH || '/home/tide/Projects/Agent/orangeagent';

const REPO_URL = 'https://github.com/Tidehyc/orangeagent';

const LESSONS_CONFIG = [
  {
    id: 's01',
    phase: 'foundation',
    layer: 'L1',
    title: '流式协议地基与确定性 VCR',
    commit: '0722a3d',
    featuredFiles: [
      'crates/orangeagent-ai/src/types.rs',
      'crates/orangeagent-ai/src/vcr.rs',
      'crates/orangeagent-ai/src/providers/openai_chat.rs',
    ],
  },
  {
    id: 's02',
    phase: 'foundation',
    layer: 'L1',
    title: 'ReAct 主循环、工具并发与 SteerQueue',
    commit: '1f864ff',
    featuredFiles: [
      'crates/orangeagent-core/src/loop_runner.rs',
      'crates/orangeagent-core/src/recovery.rs',
      'crates/orangeagent-core/src/hook.rs',
      'crates/orangeagent-core/src/tool.rs',
    ],
  },
  {
    id: 's03',
    phase: 'foundation',
    layer: 'L1',
    title: '6+2 黄金工具集与防盲写守卫',
    commit: 'd098899',
    featuredFiles: [
      'crates/orangeagent-harness/src/workspace.rs',
      'crates/orangeagent-harness/src/tools/edit.rs',
      'crates/orangeagent-harness/src/tools/bash.rs',
      'crates/orangeagent-harness/src/tools/read.rs',
    ],
  },
  {
    id: 's04',
    phase: 'foundation',
    layer: 'L2',
    title: '树状 Append-only JSONL 会话与 CLI 闭环',
    commit: '5e115ce',
    featuredFiles: [
      'crates/orangeagent-spine/src/session/jsonl.rs',
      'crates/orangeagent-spine/src/session/mod.rs',
      'crates/orangeagent-cli/src/runner.rs',
    ],
  },
  {
    id: 's05',
    phase: 'foundation',
    layer: 'L3',
    title: 'Anthropic 原生流式、四断点缓存与角色路由',
    commit: '29033f3',
    featuredFiles: [
      'crates/orangeagent-ai/src/providers/anthropic.rs',
      'crates/orangeagent-ai/src/cache.rs',
      'crates/orangeagent-ai/src/router.rs',
      'crates/orangeagent-ai/src/pricing.rs',
    ],
  },
  {
    id: 's06',
    phase: 'foundation',
    layer: 'L2',
    title: '双池并发调度、SessionLane 与 flock',
    commit: '29f2712',
    featuredFiles: [
      'crates/orangeagent-spine/src/scheduler.rs',
      'crates/orangeagent-spine/src/pools.rs',
      'crates/orangeagent-spine/src/lane.rs',
      'crates/orangeagent-spine/src/lock.rs',
    ],
  },
  {
    id: 's07',
    phase: 'foundation',
    layer: 'L2',
    title: 'SQLite WAL 派生索引与按需记忆检索',
    commit: '683bcab',
    featuredFiles: [
      'crates/orangeagent-spine/src/session/sqlite.rs',
      'crates/orangeagent-spine/src/memory_search.rs',
    ],
  },
  {
    id: 's08',
    phase: 'foundation',
    layer: 'L3',
    title: '缓存优先上下文引擎、30KB 落盘与原子压缩',
    commit: 'f5fbc02',
    featuredFiles: [
      'crates/orangeagent-context/src/prefix.rs',
      'crates/orangeagent-context/src/spill.rs',
      'crates/orangeagent-context/src/compaction.rs',
      'crates/orangeagent-context/src/assembler.rs',
    ],
  },
  {
    id: 's09',
    phase: 'foundation',
    layer: 'L4',
    title: '零 unsafe 原生 OS 沙箱',
    commit: 'f8d8baf',
    featuredFiles: [
      'crates/orangeagent-sandbox/src/linux.rs',
      'crates/orangeagent-sandbox/src/macos.rs',
      'crates/orangeagent-sandbox/src/exec.rs',
      'crates/orangeagent-sandbox/src/bin/orangeagent_sandbox_exec.rs',
    ],
  },
  {
    id: 's10',
    phase: 'foundation',
    layer: 'L4',
    title: '三态异步审批流与高危凭据守卫',
    commit: '097e68c',
    featuredFiles: [
      'crates/orangeagent-sandbox/src/approval.rs',
      'crates/orangeagent-sandbox/src/guard.rs',
    ],
  },
  {
    id: 's11',
    phase: 'foundation',
    layer: 'L4',
    title: '内联流式 TUI 与 Shadow-Git 同步时光机',
    commit: 'a6be91e',
    featuredFiles: [
      'crates/orangeagent-harness/src/shadow_git.rs',
      'crates/orangeagent-cli/src/tui/app.rs',
      'crates/orangeagent-cli/src/tui/time_machine.rs',
    ],
  },
  {
    id: 's12',
    phase: 'foundation',
    layer: 'L5',
    title: '双模 Subagent、Worktree 隔离与 AskUser',
    commit: '233b656',
    featuredFiles: [
      'crates/orangeagent-harness/src/worktree.rs',
      'crates/orangeagent-harness/src/tools/subagent.rs',
      'crates/orangeagent-harness/src/tools/ask_user.rs',
    ],
  },
  {
    id: 's13',
    phase: 'foundation',
    layer: 'L5',
    title: '渐进扩展：Skills、Hooks、BM25 MCP 与 LSP',
    commit: '6b59a42',
    featuredFiles: [
      'crates/orangeagent-harness/src/skills.rs',
      'crates/orangeagent-harness/src/hooks.rs',
      'crates/orangeagent-harness/src/mcp/bm25.rs',
      'crates/orangeagent-harness/src/lsp.rs',
    ],
  },
  {
    id: 's14',
    phase: 'foundation',
    layer: 'L5',
    title: 'Daemon 守护进程、ACP IDE 协议与 Doctor/Cron',
    commit: '8e6b456',
    featuredFiles: [
      'crates/orangeagent-cli/src/daemon.rs',
      'crates/orangeagent-cli/src/cron.rs',
      'crates/orangeagent-cli/src/doctor.rs',
      'crates/orangeagent-spine/src/transport/acp.rs',
    ],
  },
  {
    id: 's15',
    phase: 'evolution',
    layer: 'L3',
    title: '评测驱动加固与只读锚点恢复',
    commit: '8490c91',
    featuredFiles: [
      'crates/orangeagent-context/src/compaction.rs',
      'crates/orangeagent-harness/src/tools/edit.rs',
      'crates/orangeagent-spine/src/memory_search.rs',
      'crates/orangeagent-spine/src/pools.rs',
      'crates/orangeagent-sandbox/src/guard.rs',
    ],
  },
  {
    id: 's16',
    phase: 'evolution',
    layer: 'L1',
    title: '流式并发、韧性恢复、Fork 缓存共享与双轨记忆',
    commit: 'b4e46dc',
    featuredFiles: [
      'crates/orangeagent-core/src/streaming_executor.rs',
      'crates/orangeagent-harness/src/tools/compact.rs',
      'crates/orangeagent-harness/src/tools/todo.rs',
      'crates/orangeagent-spine/src/memory_dir.rs',
      'crates/orangeagent-spine/src/tasks.rs',
      'crates/orangeagent-harness/src/mcp/transport.rs',
    ],
  },
  {
    id: 's17',
    phase: 'evolution',
    layer: 'L5',
    title: '全链路生产接线、多档沙箱与会话治理 CLI',
    commit: '0519ee4',
    featuredFiles: [
      'crates/orangeagent-cli/src/approval_hook.rs',
      'crates/orangeagent-cli/src/sessions_cmd.rs',
      'crates/orangeagent-cli/src/subagent_bridge.rs',
      'crates/orangeagent-harness/src/tools/worktree.rs',
      'crates/orangeagent-sandbox/src/backend.rs',
    ],
  },
  {
    id: 's18',
    phase: 'evolution',
    layer: 'L3',
    title: '上下文压缩 v5、冲突废止与跨会话约束同步',
    commit: 'a916da3',
    featuredFiles: [
      'crates/orangeagent-context/src/compaction.rs',
      'crates/orangeagent-core/src/span_recall.rs',
      'crates/orangeagent-harness/src/tools/expand_span.rs',
      'crates/orangeagent-spine/src/memory_dir.rs',
    ],
  },
];

function git(args) {
  return execFileSync('git', args, {
    cwd: ORANGEAGENT_REPO_PATH,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

function countLines(text) {
  if (!text) return 0;
  // Count lines consistently with `wc -l` / standard editors
  const lines = text.split('\n');
  return text.endsWith('\n') ? lines.length - 1 : lines.length;
}

function main() {
  if (!fs.existsSync(ORANGEAGENT_REPO_PATH)) {
    throw new Error(`ORANGEAGENT_REPO_PATH not found: ${ORANGEAGENT_REPO_PATH}`);
  }

  const trackedFiles = Array.from(
    new Set(LESSONS_CONFIG.flatMap((l) => l.featuredFiles))
  ).sort();

  const manifestDir = path.join(ROOT_DIR, 'src', 'data', 'generated');
  const snapshotsDir = path.join(ROOT_DIR, 'public', 'data', 'snapshots');
  fs.mkdirSync(manifestDir, { recursive: true });
  fs.mkdirSync(snapshotsDir, { recursive: true });

  const manifestLessons = [];
  let prevLoc = -1;

  for (let i = 0; i < LESSONS_CONFIG.length; i++) {
    const cfg = LESSONS_CONFIG[i];

    // Resolve full commit SHA, date, and subject
    const metaRaw = git([
      'show',
      '-s',
      '--format=%H%n%h%n%cs%n%s',
      cfg.commit,
    ]).trim();
    const [fullCommit, commitShort, commitDate, commitSubject] =
      metaRaw.split('\n');

    // List all .rs files under crates/ at this commit
    const treeFilesRaw = git([
      'ls-tree',
      '-r',
      '--name-only',
      fullCommit,
      'crates/',
    ]).trim();
    const allRsFiles = treeFilesRaw
      ? treeFilesRaw
          .split('\n')
          .filter((f) => f.endsWith('.rs'))
      : [];
    const allRsSet = new Set(allRsFiles);

    // Validate all featuredFiles exist at this commit
    for (const featured of cfg.featuredFiles) {
      if (!allRsSet.has(featured)) {
        throw new Error(
          `Lesson ${cfg.id} (${cfg.commit}) missing featuredFile: ${featured}`
        );
      }
    }

    // Count cumulative Rust LOC across crates/**/*.rs
    let rustLoc = 0;
    for (const file of allRsFiles) {
      const content = git(['show', `${fullCommit}:${file}`]);
      rustLoc += countLines(content);
    }

    if (rustLoc <= prevLoc) {
      throw new Error(
        `Rust LOC did not strictly increase at ${cfg.id} (${cfg.commit}): ${rustLoc} <= ${prevLoc}`
      );
    }
    prevLoc = rustLoc;

    // Derive unique crates
    const crates = Array.from(
      new Set(
        allRsFiles
          .map((f) => f.split('/')[1])
          .filter(Boolean)
      )
    ).sort();

    // Derive tool count
    const harnessTools = allRsFiles.filter(
      (f) =>
        f.startsWith('crates/orangeagent-harness/src/tools/') &&
        !f.endsWith('/mod.rs')
    );
    let toolCount = harnessTools.length;
    if (allRsSet.has('crates/orangeagent-spine/src/memory_search.rs')) {
      toolCount += 1;
    }
    if (allRsSet.has('crates/orangeagent-harness/src/mcp/tools.rs')) {
      toolCount += 1;
    }

    // Extract available trackedFiles at this commit
    const snapshotFiles = {};
    const availableFiles = [];
    for (const tracked of trackedFiles) {
      if (allRsSet.has(tracked)) {
        const content = git(['show', `${fullCommit}:${tracked}`]);
        snapshotFiles[tracked] = {
          content,
          lines: countLines(content),
        };
        availableFiles.push(tracked);
      }
    }

    const snapshotPayload = {
      id: cfg.id,
      commit: fullCommit,
      featuredFiles: cfg.featuredFiles,
      files: snapshotFiles,
    };

    const snapshotPath = path.join(snapshotsDir, `${cfg.id}.json`);
    fs.writeFileSync(
      snapshotPath,
      JSON.stringify(snapshotPayload, null, 2) + '\n',
      'utf8'
    );
    const snapshotBytes = fs.statSync(snapshotPath).size;

    manifestLessons.push({
      id: cfg.id,
      index: i + 1,
      phase: cfg.phase,
      layer: cfg.layer,
      title: cfg.title,
      commit: fullCommit,
      commitShort,
      commitDate,
      commitSubject,
      rustLoc,
      crates,
      toolCount,
      featuredFiles: cfg.featuredFiles,
      availableFiles,
    });

    console.log(
      `${cfg.id} | ${commitShort} | ${commitDate} | LOC=${String(rustLoc).padStart(5)} | crates=${crates.length} | tools=${String(toolCount).padStart(2)} | tracked=${String(availableFiles.length).padStart(2)} | ${(snapshotBytes / 1024).toFixed(1)} KB`
    );
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    repoUrl: REPO_URL,
    trackedFiles,
    lessons: manifestLessons,
  };

  const manifestPath = path.join(manifestDir, 'manifest.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );
  console.log(`\nWrote ${manifestPath} (${manifestLessons.length} lessons, ${trackedFiles.length} tracked files).`);
}

main();
