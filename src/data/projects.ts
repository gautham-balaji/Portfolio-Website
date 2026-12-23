export interface Project {
  slug: string;
  name: string;
  /** The case study's headline: what the project does, as a sentence. */
  headline: string;
  summary: string;
  made: string;
  /** Somewhere to use it, and what the button says. No url yet? The label shows as plain text. */
  live?: { label: string; url?: string };
  code?: string;
}

const REPO = 'https://github.com/gautham-balaji';

/** In the order the homepage shows them. The end of each page leads to the next. */
export const PROJECTS = [
  {
    slug: 'chess-engine',
    name: 'ExplainMate',
    headline: 'ExplainMate gives you reasons you can check',
    summary:
      'A chess engine you can play against that gives reasons for its moves in plain words. Later I went back over the numbers I had published about it, and four of the main ones were wrong.',
    made: 'Python, TensorFlow and Flask. March to December 2026.',
    live: { label: 'Play against it', url: 'https://explainmate-ashy.vercel.app/' },
    code: `${REPO}/chess-bot`,
  },
  {
    slug: 'geocounterfactual',
    name: 'GeoCounterfactual',
    headline: 'An image generator that has to obey gravity',
    summary:
      'Ask for three dams in a real valley and it draws how the land could look in five years. A critic written in plain arithmetic sends back pictures that break physics.',
    made: 'Python, Stable Diffusion, LangGraph, FastAPI and React. Final-year project.',
    live: { label: 'Live replay coming soon' },
    code: `${REPO}/geocounterfactual`,
  },
  {
    slug: 'llm-router',
    name: 'RouteWise',
    headline: 'RouteWise decides which AI model a question is worth',
    summary:
      'You say what a wrong answer costs you. It weighs that against what 13 AI models charge and picks one for every question.',
    made: 'Python, PyTorch and FastAPI. Started in December 2026 and still being built.',
  },
  {
    slug: 'legal-nlp',
    name: 'Legal NLP',
    headline: 'Legal NLP finds the related case',
    summary:
      'It reads Indian court judgments, joins them up by the laws they apply and the cases they cite, and finds the ones most like each other.',
    made: 'Python, sentence embeddings and NetworkX. Built in 2026.',
    code: `${REPO}/legal-nlp-with-knowledge-graphs`,
  },
] as const satisfies readonly Project[];

export type Slug = (typeof PROJECTS)[number]['slug'];
