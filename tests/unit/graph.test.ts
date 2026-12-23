import { describe, expect, it } from 'vitest';
import { FIRST, LEGAL, because, edges, lit, names, nodes } from '@/lib/graph';

const judgments = nodes.map((_, i) => i).filter((i) => nodes[i]!.kind === 'judgment');

describe('the judgments', () => {
  it('are sixty, each with a court, a law and three other judgments near it', () => {
    expect(judgments).toHaveLength(60);
    for (const i of judgments) {
      const { law, court, near } = nodes[i]!;
      expect(nodes[law!]!.kind).toBe('law');
      expect(nodes[court!]!.kind).toBe('court');
      expect(new Set(near).size).toBe(3);
      expect(near).not.toContain(i);
      for (const other of [law, court])
        expect(edges.some(([a, b]) => [a, b].includes(i) && [a, b].includes(other!))).toBe(
          true,
        );
    }
  });

  it('always name the law and the court that explain a match', () => {
    for (const i of judgments)
      for (const k of lit(i).shared) expect(names(i).has(k), `${i} hides ${k}`).toBe(true);
  });

  it('say plainly what the matches share', () => {
    expect(LEGAL[0].id).toBe(String(FIRST));
    expect(because(FIRST)).toContain('All three matches apply it too');
    expect(because(27)).toContain('Two of its matches apply it too. One comes from');
    for (const i of judgments) expect(because(i)).not.toMatch(/undefined|All three comes/);
  });
});
