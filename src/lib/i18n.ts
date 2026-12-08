export type Locale = 'zh' | 'en';

export interface UiDict {
  brand: string;
  nav: {
    home: string;
    lessons: string;
    timeline: string;
    layers: string;
    compare: string;
    eval: string;
    github: string;
    langZh: string;
    langEn: string;
    toggleTheme: string;
  };
  lesson: {
    tabs: {
      learn: string;
      code: string;
      deepDive: string;
    };
    prev: string;
    next: string;
    codexTitle: string;
    codexSubtitle: string;
    locLabel: (loc: number) => string;
    insightLabel: string;
    evalBacklinkPrefix: string;
    coreSkeletonTitle: string;
    problemTitle: string;
    solutionTitle: string;
    walkthroughTitle: string;
    pitfallLabel: string;
    changesFromPrevTitle: string;
    tryItTitle: string;
    dataFlowTitle: string;
    contractsTitle: string;
    contractsCols: {
      symbol: string;
      kind: string;
      file: string;
      responsibility: string;
    };
    decisionsTitle: string;
    decisionChoice: string;
    decisionRationale: string;
    decisionTradeOff: string;
    codexWorksTitle: string;
    codexSnippetTitle: string;
    contrastCols: {
      dimension: string;
      orangeAgent: string;
      codexCli: string;
    };
    codexTradeOffsTitle: string;
    sidebarDrawerLabel: (slug: string) => string;
  };
  eval: {
    verifiedCommit: string;
    decision: string;
    whyNotAlternatives: string;
    costAndMitigation: string;
  };
  footer: {
    tagline: string;
    repoNote: string;
  };
}

const ZH_DICT: UiDict = {
  brand: 'Learn OrangeAgent',
  nav: {
    home: '首页',
    lessons: '课程',
    timeline: '时间线',
    layers: '分层架构',
    compare: '源码对比',
    eval: '评测实验室',
    github: 'GitHub',
    langZh: '中文',
    langEn: 'EN',
    toggleTheme: '切换明暗主题',
  },
  lesson: {
    tabs: {
      learn: 'Learn · 原理解析',
      code: 'Code · 核心源码',
      deepDive: 'Deep Dive · 契约与取舍',
    },
    prev: '上一课',
    next: '下一课',
    codexTitle: '深入 Codex CLI (codex-rs) 源码对照',
    codexSubtitle: 'OpenAI 官方纯 Rust Coding Agent 对应模块与设计取舍',
    locLabel: (loc) => `累计 ${loc.toLocaleString()} LOC Rust`,
    insightLabel: '核心洞察：',
    evalBacklinkPrefix: '后续评测演进：',
    coreSkeletonTitle: '核心骨架（The Minimal Pattern）',
    problemTitle: '问题场景（The Problem）',
    solutionTitle: '通用解法（The Solution）',
    walkthroughTitle: '参考实现走读（How It Works in Rust）',
    pitfallLabel: '工程防坑：',
    changesFromPrevTitle: '本步演进增量',
    tryItTitle: '动手验证（Try It）',
    dataFlowTitle: '执行数据流摘要',
    contractsTitle: '核心类型与 Trait 契约表',
    contractsCols: {
      symbol: '符号',
      kind: '类型',
      file: '所在文件',
      responsibility: '职责说明',
    },
    decisionsTitle: '设计取舍（Design Decisions）',
    decisionChoice: '选型结论：',
    decisionRationale: '工程依据：',
    decisionTradeOff: '代价与兜底：',
    codexWorksTitle: 'Codex (`codex-rs`) 实仓实现拆解',
    codexSnippetTitle: 'Codex 实仓关键源码片段',
    contrastCols: {
      dimension: '对比维度',
      orangeAgent: 'OrangeAgent（参考实现）',
      codexCli: 'Codex CLI (`codex-rs`)',
    },
    codexTradeOffsTitle: '设计取舍总结',
    sidebarDrawerLabel: (slug) => `课程目录（${slug} / 13 课）`,
  },
  eval: {
    verifiedCommit: '验证提交',
    decision: '架构决策：',
    whyNotAlternatives: '为什么放弃替代方案：',
    costAndMitigation: '代价与兜底：',
  },
  footer: {
    tagline: '纯 Rust 构建生产级 Coding Agent 的 13 课交互式源码教程',
    repoNote: '静态导出站点 · 所有源码与评测数据均源自 Tidehyc/orangeagent 真实 Git 历史',
  },
};

const EN_DICT: UiDict = {
  brand: 'Learn OrangeAgent',
  nav: {
    home: 'Home',
    lessons: 'Lessons',
    timeline: 'Timeline',
    layers: 'Layers',
    compare: 'Compare',
    eval: 'Eval Lab',
    github: 'GitHub',
    langZh: '中文',
    langEn: 'EN',
    toggleTheme: 'Toggle color theme',
  },
  lesson: {
    tabs: {
      learn: 'Learn · Concepts',
      code: 'Code · Source',
      deepDive: 'Deep Dive · Contracts',
    },
    prev: 'Previous',
    next: 'Next',
    codexTitle: 'Dive into Codex CLI (codex-rs) Source',
    codexSubtitle: 'Module mapping and architectural trade-offs in openai/codex',
    locLabel: (loc) => `${loc.toLocaleString()} LOC Rust`,
    insightLabel: 'Key Insight: ',
    evalBacklinkPrefix: 'Eval Evolution: ',
    coreSkeletonTitle: 'The Minimal Pattern',
    problemTitle: 'The Problem',
    solutionTitle: 'The Solution',
    walkthroughTitle: 'How It Works in Rust',
    pitfallLabel: 'Engineering Pitfall: ',
    changesFromPrevTitle: 'Changes from Previous Step',
    tryItTitle: 'Try It',
    dataFlowTitle: 'Execution Data Flow',
    contractsTitle: 'Core Types & Trait Contracts',
    contractsCols: {
      symbol: 'Symbol',
      kind: 'Kind',
      file: 'File',
      responsibility: 'Responsibility',
    },
    decisionsTitle: 'Design Decisions',
    decisionChoice: 'Decision: ',
    decisionRationale: 'Rationale: ',
    decisionTradeOff: 'Cost & Mitigation: ',
    codexWorksTitle: 'How Codex (`codex-rs`) Implements It',
    codexSnippetTitle: 'Key `codex-rs` Source Excerpt',
    contrastCols: {
      dimension: 'Dimension',
      orangeAgent: 'OrangeAgent (Reference)',
      codexCli: 'Codex CLI (`codex-rs`)',
    },
    codexTradeOffsTitle: 'Trade-off Summary',
    sidebarDrawerLabel: (slug) => `Curriculum (${slug} / 13 lessons)`,
  },
  eval: {
    verifiedCommit: 'Verified Commit',
    decision: 'Decision: ',
    whyNotAlternatives: 'Why Not Alternatives:',
    costAndMitigation: 'Cost & Mitigation: ',
  },
  footer: {
    tagline: '13 interactive lessons on building a production Coding Agent in pure Rust',
    repoNote: 'Static export · All code snapshots and metrics come from Tidehyc/orangeagent',
  },
};

export function getDict(locale: Locale = 'zh'): UiDict {
  return locale === 'en' ? EN_DICT : ZH_DICT;
}
