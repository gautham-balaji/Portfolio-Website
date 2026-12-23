import { edges, nodes, radius } from '@/lib/graph';
import { QUESTIONS } from '@/lib/route';
import { POOL, SIZE, WIDTH_M, type Land } from '@/lib/valley';
import { boardPixels } from './chessScene';
import { knight } from './knight.js';
import { FRAGMENT, VERTEX } from './shaders';

/** How much taller the hills are drawn than they are. */
const TALLER = 2.3;
/** The camera looks south-west at the ravines, with the dams in front. */
export const LAND_TILT = 0.66;
export const LAND_TURN = 4;

/** Where everything goes, in CSS pixels from the top left of the canvas. */
export interface Boxes {
  w: number;
  h: number;
  knight: { x: number; y: number; scale: number };
  board: { x: number; y: number; w: number };
  land: { x: number; y: number; scale: number };
  route: { x: number; y: number; w: number; h: number };
  graph: { x: number; y: number; unit: number };
}

export interface View {
  t: number;
  clock: number;
  arrival: number;
  yaw: number;
  pitch: number;
  landYaw: number;
  landPitch: number;
  pointer: { x: number; y: number };
  /** Top edge of the colour coming up from below. */
  tide: number;
}

const NAMES = [
  'uBoard', 'uLand', 'uPhoto', 'uFrom', 'uP', 'uIn', 'uT', 'uDpr', 'uKeep', 'uRes', 'uM',
  'uK', 'uKTurn', 'uB', 'uL', 'uLTurn', 'uPool', 'uPoolState', 'uHover',
  'uRouteA', 'uRouteB', 'uRoute', 'uG', 'uGLit', 'uTide',
] as const; // prettier-ignore

/** Repeatable random numbers, so the knight looks the same on every visit. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Points for the judgments and the lines between them: x, y and size in the
 * drawing's own units, then what it is (0 line, 1 judgment, 2 section or case, 3 act)
 * times 256 plus which one.
 */
function graphPoints(n: number, rnd: () => number) {
  const out = new Float32Array(n * 4);
  const pick = (weights: number[]) => {
    const total = weights.reduce((a, b) => a + b, 0);
    let sum = 0;
    const ends = weights.map((w) => (sum += w / total));
    return () => {
      const roll = rnd();
      const k = ends.findIndex((end) => end >= roll);
      return k < 0 ? ends.length - 1 : k;
    };
  };
  const line = pick(
    edges.map(([a, b]) => Math.hypot(nodes[a]!.x - nodes[b]!.x, nodes[a]!.y - nodes[b]!.y)),
  );
  const dot = pick(nodes.map((d) => radius(d) ** 2));
  for (let i = 0; i < n; i++) {
    const onLine = rnd() < 0.5;
    if (onLine) {
      const [a, b] = edges[line()]!;
      const at = rnd();
      out.set(
        [
          nodes[a]!.x + (nodes[b]!.x - nodes[a]!.x) * at,
          nodes[a]!.y + (nodes[b]!.y - nodes[a]!.y) * at,
          0.8,
          0,
        ],
        i * 4,
      );
    } else {
      const k = dot();
      const node = nodes[k]!;
      const kind = node.kind === 'judgment' ? 1 : node.kind === 'act' ? 3 : 2;
      const r = (radius(node) - 0.7) * Math.sqrt(rnd());
      const a = rnd() * 6.2832;
      out.set(
        [node.x + r * Math.cos(a), node.y + r * Math.sin(a), 1.25, kind * 256 + k],
        i * 4,
      );
    }
  }
  return out;
}

export async function crowd(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('no WebGL2');

  const small = Math.min(innerWidth, screen.width) < 700;
  const W = small ? 176 : SIZE;
  const N = W * W;
  const rnd = dice(7);
  const board = await boardPixels(W);
  const { pos, nor } = knight(N, rnd);

  // Match each point to a board cell in reading order, so the crowd moves
  // together. The board and the land share that cell.
  const order = Array.from({ length: N }, (_, i) => i);
  order.sort((a, b) => pos[b * 3 + 1]! - pos[a * 3 + 1]!);
  const cellOf = new Uint32Array(N);
  for (let r = 0; r < W; r++) {
    const row = order.slice(r * W, r * W + W).sort((a, b) => pos[a * 3]! - pos[b * 3]!);
    row.forEach((point, c) => (cellOf[point] = r * W + c));
  }

  // The amber points scattered through the knight become the amber squares.
  const gold = new Uint8Array(N);
  const isGold = (c: number) => board[c * 4]! > 240 && board[c * 4 + 2]! < 170;
  for (let p = 0; p < N; p++) {
    if (!isGold(cellOf[p]!) || gold[p]) continue;
    let other: number;
    do other = (rnd() * N) | 0;
    while (gold[other] || (isGold(cellOf[other]!) && other !== p));
    [cellOf[p], cellOf[other]] = [cellOf[other]!, cellOf[p]!];
    gold[other] = 1;
  }

  // Stored in random order, so a slower machine can draw only the first part.
  const shuffled = Uint32Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const data = new Float32Array(N * 16);
  const web = graphPoints(N, rnd);
  shuffled.forEach((p, slot) => {
    const c = cellOf[p]!;
    data.set(pos.subarray(p * 3, p * 3 + 3), slot * 16);
    data.set(nor.subarray(p * 3, p * 3 + 3), slot * 16 + 3);
    data.set(
      [((c % W) + 0.5) / W, (((c / W) | 0) + 0.5) / W, rnd(), rnd(), rnd(), gold[p]!],
      slot * 16 + 6,
    );
    data.set(web.subarray(slot * 4, slot * 4 + 4), slot * 16 + 12);
  });

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? 'link');
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, size] of [
    ['aKnight', 3],
    ['aNormal', 3],
    ['aCell', 2],
    ['aSeed', 4],
    ['aGraph', 4],
  ] as const) {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 64, offset * 4);
    offset += size;
  }
  const u = Object.fromEntries(
    NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;

  const textures = [0, 1, 2, 3, 4].map((unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    return texture;
  });
  const bytes = (unit: number, side: number, px: Uint8ClampedArray) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit]!);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA, side, side, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px),
    ); // prettier-ignore
  };
  bytes(0, W, board);
  bytes(2, 1, new Uint8ClampedArray([90, 80, 90, 0]));
  gl.uniform1i(u.uBoard, 0);
  gl.uniform1i(u.uLand, 1);
  gl.uniform1i(u.uPhoto, 2);
  gl.uniform1i(u.uRouteA, 3);
  gl.uniform1i(u.uRouteB, 4);
  gl.uniform4f(u.uGLit, -1, -1, -1, -1);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  const hills = new Float32Array(SIZE * SIZE);
  let box: Boxes;
  let dpr = 1;
  let keep = 1;
  let last: View | null = null;
  let hover = { x: 0, y: 0, on: 0, goal: 0 };
  let pool = { x: 0, y: 0, level: 0, state: 0, since: 0 };
  const route = { moved: 1, dot: 3, now: 4 };

  const corner = (x: number, y: number) => {
    const { landYaw: a = 0, landPitch: b = LAND_TILT } = last ?? {};
    const px = (x + 0.5) / SIZE - 0.5;
    const pz = (y + 0.5) / SIZE - 0.5;
    const py = hills[y * SIZE + x]! - 0.04;
    const qx = px * Math.cos(a) + pz * Math.sin(a);
    const z1 = pz * Math.cos(a) - px * Math.sin(a);
    const qy = py * Math.cos(b) - z1 * Math.sin(b);
    const qz = z1 * Math.cos(b) + py * Math.sin(b);
    const s = 2.6 / (2.6 - qz);
    return {
      x: box.land.x + qx * box.land.scale * s,
      y: box.land.y - qy * box.land.scale * s,
      z: qz,
    };
  };

  return {
    /** Points per side; the still pictures use it. */
    side: W,
    setBoard(px: Uint8ClampedArray) {
      bytes(0, W, px);
    },
    setLand(land: Land, photo: Uint8ClampedArray) {
      const metres = TALLER / WIDTH_M;
      let low = Infinity;
      for (const h of land.height) low = Math.min(low, h);
      for (let i = 0; i < hills.length; i++) hills[i] = (land.height[i]! - low) * metres;
      const texels = new Float32Array(SIZE * SIZE * 4);
      const step = 2 / SIZE;
      const painted = new Uint8ClampedArray(photo);
      for (let y = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++) {
          const i = y * SIZE + x;
          const at = (dx: number, dy: number) =>
            hills[
              Math.min(SIZE - 1, Math.max(0, y + dy)) * SIZE +
                Math.min(SIZE - 1, Math.max(0, x + dx))
            ]!;
          const gx = (at(1, 0) - at(-1, 0)) / step;
          const gz = (at(0, 1) - at(0, -1)) / step;
          const l = Math.hypot(gx, 1, gz);
          texels.set([hills[i]!, -gx / l, -gz / l, land.slope[i]!], i * 4);
          painted[i * 4 + 3] = land.dam[i] ? 255 : 0;
        }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures[1]!);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SIZE, SIZE, 0, gl.RGBA, gl.FLOAT, texels);
      bytes(2, SIZE, painted);
    },
    resize(next: Boxes) {
      box = next;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(box.w * dpr);
      canvas.height = Math.round(box.h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    /** Draw fewer, larger points when frames come late. */
    ease() {
      keep = Math.max(0.35, keep * 0.75);
    },
    hover(cell: { x: number; y: number } | null) {
      hover = cell
        ? { x: (cell.x + 0.5) / SIZE, y: (cell.y + 0.5) / SIZE, on: hover.on, goal: 1 }
        : { ...hover, goal: 0 };
    },
    pool(x: number, y: number, accepted: boolean) {
      let level = 0;
      let n = 0;
      for (let dy = -POOL; dy <= POOL; dy++)
        for (let dx = -POOL; dx <= POOL; dx++) {
          const h = hills[(y + dy) * SIZE + x + dx];
          if (dx * dx + dy * dy > POOL * POOL || h === undefined) continue;
          level += h;
          n++;
        }
      pool = {
        x: (x + 0.5) / SIZE,
        y: (y + 0.5) / SIZE,
        level: level / n + 0.0015,
        state: accepted ? 1 : 2,
        since: 0,
      };
    },
    /** Send every question to its new place. */
    setRoute(seats: Float32Array, dot: number, move: boolean) {
      const px = new Float32Array(64 * 64 * 4);
      for (let i = 0; i < QUESTIONS; i++) {
        px[i * 4] = box.route.x + seats[i * 3]!;
        px[i * 4 + 1] = box.route.y + seats[i * 3 + 1]!;
        px[i * 4 + 2] = seats[i * 3 + 2]!;
      }
      // Two textures take turns: the one just left and the one to go to.
      route.now = 7 - route.now;
      for (const unit of move ? [route.now] : [3, 4]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]!);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 64, 64, 0, gl.RGBA, gl.FLOAT, px);
      }
      gl.uniform1i(u.uRouteA, 7 - route.now);
      gl.uniform1i(u.uRouteB, route.now);
      route.dot = dot;
      route.moved = move ? 0 : 1;
    },
    light(judgment: number, near: number[]) {
      gl.uniform4f(u.uGLit, judgment, near[0]!, near[1]!, near[2]!);
    },
    project: corner,
    cellAt(px: number, py: number) {
      let best: { x: number; y: number } | null = null;
      let front = -Infinity;
      const reach = (box.land.scale / SIZE) * 1.6;
      for (let y = 0; y < SIZE; y += 2)
        for (let x = 0; x < SIZE; x += 2) {
          const c = corner(x, y);
          if (Math.abs(c.x - px) < reach && Math.abs(c.y - py) < reach && c.z > front) {
            front = c.z;
            best = { x, y };
          }
        }
      return best;
    },
    draw(view: View, dt: number) {
      last = view;
      pool.since += dt;
      route.moved = Math.min(1, route.moved + dt / 1.5);
      hover.on += (hover.goal - hover.on) * (1 - Math.exp(-dt * 14));
      const from = Math.min(3, Math.floor(view.t));
      const thick = 1 / Math.sqrt(keep);
      const { knight: k, board: b, land: l, graph: g } = box;
      gl.uniform1i(u.uFrom, from);
      gl.uniform1f(u.uP, view.t - from);
      gl.uniform1f(u.uIn, view.arrival);
      gl.uniform1f(u.uT, view.clock);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uKeep, thick);
      gl.uniform2f(u.uRes, box.w, box.h);
      gl.uniform2f(u.uM, view.pointer.x, view.pointer.y);
      gl.uniform4f(u.uK, k.x, k.y, k.scale, k.scale * (small ? 0.0056 : 0.00325));
      gl.uniform2f(u.uKTurn, view.yaw, view.pitch);
      gl.uniform4f(u.uB, b.x, b.y, b.w, b.w / W + 0.35);
      gl.uniform4f(u.uL, l.x, l.y, l.scale, (l.scale / W) * 1.45);
      gl.uniform2f(u.uLTurn, view.landYaw, view.landPitch);
      gl.uniform4f(u.uPool, pool.x, pool.y, (POOL + 0.4) / SIZE, pool.level);
      gl.uniform2f(u.uPoolState, pool.state, pool.since);
      gl.uniform3f(u.uHover, hover.x, hover.y, hover.on);
      gl.uniform2f(u.uRoute, route.moved, route.dot);
      gl.uniform4f(u.uG, g.x, g.y, g.unit, small ? 1.5 : 1.9);
      gl.uniform1f(u.uTide, view.tide);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, Math.round(N * keep));
    },
  };
}
