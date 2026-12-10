import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S03: LessonContent = {
  id: 's03',
  layer: 'L1',
  milestoneId: 's01',
  title: 'Streaming & Replay',
  subtitle: '字节级 SSE 增量解码与确定性 VCR 录像回放：让网络流既不撕裂 UTF-8，也能 0 费用离线复现任意故障',
  motto: 'Stream byte-by-byte, replay deterministically — 真实流式输出与确定性回放同源。',
  oneLineInsight:
    '流式输出不只是为了打字机体验：把 SSE 字节流标准化成统一的 StreamEvent，再用 VCR 录下真实磁带（含 429 限流与上下文溢出故障），就能在不花一分钱 API 费用的前提下反复回归测试整个 Agent 内核。',
  keySymbols: ['LlmProvider', 'StreamEvent', 'SseLineDecoder', 'VcrProvider', 'VcrErrorKind'],
  coreSkeleton: `// 先在字节层按 \\n 切行，再解码 UTF-8，避免多字节中文被 TCP 分片撕裂
pub struct SseLineDecoder { buf: Vec<u8> }

impl SseLineDecoder {
    pub fn push_bytes(&mut self, chunk: &[u8]) -> Vec<String> {
        self.buf.extend_from_slice(chunk);
        drain_complete_lines(&mut self.buf)
    }
}
// VcrProvider 实现同一个 LlmProvider Trait：既可录制真实请求，也能离线按 FNV-1a 键回放`,
  simulator: {
    title: 'SSE 流式解码与 VCR 回放剧场',
    subtitle: '点击 Next，观察 TCP 分片如何被安全拼成完整文本、ToolCall 增量，以及 VCR 故障注入与重放',
    stages: ['发起流式请求', '字节切行解码', '增量聚合 ToolCall', 'VCR 录制/故障注入', '确定性回放通过'],
    steps: [
      {
        id: 'stream-1',
        title: '1. 发起流式请求（OpenAI / Anthropic 统一适配）',
        caption: '上层 AgentLoop 只依赖 LlmProvider::stream(req, cancel)，不关心底层是 OpenAI Chat、Anthropic 还是 VCR 录像。',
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
          { label: '取消信号', value: 'CancellationToken', tone: 'default' },
          { label: '状态', value: 'SSE 连接已建立', tone: 'default' },
        ],
        logLine: 'provider.stream(req, cancel) -> HTTP 200 text/event-stream',
      },
      {
        id: 'stream-2',
        title: '2. TCP 分片拆断中文 UTF-8 字节，SseLineDecoder 安全缓冲',
        caption: '如果直接对每个 TCP chunk 调 from_utf8_lossy，跨分片的汉字会变成乱码（U+FFFD）。SseLineDecoder 先攒满整行 \\n 再解码 UTF-8。',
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
            content: '正在检查启动路径（TCP 分片 #1+#2 合并解码无乱码）...',
            isNew: true,
          },
        ],
        metrics: [
          { label: '分片边界', value: '先按 0x0A(\\n) 切行', tone: 'accent' },
          { label: 'UTF-8 安全', value: '0 个乱码字符', tone: 'success' },
          { label: '事件流', value: 'TextDelta', tone: 'default' },
        ],
        logLine: 'SseLineDecoder::push_bytes(chunk_1 + chunk_2) -> valid UTF-8 line',
      },
      {
        id: 'stream-3',
        title: '3. 增量聚合 ToolCall 参数并写入 VCR 磁带',
        caption: '模型分多帧吐出工具名（ToolCallStart）与 JSON 参数片段（ToolCallArgsDelta），适配器流式产出并在 Done 时收口；若开启录制模式，原始事件与 Usage 一并落盘。',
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
          { label: '聚合事件', value: 'ToolCallStart/ArgsDelta -> Done', tone: 'accent' },
          { label: 'VCR 磁带', value: '已记录 cassette.jsonl', tone: 'success' },
          { label: 'Token Usage', value: 'in: 412 / out: 38', tone: 'default' },
        ],
        logLine: 'VcrProvider::record appended interaction #1 (FNV-1a request hash)',
      },
      {
        id: 'stream-4',
        title: '4. 离线回放 + 注入 429 RateLimited 故障验证退避逻辑',
        caption: 'CI 中切换为 VcrProvider，无需真实 API Key。磁带里可精确回放 VcrErrorKind::RateLimited { retry_after_ms: 200 }，验证重试与恢复。',
        activeStageIndex: 3,
        messages: [
          {
            role: 'system',
            label: 'VCR · Fault Injection',
            content: 'VcrErrorKind::RateLimited { retry_after_ms: 200, message: "429 Too Many Requests" } -> 触发指数退避后第 2 次命中成功帧',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'Assistant · Replay Final',
            content: '已定位 src/main.rs 同步加载配置导致的 180ms 阻塞，建议改为惰性初始化。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'API 花费', value: '$0.00（完全离线）', tone: 'success' },
          { label: '确定性', value: '100% 可复现', tone: 'success' },
          { label: '故障覆盖', value: '429 / Overflow / Network', tone: 'accent' },
        ],
        logLine: 'VcrProvider::replay -> RateLimited -> retry ok -> StreamEvent::Done',
      },
    ],
  },
  problem: {
    summary:
      '真实 LLM API 是最不可控的外部依赖：网络抖动、多字节字符被 TCP 截断、限流 429 和上下文溢出随时发生。没有专门的流式协议与回放层，Agent 很快会陷入三个困境：',
    painPoints: [
      '直接按 TCP chunk 解码 UTF-8，遇到中文或 Emoji 跨包时会被替换成乱码（U+FFFD），甚至让 JSON 工具参数解析失败。',
      '不同厂商的 SSE 协议差异巨大（OpenAI Chat、Anthropic Messages 各自一套事件格式），业务层直接耦合会到处写分支。',
      '没有确定性录制回放时，为了测一次 429 退避或上下文溢出压缩，必须真花钱调在线 API 且极难稳定复现。',
    ],
  },
  solution: {
    summary:
      '把“网络流解码”和“供应商协议翻译”收口到独立的 orangeagent-ai crate，并用同一个 LlmProvider Trait 统一真实请求与 VCR 回放：',
    keyIdeas: [
      '字节级 SseLineDecoder：内部维护 Vec<u8> 缓冲区，严格先按 0x0A（\\n）切出完整行，再做 UTF-8 解码与 SSE data: 解析，彻底杜绝跨包汉字撕裂。',
      '统一 StreamEvent 协议：OpenAiChatProvider 与 AnthropicProvider 在内部消化各自 SSE 差异，对外只吐出 TextDelta / ToolCallStart / ToolCallArgsDelta / Done / Usage。',
      'VcrProvider 与故障注入：用 FNV-1a 对请求规范化哈希后匹配 JSONL 磁带，原生支持录制 RateLimited / ContextOverflow / Network 等 VcrErrorKind。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 先切行、再解码：字节级 SSE 解码器',
      filePath: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
      explanation:
        'reqwest 返回的每个 Bytes chunk 长度完全随机，可能恰好切在一个 3 字节中文字符的中间。SseLineDecoder 先把原始字节追加进 Vec<u8>，只提取完整 \\n 之前的切片去转 UTF-8，剩余半截字节留在缓冲区等待下一个 chunk。',
      pitfall:
        '注意兼容 \\r\\n（CRLF）行尾与空行事件分隔符；同时要对 SSE 帧里的 [DONE] 哨兵做显式终止处理。',
    },
    {
      heading: '2. 面向测试与评测的 VcrProvider',
      filePath: 'crates/orangeagent-ai/src/vcr.rs',
      explanation:
        'VcrProvider 实现了完全相同的 LlmProvider Trait。录制模式下它会透传真实 Provider 的 StreamEvent 并把请求指纹与事件序列写入 JSONL 磁带；回放模式下直接按序吐出事件，还能把 AiError::RateLimited 等异常序列化进磁带精准复现。',
      pitfall:
        '录制磁带时要剥离时间戳或随机请求 ID 等易变字段再计算 FNV-1a 指纹，否则重放时请求哈希对不上。',
    },
    {
      heading: '3. 跨 Provider 的消息清洗（sanitize_for_provider）',
      filePath: 'crates/orangeagent-ai/src/types.rs',
      explanation:
        '当会话中途从 Anthropic 切换到 OpenAI（如主模型切备用模型）时，thinking block 或 provider 专属字段会导致对端报 400。orangeagent-ai 在发送前自动做消息规范化清洗。',
      pitfall:
        '不要在回放时跳过清洗逻辑，否则线上切模型时的兼容性问题无法在 VCR 测试中提前暴露。',
    },
  ],
  changesFromPrev: [
    '补齐第 1 阶段最底层的通信地基：字节级 SseLineDecoder 与 OpenAI/Anthropic 双协议流式适配器。',
    '引入 VcrProvider 与 VcrErrorKind，让后续所有主循环、压缩和重试逻辑都能离线 0 成本回归。',
  ],
  tryIt: {
    description: '运行 orangeagent-ai 的 SSE 跨包 UTF-8 测试与 VCR 故障回放测试：',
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
        orangeAgent: '手写字节级 SseLineDecoder（先按 \\n 切行再解码 UTF-8）',
        codexCli: '基于 eventsource_stream + tokio::time::timeout 分块空闲超时检测',
      },
      {
        dimension: '目标协议',
        orangeAgent: '统一适配 OpenAI Chat Completions 与 Anthropic Messages',
        codexCli: '深度绑定 OpenAI Responses API（提取 x-codex-turn-state 与 rate_limits 头）',
      },
      {
        dimension: '离线确定性回放',
        orangeAgent: '内建 VcrProvider + VcrErrorKind（支持 429/Overflow 故障注入）',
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
      'LlmProvider::stream 发起带 CancellationToken 的 HTTP POST 请求并拿回字节流。',
      'SseLineDecoder 按 \\n 切出完整行并转为 UTF-8，交由 Provider 适配器解析成统一 StreamEvent。',
      'VcrProvider 在录制时将请求指纹与事件/错误写入 JSONL，回放时按 FNV-1a 指纹直接重放。',
    ],
    contracts: [
      {
        symbol: 'LlmProvider',
        kind: 'Trait',
        file: 'crates/orangeagent-ai/src/providers/mod.rs',
        responsibility: '统一所有模型供应商与 VCR 回放器的流式调用接口',
      },
      {
        symbol: 'SseLineDecoder',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
        responsibility: '字节级缓冲切行与 UTF-8 安全解码，防止跨包字符撕裂',
      },
      {
        symbol: 'VcrProvider',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '基于 FNV-1a 请求哈希的确定性录制回放与故障注入',
      },
      {
        symbol: 'VcrErrorKind',
        kind: 'Enum',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '可序列化的 429 / ContextOverflow / Http / Network 故障描述',
      },
    ],
    decisions: [
      {
        question: '为什么不直接对每个 reqwest Bytes chunk 调用 String::from_utf8_lossy？',
        choice: '先用 Vec<u8> 缓冲并按 0x0A(\\n) 切出完整行后再解码 UTF-8',
        rationale: '多字节 UTF-8 字符（如中文注释、代码符号）在 TCP 层可能被拆成两个 chunk，直接解码会产生不可逆的 U+FFFD 乱码。',
        tradeOff: '需要维护一个轻量的行缓冲状态机，但换来 100% 的字节边界安全。',
      },
    ],
  },
};
