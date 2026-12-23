/**
 * The 60 generated judgments Legal NLP was tested on, joined to their courts
 * and laws. `near` holds each one's three closest in meaning, from the
 * project's own sentence embeddings.
 */
import data from '@/data/judgments.json';

export interface Node {
  x: number;
  y: number;
  kind: string;
  size: number;
  /** Laws and courts only. */
  name?: string;
  /** Judgments only: numbers of other nodes. */
  law?: number;
  court?: number;
  near?: number[];
}

export const WIDTH = data.width;
export const HEIGHT = data.height;
export const nodes = data.nodes as Node[];
export const edges = data.edges as [number, number][];

/** The judgment shown first: Article 14, Mumbai High Court. */
export const FIRST = 69;

export const LEGAL = [
  { id: '69', label: 'An equality case', short: 'Equality' },
  { id: '27', label: 'A cruelty case', short: 'Cruelty' },
  { id: '40', label: 'A contract case', short: 'Contract' },
] as const;

export const radius = (n: Node) => (n.kind === 'judgment' ? 5.5 : 6 + Math.sqrt(n.size) * 2.6);

/** Which lines and dots explain a judgment's matches. */
export function lit(i: number) {
  const me = nodes[i]!;
  const near = me.near!;
  const shared = [me.law!, me.court!];
  const group = [i, ...near];
  return {
    near,
    shared,
    lines: edges.map(
      ([a, b]) =>
        (group.includes(a) && shared.includes(b)) || (group.includes(b) && shared.includes(a)),
    ),
  };
}

/**
 * Which names fit without running into each other, for the judgment picked. Its
 * own law and court come first, then the busiest ones.
 */
export function names(i: number) {
  const { shared, near } = lit(i);
  const named = nodes.map((_, k) => k).filter((k) => nodes[k]!.name);
  const picked = [i, ...near];
  const order = named
    .filter((k) => shared.includes(k) || nodes[k]!.size > 2)
    .sort(
      (a, b) =>
        Number(shared.includes(b)) - Number(shared.includes(a)) ||
        nodes[b]!.size - nodes[a]!.size,
    );
  const taken: number[][] = [];
  const out = new Map<number, { x: number; y: number; anchor: string }>();
  for (const k of order) {
    const n = nodes[k]!;
    const long = n.name!.length * 9;
    const gap = radius(n) + 8;
    const hits = (box: number[], m: number) => {
      const r = (picked.includes(m) ? 13 : radius(nodes[m]!)) + 1;
      return (
        m !== k &&
        nodes[m]!.x + r > box[0]! &&
        nodes[m]!.x - r < box[2]! &&
        nodes[m]!.y + r > box[1]! &&
        nodes[m]!.y - r < box[3]!
      );
    };
    const best = [
      { x: n.x + gap, y: n.y + 6, anchor: 'start', left: n.x + gap },
      { x: n.x - gap, y: n.y + 6, anchor: 'end', left: n.x - gap - long },
      { x: n.x, y: n.y - gap - 2, anchor: 'middle', left: n.x - long / 2 },
      { x: n.x, y: n.y + gap + 14, anchor: 'middle', left: n.x - long / 2 },
    ]
      .map((at) => {
        const box = [at.left, at.y - 17, at.left + long, at.y + 6];
        const free =
          box[0]! > -20 &&
          box[2]! < WIDTH + 20 &&
          taken.every(
            (t) => box[2]! < t[0]! || box[0]! > t[2]! || box[3]! < t[1]! || box[1]! > t[3]!,
          );
        const under = nodes.map((_, m) => m).filter((m) => hits(box, m));
        const key = under.filter((m) => named.includes(m) || picked.includes(m)).length;
        return { ...at, box, free, key, cost: under.length + key * 10 };
      })
      // The names that explain the match are always there, even if they cover a dot.
      .filter((at) => at.free && (at.key === 0 || shared.includes(k)))
      .sort((p, q) => p.cost - q.cost)[0];
    if (!best) continue;
    taken.push(best.box);
    out.set(k, { x: best.x, y: best.y, anchor: best.anchor });
  }
  return out;
}

const COUNT = ['None', 'One', 'Two', 'All three'];

export function because(i: number) {
  const me = nodes[i]!;
  const near = me.near!.map((n) => nodes[n]!);
  const law = near.filter((n) => n.law === me.law).length;
  const court = near.filter((n) => n.court === me.court).length;
  const where = nodes[me.court!]!.name!.replace(
    /^(Mumbai|Delhi|Madras|Karnataka|Supreme|District|Sessions)/,
    'the $1',
  );
  const does = law === 1 ? 'applies' : 'apply';
  const comes = court === 1 ? 'comes' : 'come';
  return (
    `<p><strong>${nodes[me.law!]!.name}</strong><br>` +
    (law === 3 && court === 3
      ? `All three matches apply it too, and all three come from ${where}.`
      : `${COUNT[law]} of its matches ${does} it too. ${COUNT[court]} ${comes} from ${where}.`) +
    '</p>'
  );
}
