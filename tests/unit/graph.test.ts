import { describe, expect, it } from 'vitest';
import { FIRST, LEGAL, at, because, edges, lit, names, nodes, short } from '@/lib/graph';

const judgments = nodes.map((_, i) => i).filter((i) => nodes[i]!.kind === 'judgment');

describe('the judgments', () => {
  it('are fifty, each with three other judgments near it', () => {
    expect(judgments).toHaveLength(50);
    for (const i of judgments) {
      const { near, why } = nodes[i]!;
      expect(new Set(near).size).toBe(3);
      expect(near).not.toContain(i);
      expect(why).toHaveLength(3);
      for (const k of near!) expect(nodes[k]!.kind).toBe('judgment');
    }
  });

  it('only claim to share a law that both are joined to', () => {
    const joined = (a: number, b: number) =>
      edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    // A judgment is joined to an act directly or through one of its sections.
    const applies = (judgment: number, law: number) =>
      joined(judgment, law) ||
      nodes.some((_, k) => k !== judgment && joined(judgment, k) && joined(k, law));
    for (const i of judgments)
      nodes[i]!.near!.forEach((other, k) => {
        for (const law of nodes[i]!.why![k]!) {
          expect(nodes[law]!.kind).not.toBe('judgment');
          expect(applies(i, law) && applies(other, law), `${i} and ${other}`).toBe(true);
        }
      });
  });

  it('name the laws that explain the first match', () => {
    for (const { id } of LEGAL) {
      expect(at(id)).toBeGreaterThanOrEqual(0);
      for (const k of nodes[at(id)]!.why![0]!) expect(names(at(id)).has(k)).toBe(true);
    }
    for (const i of judgments) expect(lit(i).near).toHaveLength(3);
  });

  it('keep names off the picked judgments', () => {
    for (const { id } of LEGAL) {
      const picked = [at(id), ...lit(at(id)).near];
      for (const [k, spot] of names(at(id))) {
        const long = short(nodes[k]!).length * 9;
        const left = spot.x - long * { start: 0, middle: 0.5, end: 1 }[spot.anchor]!;
        const under = picked.filter((m) => {
          const { x, y } = nodes[m]!;
          return x > left && x < left + long && y > spot.y - 17 && y < spot.y + 6;
        });
        expect(under, short(nodes[k]!)).toEqual([]);
      }
    }
  });

  it('say plainly what they share', () => {
    expect(because(FIRST)).toContain(
      'The closest is a 2010 fight over the name “Infosys”</strong><br>Both cite Sections 46 and 56 of the Trade and Merchandise Marks Act.',
    );
    expect(because(at('2008_C_166'))).toContain('Article 226 of the Constitution');
    expect(because(at('1953_L_1'))).toContain('They share no laws');
    for (const i of judgments) expect(because(i)).not.toMatch(/undefined|NaN/);
  });
});
