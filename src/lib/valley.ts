/**
 * The Kadapa valley on the homepage, and the rule that judges water in it.
 *
 * The land is a real 4.28 km square of Andhra Pradesh: Copernicus elevation
 * and slope and a Sentinel-2 picture, all taken from a recorded
 * GeoCounterfactual run and resampled to 288 cells a side.
 *
 * `public/particles/valley.png` packs three layers into one image: height in
 * the red channel and the top half of green (12 bits), the approved dams in
 * green's lowest bit, and slope in blue at a fifth of a degree per step.
 */
export const SIZE = 288;
export const WIDTH_M = 4280;
const CELL_M = WIDTH_M / SIZE;
const LOW_M = 117.896;
const HIGH_M = 402.184;

/** Rule 1 of the critic (`backend/critic/rules.py`): same limits as the project. */
export const MAX_SLOPE = 2.5;
const MIN_BODY_M2 = 500;
const MIN_CELLS = Math.ceil(MIN_BODY_M2 / CELL_M ** 2);

/** Radius of the pool a visitor drops, in cells. About 130 m. */
export const POOL = 9;

export interface Land {
  /** Metres above sea level. */
  height: Float32Array;
  /** Degrees. */
  slope: Float32Array;
  /** 1 where one of the three approved dams holds water. */
  dam: Uint8Array;
}

export function decodeLand(rgba: Uint8ClampedArray): Land {
  const n = SIZE * SIZE;
  const land: Land = {
    height: new Float32Array(n),
    slope: new Float32Array(n),
    dam: new Uint8Array(n),
  };
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4]!;
    const g = rgba[i * 4 + 1]!;
    land.height[i] = LOW_M + ((r * 16 + (g >> 4)) / 4095) * (HIGH_M - LOW_M);
    land.dam[i] = g & 1;
    land.slope[i] = rgba[i * 4 + 2]! / 5;
  }
  return land;
}

export interface Verdict {
  accepted: boolean;
  /** Steepest ground under the pool, in degrees. */
  steepest: number;
}

/**
 * Water of 500 square metres or more cannot rest on ground steeper than 2.5
 * degrees. Steep cells only count when enough of them touch, corners included.
 */
export function judge(slope: Float32Array, cx: number, cy: number): Verdict {
  const inPool = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < SIZE && y < SIZE && (x - cx) ** 2 + (y - cy) ** 2 <= POOL ** 2;
  const steep = (x: number, y: number) => inPool(x, y) && slope[y * SIZE + x]! > MAX_SLOPE;
  const seen = new Set<number>();
  let steepest = 0;
  let accepted = true;

  for (let y = cy - POOL; y <= cy + POOL; y++) {
    for (let x = cx - POOL; x <= cx + POOL; x++) {
      if (!inPool(x, y)) continue;
      steepest = Math.max(steepest, slope[y * SIZE + x]!);
      if (!steep(x, y) || seen.has(y * SIZE + x)) continue;
      const queue: [number, number][] = [[x, y]];
      seen.add(y * SIZE + x);
      let cells = 0;
      while (queue.length) {
        const [px, py] = queue.pop()!;
        cells++;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const key = (py + dy) * SIZE + px + dx;
            if (steep(px + dx, py + dy) && !seen.has(key)) {
              seen.add(key);
              queue.push([px + dx, py + dy]);
            }
          }
        }
      }
      if (cells >= MIN_CELLS) accepted = false;
    }
  }
  return { accepted, steepest };
}

/** Places the buttons try, as cells from the north-west corner. */
export const PLACES = {
  hill: { x: 208, y: 192 },
  ravine: { x: 172, y: 138 },
  floor: { x: 195, y: 60 },
} as const;
