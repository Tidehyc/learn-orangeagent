import { createHighlighter, type Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighterInstance(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['github-light', 'github-dark-dimmed'],
      langs: ['rust', 'bash', 'json', 'toml'],
    });
  }
  return highlighterPromise;
}

export async function highlightCode(
  code: string,
  lang: 'rust' | 'bash' | 'json' | 'toml' = 'rust'
): Promise<string> {
  const highlighter = await getHighlighterInstance();
  return highlighter.codeToHtml(code, {
    lang,
    themes: {
      light: 'github-light',
      dark: 'github-dark-dimmed',
    },
    defaultColor: 'light',
  });
}
