/**
 * RouteWise on the homepage: 3,738 benchmark questions, each sent to one of 13
 * models for a given price of a wrong answer. Exported from the project's own
 * test (LLMRouterBench, first of its five splits, seed 42).
 */

/** Cheapest first, by what each one costs to answer every question. */
export const MODELS = [
  'DeepSeek V3',
  'Qwen3 235B',
  'DeepSeek V3.1',
  'Intern-S1',
  'Kimi K2',
  'GPT-5 Chat',
  'Gemini 2.5 Flash',
  'Qwen3 Thinking',
  'DeepSeek R1',
  'GLM-4.6',
  'Claude Sonnet 4',
  'GPT-5',
  'Gemini 2.5 Pro',
] as const;

export const QUESTIONS = 3738;

/** `right` is the average over the ten benchmarks, so a big one can't drown a small one. */
export const STOPS = [
  { id: 'cent', label: 'It costs 1 cent', short: '1 cent', right: 49.3, dollars: 4 },
  { id: 'dollar', label: 'It costs 1 dollar', short: '$1', right: 65.8, dollars: 101.4 },
  { id: 'ten', label: 'It costs 10 dollars', short: '$10', right: 68.2, dollars: 143.6 },
] as const;
export const GPT5 = { right: 65.1, dollars: 136.8 };

export type StopId = (typeof STOPS)[number]['id'];

export interface RouteFile {
  /** One letter per question for each stop: which model, and capital if it was wrong. */
  answers: string[];
}

export interface Dot {
  model: number;
  right: boolean;
}

export const read = (letters: string): Dot[] =>
  [...letters].map((c) => {
    const right = c >= 'a';
    return { model: c.charCodeAt(0) - (right ? 97 : 65), right };
  });

export interface Disc {
  model: number;
  count: number;
  x: number;
  y: number;
  r: number;
}

/** Room between two groups, in dot spacings. */
const GAP = 3.2;

/** Settle one group per model into the box: cheap on the left, nothing overlapping. */
function settle(counts: number[], w: number, h: number, step: number) {
  const discs: Disc[] = counts
    .map((count, model) => ({ model, count, x: 0, y: 0, r: step * Math.sqrt(count) }))
    .filter((d) => d.count > 0);
  const total = discs.reduce((sum, d) => sum + d.r, 0);
  let along = 0;
  const home = discs.map((d) => {
    const x = ((along + d.r / 2) / total) * w;
    along += d.r;
    return x;
  });
  discs.forEach((d, i) => {
    d.x = home[i]!;
    d.y = h * (0.5 + (i % 2 ? 0.22 : -0.22));
  });
  let worst = 0;
  const rounds = 420;
  for (let n = 0; n < rounds; n++) {
    const pull = 0.03 * (1 - n / rounds);
    discs.forEach((d, i) => {
      d.x += (home[i]! - d.x) * pull;
      d.y += (h / 2 - d.y) * pull;
    });
    worst = 0;
    for (let i = 0; i < discs.length; i++)
      for (let j = i + 1; j < discs.length; j++) {
        const a = discs[i]!;
        const b = discs[j]!;
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y || 0.01;
        const far = Math.hypot(dx, dy);
        const over = a.r + b.r + GAP * step - far;
        if (over <= 0) continue;
        worst = Math.max(worst, over);
        // The smaller one gives way.
        const share = (b.r * b.r) / (a.r * a.r + b.r * b.r);
        a.x -= (dx / far) * over * share;
        a.y -= (dy / far) * over * share;
        b.x += (dx / far) * over * (1 - share);
        b.y += (dy / far) * over * (1 - share);
      }
    for (const d of discs) {
      d.x = Math.min(w - d.r, Math.max(d.r, d.x));
      d.y = Math.min(h - d.r, Math.max(d.r, d.y));
    }
  }
  const fits = worst < GAP * step * 0.7 && discs.every((d) => d.r * 2 <= Math.min(w, h));
  return { discs, fits };
}

/** One layout per stop, all with dots of the same size so the groups can be compared. */
export function arrange(stops: Dot[][], w: number, h: number) {
  const counts = stops.map((dots) => {
    const c = MODELS.map(() => 0);
    for (const d of dots) c[d.model]!++;
    return c;
  });
  let step = Math.sqrt((w * h * 0.68) / (Math.PI * QUESTIONS));
  for (;;) {
    const found = counts.map((c) => settle(c, w, h, step));
    if (found.every((f) => f.fits) || step < 0.6)
      return { step, discs: found.map((f) => f.discs) };
    step *= 0.95;
  }
}

/** Where every question sits: right answers from the middle out, then the wrong ones. */
export function seats(dots: Dot[], discs: Disc[], step: number) {
  const out = new Float32Array(dots.length * 3);
  const taken = MODELS.map(() => 0);
  const spot = MODELS.map((_, m) => discs.find((d) => d.model === m));
  for (const right of [true, false])
    dots.forEach((dot, i) => {
      if (dot.right !== right) return;
      const disc = spot[dot.model]!;
      const n = taken[dot.model]!++;
      const r = step * Math.sqrt(n + 0.5);
      const a = n * 2.399963;
      out.set([disc.x + r * Math.cos(a), disc.y + r * Math.sin(a), right ? 1 : 0], i * 3);
    });
  return out;
}

export const answer = (stop: (typeof STOPS)[number]) =>
  `<p><strong>${stop.right.toFixed(1)}% right for $${Math.round(stop.dollars)}</strong><br>` +
  `Sending everything to GPT-5 gets ${GPT5.right}% right for $${Math.round(GPT5.dollars)}.</p>`;
