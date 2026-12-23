import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FEN, MOVES, at, layout } from '@/lib/chess';
import { REPLIES } from '@/lib/chessData';
import { PROJECTS } from '@/data/projects';

/** Everything a visitor can read, without comments and code. */
function words(dir: string): string {
  return readdirSync(dir, { withFileTypes: true })
    .map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return words(path);
      if (!/\.(astro|ts|tsx)$/.test(entry.name)) return '';
      return readFileSync(path, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/<style[\s\S]*?<\/style>/g, '');
    })
    .join('\n');
}
const site = words('src');

describe('what the site claims', () => {
  it('does not bring back figures that turned out to be wrong', () => {
    for (const wrong of ['0.92', '0.87', '0.78', '62 times', 'real-world banking'])
      expect(site).not.toContain(wrong);
  });

  it('shows the withdrawn chess figures only where they are corrected', () => {
    const page = readFileSync('src/pages/projects/chess-engine.astro', 'utf8');
    for (const old of ['0.506', '50,000', '6.2 times']) {
      expect(site.split(old)).toHaveLength(2);
      expect(page).toContain(old);
    }
  });

  it('leaves out the projects that are off the site for now', () => {
    expect(site).not.toMatch(/\bVERA\b|handy-voice/);
    expect(PROJECTS.map((p) => p.slug)).toEqual([
      'chess-engine',
      'geocounterfactual',
      'llm-router',
      'legal-nlp',
    ]);
  });

  it('links to the chess app, and makes no link for anything not hosted yet', () => {
    const live = PROJECTS.flatMap((p) => ('live' in p ? [[p.slug, p.live]] : []));
    expect(live).toEqual([
      [
        'chess-engine',
        { label: 'Play against it', url: 'https://explainmate-ashy.vercel.app/' },
      ],
      ['geocounterfactual', { label: 'Live replay coming soon' }],
    ]);
  });

  it('uses no em dashes in visible copy', () => {
    expect(site).not.toContain('—');
  });
});

describe('the board on the homepage', () => {
  it('is a full position with one white and one black pawn moved', () => {
    const pieces = layout();
    expect(Object.keys(pieces)).toHaveLength(32);
    expect(pieces.c4).toBe('P');
    expect(pieces.e5).toBe('p');
    expect(FEN.split('/')).toHaveLength(8);
  });

  it('offers three moves that start on the right piece and land on an empty square', () => {
    const pieces = layout();
    expect(MOVES).toHaveLength(3);
    for (const move of MOVES) {
      expect(pieces[move.from]).toBe(move.piece);
      expect(pieces[move.to]).toBeUndefined();
      expect(layout(move)[move.to]).toBe(move.piece);
      expect(REPLIES[move.san]!.length).toBeGreaterThan(20);
      expect(move.why.at(-1)).toContain(`${move.gains.length} square`);
    }
  });

  it('counts squares from the top left', () => {
    expect(at('a8')).toEqual({ x: 0, y: 0 });
    expect(at('h1')).toEqual({ x: 7, y: 7 });
  });
});
