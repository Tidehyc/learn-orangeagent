import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S03: LessonContent = {
  id: 's03',
  layer: 'L1',
  milestoneId: 's01',
  title: 'Streaming & Replay',
  subtitle: '字节级 SSE 增量解码、4 协议统一适配与确定性 VCR 录像回放：让网络流不撕裂 UTF-8，也能离线复现任意故障',
  motto: 'Stream byte-by-byte, replay deterministically — 真实流式输出与确定性回放同源。',
  oneLineInsight:
    '流式输出不只是为了打字机体验：把 4 家协议的 SSE 字节流标准化成统一的 7 种 StreamEvent，再用 VCR 录下真实磁带（含 429/529、溢出与流内错误），就能在不花 API 费用的前提下反复回归测试整个 Agent 内核。',
  keySymbols: ['LlmProvider', 'ProviderFamily', 'StreamEvent', 'SseLineDecoder', 'VcrProvider', 'VcrErrorKind', 'ErrorVerdict'],
  coreSkeleton: `// 先在字节层按 b'\\n' 切行并剥离可选 '\\r'，再解码 UTF-8，避免多字节中文被 TCP 分片撕裂
pub struct SseLineDecoder { buf: Vec<u8> }

impl SseLineDecoder {
    pub fn push_bytes(&mut self, chunk: &[u8]) -> Vec<String> { /* drain to b'\\n', strip '\\r', from_utf8_lossy */ }
    pub fn flush_remaining(&mut self) -> Option<String> { /* flush EOF tail */ }
}
// 4 个原生 Provider 与 VcrProvider 实现同一个 LlmProvider Trait（replay 时可用 --vcr-strict-hash 强校验 FNV-1a 指纹）`,
  simulator: {
    title: 'SSE 流式解码与 VCR 回放剧场',
    subtitle: '点击 Next，观察 TCP 分片如何安全拼成完整文本、ToolCallStart/ArgsDelta 增量，以及 VCR 故障注入与重放',
    stages: ['发起流式请求', '字节切行解码', '增量聚合 ToolCall', 'VCR 录制/故障注入', '确定性回放通过'],
    steps: [
      {
        id: 'stream-1',
        title: '1. 发起流式请求（4 协议统一适配）',
        caption: '上层 AgentLoop 只依赖 LlmProvider::stream(req, cancel)，不关心底层是 OpenAI Chat、OpenAI Responses、Anthropic、Gemini 还是 VCR 录像。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '分析 src/main.rs 的启动耗时并给出优化建议。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'Provider', value: 'LlmProvider::stream', tone: 'accent' },
          { label: '协议数', value: '4 种原生 + VCR', tone: 'default' },
          { label: '取消信号', value: 'CancellationToken', tone: 'default' },
        ],
        logLine: 'provider.stream(req, cancel) -> HTTP 200 text/event-stream',
      },
      {
        id: 'stream-2',
        title: '2. TCP 分片拆断中文 UTF-8 字节，SseLineDecoder 安全缓冲',
        caption: '如果直接对每个 TCP chunk 解码，跨分片的汉字会变成乱码。SseLineDecoder::push_bytes 先攒满整行 b\'\\n\'、去掉可选 \'\\r\'，再转为 UTF-8 字符串，被全部 4 个 provider 复用。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '分析 src/main.rs 的启动耗时并给出优化建议。',
          },
          {
            role: 'assistant',
            label: 'Assistant · StreamEvent::TextDelta',
            content: '正在检查启动路径（TCP 分片 #1+#2 合并解码无跨包撕裂）...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '分片边界', value: '先按 0x0A(\\n) 切行', tone: 'accent' },
          { label: 'UTF-8 安全', value: '无跨包撕裂', tone: 'success' },
          { label: '事件流', value: 'TextDelta', tone: 'default' },
        ],
        logLine: 'SseLineDecoder::push_bytes(chunk_1 + chunk_2) -> valid UTF-8 line',
      },
      {
        id: 'stream-3',
        title: '3. 增量聚合 ToolCall 参数并写入 VCR 磁带',
        caption: '模型先发出 ToolCallStart（index/id/name），再分多帧吐出 ToolCallArgsDelta 片段，末尾收束为 Usage 与 Done；录制模式下原始事件与错误一并落盘 JSONL。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'user',
            label: 'User',
            content: '分析 src/main.rs 的启动耗时并给出优化建议。',
          },
          {
            role: 'tool_use',
            label: 'Assistant · ToolCallStart + ArgsDelta',
            content: 'call_01: read(path = "src/main.rs")',
            isNew: true,
          },
        ],
        metrics: [
          { label: '聚合事件', value: 'ToolCallStart -> ArgsDelta -> Done', tone: 'accent' },
          { label: 'VCR 磁带', value: '已记录 cassette.jsonl', tone: 'success' },
          { label: 'Token Usage', value: '教学模拟示意（非实测基准）', tone: 'default' },
        ],
        logLine: 'VcrProvider::record appended interaction #1 (64-bit FNV-1a request_hash)',
      },
      {
        id: 'stream-4',
        title: '4. 离线回放 + 注入 429 RateLimited 故障验证退避与钳制',
        caption: 'CI 中切换为 VcrProvider（可选 --vcr-strict-hash），无需真实 API Key。磁带里可精确回放 VcrErrorKind::RateLimited { retry_after_ms }，配合上层 RecoveryState::compute_backoff_ms（上限钳制 60_000ms）验证重试逻辑。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'VCR · Fault Injection',
            content: 'VcrErrorKind::RateLimited { retry_after_ms: 200（示例）, message: "429 Too Many Requests" } -> 触发退避后第 2 次命中成功帧',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Replay Final',
            content: '已定位 src/main.rs 同步加载配置导致的阻塞（教学模拟示意，非实测基准；真实 CLI 冷启动见 s08），建议改为惰性初始化。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'API 花费', value: '$0.00（完全离线）', tone: 'success' },
          { label: '严格校验', value: '--vcr-strict-hash', tone: 'default' },
          { label: '故障覆盖', value: '5 类 VcrErrorKind', tone: 'accent' },
        ],
        logLine: 'VcrProvider::replay -> RateLimited -> retry ok -> StreamEvent::Done',
      },
    ],
  },
  problem: {
    summary:
      '真实 LLM API 是最不可控的外部依赖：网络抖动、多字节字符被 TCP 截断、限流 429、过载 529 和上下文溢出随时发生。没有专门的流式协议与回放层，Agent 很快会陷入两个困境：',
    painPoints: [
      '直接按 TCP chunk 解码 UTF-8，遇到中文或 Emoji 跨包时会被替换成乱码，甚至让 JSON 工具参数解析失败。',
      '不同厂商的 SSE 协议差异巨大（OpenAI Chat、OpenAI Responses、Anthropic Messages、Gemini 各有事件格式与缓存字段），业务层直接耦合会到处写分支。',
      '没有确定性录制回放时，为了测一次 429 退避、529 切换或上下文溢出压缩，必须真花钱调在线 API 且极难稳定复现。',
    ],
  },
  solution: {
    summary:
      '把“网络流解码”和“供应商协议翻译”收口到独立的 orangeagent-ai crate，并用同一个 LlmProvider Trait 统一 4 种原生协议与 VCR 回放：',
    keyIdeas: [
      '字节级 SseLineDecoder（全协议复用）：内部用 Vec<u8> 缓冲，先按 b\'\\n\' 切出完整行并剥离可选 \'\\r\'，再用 from_utf8_lossy 解码，EOF 时经 flush_remaining() 吐出残余帧。',
      '4 协议统一 StreamEvent + ErrorVerdict：OpenAiChat / OpenAiResponses / Anthropic / Gemini 各自消化差异，对外只吐出 7 种 StreamEvent（ThinkingDelta / ThinkingSignature / TextDelta / ToolCallStart / ToolCallArgsDelta / Usage / Done），并把 HTTP/SSE 错误统一映射为 ErrorVerdict 与 is_overloaded()（HTTP 529）；流式 delta 扣留（holdback）则由上层 orangeagent-core 的 buffer_deltas 负责。',
      'Retry-After 精确解析与上限钳制：parse_retry_after_ms 支持非负整数与小数秒（拒绝负数/NaN/inf），上层 RecoveryState::compute_backoff_ms 默认钳制在 60_000ms。',
      'VcrProvider 与严格指纹：对 ProviderRequest 做 64 位 FNV-1a 哈希匹配 JSONL 磁带，支持 RateLimited / ContextOverflow / Http / Network / Protocol 共 5 类 VcrErrorKind 及 --vcr-strict-hash。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 先切行、再解码：4 协议复用的字节级 SSE 解码器与防御性解析',
      filePath: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
      explanation:
        'SseLineDecoder::push_bytes 先把原始字节追加进 Vec<u8>，只提取完整 b\'\\n\' 之前的切片并剥离可选 \'\\r\' 再解码；EOF 通过 flush_remaining() 收尾。全部 4 个 provider 复用该解码器，但协议细节各自防御：openai_chat 用 deserialize_null_default 容忍网关返回 null choices/tool_calls 并以 [DONE] 终止；openai_responses 在 EOF 调 parser.flush() 保留带 \'\\r\' 末尾帧，设置 reasoning_effort 时省略 temperature；anthropic 通过 finish_eof 收尾、以 message_stop 终止、跳过空 tool_result 的 cache_control 并省略全空白 system；gemini 暂存 pending_usage 直至 finish_reason 或 EOF flush()。',
      pitfall:
        'openai_responses 与 gemini 会忽略 [DONE] 哨兵，只有 openai_chat 把它当作流终止信号；此外流内 JSON 错误没有 HTTP 响应头，因此分类时 retry_after_ms 为 None。',
    },
    {
      heading: '2. 跨协议统一的 Retry-After 解析与错误分类',
      filePath: 'crates/orangeagent-ai/src/providers/mod.rs',
      explanation:
        '4 个 HTTP provider 在收到非 2xx 响应时统一调用 parse_retry_after_ms(response.headers())，支持整数及小数秒（亚毫秒向上取整、溢出饱和、拒绝负数/NaN/inf）。error.rs 的 AiError::verdict() 将其映射为 ErrorVerdict（category / retryable / should_compress / retry_after_ms），AiError::is_overloaded() 识别 HTTP 529；上层 RecoveryState::compute_backoff_ms 再将延迟钳制到 max_retry_after_ms（默认 60_000ms）。',
      pitfall:
        '不要在协议层硬编码 sleep，也不要无上限信任服务端返回的 Retry-After（如 86400s）；上限钳制和可取消等待必须收口在 core 恢复状态机中。',
    },
    {
      heading: '3. 面向测试与评测的 VcrProvider 与 --vcr-strict-hash',
      filePath: 'crates/orangeagent-ai/src/vcr.rs',
      explanation:
        'VcrProvider 实现了完全相同的 LlmProvider Trait。fingerprint_request 直接序列化整个 ProviderRequest 并计算 64 位 FNV-1a 哈希（因 ProviderRequest 不含时间戳或随机请求 ID，无需额外剥离字段）。回放时开启 CLI 的 --vcr-strict-hash（默认 false）会强制要求 request_hash 与磁带一致。VcrErrorKind 支持 5 类故障录制（跳过 Authentication / InvalidRequest / Cancelled / Vcr）。',
      pitfall:
        '跨 Provider 回放或切换模型时不要跳过 sanitize_for_provider（types.rs）：同厂商保留 Thinking 签名，跨厂商剥离外部签名并丢弃纯签名空思考块，防止 HTTP 400。',
    },
  ],
  changesFromPrev: [
    '从早期双协议扩展为 OpenAiChat / OpenAiResponses / Anthropic / Gemini 4 种原生流式适配器，统一复用字节级 SseLineDecoder 与 parse_retry_after_ms。',
    '引入 VcrProvider、5 类 VcrErrorKind 与 --vcr-strict-hash，让后续主循环、压缩和恢复逻辑（含上层 buffer_deltas holdback）都能离线 0 成本回归。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行 orangeagent-ai 的 4 协议 SSE、Retry-After 小数秒与 VCR 回放测试：',
    commands: [
      'cd <orangeagent-repo-root>',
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
      'OpenAI Codex（`codex-rs`）把底层字节流解析和上层协议事件拆成了两层：底层 `codex-client/src/sse.rs` 中的 `sse_stream` 直接使用开源 crate `eventsource_stream::Eventsource` 包装 `ByteStream`，并在独立 `tokio::spawn` 任务里用 `tokio::time::timeout(idle_timeout, stream.next())` 监控每一帧的空闲超时，防止服务器静默挂死。',
      '上层 `codex-api/src/sse/responses.rs` 的 `spawn_response_stream` 则专门面向 OpenAI Responses API：在建立流时先从 HTTP 响应头提取 `x-codex-turn-state`（用于粘性路由）与限流快照（`parse_all_rate_limits`），再把 SSE JSON 帧解析成 `ResponseEvent` 推送到 `mpsc` 通道。',
      '相比之下，OrangeAgent 为了同时兼容 OpenAI Chat Completions 与 Anthropic Messages 协议，自己手写了极简的字节级 `SseLineDecoder`（不依赖 `eventsource_stream`），并把 `VcrProvider` 作为一等公民内建在 `orangeagent-ai` 里，方便在无网络环境下做确定性回归与故障注入。',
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
        dimension: 'SSE 帧解析',
        orangeAgent: '4 协议统一复用手写字节级 SseLineDecoder（push_bytes / flush_remaining，切行后解码）',
        codexCli: '基于 eventsource_stream + tokio::time::timeout 分块空闲超时检测',
      },
      {
        dimension: '目标协议',
        orangeAgent: '统一适配 4 种原生协议（OpenAI Chat / OpenAI Responses / Anthropic / Gemini）',
        codexCli: '深度绑定 OpenAI Responses API（提取 x-codex-turn-state 与 rate_limits 头）',
      },
      {
        dimension: '离线确定性回放',
        orangeAgent: '内建 VcrProvider + 5 类 VcrErrorKind + --vcr-strict-hash（支持初始/流内故障注入）',
        codexCli: '测试层通过 wiremock / mock server 模拟 HTTP SSE 响应',
      },
    ],
    tradeOffs: [
      'Codex 的 `sse_stream` + `idle_timeout` 在生产网络长连接下抗挂死能力很强，且紧贴 Responses API 的粘性状态头；',
      'OrangeAgent 内建 `VcrProvider` 让任何本地单测都能像读本地文件一样回放完整多轮对话与故障，大幅降低评测与回归成本。',
    ],
  },
  deepDive: {
    dataFlow: [
      'LlmProvider::stream 发起带 CancellationToken 的 HTTP POST 请求；非 2xx 时经 parse_retry_after_ms 与分类函数生成 AiError（上层 core 钳制 Retry-After 至默认 60_000ms）。',
      '字节流经 SseLineDecoder::push_bytes / flush_remaining 切行解码，由对应协议适配器解析为 7 种 StreamEvent（上层未完成 max_tokens 升级时以 buffer_deltas 扣留 delta）。',
      'VcrProvider 在录制时将 ProviderRequest 的 64 位 FNV-1a 指纹与事件/错误写入 JSONL，回放时按序重放并在 --vcr-strict-hash 下强校验指纹。',
    ],
    contracts: [
      {
        symbol: 'LlmProvider / ProviderFamily',
        kind: 'Trait',
        file: 'crates/orangeagent-ai/src/types.rs & providers/mod.rs',
        responsibility: '统一 OpenAiChat / OpenAiResponses / Anthropic / Gemini 与 VCR 的流式调用接口',
      },
      {
        symbol: 'SseLineDecoder',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
        responsibility: '4 协议复用的字节级切行解码器（push_bytes / flush_remaining）',
      },
      {
        symbol: 'parse_retry_after_ms',
        kind: 'Fn',
        file: 'crates/orangeagent-ai/src/providers/mod.rs',
        responsibility: '解析非负整数/小数秒 Retry-After HTTP 头（亚毫秒向上取整）',
      },
      {
        symbol: 'VcrProvider',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '基于 64 位 FNV-1a 请求哈希的确定性录制回放与故障注入（支持 strict_hash）',
      },
      {
        symbol: 'VcrErrorKind',
        kind: 'Enum',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '可序列化的 RateLimited / ContextOverflow / Http / Network / Protocol 5 类故障描述',
      },
    ],
    decisions: [
      {
        question: '为什么不直接对每个 reqwest Bytes chunk 调用 String::from_utf8_lossy？',
        choice: '先用 Vec<u8> 缓冲并按 b\'\\n\' 切出完整行、去掉可选 \'\\r\' 后再解码',
        rationale: '多字节 UTF-8 字符在 TCP 层可能被拆成两个 chunk，先按字节切行可避免跨包字符被撕裂成 U+FFFD。',
        tradeOff: '需要维护一个轻量的行缓冲状态机及 EOF flush_remaining()，并在各协议上分别处理 [DONE] / EOF 语义。',
      },
    ],
  },
};
