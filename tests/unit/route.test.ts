import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MODELS,
  QUESTIONS,
  STOPS,
  answer,
  arrange,
  read,
  seats,
  type RouteFile,
} from '@/lib/route';

const file = JSON.parse(readFileSync('public/particles/route.json', 'utf8')) as RouteFile & {
  stops: { right: number; dollars: number }[];
};
const stops = file.answers.map(read);

describe('the questions on the homepage', () => {
  it('has a model and a verdict for every question at every price', () => {
    expect(stops).toHaveLength(STOPS.length);
    for (const dots of stops) {
      expect(dots).toHaveLength(QUESTIONS);
      expect(dots.every((d) => MODELS[d.model])).toBe(true);
    }
  });

  it('says what the project measured', () => {
    STOPS.forEach((stop, i) => {
      expect(stop.right).toBe(file.stops[i]!.right);
      expect(stop.dollars).toBeCloseTo(file.stops[i]!.dollars, 1);
    });
    expect(answer(STOPS[1])).toContain('65.8% right for $101');
  });

  it('spends more and gets more right as a wrong answer gets dearer', () => {
    for (const key of ['right', 'dollars'] as const)
      expect([...STOPS].sort((a, b) => a[key] - b[key])).toEqual([...STOPS]);
  });
});

describe.each([
  [780, 780],
  [355, 260],
  [335, 130],
  [900, 560],
])('groups in a %i by %i box', (w, h) => {
  const { step, discs } = arrange(stops, w, h);

  it('stay inside it and off each other', () => {
    expect(step).toBeGreaterThan(0.6);
    for (const set of discs)
      set.forEach((a, i) => {
        expect(a.x - a.r).toBeGreaterThanOrEqual(-0.5);
        expect(a.x + a.r).toBeLessThanOrEqual(w + 0.5);
        expect(a.y - a.r).toBeGreaterThanOrEqual(-0.5);
        expect(a.y + a.r).toBeLessThanOrEqual(h + 0.5);
        for (const b of set.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
      });
  });

  it('give every question a seat, right answers in the middle', () => {
    const at = seats(stops[1]!, discs[1]!, step);
    expect(at).toHaveLength(QUESTIONS * 3);
    expect(at.every(Number.isFinite)).toBe(true);
    for (const disc of discs[1]!) {
      let inner = 0;
      let outer = Infinity;
      stops[1]!.forEach((dot, i) => {
        if (dot.model !== disc.model) return;
        const far = Math.hypot(at[i * 3]! - disc.x, at[i * 3 + 1]! - disc.y);
        if (dot.right) inner = Math.max(inner, far);
        else outer = Math.min(outer, far);
      });
      expect(inner).toBeLessThanOrEqual(outer + 0.01);
    }
  });
});
