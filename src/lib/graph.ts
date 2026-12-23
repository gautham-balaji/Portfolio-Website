/**
 * The 50 real Supreme Court judgments that Legal NLP was tested on, joined to the
 * laws and cases that at least two of them share. The matches, and the laws that
 * explain them, are the project's own output.
 */
import data from '@/data/judgments.json';

export interface Node {
  x: number;
  y: number;
  kind: string;
  /** How many judgments are joined to it. */
  size: number;
  /** Laws and cited cases only. */
  name?: string;
  /** Judgments only. `near` is its three closest, `why` what it shares with each. */
  id?: string;
  year?: number;
  area?: string;
  near?: number[];
  why?: number[][];
}

export const WIDTH = data.width;
export const HEIGHT = data.height;
export const nodes = data.nodes as Node[];
export const edges = data.edges as [number, number][];

export const at = (id: string) => nodes.findIndex((n) => n.id === id);

/** The judgment shown first: two firms fighting over a trade mark. */
export const FIRST = at('2008_P_8');

export const LEGAL = [
  { id: '2008_P_8', label: 'A trade mark fight', short: 'Brand' },
  { id: '2011_S_308', label: 'Farmland taken for a jail', short: 'Land' },
  { id: '2011_I_16', label: 'A bribery case', short: 'Bribery' },
] as const;

export function radius(n: Node) {
  if (n.kind === 'judgment') return 5.5;
  return n.kind === 'act' ? 5 + Math.sqrt(n.size) * 2.5 : 4 + Math.sqrt(n.size) * 1.6;
}

/** A judgment's matches, and the lines through the laws they share with it. */
export function lit(i: number) {
  const { near = [], why = [] } = nodes[i]!;
  const lines = new Map<string, [number, number]>();
  why.forEach((shared, k) => {
    for (const law of shared)
      for (const judgment of [i, near[k]!]) lines.set(`${judgment}-${law}`, [judgment, law]);
  });
  return { near, shared: [...new Set(why.flat())], lines: [...lines.values()] };
}

/**
 * Which names fit without running into each other, for the judgment picked. The
 * laws it shares come first, then the busiest ones.
 */
export function names(i: number) {
  const { shared, near } = lit(i);
  const first = nodes[i]!.why![0]!;
  const named = nodes.map((_, k) => k).filter((k) => nodes[k]!.name);
  const worth = ({ kind, name }: Node) => kind !== 'case' || / v /.test(name!);
  const picked = [i, ...near];
  const order = named
    .filter((k) => (shared.includes(k) || nodes[k]!.size > 4) && worth(nodes[k]!))
    .sort(
      (a, b) =>
        Number(first.includes(b)) - Number(first.includes(a)) ||
        Number(shared.includes(b)) - Number(shared.includes(a)) ||
        nodes[b]!.size - nodes[a]!.size,
    );
  const taken: number[][] = [];
  const out = new Map<number, { x: number; y: number; anchor: string }>();
  for (const k of order) {
    const n = nodes[k]!;
    const long = short(n).length * 9;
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
      ...[-gap, gap + 12, -gap - 14, gap + 26].flatMap((dy) => [
        { x: n.x + 4, y: n.y + dy, anchor: 'start', left: n.x + 4 },
        { x: n.x - 4, y: n.y + dy, anchor: 'end', left: n.x - 4 - long },
      ]),
    ]
      .map((at, far) => {
        const box = [at.left, at.y - 17, at.left + long, at.y + 6];
        const free =
          box[0]! > -20 &&
          box[2]! < WIDTH + 20 &&
          taken.every(
            (t) => box[2]! < t[0]! || box[0]! > t[2]! || box[3]! < t[1]! || box[1]! > t[3]!,
          );
        const under = nodes.map((_, m) => m).filter((m) => hits(box, m));
        const key = under.filter((m) => named.includes(m) || picked.includes(m)).length;
        const chosen = under.filter((m) => picked.includes(m)).length;
        return {
          ...at,
          box,
          free,
          key,
          cost: far / 2 + under.length + key * 10 + chosen * 100,
        };
      })
      // The names that explain the closest match are always there, even if they cover a dot.
      .filter((at) => at.free && (at.key === 0 || first.includes(k)))
      .sort((p, q) => p.cost - q.cost)[0];
    if (!best) continue;
    taken.push(best.box);
    out.set(k, { x: best.x, y: best.y, anchor: best.anchor });
  }
  return out;
}

/** On the drawing a section goes by its number and a case by its first party. */
export const short = (n: Node) =>
  n.kind === 'act' ? n.name! : n.name!.split(n.kind === 'case' ? ' v ' : ',')[0]!;

const list = (all: string[]) => all.join(' and ');

/** Some earlier cases are only known by where they were reported. */
const caseName = (name: string) =>
  / v /.test(name)
    ? name.replace(/\.$/, '')
    : `an earlier case (${name.replace(/^\((.*?)\)/, '$1')})`;

/** What the match for each of the three choices is about, read from the judgments. */
const ABOUT: Record<string, string> = {
  '2008_P_8': 'a 2010 fight over the name “Infosys”',
  '2011_S_308': 'a 2014 fight over a sugar mill’s land',
  '2011_I_16': 'a 1971 case against an army major',
};

/** "Sections 46 and 56 of the Trade and Merchandise Marks Act" */
function phrase(shared: number[]) {
  const acts = new Map<string, string[]>();
  const rest: string[] = [];
  for (const { kind, name } of shared.map((k) => nodes[k]!)) {
    const [part, act] = name!.split(', ');
    if (kind === 'act') rest.push(`the ${name}`);
    else if (kind === 'case') rest.push(caseName(name!));
    else {
      const of = act ?? 'Constitution';
      acts.set(of, [...(acts.get(of) ?? []), part!]);
    }
  }
  const sections = [...acts].map(([act, parts]) => {
    const [word] = parts[0]!.split(' ');
    const numbers = parts.map((p) => p.split(' ')[1]!);
    return `${word}${numbers.length > 1 ? 's' : ''} ${list(numbers)} of the ${act}`;
  });
  return list([...sections, ...rest]);
}

export function because(i: number) {
  const { id, near, why } = nodes[i]!;
  const shared = why![0]!;
  const closest = nodes[near![0]!]!;
  return (
    `<p><strong>The closest is ${ABOUT[id!] ?? `a ${closest.year} ${closest.area!.toLowerCase()} case`}</strong><br>` +
    (shared.length
      ? `Both cite ${phrase(shared)}.`
      : 'They share no laws, so it matched on meaning alone.') +
    '</p>'
  );
}
