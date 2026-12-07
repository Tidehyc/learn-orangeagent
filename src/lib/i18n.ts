export type Locale = 'zh' | 'en';

export interface UiDict {
  brand: string;
  nav: {
    timeline: string;
    layers: string;
    compare: string;
    eval: string;
    github: string;
    langZh: string;
    langEnSoon: string;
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
  };
  footer: {
    tagline: string;
    repoNote: string;
  };
}

const ZH_DICT: UiDict = {
  brand: 'Learn OrangeAgent',
  nav: {
    timeline: 'Timeline',
    layers: 'Layers',
    compare: 'Compare',
    eval: 'Eval Lab',
    github: 'GitHub',
    langZh: '中文',
    langEnSoon: 'EN (Soon)',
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
  },
  footer: {
    tagline: '纯 Rust 构建生产级 Coding Agent 的 14 步交互式源码教程',
    repoNote: '静态导出站点 · 所有源码与评测数据均源自 Tidehyc/orangeagent 真实 Git 历史',
  },
};

const EN_DICT: UiDict = {
  ...ZH_DICT,
  lesson: {
    tabs: {
      learn: 'Learn',
      code: 'Code',
      deepDive: 'Deep Dive',
    },
    prev: 'Previous',
    next: 'Next',
    codexTitle: 'Dive into Codex CLI (codex-rs) Source',
    codexSubtitle: 'Module mapping and architectural trade-offs in openai/codex',
  },
  footer: {
    tagline: '14 interactive steps to build a production Coding Agent in pure Rust',
    repoNote: 'Static export · All code snapshots and metrics come from Tidehyc/orangeagent',
  },
};

export function getDict(locale: Locale = 'zh'): UiDict {
  return locale === 'en' ? EN_DICT : ZH_DICT;
}
