import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S04: LessonContent = {
  id: 's04',
  layer: 'L2',
  milestoneId: 's04',
  title: 'Session Tree',
  subtitle: 'Append-only 树状 JSONL 会话账本：用 parent_id 在单文件内无损分叉、回退、记录压缩边界与崩溃尾行自愈',
  motto: 'Append-only is truth, branching is just moving a pointer — 历史永不覆盖，分叉只是移动叶指针。',
  oneLineInsight:
    '把会话存成线性数组，一旦中途回退试错就会丢失旧分支；只要给每条 JSONL 记录加上 id（e000001 格式）与 parent_id，就能在单文件 append-only 日志上构建无损会话树，/branch 切换只需追加一条 BranchSwitch 指针记录并移动 active_leaf_id。',
  keySymbols: [
    'JsonlSessionStore',
    'SessionEntry',
    'EntryKind',
    'CompactionSpanMeta',
    'BranchSwitch',
    'LoadReport',
    'active_leaf_id',
  ],
  coreSkeleton: `pub const SESSION_SCHEMA_VERSION: u32 = 1;

pub struct SessionEntry {
    pub id: String,                // 形如 "e000001"
    pub parent_id: Option<String>, // 指向父节点，构成单文件有向无环树
    pub timestamp_ms: u64,
    pub kind: EntryKind,           // SessionHeader | Message | Compaction | BranchSwitch | Metadata
}

// 切分支绝不删除旧历史，校验目标非控制节点后追加 BranchSwitch 并移动 active_leaf_id
pub fn switch_branch(
    &mut self,
    target_leaf_id: impl Into<String>,
    label: Option<String>,
) -> Result<&SessionEntry, SessionStoreError>`,
  simulator: {
    title: 'Append-only 会话树分叉剧场',
    subtitle: '点击 Next，观察对话如何通过 parent_id 生长成树，并在 /branch 切回历史节点开辟新分支而不丢弃旧分支',
    stages: ['初始化根节点', '主分支推进', '执行 /branch 分叉', '新分支生长', '崩溃尾行自愈'],
    steps: [
      {
        id: 'tree-1',
        title: '1. 写入 SessionHeader 根节点（e000001）',
        caption: '新会话在磁盘创建单文件 .jsonl，首行写入 schema_version 与 workspace_root。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e000001 (parent: null)',
            content: 'SessionHeader { session_id: "sess_01", schema_version: 1 }',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e000002 (parent: e000001)',
            content: '帮我把认证模块从 JWT 改成 Session Cookie。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e000002', tone: 'accent' },
          { label: '分支数', value: '1', tone: 'default' },
          { label: '文件模式', value: 'Append-only JSONL', tone: 'default' },
        ],
        logLine: 'JsonlSessionStore::append_message(e000002, parent=e000001)',
      },
      {
        id: 'tree-2',
        title: '2. 主分支继续探索方案 A（e000003 -> e000004）',
        caption: '每轮对话追加一条记录，parent_id 串起当前活动路径 e000001 -> e000002 -> e000003 -> e000004。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'assistant',
            label: 'JSONL · e000003 (parent: e000002)',
            content: '方案 A：在 Redis 中存储 Session，已修改 auth.rs。',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e000004 (parent: e000003)',
            content: '等等，先别引入 Redis，我想试试内存 + SQLite 方案 B。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e000004', tone: 'accent' },
          { label: '路径深度', value: '4 nodes（教学模拟示意，非实测基准）', tone: 'default' },
          { label: '磁盘改写', value: '0（纯追加）', tone: 'success' },
        ],
        logLine: 'active path: e000001 -> e000002 -> e000003 -> e000004',
      },
      {
        id: 'tree-3',
        title: '3. 执行 /branch e000002：无损切回分支点',
        caption: '用户想回到 e000002 重试方案 B。Store 不删除 e000003/e000004，而是追加一条 BranchSwitch(target: e000002) 并把 active_leaf_id 移回 e000002。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e000005 (BranchSwitch)',
            content: 'BranchSwitch { target_leaf_id: "e000002", label: "try-sqlite" }',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'JSONL · e000006 (parent: e000002)',
            content: '方案 B：使用 SQLite sessions 表，无需外部依赖，已生成迁移脚本。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e000006（新分支）', tone: 'success' },
          { label: '旧分支 e000003/e000004', value: '完整保留可随时切回', tone: 'accent' },
          { label: '当前上下文', value: '[e000001, e000002, e000006]', tone: 'default' },
        ],
        logLine: 'BranchSwitch -> active_leaf_id=e000002 -> forked e000006(parent=e000002)',
      },
      {
        id: 'tree-4',
        title: '4. 异常断电留下半截尾行？重启时自动截断自愈',
        caption: '若进程在写入 e000007 时崩溃留下残缺 JSON 尾行，下次 open 时 JsonlSessionStore 会安全截断损坏的末尾半行并检测 parent_id 环路；只读查看可用 open_readonly，严格不改动磁盘。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Recovery · Tail Truncate',
            content: '检测到尾行 JSON 不完整（37 bytes，教学模拟示意，非实测基准），已自动 truncate 回上一条完整换行符边界，LoadReport 记录 entries_loaded / truncated_tail_bytes / repaired；DAG 环路校验通过。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '尾行自愈', value: 'Truncated partial line', tone: 'warning' },
          { label: '环路检测', value: 'CycleDetected = 0', tone: 'success' },
          { label: '数据保留', value: '前序已落盘完整行完整保留', tone: 'success' },
        ],
        logLine: 'JsonlSessionStore::open -> tail healed, DAG verified',
      },
    ],
  },
  problem: {
    summary:
      '真实编码任务很少是一条直线走到底的：开发者经常让 Agent 试了方案 A 觉得太重，想回到几轮前（示例场景）改试方案 B，又希望随时能切回方案 A 对照：',
    painPoints: [
      '把对话存成单一 JSON 数组，每次写入都要重写整个文件，进程崩溃极易把整份会话文件写坏。',
      '线性历史一旦回退（Undo）就只能覆盖截断旧记录，试错分支彻底丢失。',
      '缺少结构化的分叉与压缩边界记录，历史一长就无法精确重建任意时间点的上下文；压缩还有 Full / Micro / PtlTruncate 三种形态，哪些该落盘成边界节点、哪些只影响本轮持久化范围，必须分清。',
    ],
  },
  solution: {
    summary:
      '采用极简的 Append-only 单文件树状 JSONL 模型，把“持久化真相”与“当前视图指针”彻底分离，并为 v5 span 回放与 sticky 约束持久化留出结构化边界：',
    keyIdeas: [
      'Append-only 逐行追加与尾行自愈：每条记录只向 JSONL 末尾追加一行而不再重写整文件；打开文件时若末尾存在崩溃留下的半截 JSON 行，自动 truncate 回上一行完整结尾，保住前序所有记录。',
      '无损 BranchSwitch：/branch 或 /tree 切换分支只需向文件末尾追加一条 BranchSwitch 记录，旧的试错分支永远留在历史中随时可切回。',
      'parent_id 有向无环树与边界重建：每条 SessionEntry 自带 id（e000001 格式）、parent_id、timestamp_ms 及压缩/分叉标记，加载时从 active_leaf_id 沿 parent_id 逆向回溯到最近 Compaction 边界，注入 <compaction_summary> 与 sticky_constraints 账本后拼回保护尾与新消息（并做 CycleDetected 环路校验防坏数据死循环）。',
      '压缩持久化严格区分形态：EntryKind::Compaction 本身不存 compaction_kind 字段，仅 Full 压缩追加 v5 Compaction 节点（含 span_id / tier / covered 区间 / sticky_constraints）；Micro 与 PtlTruncate 不写压缩节点，后者靠 PtlTruncationBoundary::persist_start_index 精确定位本轮新增消息。',
      'sessions CLI 管理面：orangeagent sessions 提供 list（默认 --limit 20，上限 500）、show、usage、rebuild、rename，rename 追加 Metadata 标题条目并重索引 SQLite，自动扫描 data_dir/sessions 与 data_dir/projects/*/sessions。',
    ],
  },
  walkthrough: [
    {
      heading: '1. EntryKind 五变体与 v5 压缩边界',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        '单份 JSONL 文件通过 #[serde(tag = "type", rename_all = "snake_case")] 统一承载五种条目：SessionHeader（schema_version = 1）、Message（含 model / usage / checkpoint_sha）、Compaction（含 summary、first_kept_entry_id、tokens_before 及可选 span_id、tier、covered_from_entry_id、covered_to_entry_id、sticky_constraints）、BranchSwitch 与 Metadata（标题更新）。每条 SessionEntry 另带必填 timestamp_ms，节点 ID 由 allocate_id 生成 e000001 格式。',
      pitfall:
        'switch_branch 会拒绝把 BranchSwitch / Metadata 等控制条目作为分叉目标（返回 InvalidOperation）；分叉目标只能是真实消息或压缩边界节点。',
    },
    {
      heading: '2. Full / Micro / PtlTruncate 的持久化区分',
      filePath: 'crates/orangeagent-cli/src/runner.rs',
      explanation:
        'EntryKind::Compaction 本身不存 compaction_kind 字段，区分只存在于内存态 CompactionKind 与 persist_turn_with_compaction 分支：仅 Full（且首条消息为摘要）写入 EntryKind::Compaction，并通过 StickyConstraintLedger::merge_for_persistence 合并跨轮约束；PtlTruncate 与 Micro 不写 Compaction 节点，PtlTruncate 通过 PtlTruncationBoundary::persist_start_index 计算本轮新消息起始下标，避免丢消息或重复落盘。同轮多次触发时，ContextGovernance::record_last_compaction 保证 Full 不被降级、PtlTruncate 边界不丢失且连续截断会累加边界。',
      pitfall:
        '不要以为每种压缩都会在 JSONL 里留一个边界节点：Micro / PtlTruncate 若也写节点，恢复时会把已被截断的历史错误地当作摘要边界重放。',
    },
    {
      heading: '3. 跨分支重建与 span 只读回溯',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        'branch_messages 从 active_leaf_id 回溯至最近 Compaction 边界，先注入 <compaction_summary>（必要时前置渲染 sticky_constraints 账本），再拼回 first_kept_entry_id 之后的保护尾与压缩后的新消息；recall_span 配合只读 JsonlSpanRecallSink 支持按 span_id（包括 rollup-span-<lo>..span-<hi> 的边界回填）拉回被摘要覆盖的原始消息。',
      pitfall:
        '向大模型组装请求时，必须从 active_leaf_id 向上回溯到最近的 Compaction 边界或根节点，绝不能把所有分支的历史一股脑全塞进 messages[]。',
    },
    {
      heading: '4. 尾行崩溃自愈与环路检测',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        'open 调用 parse_jsonl_with_tail_recovery，仅当剩余字节全为空白时才对末尾残缺行执行 truncate_file + sync_data，并通过 LoadReport 报告 entries_loaded / truncated_tail_bytes / repaired；只读查看可用 open_readonly，严格不改动磁盘。branch_entries 用 HashSet 记录已访问节点，重复即返回 CycleDetected，防止坏数据让回溯死循环。',
      pitfall:
        '只对最后一行做自动截断；文件中间行损坏说明磁盘或外部手工编辑出了问题，应明确返回 CorruptedEntry { line, message }，而不是静默吞掉中间历史。',
    },
    {
      heading: '5. orangeagent sessions CLI 子命令',
      filePath: 'crates/orangeagent-cli/src/sessions_cmd.rs',
      explanation:
        'CLI 提供 sessions 五个子命令：list（默认 --limit 20，上限 500）、show、usage、rebuild、rename；rename 打开 JSONL 调用 update_title 追加 EntryKind::Metadata { title } 并重索引 SQLite，rebuild / rename 自动发现 data_dir/sessions 与 data_dir/projects/*/sessions。',
      pitfall:
        '改标题走追加 Metadata 条目而不是原地改写旧行——append-only 账本里任何“修改”都是追加一条新记录。',
    },
  ],
  changesFromPrev: [
    '从内存里的 Vec<Message> 升级为持久化、可分叉的 Append-only 树状 JSONL 会话账本。',
    '为后续的 SQLite FTS5 派生索引（s06）、原子压缩（s07）与 Shadow-Git 时光机（s10）提供统一锚点。',
    '为 v5 span 回放、StickyConstraintLedger 持久化与 sessions CLI 管理提供统一真相源。',
  ],
  tryIt: {
    description: '在 OrangeAgent 仓库根目录运行会话树分叉、尾行崩溃恢复与 sessions CLI 测试：',
    commands: [
      'cd <orangeagent-repo-root>',
      'cargo test -p orangeagent-spine session::jsonl',
      'cargo test -p orangeagent-cli sessions_cmd',
    ],
  },
  codexComparison: {
    pinnedCommit: CODEX_PINNED_COMMIT,
    modulePaths: [
      'codex-rs/rollout/src/lib.rs',
      'codex-rs/rollout/src/recorder.rs',
    ],
    keySymbols: [
      'RolloutItem',
      'RolloutLine',
      'RolloutRecorder',
      'RolloutCmd',
    ],
    githubLinks: [
      {
        label: 'codex-rs/rollout/src/lib.rs',
        url: codexBlobUrl('codex-rs/rollout/src/lib.rs'),
      },
      {
        label: 'codex-rs/rollout/src/recorder.rs',
        url: codexBlobUrl('codex-rs/rollout/src/recorder.rs'),
      },
    ],
    howCodexWorks: [
      'OpenAI Codex（`codex-rs`）同样使用 JSONL 格式持久化会话，文件命名形如 `~/.codex/sessions/rollout-<timestamp>-<uuid>.jsonl`，核心逻辑集中在独立的 `codex-rollout` crate 中。',
      '与 OrangeAgent 同步/直接追加不同，Codex 的 `RolloutRecorder` 是一个异步 Actor：业务层把 `RolloutItem` 封装成 `RolloutCmd` 发送给后台 `RolloutWriterTask`，由后台协程统一异步落盘（`AsyncWriteExt`）并同步更新 `state_db` 元数据索引。',
      '在分支与回退模型上，Codex 的单份 Rollout 文件是线性事件流，当用户 fork 会话或回退重启时，会基于父会话创建一个新的 `RolloutId` 文件并记录父源信息；而 OrangeAgent 直接用 `parent_id` 在单份 JSONL 文件内维护多分支树，无需复制历史文件即可秒级 `/branch` 切换；压缩边界也以 v5 `EntryKind::Compaction` 节点（含 span 区间与 sticky_constraints）记在同一棵树上，只有 Full 压缩才落边界节点，Micro / PtlTruncate 不写节点。',
    ],
    codexSnippet: {
      filename: 'codex-rs/rollout/src/recorder.rs',
      code: `/// Writes canonical session rollout items to JSONL.
/// Rollouts are recorded as JSONL and can be inspected with tools such as:
/// $ jq -C . ~/.codex/sessions/rollout-...jsonl
pub struct RolloutRecorder {
    tx: Sender<RolloutCmd>,
    // 后台 RolloutWriterTask 异步消费 RolloutCmd 并落盘
}

pub enum RolloutCmd {
    AddItems(Vec<RolloutItem>),
    Flush { ack: oneshot::Sender<()> },
    Shutdown { ack: oneshot::Sender<()> },
}`,
    },
    architectureContrast: [
      {
        dimension: '会话拓扑结构',
        orangeAgent: '单文件内通过 parent_id 构成 DAG 树，switch_branch 校验目标非控制节点后追加 BranchSwitch 指针无损切换',
        codexCli: '单文件为线性 Rollout 流，fork 时派生新的 RolloutId 文件',
      },
      {
        dimension: '写入模型',
        orangeAgent: 'JsonlSessionStore 直接追加 + 尾行崩溃截断自愈（LoadReport 报告修复量，open_readonly 只读不改盘）',
        codexCli: 'RolloutRecorder Actor 通过 mpsc 向后台写入任务异步刷盘',
      },
      {
        dimension: '索引联动',
        orangeAgent: 'JSONL 为唯一真相源，SQLite FTS5 作为可随时重建的派生索引，sessions CLI 提供 list/show/usage/rebuild/rename 管理面',
        codexCli: 'Rollout 写入时同步更新 state_db 元数据表',
      },
    ],
    tradeOffs: [
      'Codex 的异步 Actor 写入在高频流式事件下对主循环零阻塞，且每个分支独立文件便于归档；',
      'OrangeAgent 的单文件树结构让“同一次任务的多方案试错”全部留在同一张树图里，配合 `checkpoint_sha` 能直接把代码快照和对话节点一一绑定，v5 Compaction 节点还承载 span 区间与 sticky_constraints，支持 expand_span 只读回查被摘要覆盖的原文。',
    ],
  },
  deepDive: {
    dataFlow: [
      '新消息通过 JsonlSessionStore::append_message 附带当前 active_leaf_id 作为 parent_id 写入文件末尾，节点 ID 为 e000001 格式。',
      '执行 /branch 时 switch_branch 校验目标非控制节点，写入 EntryKind::BranchSwitch 并更新内存中的 active_leaf_id。',
      '构造上下文时从 active_leaf_id 沿 parent_id 逆向回溯（带 HashSet 环路检测）到最近 Compaction 边界，注入摘要与 sticky_constraints 后拼回保护尾与新消息。',
      'Full 压缩经 persist_turn_with_compaction 追加 v5 Compaction 节点；Micro / PtlTruncate 不写节点，后者用 PtlTruncationBoundary::persist_start_index 定位新增消息。',
      'expand_span 经只读 JsonlSpanRecallSink 按 span_id 回查原文；sessions rename 追加 Metadata 条目并重索引 SQLite。',
    ],
    contracts: [
      {
        symbol: 'JsonlSessionStore',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '管理 append-only 树状 JSONL 读写、switch_branch 分支切换、尾行自愈与 open_readonly 只读打开',
      },
      {
        symbol: 'EntryKind',
        kind: 'Enum',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '定义 SessionHeader / Message / Compaction（v5 span 与 sticky 字段）/ BranchSwitch / Metadata 五类条目',
      },
      {
        symbol: 'SessionEntry',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '封装 id、parent_id、timestamp_ms 与 kind 的持久化单行结构',
      },
      {
        symbol: 'CompactionSpanMeta',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '承载 span_id、tier 与 covered 区间，支撑 append_compaction_with_span 与 recall_span 回溯',
      },
      {
        symbol: 'LoadReport',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '报告 entries_loaded、truncated_tail_bytes 与 repaired，让尾行自愈可观测',
      },
    ],
    decisions: [
      {
        question: '为什么坚持 JSONL 为唯一真相源，而不是直接把消息全存进 SQLite？',
        choice: 'JSONL 存完整会话树，SQLite 只做可删可重建的派生索引',
        rationale: '纯文本 JSONL 人类可读、可用 jq/grep 直接排查、天然适合 Git/备份且崩溃只影响最后一行。',
        tradeOff: '按关键词全文检索历史时需要配合 SQLite FTS5（下一阶段 s06）加速。',
      },
      {
        question: '为什么只有 Full 压缩写 Compaction 节点，Micro / PtlTruncate 不写？',
        choice: 'EntryKind::Compaction 不存 compaction_kind，仅 Full 落 v5 边界节点；PtlTruncate 靠 persist_start_index 定位新增消息',
        rationale: 'Micro 只是折叠旧工具结果、PtlTruncate 只是溢出截断，两者都没有生成可独立恢复的摘要边界；写节点会让恢复重放出错误的历史形状。',
        tradeOff: '持久化分支必须精确维护 ptl_boundary，同轮 Full 与 PtlTruncate 先后触发时要累加边界而不是互相覆盖。',
      },
    ],
  },
};
