import {
  MODELS,
  STOPS,
  answer,
  arrange,
  read,
  seats,
  type Dot,
  type RouteFile,
  type StopId,
} from '@/lib/route';
import { picks } from './picks';

/** Shown until someone chooses; the particles arrive in this order. */
const FIRST: StopId = 'cent';

export interface RouteView {
  setRoute(seats: Float32Array, dot: number, move: boolean): void;
}

export async function loadRoute(): Promise<Dot[][]> {
  const file = (await (await fetch('/particles/route.json')).json()) as RouteFile;
  return file.answers.map(read);
}

export function routeScene(data: Promise<Dot[][]>) {
  const says = document.getElementById('route-answer')!;
  const names = document.getElementById('route-names')!;
  const still = document.getElementById('route-still') as HTMLCanvasElement;
  const slot = still.parentElement!;
  let view: RouteView | null = null;
  let stops: Dot[][] | null = null;
  let layout: ReturnType<typeof arrange> | null = null;
  let size = '';
  let stop: StopId = FIRST;

  const choices = picks('route', (id) => {
    stop = id as StopId;
    says.innerHTML = answer(STOPS.find((s) => s.id === stop)!);
    place(true);
  });

  function place(move: boolean) {
    if (!stops || !layout) return;
    const k = STOPS.findIndex((s) => s.id === stop);
    const discs = layout.discs[k]!;
    const at = seats(stops[k]!, discs, layout.step);
    const dot = layout.step * 1.62;
    if (view) view.setRoute(at, dot, move);
    else draw(at, dot);
    const small = innerWidth <= 820;
    names.classList.toggle('late', move && Boolean(view));
    names.replaceChildren(
      ...discs
        // No name where it would be wider than its group.
        .filter((d) => d.r * 1.05 > MODELS[d.model]!.length * (small ? 3.7 : 4.6) + 8)
        .map((d) => {
          const name = document.createElement('span');
          name.style.left = `${d.x}px`;
          name.style.top = `${d.y}px`;
          name.innerHTML = `${MODELS[d.model]}<br><b>${d.count.toLocaleString('en')}</b>`;
          return name;
        }),
    );
  }

  /** The still version draws the same dots without the particles. */
  function draw(at: Float32Array, dot: number) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    still.width = slot.clientWidth * dpr;
    still.height = slot.clientHeight * dpr;
    const q = still.getContext('2d')!;
    q.scale(dpr, dpr);
    for (const right of [1, 0]) {
      q.beginPath();
      q.fillStyle = right ? '#0b1437' : '#fff';
      for (let i = 0; i < at.length; i += 3) {
        if (at[i + 2] !== right) continue;
        q.moveTo(at[i]! + dot / 2, at[i + 1]!);
        q.arc(at[i]!, at[i + 1]!, dot / 2, 0, 7);
      }
      q.fill();
    }
  }

  function fit() {
    const now = `${slot.clientWidth} ${slot.clientHeight}`;
    if (!stops || !slot.clientWidth) return;
    if (now !== size) layout = arrange(stops, slot.clientWidth, slot.clientHeight);
    size = now;
    place(false);
  }

  void data.then((d) => {
    stops = d;
    fit();
  });
  if (!document.documentElement.classList.contains('live'))
    new ResizeObserver(fit).observe(slot);

  return {
    connect(v: RouteView | null) {
      view = v;
      fit();
    },
    fit,
    arrive() {
      choices.demo('dollar', 1600);
    },
    leave: choices.rest,
  };
}
