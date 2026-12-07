export const CODEX_PINNED_COMMIT = '474d0572d3bd0ae6f75a88d350a17180ca628e74';
export const CODEX_PINNED_DATE = '2026-12-07';

export function codexBlobUrl(codexRsRelPath: string): string {
  const clean = codexRsRelPath.replace(/^\/+/, '');
  return `https://github.com/openai/codex/blob/${CODEX_PINNED_COMMIT}/${clean}`;
}

export const CODEX_VERIFIED_PATHS = {
  s01: [
    'codex-rs/codex-client/src/sse.rs',
    'codex-rs/codex-api/src/sse/responses.rs',
    'codex-rs/codex-api/src/endpoint/responses.rs',
  ],
  s02: [
    'codex-rs/core/src/codex_thread.rs',
    'codex-rs/protocol/src/items.rs',
  ],
  s03: [
    'codex-rs/apply-patch/src/lib.rs',
    'codex-rs/core/src/apply_patch.rs',
    'codex-rs/shell-command/src/lib.rs',
  ],
  s04: [
    'codex-rs/rollout/src/lib.rs',
  ],
  s05: [
    'codex-rs/core/src/client.rs',
    'codex-rs/model-provider/src/lib.rs',
  ],
  s06: [
    'codex-rs/core/src/codex_thread.rs',
    'codex-rs/async-utils/src/lib.rs',
  ],
  s07: [
    'codex-rs/state/src/lib.rs',
    'codex-rs/memories/src/lib.rs',
  ],
  s08: [
    'codex-rs/core/src/compact.rs',
    'codex-rs/core/src/compact_remote_history.rs',
  ],
  s09: [
    'codex-rs/linux-sandbox/src/bwrap.rs',
    'codex-rs/linux-sandbox/src/seccomp.rs',
    'codex-rs/core/src/sandboxing/mod.rs',
  ],
  s10: [
    'codex-rs/execpolicy/src/lib.rs',
    'codex-rs/protocol/src/approvals.rs',
  ],
  s11: [
    'codex-rs/tui/src/app.rs',
    'codex-rs/git-utils/src/lib.rs',
  ],
  s12: [
    'codex-rs/core/src/codex_delegate.rs',
    'codex-rs/worktree/src/lib.rs',
  ],
  s13: [
    'codex-rs/skills/src/lib.rs',
    'codex-rs/hooks/src/lib.rs',
    'codex-rs/rmcp-client/src/lib.rs',
  ],
  s14: [
    'codex-rs/app-server/src/lib.rs',
    'codex-rs/app-server-daemon/src/lib.rs',
  ],
} as const;
