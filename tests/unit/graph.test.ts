import { describe, expect, it } from 'vitest';
import { FIRST, LEGAL, at, because, edges, lit, names, nodes } from '@/lib/graph';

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

  it('say plainly what they share', () => {
    expect(because(FIRST)).toContain(
      'The closest is from 2010</strong><br>Both rely on Sections 46 and 56 of the Trade and Merchandise Marks Act.',
    );
    expect(because(at('2008_C_166'))).toContain('Article 226 of the Constitution');
    expect(because(at('1953_L_1'))).toContain('They share no laws');
    for (const i of judgments) expect(because(i)).not.toMatch(/undefined|NaN/);
  });
});
