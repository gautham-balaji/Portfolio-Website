import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { PLACES, SIZE, decodeLand, judge, type Land } from '@/lib/valley';
import spots from './valley-spots.json';

let land: Land;

beforeAll(async () => {
  const { data } = await sharp('public/particles/valley.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  land = decodeLand(new Uint8ClampedArray(data));
});

describe('the Kadapa valley', () => {
  it('has the recorded range of heights', () => {
    expect(Math.min(...land.height)).toBeCloseTo(117.9, 1);
    expect(Math.max(...land.height)).toBeCloseTo(402.2, 1);
  });

  it('keeps the approved dams on ground that can hold water', () => {
    const wet = land.slope.filter((_, i) => land.dam[i] === 1);
    expect(wet.length).toBe(365);
    const flat = wet.filter((s) => s <= 3.5).length;
    expect(flat / wet.length).toBeGreaterThan(0.95);
  });

  // Expected verdicts come from the project's own method (NumPy and
  // scipy.ndimage.label with corners joined), run over the same grid.
  it.each(spots as [number, number, boolean, number][])(
    'judges %i, %i the way the project does',
    (x, y, accepted, steepest) => {
      const verdict = judge(land.slope, x, y);
      expect(verdict.accepted).toBe(accepted);
      expect(verdict.steepest).toBeCloseTo(steepest, 1);
    },
  );

  it('gives each button the answer its words promise', () => {
    const at = (p: { x: number; y: number }) => judge(land.slope, p.x, p.y).accepted;
    expect(at(PLACES.hill)).toBe(false);
    expect(at(PLACES.ravine)).toBe(false);
    expect(at(PLACES.floor)).toBe(true);
  });

  it('copes with the edge of the map', () => {
    expect(() => judge(land.slope, 0, 0)).not.toThrow();
    expect(() => judge(land.slope, SIZE - 1, SIZE - 1)).not.toThrow();
  });
});
