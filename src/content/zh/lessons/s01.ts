import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S01: LessonContent = {
  id: 's01',
  layer: 'L1',
  title: '流式协议地基与确定性 VCR',
  subtitle: '用 tagged enum 屏蔽多厂商线格式差异，用 UTF-8 安全 SSE 解码与 FNV-1a VCR 实现零 Token 离线测试',
  oneLineInsight:
    '把协议怪癖封死在 Provider 适配器边界内，用确定性 VCR 把不稳定的外部 LLM 网络变成可秒级回归的单元测试。',
  keySymbols: [
    'ContentBlock',
    'StreamEvent',
    'SseLineDecoder',
    'OpenAiChatProvider',
    'VcrProvider',
    'fingerprint_request',
  ],
  stepper: {
    title: 'SSE 分片增量解析与 VCR 确定性回放',
    subtitle: '观察跨 TCP 包的中文 UTF-8 字节如何被安全重组，以及 VCR 如何用 FNV-1a 指纹零 Token 回放',
    nodes: [
      { id: 'req', label: 'ProviderRequest', sublabel: 'types.rs', kind: 'input', x: 20, y: 30, w: 145, h: 54 },
      { id: 'vcr', label: 'VcrProvider', sublabel: 'FNV-1a hash', kind: 'store', x: 200, y: 30, w: 145, h: 54 },
      { id: 'wire', label: 'HTTP / SSE 字节流', sublabel: 'rustls-tls', kind: 'llm', x: 380, y: 30, w: 150, h: 54 },
      { id: 'decoder', label: 'SseLineDecoder', sublabel: 'Vec<u8> 行切分', kind: 'engine', x: 200, y: 150, w: 155, h: 54 },
      { id: 'parser', label: 'parse_sse_line', sublabel: 'convert_chunk', kind: 'guard', x: 390, y: 150, w: 150, h: 54 },
      { id: 'out', label: 'EventStream', sublabel: 'StreamEvent', kind: 'output', x: 565, y: 90, w: 135, h: 54 },
    ],
    edges: [
      { id: 'e1', from: 'req', to: 'vcr', label: 'fingerprint' },
      { id: 'e2', from: 'vcr', to: 'wire', label: 'Record' },
      { id: 'e3', from: 'wire', to: 'decoder', label: 'TCP chunks' },
      { id: 'e4', from: 'decoder', to: 'parser', label: 'UTF-8 line' },
      { id: 'e5', from: 'parser', to: 'out', label: 'events' },
      { id: 'e6', from: 'vcr', to: 'out', label: 'Replay' },
    ],
    steps: [
      {
        id: 'step-1',
        title: '请求归一化与 FNV-1a 指纹计算',
        caption: '上层构造统一的 ProviderRequest；VcrProvider 用固定种子 FNV-1a 计算 64 位稳定指纹，避免 Rust 默认随机 Hasher 跨进程漂移。',
        activeNodes: ['req', 'vcr'],
        activeEdges: ['e1'],
        stateTitle: 'Request & VCR Fingerprint',
        stateCards: [
          { label: 'sanitize_for_provider', value: 'Target = OpenAiChat（剥离异构签名）', tone: 'accent' },
          { label: 'stream_options', value: '{ "include_usage": true }', tone: 'default' },
          { label: 'FNV-1a request_hash', value: 'cbf29ce484222325 -> 0x9f3a...1c4b', tone: 'success' },
        ],
        logLine: 'vcr::fingerprint_request(&req) -> 9f3a81e044d21c4b',
      },
      {
        id: 'step-2',
        title: 'TCP 分片劈开多字节 UTF-8 字符',
        caption: '网络分包 #1 恰好在中文“你”（0xE4 0xBD 0xA0）的第 1 字节后截断，SseLineDecoder 不急于转 UTF-8，而是先暂存字节缓冲。',
        activeNodes: ['wire', 'decoder'],
        activeEdges: ['e3'],
        stateTitle: 'SseLineDecoder Byte Buffer',
        stateCards: [
          { label: 'TCP Chunk #1 (raw bytes)', value: 'b"data: {\\"content\\":\\"\\xe4" (缺 2 字节)', tone: 'warning' },
          { label: 'buf.position(|&b| b == b\'\\n\')', value: 'None（等待完整换行符）', tone: 'default' },
          { label: '已产出整行', value: '[] (0 lines — 零乱码)', tone: 'success' },
        ],
        logLine: 'decoder.push_bytes(chunk_1) -> Vec::new()',
      },
      {
        id: 'step-3',
        title: '遇到 \\n 安全切行并剥离 \\r',
        caption: '分包 #2 补齐剩余字节与 \\r\\n；因为 UTF-8 多字节后续字节恒 >= 0x80，绝不会碰撞 ASCII 0x0A，切行后解码 100% 安全。',
        activeNodes: ['decoder', 'parser'],
        activeEdges: ['e4'],
        stateTitle: 'Line Flush & JSON Chunk Parse',
        stateCards: [
          { label: 'TCP Chunk #2', value: 'b"\\xbd\\xa0好\\"}\\r\\ndata: [DONE]\\n"', tone: 'default' },
          { label: 'Decoded UTF-8 Line', value: 'data: {"choices":[{"delta":{"content":"你好"}}]}', tone: 'success' },
          { label: 'parse_sse_line', value: '[TextDelta { text: "你好" }]', tone: 'accent' },
        ],
        logLine: 'parse_sse_line -> Ok(Some([TextDelta("你好")]))',
      },
      {
        id: 'step-4',
        title: '单 Chunk 拆多事件 + VCR 录制落盘',
        caption: '当 SSE 同时携带 ToolCallStart 与首片 arguments、或携带 cached_tokens 的 Usage 时，convert_chunk 拆出 Vec<StreamEvent> 并经 VecDeque 逐个吐出，同时追加写入 JSONL 磁带。',
        activeNodes: ['parser', 'out', 'vcr'],
        activeEdges: ['e5', 'e6'],
        stateTitle: 'EventStream & Cassette Replay',
        stateCards: [
          { label: 'StreamEvent Queue', value: 'ToolCallStart(read) -> ToolCallArgsDelta -> Usage(cached=850)', tone: 'accent' },
          { label: 'VCR Replay 耗时', value: '0.2 ms（0 真实 API Token 消耗）', tone: 'success' },
          { label: 'Cassette 格式', value: 'Append-only JSONL（支持 429/Overflow 故障注入）', tone: 'default' },
        ],
        logLine: 'cargo test -p orangeagent-ai -> 12 passed; 0 failed',
      },
    ],
  },
  problem: {
    summary:
      '构建 Coding Agent 的第一道门槛不是 Prompt，而是“如何稳定、低成本地跟不同大模型说话并做自动化回归”。直接裸调 HTTP JSON 接口会立刻踩中三个坑：',
    painPoints: [
      '协议碎片化与状态非法：OpenAI Chat 的 ToolCall arguments 是转义 JSON 字符串，DeepSeek 把缓存命中放在 prompt_cache_hit_tokens，而 Anthropic/Gemini 又各自带加密推理签名；用一堆 Option<...> 扁平结构体很快就会陷入非法状态组合。',
      'TCP 分包破坏 UTF-8 与流式计费盲区：按网络 chunk 直接 std::str::from_utf8 会在多字节中文字符中间崩溃；OpenAI 流式默认不返回 usage，必须显式附带 stream_options.include_usage = true。',
      '真实 API 测试慢、贵且不可重现：429 限流、上下文超限（ContextOverflow）和中途断网几乎无法靠真实云端接口稳定复现。',
    ],
  },
  solution: {
    summary:
      'orangeagent-ai 在第一天就确立了“强类型领域边界 + 纯 Rust 零系统库依赖 + 确定性 VCR”的三件套：',
    keyIdeas: [
      '用 Rust tagged enum（#[serde(tag = "type")]）定义 ContentBlock 与 StreamEvent，在编译期杜绝非法内容块组合；并通过 sanitize_for_provider 在跨厂切换时自动剥离异构推理签名。',
      'reqwest 显式关闭 default-features 并启用 rustls-tls，彻底摆脱 Linux OpenSSL 动态库依赖，同时用基于 Vec<u8> 的 SseLineDecoder 保证跨包 UTF-8 安全。',
      '基于固定种子 64 位 FNV-1a 指纹实现 VcrProvider（Record / Replay 双模式），把真实流式交互与 429/Overflow 错误录制成 JSONL 磁带用于零成本回归。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 用 Tagged Enum 让非法消息状态在编译期不可表示',
      filePath: 'crates/orangeagent-ai/src/types.rs',
      explanation:
        'ContentBlock 将 Text、Thinking（含 provider 与 signature）、ToolCall、ToolResult 建模为互斥变体，并配套 sanitize_for_provider：同厂保留签名，跨厂 fallback 时剥离外部签名避免 HTTP 400。',
      code: `#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ContentBlock {
    Text { text: String },
    Thinking {
        text: String,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        signature: Option<String>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        provider: Option<ProviderFamily>,
    },
    ToolCall { id: String, name: String, arguments: Value },
    ToolResult { tool_call_id: String, content: String, is_error: bool },
}`,
      analogy:
        '类似 C++ 的 std::variant<Text, Thinking, ToolCall, ToolResult> 配合 std::visit，或 Go 里用 interface 封装的 sum type，但 Rust 的 serde macro 直接把 JSON 判别式序列化/反序列化一并生成了。',
      pitfall:
        '切忌把 signature 和 tool_call_id 全塞进一个扁平 struct 的 Option 字段里，否则“Thinking 带着 tool_call_id”这类脏数据会悄无声息地混入会话历史。',
    },
    {
      heading: '2. SseLineDecoder：先按字节切 \\n，再解码 UTF-8',
      filePath: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
      explanation:
        'UTF-8 编码保证任何多字节字符的后续字节都在 0x80..=0xBF 之间，永远不会等于 ASCII 换行符 0x0A。因此先在 Vec<u8> 里找 b\'\\n\'，切出整行并去掉尾部 \\r 后再转 UTF-8，就能 100% 免疫 TCP 任意字节边界分片。',
      code: `#[derive(Debug, Default)]
pub struct SseLineDecoder {
    buf: Vec<u8>,
}

impl SseLineDecoder {
    pub fn push_bytes(&mut self, chunk: &[u8]) -> Vec<String> {
        self.buf.extend_from_slice(chunk);
        let mut lines = Vec::new();
        while let Some(pos) = self.buf.iter().position(|&b| b == b'\\n') {
            let mut line_bytes: Vec<u8> = self.buf.drain(..=pos).collect();
            line_bytes.pop();
            if line_bytes.last() == Some(&b'\\r') {
                line_bytes.pop();
            }
            lines.push(String::from_utf8_lossy(&line_bytes).into_owned());
        }
        lines
    }
}`,
      analogy:
        '相当于 Go 里的 bufio.Scanner，但面向 tokio / reqwest 的异步 push 字节流（Stream<Item = Bytes>）而非阻塞拉取的 io.Reader。',
      pitfall:
        '不要在收到 reqwest bytes_stream 的每个 chunk 时直接调用 std::str::from_utf8(&bytes)——中文、Emoji 或代码注释随时会被 TCP 分包劈成两半。',
    },
    {
      heading: '3. 确定性 FNV-1a VCR：跨进程稳定的零 Token 回放',
      filePath: 'crates/orangeagent-ai/src/vcr.rs',
      explanation:
        'VcrProvider 同时实现了 LlmProvider trait。Record 模式把真实流事件与错误实时追加写入 JSONL 磁带；Replay 模式按 FIFO 或 strict_hash 校验请求指纹并回放。',
      code: `pub fn fingerprint_request(req: &ProviderRequest) -> String {
    let serialized = serde_json::to_vec(req).unwrap_or_default();
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in serialized {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(0x0100_0000_01b3);
    }
    format!("{hash:016x}")
}`,
      pitfall:
        '标准库 std::collections::hash_map::DefaultHasher 每次进程启动都会随机化 SipHash 种子，绝不能用于持久化 VCR 请求指纹，否则第二次跑 cargo test 就会哈希不匹配。',
    },
  ],
  changesFromPrev: [
    '从零建立 Cargo workspace 与首个基础 crate：orangeagent-ai。',
    '打通第一条真实可用的 OpenAI Chat Completions 流式通道（覆盖 OpenAI / DeepSeek / OpenRouter / Ollama / vLLM）。',
    '建立纯离线单元测试基线（12 passed, 0 warnings），验证了跨包 UTF-8、缓存 Usage 解析与错误分级。',
  ],
  tryIt: {
    description: '在 orangeagent 仓库根目录运行单元测试，验证 SSE 跨包解码与 VCR 回放逻辑：',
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
      'codex-rs/codex-api/src/endpoint/responses.rs',
    ],
    keySymbols: [
      'sse_stream',
      'spawn_response_stream',
      'ResponsesStreamEvent',
      'process_responses_event',
    ],
    githubLinks: [
      {
        label: 'codex-client/src/sse.rs',
        url: codexBlobUrl('codex-rs/codex-client/src/sse.rs'),
      },
      {
        label: 'codex-api/src/sse/responses.rs',
        url: codexBlobUrl('codex-rs/codex-api/src/sse/responses.rs'),
      },
      {
        label: 'codex-api/src/endpoint/responses.rs',
        url: codexBlobUrl('codex-rs/codex-api/src/endpoint/responses.rs'),
      },
    ],
    architectureContrast: [
      {
        dimension: 'SSE 解码机制',
        orangeAgent: '手写 ~30 行 SseLineDecoder（Vec<u8> 按 \\n 切行 + serde 解析）',
        codexCli: 'codex-client::sse_stream 基于 eventsource-stream + tokio_util::io::StreamReader 封装通用 SSE 帧流',
      },
      {
        dimension: '协议覆盖策略',
        orangeAgent: '第 1 步即用 LlmProvider trait 抽象多厂协议，优先打通通用 OpenAI Chat 线格式',
        codexCli: 'codex-api 围绕 OpenAI Responses API（spawn_response_stream / ResponsesStreamEvent）深度定制',
      },
      {
        dimension: '离线测试策略',
        orangeAgent: '内置 VcrProvider（FNV-1a 指纹 + JSONL 磁带录制回放与故障注入）',
        codexCli: '通过 wiremock / 本地测试服务器与 SSE fixture 驱动集成测试',
      },
    ],
    tradeOffs: [
      'Codex 将传输层（codex-client）与 API 语义层（codex-api）拆成独立 crate，适合大型多端团队协作；OrangeAgent 将其内聚在 orangeagent-ai 一个 crate 内，让学习者一屏看清请求组装、HTTP 退避与 SSE 状态机的完整链路。',
      'OrangeAgent 内置 VCR 磁带后，后续 14 课中的恢复逻辑、上下文压缩与 TUI 演示都可以零成本 100% 离线复现。',
    ],
  },
  deepDive: {
    dataFlow: [
      '上层构建不可变的 ProviderRequest（含 system、messages、tools、max_tokens）。',
      'VcrProvider 先计算 FNV-1a 指纹：Replay 模式直接返回磁带里的 EventStream；Record 模式转发给底层真实 Provider 并旁路落盘。',
      'OpenAiChatProvider::build_request_body 调用 sanitize_for_provider 清洗跨厂历史，强行开启 stream_options.include_usage = true。',
      'HTTP 响应先过 classify_http_error（把 429 与 400 context_length_exceeded 转为结构化 AiError），200 响应交由 tokio::select! + SseLineDecoder 转为 EventStream。',
    ],
    contracts: [
      {
        symbol: 'LlmProvider',
        kind: 'Trait',
        file: 'crates/orangeagent-ai/src/lib.rs',
        responsibility: '所有厂商适配器与 VcrProvider 共同实现的异步流式接口（family + stream）',
      },
      {
        symbol: 'ContentBlock',
        kind: 'Enum',
        file: 'crates/orangeagent-ai/src/types.rs',
        responsibility: 'Text / Thinking / ToolCall / ToolResult 强类型内容块与跨厂签名隔离',
      },
      {
        symbol: 'SseLineDecoder',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
        responsibility: '按字节切分 SSE 行，保证跨 TCP 分包的多字节 UTF-8 字符不乱码',
      },
      {
        symbol: 'VcrProvider',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '基于 FNV-1a 指纹的 JSONL 磁带录制/回放与错误注入器',
      },
    ],
    decisions: [
      {
        question: '为什么在 s01 就强制启用 reqwest 的 rustls-tls 而非默认 native-tls？',
        choice: 'Cargo.toml 中配置 reqwest = { default-features = false, features = ["rustls-tls", "json", "stream"] }',
        rationale: 'native-tls 在 Linux 上动态链接宿主机 libssl.so，跨发行版分发极易触发版本不兼容；rustls 全纯 Rust 实现，零系统库依赖。',
        tradeOff: '首次编译会多编译 ring/rustls，但换来了单二进制直接跨 Linux 发行版运行的能力。',
      },
      {
        question: '为什么 VCR 选 FNV-1a 手写 6 行哈希，而不是引入 sha2 或标准库 DefaultHasher？',
        choice: '手写 64-bit FNV-1a 哈希函数 fingerprint_request',
        rationale: 'DefaultHasher 跨进程随机化不可复现；VCR 只需本地测试指纹匹配，无需密码学抗碰撞，6 行 FNV-1a 零额外依赖且 100% 确定性。',
        tradeOff: '不具备密码学安全性，仅用于 VCR 请求键匹配。',
      },
    ],
  },
};
