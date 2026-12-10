import type { LessonContent } from '@/types/lesson';
import { CODEX_PINNED_COMMIT, codexBlobUrl } from '@/content/codex-pinned';

export const LESSON_S04: LessonContent = {
  id: 's04',
  layer: 'L2',
  milestoneId: 's04',
  title: 'Session Tree',
  subtitle: 'Append-only 树状 JSONL 会话账本：用 parent_id 在单文件内无损分叉、回退与崩溃尾行自愈',
  motto: 'Append-only is truth, branching is just moving a pointer — 历史永不覆盖，分叉只是移动叶指针。',
  oneLineInsight:
    '把会话存成线性数组，一旦中途回退试错就会丢失旧分支；只要给每条 JSONL 记录加上 id 与 parent_id，就能在单文件 append-only 日志上构建无损会话树，/branch 切换只需追加一条 BranchSwitch 指针记录。',
  keySymbols: ['JsonlSessionStore', 'SessionEntry', 'EntryKind', 'BranchSwitch', 'active_leaf_id'],
  coreSkeleton: `pub struct SessionEntry {
    pub id: String,
    pub parent_id: Option<String>, // 指向父节点，构成单文件有向无环树
    pub kind: EntryKind,           // SessionHeader | Message | Compaction | BranchSwitch
}

// 切分支绝不删除旧历史，只追加一条 BranchSwitch 并移动 active_leaf_id
pub fn switch_branch(&mut self, target_leaf_id: &str) -> Result<&SessionEntry, SessionStoreError> {
    self.append_entry(EntryKind::BranchSwitch { target_leaf_id: target_leaf_id.into(), label: None })
}`,
  simulator: {
    title: 'Append-only 会话树分叉剧场',
    subtitle: '点击 Next，观察对话如何通过 parent_id 生长成树，并在 /branch 切回历史节点开辟新分支而不丢弃旧分支',
    stages: ['初始化根节点', '主分支推进', '执行 /branch 分叉', '新分支生长', '崩溃尾行自愈'],
    steps: [
      {
        id: 'tree-1',
        title: '1. 写入 SessionHeader 根节点（e1）',
        caption: '新会话在磁盘创建单文件 .jsonl，首行写入 schema_version 与 workspace_root。',
        activeStageIndex: 0,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e1 (parent: null)',
            content: 'SessionHeader { session_id: "sess_01", schema_version: 1 }',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e2 (parent: e1)',
            content: '帮我把认证模块从 JWT 改成 Session Cookie。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e2', tone: 'accent' },
          { label: '分支数', value: '1', tone: 'default' },
          { label: '文件模式', value: 'Append-only JSONL', tone: 'default' },
        ],
        logLine: 'JsonlSessionStore::append_message(e2, parent=e1)',
      },
      {
        id: 'tree-2',
        title: '2. 主分支继续探索方案 A（e3 -> e4）',
        caption: '每轮对话追加一条记录，parent_id 串起当前活动路径 e1 -> e2 -> e3 -> e4。',
        activeStageIndex: 1,
        messages: [
          {
            role: 'assistant',
            label: 'JSONL · e3 (parent: e2)',
            content: '方案 A：在 Redis 中存储 Session，已修改 auth.rs。',
            isNew: true,
          },
          {
            role: 'user',
            label: 'JSONL · e4 (parent: e3)',
            content: '等等，先别引入 Redis，我想试试内存 + SQLite 方案 B。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e4', tone: 'accent' },
          { label: '路径深度', value: '4 nodes', tone: 'default' },
          { label: '磁盘改写', value: '0（纯追加）', tone: 'success' },
        ],
        logLine: 'active path: e1 -> e2 -> e3 -> e4',
      },
      {
        id: 'tree-3',
        title: '3. 执行 /branch e2：无损切回分支点',
        caption: '用户想回到 e2 重试方案 B。Store 不删除 e3/e4，而是追加一条 BranchSwitch(target: e2) 并把 active_leaf_id 移回 e2。',
        activeStageIndex: 2,
        messages: [
          {
            role: 'system',
            label: 'JSONL · e5 (BranchSwitch)',
            content: 'BranchSwitch { target_leaf_id: "e2", label: "try-sqlite" }',
            isNew: true,
          },
          {
            role: 'assistant',
            label: 'JSONL · e6 (parent: e2)',
            content: '方案 B：使用 SQLite sessions 表，无需外部依赖，已生成迁移脚本。',
            isNew: true,
          },
        ],
        metrics: [
          { label: 'active_leaf_id', value: 'e6（新分支）', tone: 'success' },
          { label: '旧分支 e3/e4', value: '完整保留可随时切回', tone: 'accent' },
          { label: '当前上下文', value: '[e1, e2, e6]', tone: 'default' },
        ],
        logLine: 'BranchSwitch -> active_leaf_id=e2 -> forked e6(parent=e2)',
      },
      {
        id: 'tree-4',
        title: '4. 异常断电留下半截尾行？重启时自动截断自愈',
        caption: '若进程在写入 e7 时崩溃留下残缺 JSON 尾行，下次打开会话时 JsonlSessionStore 会安全截断损坏的末尾半行并检测 parent_id 环路。',
        activeStageIndex: 4,
        messages: [
          {
            role: 'system',
            label: 'Recovery · Tail Truncate',
            content: '检测到尾行 JSON 不完整（37 bytes），已自动 truncate 回上一条完整换行符边界；DAG 环路校验通过。',
            isNew: true,
          },
        ],
        metrics: [
          { label: '尾行自愈', value: 'Truncated partial line', tone: 'warning' },
          { label: '环路检测', value: 'CycleDetected = 0', tone: 'success' },
          { label: '数据丢失', value: '0 条已提交记录', tone: 'success' },
        ],
        logLine: 'JsonlSessionStore::open -> tail healed, DAG verified',
      },
    ],
  },
  problem: {
    summary:
      '真实编码任务很少是一条直线走到底的：开发者经常让 Agent 试了方案 A 觉得太重，想回到 3 轮前改试方案 B，又希望随时能切回方案 A 对照：',
    painPoints: [
      '把对话存成单一 JSON 数组，每次写入都要重写整个文件，进程崩溃极易把整份会话文件写坏。',
      '线性历史一旦回退（Undo）就只能覆盖截断旧记录，试错分支彻底丢失。',
      '缺少结构化的分叉与压缩边界记录，历史一长就无法精确重建任意时间点的上下文。',
    ],
  },
  solution: {
    summary:
      '采用极简的 Append-only 单文件树状 JSONL 模型，把“持久化真相”与“当前视图指针”彻底分离：',
    keyIdeas: [
      'Append-only 逐行追加与尾行自愈：每条记录只向 JSONL 末尾追加一行而不再重写整文件；打开文件时若末尾存在崩溃留下的半截 JSON 行，自动 truncate 回上一行完整结尾，保住前序所有记录。',
      '无损 BranchSwitch：/branch 或 /tree 切换分支只需向文件末尾追加一条 BranchSwitch 记录，旧的试错分支永远留在历史中随时可切回。',
      'parent_id 有向无环树与边界重建：每条 SessionEntry 自带 id、parent_id 及压缩/分叉标记，加载时从 active_leaf_id 沿 parent_id 逆向回溯到最近压缩边界即可还原当前分支的 messages[]（并做 CycleDetected 环路校验防坏数据死循环）。',
    ],
  },
  walkthrough: [
    {
      heading: '1. EntryKind 枚举覆盖完整生命周期',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        '单份 JSONL 文件通过 #[serde(tag = "type")] 统一承载五种条目：SessionHeader、Message（附带 model/usage/checkpoint_sha）、Compaction 压缩边界、BranchSwitch 分支切换与 Metadata 标题更新。',
      pitfall:
        '向大模型组装请求时，必须从 active_leaf_id 向上回溯到最近的 Compaction 边界或根节点，绝不能把所有分支的历史一股脑全塞进 messages[]。',
    },
    {
      heading: '2. 尾行截断自愈（Tail Healing）',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        '进程在 append 途中被 SIGKILL 或断电时，最后一行往往只有半个 JSON 对象。JsonlSessionStore 读取时发现最后一行解析失败，会记录日志并把文件截断回上一个完整 \\n 位置，确保已落盘的所有前序记录 100% 可用。',
      pitfall:
        '只对最后一行做自动截断；如果文件中间行损坏，说明磁盘或外部手工编辑出了问题，应明确返回 CorruptedEntry 错误而不是静默吞掉中间历史。',
    },
    {
      heading: '3. 环路检测防止无限回溯',
      filePath: 'crates/orangeagent-spine/src/session/jsonl.rs',
      explanation:
        '沿着 parent_id 向上回溯构建当前分支路径时，使用 HashSet 记录已访问节点 ID，一旦发现重复立即返回 SessionStoreError::CycleDetected。',
      pitfall:
        '在导入外部迁移脚本生成的 JSONL 时尤其需要这层校验，避免 UI 或上下文组装器陷入死循环。',
    },
  ],
  changesFromPrev: [
    '从内存里的 Vec<Message> 升级为持久化、可分叉的 Append-only 树状 JSONL 会话账本。',
    '为后续的 SQLite FTS5 派生索引（s06）、原子压缩（s07）与 Shadow-Git 时光机（s10）提供统一锚点。',
  ],
  tryIt: {
    description: '运行 orangeagent-spine 的会话树分叉与尾行崩溃恢复测试：',
    commands: [
      'cd /home/tide/Projects/Agent/orangeagent',
      'cargo test -p orangeagent-spine session::jsonl',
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
      '在分支与回退模型上，Codex 的单份 Rollout 文件是线性事件流，当用户 fork 会话或回退重启时，会基于父会话创建一个新的 `RolloutId` 文件并记录父源信息；而 OrangeAgent 直接用 `parent_id` 在单份 JSONL 文件内维护多分支树，无需复制历史文件即可秒级 `/branch` 切换。',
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
        orangeAgent: '单文件内通过 parent_id 构成 DAG 树，BranchSwitch 指针无损切换',
        codexCli: '单文件为线性 Rollout 流，fork 时派生新的 RolloutId 文件',
      },
      {
        dimension: '写入模型',
        orangeAgent: 'JsonlSessionStore 直接追加 + 尾行崩溃截断自愈',
        codexCli: 'RolloutRecorder Actor 通过 mpsc 向后台写入任务异步刷盘',
      },
      {
        dimension: '索引联动',
        orangeAgent: 'JSONL 为唯一真相源，SQLite FTS5 作为可随时重建的派生索引',
        codexCli: 'Rollout 写入时同步更新 state_db 元数据表',
      },
    ],
    tradeOffs: [
      'Codex 的异步 Actor 写入在高频流式事件下对主循环零阻塞，且每个分支独立文件便于归档；',
      'OrangeAgent 的单文件树结构让“同一次任务的多方案试错”全部留在同一张树图里，配合 `checkpoint_sha` 能直接把代码快照和对话节点一一绑定。',
    ],
  },
  deepDive: {
    dataFlow: [
      '新消息通过 JsonlSessionStore::append_message 附带当前 active_leaf_id 作为 parent_id 写入文件末尾。',
      '执行 /branch 时写入 EntryKind::BranchSwitch 并更新内存中的 active_leaf_id。',
      '构造上下文时从 active_leaf_id 沿 parent_id 逆向回溯（带 HashSet 环路检测）得到当前分支消息链。',
    ],
    contracts: [
      {
        symbol: 'JsonlSessionStore',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '管理 append-only 树状 JSONL 读写、分支切换与尾行自愈',
      },
      {
        symbol: 'EntryKind',
        kind: 'Enum',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '定义 Header / Message / Compaction / BranchSwitch / Metadata 五类条目',
      },
      {
        symbol: 'SessionEntry',
        kind: 'Struct',
        file: 'crates/orangeagent-spine/src/session/jsonl.rs',
        responsibility: '封装 id、parent_id 与时间戳的持久化单行结构',
      },
    ],
    decisions: [
      {
        question: '为什么坚持 JSONL 为唯一真相源，而不是直接把消息全存进 SQLite？',
        choice: 'JSONL 存完整会话树，SQLite 只做可删可重建的派生索引',
        rationale: '纯文本 JSONL 人类可读、可用 jq/grep 直接排查、天然适合 Git/备份且崩溃只影响最后一行。',
        tradeOff: '按关键词全文检索历史时需要配合 SQLite FTS5（下一阶段 s06）加速。',
      },
    ],
  },
};
