export interface Project {
  slug: string;
  name: string;
  /** The case study's headline: what the project does, as a sentence. */
  headline: string;
  summary: string;
  made: string;
  code?: string;
}

const REPO = 'https://github.com/gautham-balaji';

/** In the order the homepage shows them. The end of each page leads to the next. */
export const PROJECTS = [
  {
    slug: 'chess-engine',
    name: 'ExplainMate',
    headline: 'ExplainMate tells you why it picked the move',
    summary:
      'A chess engine you can play against that gives its reasons in plain words. Then I checked every number I had published about it, and four were wrong.',
    made: 'Python, TensorFlow and Flask. Built with Naren Kumar, March to September 2026.',
    code: `${REPO}/chess-bot`,
  },
  {
    slug: 'geocounterfactual',
    name: 'GeoCounterfactual',
    headline: 'An image generator that has to obey gravity',
    summary:
      'Ask for three dams in a real valley and it draws how the land could look in five years. A critic written in plain arithmetic sends back any picture that breaks physics.',
    made: 'Python, Stable Diffusion, LangGraph, FastAPI and React. Final-year project with Naren Kumar.',
    code: `${REPO}/geocounterfactual`,
  },
  {
    slug: 'handy-voice',
    name: 'handy-voice',
    headline: 'Voice control that never goes online',
    summary:
      'Spoken commands for Handy, an open source dictation app by CJ Pais. Say “send” and your message goes out. Say it in the middle of a sentence and it’s only a word.',
    made: 'Rust, as 53 patches on Handy. December 2026.',
    code: `${REPO}/handy-voice`,
  },
  {
    slug: 'legal-nlp',
    name: 'Legal NLP',
    headline: 'Legal NLP finds the related case',
    summary:
      'A prototype that joins court judgments to the courts, judges and laws they share, then uses those links to find similar ones.',
    made: 'Python, spaCy and NetworkX. Built with Naren Kumar and Jane Bernice in 2026.',
  },
] as const satisfies readonly Project[];

export type Slug = (typeof PROJECTS)[number]['slug'];
