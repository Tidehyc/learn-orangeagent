import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S01: LessonContent = {
  id: 's01',
  layer: 'L1',
  title: '流式协议抽象与确定性回放',
  subtitle: '为什么所有 Coding Agent 都要先把模型通信统一为事件流，并用离线录制解决不可复现难题',
  motto: '先把模型通信抽象为统一事件流，再用确定性录制把外部不确定性关进沙盒。',
  oneLineInsight:
    '把不同大模型厂商的线格式怪癖封死在适配器边界内，上层 Agent Loop 只消费强类型 StreamEvent；同时用确定性磁带录制/回放把昂贵且不稳定的云端 API 变成秒级回归测试。',
  keySymbols: [
    'ContentBlock',
    'StreamEvent',
    'SseLineDecoder',
    'LlmProvider',
    'VcrProvider',
    'fingerprint_request',
  ],
  stepper: {
    title: '通用 Agent 流式通信与确定性回放模型',
    subtitle: '从统一请求出发，经由字节级 SSE 解码转为强类型事件流，并支持零 Token 磁带回放',
    nodes: [
      { id: 'req', label: '统一请求', sublabel: 'Messages + Tools', kind: 'input', x: 20, y: 34, w: 165, h: 66 },
      { id: 'vcr', label: '确定性回放层', sublabel: 'Record / Replay', kind: 'store', x: 225, y: 34, w: 165, h: 66 },
      { id: 'wire', label: 'LLM 流式端点', sublabel: 'HTTP SSE', kind: 'llm', x: 430, y: 34, w: 165, h: 66 },
      { id: 'decoder', label: '字节行解码器', sublabel: 'UTF-8 安全切分', kind: 'engine', x: 225, y: 185, w: 165, h: 66 },
      { id: 'parser', label: '协议归一化', sublabel: 'Delta -> Event', kind: 'guard', x: 430, y: 185, w: 165, h: 66 },
      { id: 'out', label: '统一事件流', sublabel: 'StreamEvent', kind: 'output', x: 625, y: 110, w: 155, h: 66 },
    ],
    edges: [
      { id: 'e1', from: 'req', to: 'vcr', label: '请求指纹' },
      { id: 'e2', from: 'vcr', to: 'wire', label: '录制模式' },
      { id: 'e3', from: 'wire', to: 'decoder', label: 'TCP 字节块' },
      { id: 'e4', from: 'decoder', to: 'parser', label: '完整 UTF-8 行' },
      { id: 'e5', from: 'parser', to: 'out', label: '强类型事件' },
      { id: 'e6', from: 'vcr', to: 'out', label: '零 Token 回放' },
    ],
    steps: [
      {
        id: 'step-1',
        title: '清洗跨厂历史并计算稳定请求指纹',
        caption: '在发送前先按目标协议剥离异构模型的私有推理签名，并用确定性哈希算法生成请求指纹，确保同一轮对话在任意机器上得到一致指纹。',
        activeNodes: ['req', 'vcr'],
        activeEdges: ['e1'],
        stateTitle: '请求归一化与指纹',
        stateCards: [
          { label: '历史清洗', value: '保留同厂签名，剥离异构厂商私有字段', tone: 'accent' },
          { label: '流式计费开关', value: 'stream_options: { include_usage: true }', tone: 'default' },
          { label: 'FNV-1a 指纹', value: '0x9f3a81e044d21c4b（跨进程恒定）', tone: 'success' },
        ],
        logLine: 'fingerprint_request(&req) -> 9f3a81e044d21c4b',
      },
      {
        id: 'step-2',
        title: 'TCP 分包截断多字节 UTF-8 字符',
        caption: '网络流不会按字符边界切包——分包 #1 可能正好劈开中文字符，字节行解码器先将原始字节暂存在缓冲区，不急于转成字符串。',
        activeNodes: ['wire', 'decoder'],
        activeEdges: ['e3'],
        stateTitle: '字节缓冲区状态',
        stateCards: [
          { label: '分包 #1 原始字节', value: 'b"data: {\\"content\\":\\"\\xe4" (半截 UTF-8)', tone: 'warning' },
          { label: '换行符扫描', value: '未发现 b\'\\n\'，继续等待后续分包', tone: 'default' },
          { label: '已产出整行', value: '0 行（杜绝半截字符乱码）', tone: 'success' },
        ],
        logLine: 'decoder.push_bytes(chunk_1) -> Vec::new()',
      },
      {
        id: 'step-3',
        title: '按 \\n 安全切行并翻译为统一事件',
        caption: '分包 #2 补齐剩余字节后，解码器按 ASCII 换行符切出完整一行再解码 UTF-8，协议解析器将厂商私有 JSON 翻译为统一增量事件。',
        activeNodes: ['decoder', 'parser'],
        activeEdges: ['e4'],
        stateTitle: '行切分与事件映射',
        stateCards: [
          { label: '完整 UTF-8 行', value: 'data: {"choices":[{"delta":{"content":"你好"}}]}', tone: 'success' },
          { label: '映射事件', value: 'StreamEvent::TextDelta { text: "你好" }', tone: 'accent' },
        ],
        logLine: 'parse_sse_line -> Ok(Some([TextDelta("你好")]))',
      },
      {
        id: 'step-4',
        title: '单包拆多事件 + 磁带录制与离线回放',
        caption: '一次 SSE chunk 可能同时携带工具调用起始与首片参数，解析器拆出事件队列逐个吐出；录制模式将事件与故障一并写入 JSONL 磁带供离线秒级回归。',
        activeNodes: ['parser', 'out', 'vcr'],
        activeEdges: ['e5', 'e6'],
        stateTitle: '事件流与回归回放',
        stateCards: [
          { label: '事件序列', value: 'ToolCallStart -> ToolCallArgsDelta -> Usage(cached=850)', tone: 'accent' },
          { label: '离线回放耗时', value: '0.2 ms（0 真实 API Token 消耗）', tone: 'success' },
          { label: '故障注入能力', value: '支持 429 限流 / ContextOverflow 确定性复现', tone: 'default' },
        ],
        logLine: 'cargo test -p orangeagent-ai -> 12 passed; 0 failed',
      },
    ],
  },
  problem: {
    summary:
      '构建任何生产级 Coding Agent 的第一步，都不是直接写 ReAct 循环，而是先解决“Agent 与模型之间如何可靠通信与可重复测试”：',
    painPoints: [
      '多厂商协议碎片化：OpenAI Chat 的工具参数是转义 JSON 字符串，DeepSeek 把缓存命中放在顶层字段，Anthropic 与 Gemini 又各有加密推理签名。如果上层直接耦合某一家 JSON 结构，后续换模型或做 Fallback 就会牵一发而动全身。',
      '流式字节分包与隐性计费陷阱：HTTP 流式响应按 TCP 包到达，直接按块解码 UTF-8 会在多字节字符处乱码；同时部分兼容接口默认不在流式末尾返回 Token 与 Cache 用量。',
      '真实 API 无法支撑高频自动化回归：网络抖动、429 限流和上下文溢出在真实云端难以按需复现，且每次测试都烧真实 Token 成本极高。',
    ],
  },
  solution: {
    summary:
      '通用解法是在 Agent 内核最底层建立一层“协议无关的流式抽象 + 确定性录制回放边界”：',
    keyIdeas: [
      '用代数数据类型（Tagged Enum）定义统一的消息块（ContentBlock）与流事件（StreamEvent），让非法状态在编译期不可表示，并在边界处自动清洗跨厂商签名。',
      '在传输层采用纯字节级行缓冲（先按 0x0A 切出完整行，再做 UTF-8 解码），同时显式开启流式用量统计字段。',
      '以同一套 Provider 接口封装确定性录制/回放器（VCR）：真实跑通一次后将交互与故障录制成 JSONL 磁带，后续单元测试与 CI 全程零 Token 秒级回放。',
    ],
  },
  walkthrough: [
    {
      heading: '1. 用 Tagged Enum 建立协议无关的消息模型',
      filePath: 'crates/orangeagent-ai/src/types.rs',
      explanation:
        '参考实现（OrangeAgent）把每条消息拆成互斥的 ContentBlock 变体（文本、推理思考、工具调用、工具结果），并配套 sanitize_for_provider：当同一会话因限流切换到备选厂商时，保留纯文本但剥离原厂商加密签名，防止目标接口报 HTTP 400。',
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
      pitfall:
        '不要用“一堆 Option 字段的扁平结构体”去凑合表示消息块——否则“既是 Thinking 又带着 tool_call_id”的非法状态会在运行时悄悄污染会话历史。',
    },
    {
      heading: '2. UTF-8 安全的增量 SSE 行解码器',
      filePath: 'crates/orangeagent-ai/src/providers/openai_chat.rs',
      explanation:
        'UTF-8 编码保证所有多字节字符的后续字节都在 0x80..=0xBF 之间，绝不会碰撞 ASCII 换行符 0x0A。因此先在原始字节缓冲 Vec<u8> 中定位换行符、剥离可选 \\r 后再解码为字符串，即可彻底免疫 TCP 任意边界拆包。',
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
      pitfall:
        '在流式请求 OpenAI 兼容接口时，务必附带 stream_options: { include_usage: true }，否则最后一个包不会返回 cached_tokens，后续所有缓存命中率观测都会失真。',
    },
    {
      heading: '3. 确定性 FNV-1a 指纹与 VCR 磁带回放',
      filePath: 'crates/orangeagent-ai/src/vcr.rs',
      explanation:
        'VcrProvider 与真实模型客户端实现完全相同的 LlmProvider 接口。通过固定种子的 64 位 FNV-1a 对规范化请求计算指纹，不仅能 100% 离线回放正常流式输出，还能录制并注入 429、ContextOverflow 等异常来验证上层自愈逻辑。',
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
        '切忌使用语言标准库默认自带随机种子的哈希器（如 Rust DefaultHasher）生成持久化请求指纹，否则每次进程重启都会因哈希漂移导致磁带回放失败。',
    },
  ],
  changesFromPrev: [
    '确立 Agent 与 LLM 之间的强类型事件边界（LlmProvider + StreamEvent）。',
    '打通兼容 OpenAI Chat 规范的纯 Rust 流式通道，并完成跨包 UTF-8 与缓存用量解析校验。',
    '建立离线确定性 VCR 回归机制，使后续所有 Agent Loop 与压缩策略都能零成本单测。',
  ],
  tryIt: {
    description: '在参考实现仓库中运行协议与 VCR 单元测试，观察跨包 UTF-8 切分与确定性回放：',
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
        orangeAgent: '轻量手写 SseLineDecoder（Vec<u8> 按 \\n 切行 + serde 解析）',
        codexCli: 'codex-client::sse_stream 基于 eventsource-stream + tokio_util::io::StreamReader 封装通用 SSE 帧流',
      },
      {
        dimension: '协议抽象重点',
        orangeAgent: '以统一 LlmProvider trait 覆盖多厂商（OpenAI Chat/Responses、Anthropic、Gemini）',
        codexCli: 'codex-api 围绕 OpenAI Responses API（spawn_response_stream / ResponsesStreamEvent）深度定制',
      },
      {
        dimension: '离线测试方式',
        orangeAgent: '内置 VcrProvider（FNV-1a 指纹 + JSONL 磁带录制与故障注入）',
        codexCli: '通过 wiremock 与 SSE fixture 驱动集成测试',
      },
    ],
    tradeOffs: [
      'Codex 将传输层（codex-client）与 API 语义层（codex-api）拆成独立 crate，适合大型多端团队分工；教学参考实现将其内聚于同一模块，便于学习者一屏看清从字节流到强类型事件的完整转换。',
      '内置 VCR 磁带让后续所有章节的 Loop 重试、压缩恢复与 UI 步进都能完全脱离真实网络进行确定性验证。',
    ],
  },
  deepDive: {
    dataFlow: [
      '上层构造规范化的 ProviderRequest（系统提示词、历史消息、工具 Schema）。',
      '请求先经过确定性回放层计算 FNV-1a 指纹：Replay 模式直接吐出磁带事件流；Record 模式转发给真实模型端点并旁路落盘。',
      '协议适配器执行 sanitize_for_provider 清洗异构签名，并确保开启 stream_options.include_usage。',
      'HTTP 非 2xx 响应经 classify_http_error 归一为结构化错误（如 RateLimited / ContextOverflow）；200 响应经字节级 SSE 解码器转为 StreamEvent 流。',
    ],
    contracts: [
      {
        symbol: 'LlmProvider',
        kind: 'Trait',
        file: 'crates/orangeagent-ai/src/lib.rs',
        responsibility: '所有模型适配器与离线回放器共同实现的统一异步流式接口',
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
        responsibility: '按字节边界切分 SSE 行，保证跨 TCP 分包的多字节 UTF-8 不乱码',
      },
      {
        symbol: 'VcrProvider',
        kind: 'Struct',
        file: 'crates/orangeagent-ai/src/vcr.rs',
        responsibility: '基于稳定请求指纹的 JSONL 磁带录制、回放与故障注入器',
      },
    ],
    decisions: [
      {
        question: '为什么在传输层坚持纯 Rust TLS（rustls）而非依赖系统 OpenSSL？',
        choice: '禁用 reqwest 默认特性，显式启用 rustls-tls',
        rationale: '避免分发单二进制时在不同 Linux 发行版上遇到 libssl 动态库版本冲突，保持零系统库依赖。',
        tradeOff: '首次全量编译需要编译 ring/rustls，但换来跨环境开箱即用的二进制可移植性。',
      },
      {
        question: '为什么 VCR 选择手写 FNV-1a 指纹，而不是引入加密哈希库或标准库 DefaultHasher？',
        choice: '手写 64-bit 固定种子 FNV-1a 函数',
        rationale: 'DefaultHasher 每次进程启动都会随机化种子导致无法跨进程复现；VCR 指纹只需确定性匹配而非抗碰撞，6 行代码零依赖且稳定。',
        tradeOff: '不用于安全校验场景，仅作离线测试请求匹配键。',
      },
    ],
  },
};
