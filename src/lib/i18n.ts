export type Locale = 'zh' | 'en';

export interface UiDict {
  brand: string;
  nav: {
    home: string;
    lessons: string;
    evolution: string;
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
  evolution: {
    overviewBadge: string;
    overviewTitle: string;
    overviewSubtitle: string;
    foundationVsEvolutionTitle: string;
    enterTrack: string;
    buildsOnLabel: string;
    compareDiffBtn: string;
    baselineTitle: string;
    painPointsTitle: string;
    tabs: {
      upgrades: string;
      source: string;
      verification: string;
    };
    triggerLabel: string;
    mechanismLabel: string;
    pitfallLabel: string;
    metricsTitle: string;
    invariantsTitle: string;
    decisionsTitle: string;
    prev: string;
    next: string;
    sidebarTitle: string;
    backToOverview: string;
    backToFoundation: string;
    sidebarDrawerLabel: (slug: string) => string;
    lessonBacklinkTitle: string;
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
    evolution: '演进',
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
  evolution: {
    overviewBadge: 'Harness 生产演进（1 → N）',
    overviewTitle: 'Agent Harness 演进模块',
    overviewSubtitle:
      '原 s01–s13 讲清了如何从 0 到 1 搭出能跑的 Coding Agent；本模块按 Harness 组成粒度（e01–e06）拆解它进入真实长程任务后撞上了哪些暗礁，以及每个子系统如何进化到生产级扛打状态。',
    foundationVsEvolutionTitle: '从 0→1 地基到 1→N 生产演进',
    enterTrack: '进入演进拆解',
    buildsOnLabel: '承接基线：',
    compareDiffBtn: '对比基线源码 Diff',
    baselineTitle: '0→1 基线做法（Before）',
    painPointsTitle: '真实长程任务下的生产暗礁',
    tabs: {
      upgrades: 'Upgrades · 演进机制',
      source: 'Source · 最新源码',
      verification: 'Verification · 实测与取舍',
    },
    triggerLabel: '驱动暗礁：',
    mechanismLabel: '升级机制：',
    pitfallLabel: '工程防坑：',
    metricsTitle: 'Before → After 量化实测对比',
    invariantsTitle: '关键边界与安全不变量',
    decisionsTitle: '演进架构取舍（Design Decisions）',
    prev: '上一演进子系统',
    next: '下一演进子系统',
    sidebarTitle: 'Harness 演进目录',
    backToOverview: '演进总览（e01–e06）',
    backToFoundation: '返回 0→1 基础课（s01–s13）',
    sidebarDrawerLabel: (slug) => `Harness 演进目录（${slug} / 6 篇）`,
    lessonBacklinkTitle: '该模块的后续生产演进',
  },
  footer: {
    tagline: '纯 Rust 构建生产级 Coding Agent 的 13 课教程与 6 大 Harness 演进拆解',
    repoNote: '静态导出站点 · 所有源码与评测数据均源自 Tidehyc/orangeagent 真实 Git 历史',
  },
};

const EN_DICT: UiDict = {
  brand: 'Learn OrangeAgent',
  nav: {
    home: 'Home',
    lessons: 'Lessons',
    evolution: 'Evolution',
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
  evolution: {
    overviewBadge: 'Harness Production Evolution (1 → N)',
    overviewTitle: 'Agent Harness Evolution',
    overviewSubtitle:
      'Lessons s01–s13 cover building a Coding Agent from 0 to 1. Organized by Harness subsystem (e01–e06), this module dissects the production failure modes encountered in long-horizon tasks and how each component hardened to survive them.',
    foundationVsEvolutionTitle: 'From 0→1 Foundation to 1→N Hardening',
    enterTrack: 'Explore Evolution',
    buildsOnLabel: 'Builds on:',
    compareDiffBtn: 'Compare Baseline Diff',
    baselineTitle: '0→1 Baseline Approach (Before)',
    painPointsTitle: 'Production Failure Modes',
    tabs: {
      upgrades: 'Upgrades · Mechanisms',
      source: 'Source · Latest Code',
      verification: 'Verification · Metrics & Trade-offs',
    },
    triggerLabel: 'Failure Trigger: ',
    mechanismLabel: 'Upgrade Mechanism: ',
    pitfallLabel: 'Engineering Pitfall: ',
    metricsTitle: 'Measured Before → After Impact',
    invariantsTitle: 'Critical Boundaries & Invariants',
    decisionsTitle: 'Evolution Design Decisions',
    prev: 'Previous Subsystem',
    next: 'Next Subsystem',
    sidebarTitle: 'Harness Evolution',
    backToOverview: 'Evolution Overview (e01–e06)',
    backToFoundation: 'Back to 0→1 Lessons (s01–s13)',
    sidebarDrawerLabel: (slug) => `Harness Evolution (${slug} / 6 tracks)`,
    lessonBacklinkTitle: 'Production Evolution of This Module',
  },
  footer: {
    tagline: '13 foundation lessons and 6 Harness evolution tracks in pure Rust',
    repoNote: 'Static export · All code snapshots and metrics come from Tidehyc/orangeagent',
  },
};

export function getDict(locale: Locale = 'zh'): UiDict {
  return locale === 'en' ? EN_DICT : ZH_DICT;
}
