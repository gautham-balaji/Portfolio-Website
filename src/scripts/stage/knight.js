/**
 * The knight, modelled at runtime from its outline: a side profile gives the
 * shape, the distance to its edge gives the thickness, and a turned base goes
 * underneath. No model file to download.
 *
 * Plain JavaScript because it is all array arithmetic.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  v = clamp((v - a) / (b - a));
  return v * v * (3 - 2 * v);
};

/**
 * Scatter `n` points over the surface.
 * @param {number} n
 * @param {() => number} rnd
 * @returns {{ pos: Float32Array, nor: Float32Array }}
 */
export function knight(n, rnd) {
  // Side profile facing left, one unit tall. Corner points are repeated so the curve stays sharp there.
  const P = [
    [-0.15, 0.262],
    [-0.182, 0.325],
    [-0.176, 0.405],
    [-0.128, 0.482],
    [-0.066, 0.54],
    [-0.108, 0.566],
    [-0.17, 0.553],
    [-0.232, 0.52],
    [-0.28, 0.52],
    [-0.3, 0.546],
    [-0.33, 0.572],
    [-0.334, 0.622],
    [-0.292, 0.69],
    [-0.226, 0.766],
    [-0.176, 0.826],
    [-0.14, 0.862],
    [-0.128, 0.95],
    [-0.128, 0.95],
    [-0.07, 0.905],
    [-0.004, 0.905],
    [0.086, 0.868],
    [0.164, 0.784],
    [0.216, 0.668],
    [0.236, 0.54],
    [0.226, 0.416],
    [0.196, 0.324],
    [0.16, 0.262],
  ];
  const G = 380,
    X0 = -0.44,
    Y0 = 0.22,
    S = 0.8 / G,
    c = document.createElement('canvas');
  c.width = c.height = G;
  const q = c.getContext('2d', { willReadFrequently: true }),
    px = (p) => [(p[0] - X0) / S, G - (p[1] - Y0) / S];
  q.beginPath();
  q.moveTo(...px(P[0]));
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      d = P[i + 1],
      e = P[Math.min(P.length - 1, i + 2)];
    q.bezierCurveTo(
      ...px([b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6]),
      ...px([d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6]),
      ...px(d),
    );
  }
  q.closePath();
  q.fill();
  const A = q.getImageData(0, 0, G, G).data,
    D = new Float32Array(G * G);
  for (let i = 0; i < G * G; i++) D[i] = A[i * 4 + 3] > 127 ? 1e6 : 0;
  // Distance to the edge, two passes.
  const near = (i, j, w) => {
    if (D[j] + w < D[i]) D[i] = D[j] + w;
  };
  for (let y = 1; y < G - 1; y++)
    for (let x = 1; x < G - 1; x++) {
      const i = y * G + x;
      if (D[i]) {
        near(i, i - 1, 1);
        near(i, i - G, 1);
        near(i, i - G - 1, 1.414);
        near(i, i - G + 1, 1.414);
      }
    }
  for (let y = G - 2; y > 0; y--)
    for (let x = G - 2; x > 0; x--) {
      const i = y * G + x;
      if (D[i]) {
        near(i, i + 1, 1);
        near(i, i + G, 1);
        near(i, i + G + 1, 1.414);
        near(i, i + G - 1, 1.414);
      }
    }
  const Z = new Float32Array(G * G),
    T = new Float32Array(G * G),
    bump = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
  for (let i = 0; i < G * G; i++) Z[i] = D[i] ? 0.285 * Math.sqrt(D[i] * S) : 0;
  for (let k = 0; k < 3; k++) {
    // soften the ridge down the middle
    for (let y = 3; y < G - 3; y++)
      for (let x = 3; x < G - 3; x++) {
        const i = y * G + x;
        T[i] =
          D[i] > 3
            ? (Z[i - 3] +
                Z[i + 3] +
                Z[i - 3 * G] +
                Z[i + 3 * G] +
                Z[i - 1] +
                Z[i + 1] +
                Z[i]) /
              7
            : Z[i];
      }
    Z.set(T);
  }
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      const i = y * G + x;
      if (!D[i]) continue;
      const u = X0 + x * S,
        v = Y0 + (G - y) * S,
        d = D[i] * S,
        keep = clamp(d / 0.02);
      const th = Math.atan2(v - 0.52, u + 0.06),
        back = smooth(-0.75, -0.45, th) * smooth(1.95, 1.72, th); // the mane follows the crest
      const mane =
        back * smooth(0.112, 0.1, d) * smooth(0.03, 0.08, u + smooth(0.76, 0.86, v) * 0.14);
      Z[i] +=
        keep *
        (mane * (0.015 + 0.012 * Math.sin(th * 20 + d * 38)) + // raised, with swept locks
          0.02 * bump(u, v, -0.085, 0.655, 0.075) - // cheek
          0.03 * bump(u, v, -0.168, 0.748, 0.024) +
          0.026 * bump(u, v, -0.166, 0.747, 0.011) +
          0.012 * bump(u, v, -0.176, 0.788, 0.026) - // eye
          0.024 * bump(u, v, -0.3, 0.622, 0.014) - // nostril
          0.02 *
            Math.exp(-((v - 0.553 - (u + 0.3) * 0.3) ** 2) / 0.00005) *
            smooth(-0.205, -0.235, u) - // mouth
          0.012 * Math.exp(-((u + 0.098) ** 2) / 0.00008) * smooth(0.86, 0.89, v)); // ear
    }
  const cells = [],
    area = [];
  let sum = 0;
  for (let y = 2; y < G - 2; y++)
    for (let x = 2; x < G - 2; x++) {
      const i = y * G + x;
      if (D[i] < 1) continue;
      const gx = (Z[i + 2] - Z[i - 2]) / (4 * S),
        gy = (Z[i - 2 * G] - Z[i + 2 * G]) / (4 * S),
        w = Math.min(3, Math.hypot(1, gx, gy));
      cells.push([x, y, gx, gy, i]);
      area.push((sum += w));
    }
  // Turned base: radius by height.
  const R = [
    [0, 0.3],
    [0.012, 0.316],
    [0.04, 0.318],
    [0.058, 0.3],
    [0.066, 0.268],
    [0.078, 0.262],
    [0.09, 0.276],
    [0.108, 0.276],
    [0.124, 0.25],
    [0.148, 0.208],
    [0.178, 0.182],
    [0.206, 0.176],
    [0.216, 0.196],
    [0.232, 0.214],
    [0.25, 0.212],
    [0.262, 0.196],
    [0.276, 0.166],
  ];
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    head = Math.round(n * 0.66),
    rings = [0];
  for (let i = 1; i < R.length; i++)
    rings.push(
      rings[i - 1] +
        (R[i][1] + R[i - 1][1]) * Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]),
    );
  const find = (arr, v) => {
    let a = 0,
      b = arr.length - 1;
    while (a < b) {
      const m = (a + b) >> 1;
      if (arr[m] < v) a = m + 1;
      else b = m;
    }
    return a;
  };
  for (let k = 0; k < n; k++) {
    let p, m;
    if (k < head) {
      const [x, y, gx, gy, i] = cells[find(area, rnd() * sum)],
        side = rnd() < 0.5 ? -1 : 1,
        l = Math.hypot(1, gx, gy);
      p = [X0 + (x + rnd()) * S, Y0 + (G - y - rnd()) * S, Z[i] * side];
      m = [-gx / l, -gy / l, side / l];
    } else {
      const i = Math.max(1, find(rings, rnd() * rings.at(-1))),
        t = rnd(),
        a = rnd() * 6.2832,
        r = R[i - 1][1] + (R[i][1] - R[i - 1][1]) * t,
        dy = R[i][0] - R[i - 1][0],
        dr = R[i][1] - R[i - 1][1],
        l = Math.hypot(dy, dr);
      p = [r * Math.cos(a), R[i - 1][0] + dy * t, r * Math.sin(a)];
      m = [(Math.cos(a) * dy) / l, -dr / l, (Math.sin(a) * dy) / l];
    }
    pos.set(p, k * 3);
    nor.set(m, k * 3);
  }
  return { pos, nor };
}
