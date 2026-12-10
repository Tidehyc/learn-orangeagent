import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S03: LessonContent = {
  id: 's03',
  layer: 'L1',
  milestoneId: 's01',
  title: 'Streaming & Replay',
  subtitle: 'Byte-level incremental SSE decoding & deterministic VCR cassette replay: never tear UTF-8 across packets, and reproduce any failure offline at $0 cost',
  motto: 'Stream byte-by-byte, replay deterministically — live streaming and deterministic replay share one source.',
  oneLineInsight:
    'Streaming is not just for a typewriter UX: normalize SSE byte streams into a unified StreamEvent, then record real cassettes (including 429 rate limits and context-overflow faults) with VCR so you can regression-test the entire Agent kernel offline without spending a cent on API calls.',
  keySymbols: ['LlmProvider', 'StreamEvent', 'SseLineDecoder', 'VcrProvider', 'VcrErrorKind'],
  coreSkeleton: `// Split lines by \\n at the byte level before decoding UTF-8 to avoid tearing multi-byte characters across TCP chunks
pub struct SseLineDecoder { buf: Vec<u8> }

impl SseLineDecoder {
    pub fn push_bytes(&mut self, chunk: &[u8]) -> Vec<String> {
        self.buf.extend_from_slice(chunk);
        drain_complete_lines(&mut self.buf)
    }
}
// VcrProvider implements the same LlmProvider trait: it can both record live requests and replay offline by FNV-1a key`,
  simulator: {
    title: 'SSE Streaming Decoder & VCR Replay Theater',
    subtitle: 'Click Next to watch TCP chunks safely reassemble into UTF-8 text, incremental ToolCalls, and VCR fault injection & replay',
    stages: ['Send Stream Request', 'Byte-Level Line Split', 'Incremental ToolCall', 'VCR Record / Fault Inject', 'Deterministic Replay Pass'],
    steps: [
      {
        id: 'stream-1',
        title: '1. Initiate streaming request (OpenAI / Anthropic unified adapter)',
        caption: 'The upper AgentLoop only depends on LlmProvider::stream(req, cancel), agnostic to whether the backend is OpenAI Chat, Anthropic, or a VCR cassette.',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Analyze startup latency in src/main.rs and suggest optimizations.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Provider', value: 'LlmProvider::stream', tone: 'accent' },
          { label: 'Cancel Signal', value: 'CancellationToken', tone: 'default' },
          { label: 'Status', value: 'SSE stream opened', tone: 'default' },
        ],
        logLine: 'provider.stream(req, cancel) -> HTTP 200 text/event-stream',
      },
      {
        id: 'stream-2',
        title: '2. TCP chunk splits multi-byte UTF-8; SseLineDecoder buffers safely',
        caption: 'Calling from_utf8_lossy on each raw TCP chunk turns split multi-byte characters into U+FFFD garbage. SseLineDecoder buffers until a full \\n before decoding UTF-8.',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Analyze startup latency in src/main.rs and suggest optimizations.',
          },
          {
            role: 'assistant',
            label: 'Assistant · StreamEvent::TextDelta',
            content: 'Inspecting startup path (TCP chunk #1+#2 merged cleanly with zero garbled bytes)...',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Chunk Boundary', value: 'Split by 0x0A (\\n) first', tone: 'accent' },
          { label: 'UTF-8 Safety', value: '0 garbled characters', tone: 'success' },
          { label: 'Event Stream', value: 'TextDelta', tone: 'default' },
        ],
        logLine: 'SseLineDecoder::push_bytes(chunk_1 + chunk_2) -> valid UTF-8 line',
      },
      {
        id: 'stream-3',
        title: '3. Incrementally aggregate ToolCall args and write VCR cassette',
        caption: 'The model streams tool names (ToolCallStart) and JSON argument fragments (ToolCallArgsDelta) across frames before Done; in record mode, raw events and Usage are persisted to disk.',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: 'Analyze startup latency in src/main.rs and suggest optimizations.',
          },
          {
            role: 'tool_use',
            label: 'Assistant · ToolCallStart + ArgsDelta',
            content: 'call_01: read(path = "src/main.rs")',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Aggregated Event', value: 'ToolCallStart/ArgsDelta -> Done', tone: 'accent' },
          { label: 'VCR Cassette', value: 'Recorded to cassette.jsonl', tone: 'success' },
          { label: 'Token Usage', value: 'in: 412 / out: 38', tone: 'default' },
        ],
        logLine: 'VcrProvider::record appended interaction #1 (FNV-1a request hash)',
      },
      {
        id: 'stream-4',
        title: '4. Offline replay + inject 429 RateLimited fault to verify backoff',
        caption: 'In CI, swap in VcrProvider with no API key required. Cassettes deterministically replay VcrErrorKind::RateLimited { retry_after_ms: 200 } to test retry and recovery.',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'VCR · Fault Injection',
            content: 'VcrErrorKind::RateLimited { retry_after_ms: 200, message: "429 Too Many Requests" } -> exponential backoff succeeded on attempt #2',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Replay Final',
            content: 'Located 180ms synchronous config load blocking src/main.rs; recommend switching to lazy initialization.',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'API Cost', value: '$0.00 (100% offline)', tone: 'success' },
          { label: 'Determinism', value: '100% reproducible', tone: 'success' },
          { label: 'Fault Coverage', value: '429 / Overflow / Network', tone: 'accent' },
        ],
        logLine: 'VcrProvider::replay -> RateLimited -> retry ok -> StreamEvent::Done',
      },
    ],
  },
  problem: {
    summary:
      'Live LLM APIs are the most unpredictable external dependency: network jitter, multi-byte characters split across TCP packets, 429 rate limits, and context overflows happen anytime. Without a dedicated streaming and replay layer, an Agent quickly runs into three traps:',
    painPoints: [
      'Decoding UTF-8 per raw TCP chunk replaces split CJK characters or Emoji with U+FFFD garbage, even breaking JSON tool-argument parsing.',
      'Vendor SSE protocols differ wildly (OpenAI Chat vs. Anthropic Messages); coupling business logic directly scatters branches everywhere.',
      'Without deterministic record-and-replay, testing 429 backoff or context-overflow compaction requires spending real money on live APIs and is nearly impossible to reproduce reliably.',
    ],
  },
  solution: {
    summary:
      'Isolate "network stream decoding" and "provider protocol translation" into a standalone orangeagent-ai crate, unifying live requests and VCR replay behind one LlmProvider trait:',
    keyIdeas: [
      'Byte-level SseLineDecoder: maintains an internal Vec<u8> buffer, splitting complete lines strictly on 0x0A (\\n) before UTF-8 decoding and SSE data: parsing, eliminating cross-packet character tearing.',
      'Unified StreamEvent protocol: OpenAiChatProvider and AnthropicProvider absorb vendor SSE differences internally and emit only TextDelta / ToolCallStart / ToolCallArgsDelta / Done / Usage.',
      'VcrProvider & fault injection: normalizes requests into FNV-1a hashes to match JSONL cassettes, natively supporting recorded RateLimited / ContextOverflow / Network VcrErrorKinds.',
    ],
  },
  walkthrough: [
    {
      heading: '1. Split lines first, decode second: byte-level SSE decoder',
      filePath: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
      explanation:
        'Each Bytes chunk from reqwest has an arbitrary length and can cut right through the middle of a 3-byte UTF-8 character. SseLineDecoder appends raw bytes into Vec<u8> and only converts slices up to a complete \\n to UTF-8, holding trailing partial bytes for the next chunk.',
      pitfall:
        'Handle both \\r\\n (CRLF) line endings and blank-line event delimiters; also explicitly terminate on the SSE [DONE] sentinel.',
    },
    {
      heading: '2. Test- and eval-oriented VcrProvider',
      filePath: 'crates/orangeagent-ai/src/vcr.rs',
      explanation:
        'VcrProvider implements the exact same LlmProvider trait. In record mode it passes through live StreamEvents while writing request fingerprints and event sequences to a JSONL cassette; in replay mode it replays events in order and can reproduce serialized errors like AiError::RateLimited.',
      pitfall:
        'Strip volatile fields such as timestamps or random request IDs before computing the FNV-1a fingerprint during recording, or replay hashes will miss.',
    },
    {
      heading: '3. Cross-provider message sanitization (sanitize_for_provider)',
      filePath: 'crates/orangeagent-ai/src/types.rs',
      explanation:
        'When a session fails over mid-run from Anthropic to OpenAI (e.g., primary to fallback model), thinking blocks or provider-specific fields trigger HTTP 400 errors. orangeagent-ai automatically normalizes and scrubs messages before sending.',
      pitfall:
        'Never skip sanitization during replay, or cross-model failover compatibility bugs will stay hidden from VCR tests.',
    },
  ],
  changesFromPrev: [
    'Completed the foundational Phase-1 communication layer: byte-level SseLineDecoder and dual OpenAI/Anthropic streaming adapters.',
    'Introduced VcrProvider and VcrErrorKind so all downstream loop, compaction, and retry logic can be regression-tested offline at zero cost.',
  ],
  tryIt: {
    description: 'Run orangeagent-ai’s cross-packet UTF-8 SSE tests and VCR fault-replay tests:',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-ai',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/codex-client/src/sse.rs',
      'codex-rs/codex-api/src/sse/responses.rs',
    ],
    keySymbols: [
      'sse_stream',
      'spawn_response_stream',
      'ResponseEvent',
      'StreamError',
    ],
    githubLinks: [
      {
        label: 'codex-rs/codex-client/src/sse.rs',
        url: codexBlobUrl('codex-rs/codex-client/src/sse.rs'),
      },
      {
        label: 'codex-rs/codex-api/src/sse/responses.rs',
        url: codexBlobUrl('codex-rs/codex-api/src/sse/responses.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex (`codex-rs`) splits low-level byte stream parsing and upper-level protocol events into two layers: `sse_stream` in `codex-client/src/sse.rs` wraps `ByteStream` with the open-source `eventsource_stream::Eventsource` crate inside a spawned `tokio::spawn` task, using `tokio::time::timeout(idle_timeout, stream.next())` per frame to guard against silent server hangs.',
      'Above it, `spawn_response_stream` in `codex-api/src/sse/responses.rs` targets the OpenAI Responses API: it extracts `x-codex-turn-state` (for sticky routing) and rate-limit snapshots (`parse_all_rate_limits`) from HTTP response headers before parsing SSE JSON frames into `ResponseEvent`s over an `mpsc` channel.',
      'By contrast, to support both OpenAI Chat Completions and Anthropic Messages uniformly, OrangeAgent hand-writes a minimal byte-level `SseLineDecoder` (without `eventsource_stream`) and builds `VcrProvider` as a first-class citizen inside `orangeagent-ai` for deterministic offline regression and fault injection.',
    ],
    codexSnippet: {
      filename: 'codex-rs/codex-client/src/sse.rs',
      code: `pub fn sse_stream(
    stream: ByteStream,
    idle_timeout: Duration,
    tx: mpsc::Sender<Result<String, StreamError>>,
) {
    tokio::spawn(async move {
        let mut stream = stream
            .map(|res| res.map_err(|e| StreamError::Stream(e.to_string())))
            .eventsource();

        loop {
            match timeout(idle_timeout, stream.next()).await {
                Ok(Some(Ok(ev))) => {
                    if tx.send(Ok(ev.data.clone())).await.is_err() {
                        return;
                    }
                }
                Ok(Some(Err(e))) => { /* forward StreamError::Stream */ return; }
                Ok(None) => { /* stream closed before completion */ return; }
                Err(_) => { let _ = tx.send(Err(StreamError::Timeout)).await; return; }
            }
        }
    });
}`,
    },
    architectureContrast: [
      {
        dimension: 'SSE Frame Parsing',
        orangeAgent: 'Hand-written byte-level SseLineDecoder (split \\n first, then decode UTF-8)',
        codexCli: 'eventsource_stream + tokio::time::timeout per-chunk idle timeout detection',
      },
      {
        dimension: 'Target Protocol',
        orangeAgent: 'Unified adapter for OpenAI Chat Completions & Anthropic Messages',
        codexCli: 'Deeply coupled to OpenAI Responses API (extracting x-codex-turn-state & rate_limits headers)',
      },
      {
        dimension: 'Offline Deterministic Replay',
        orangeAgent: 'Built-in VcrProvider + VcrErrorKind (supports 429/Overflow fault injection)',
        codexCli: 'Test layer simulates HTTP SSE responses via wiremock / mock server',
      },
    ],
    tradeOffs: [
      'Codex’s `sse_stream` + `idle_timeout` is highly resilient against stalled production long-lived connections and integrates tightly with Responses API sticky-state headers;',
      'OrangeAgent’s built-in `VcrProvider` lets any local unit test replay full multi-turn conversations and faults like reading a local file, slashing eval and regression costs.',
    ],
  },
  deepDive: {
    dataFlow: [
      'LlmProvider::stream issues an HTTP POST with a CancellationToken and receives a byte stream.',
      'SseLineDecoder splits complete lines on \\n, decodes UTF-8, and hands them to the Provider adapter to emit unified StreamEvents.',
      'VcrProvider writes request fingerprints and events/errors to JSONL during recording, and replays directly by FNV-1a fingerprint during replay.',
    ],
    contracts: [
      {
        symbol: 'LlmProvider',
        kind: 'Trait',
        file: 'crates/orangeagent-ai/src/providers/mod.rs',
        responsibility: 'Unified streaming invocation interface for all model providers and VCR replay',
      },
      {
        symbol: 'SseLineDecoder',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
        responsibility: 'Byte-level line buffering and UTF-8-safe decoding to prevent cross-packet character tearing',
      },
      {
        symbol: 'VcrProvider',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: 'FNV-1a request-hash deterministic record/replay and fault injection',
      },
      {
        symbol: 'VcrErrorKind',
        kind: 'Enum',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: 'Serializable 429 / ContextOverflow / Http / Network fault descriptions',
      },
    ],
    decisions: [
      {
        question: 'Why not call String::from_utf8_lossy directly on each reqwest Bytes chunk?',
        choice: 'Buffer in Vec<u8> and split complete lines on 0x0A (\\n) before decoding UTF-8',
        rationale: 'Multi-byte UTF-8 characters (such as CJK comments or code symbols) can be split across two TCP chunks; decoding prematurely produces irreversible U+FFFD replacement characters.',
        tradeOff: 'Requires maintaining a lightweight line-buffer state machine, in exchange for 100% byte-boundary safety.',
      },
    ],
  },
};
