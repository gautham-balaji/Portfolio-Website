import { MAX_SLOPE, PLACES, SIZE, decodeLand, judge, type Land } from '@/lib/valley';
import { picks } from './picks';

const byId = (id: string) => document.getElementById(id)!;

export interface LandView {
  /** Where a cell is on screen, in pixels from the top left of the pin. */
  project(x: number, y: number): { x: number; y: number };
  /** The cell under a point on screen. */
  cellAt(px: number, py: number): { x: number; y: number } | null;
  pool(x: number, y: number, accepted: boolean): void;
  hover(cell: { x: number; y: number } | null): void;
}

export async function loadLand(): Promise<{
  land: Land;
  photo: Uint8ClampedArray;
}> {
  const read = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const q = canvas.getContext('2d', { willReadFrequently: true })!;
    q.drawImage(img, 0, 0);
    return q.getImageData(0, 0, SIZE, SIZE).data;
  };
  const [data, photo] = await Promise.all([
    read('/particles/valley.png'),
    read('/particles/valley-color.webp'),
  ]);
  return { land: decodeLand(data), photo };
}

export function valleyScene(land: Promise<{ land: Land }>) {
  const answer = byId('valley-answer');
  const tag = byId('tag');
  const box = byId('land');
  let view: LandView | null = null;
  let pinned: { x: number; y: number; text: string } | null = null;
  let hovering = false;

  const choices = picks('valley', (id) => {
    const place = PLACES[id as keyof typeof PLACES];
    void flood(place.x, place.y);
  });

  async function flood(x: number, y: number) {
    const { slope } = (await land).land;
    const { accepted, steepest } = judge(slope, x, y);
    const degrees = steepest < 10 ? steepest.toFixed(1) : steepest.toFixed(0);
    const why = !accepted
      ? `The ground there gets as steep as ${degrees}°. Water can’t rest on anything over ${MAX_SLOPE}°.`
      : steepest > MAX_SLOPE
        ? `It touches ground at ${degrees}°, but the patch over ${MAX_SLOPE}° is under 500 m², too small to count.`
        : `The steepest ground under that water is ${degrees}°. Anything up to ${MAX_SLOPE}° is fine.`;
    answer.innerHTML = `<p class="${accepted ? 'yes' : 'no'}"><strong>${accepted ? 'Accepted' : 'Rejected'}</strong><br>${why}</p>`;
    pinned = { x, y, text: `${degrees}°` };
    view?.pool(x, y, accepted);
  }

  const cellUnder = (event: MouseEvent) => {
    const pin = box.closest('.pin')!.getBoundingClientRect();
    return view?.cellAt(event.clientX - pin.left, event.clientY - pin.top) ?? null;
  };
  box.addEventListener('click', (event) => {
    const cell = cellUnder(event);
    if (!cell) return;
    choices.touch();
    choices.show('');
    void flood(cell.x, cell.y);
  });
  box.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const cell = cellUnder(event);
    hovering = Boolean(cell);
    view?.hover(cell);
    if (!cell) return;
    void land.then(({ land: l }) => {
      write(cell.x, cell.y, `${l.slope[cell.y * SIZE + cell.x]!.toFixed(0)}°`);
    });
  });
  box.addEventListener('pointerleave', () => {
    hovering = false;
    view?.hover(null);
  });

  function write(x: number, y: number, text: string) {
    if (!view) return;
    const p = view.project(x, y);
    tag.hidden = false;
    tag.textContent = text;
    tag.style.transform = `translate(${Math.round(p.x + 16)}px,${Math.round(p.y - 46)}px)`;
  }

  return {
    connect(v: LandView) {
      view = v;
    },
    /** Keeps the label on its spot while the land turns. */
    follow(visible: boolean) {
      if (!visible || (!hovering && !pinned)) tag.hidden = true;
      else if (!hovering && pinned) write(pinned.x, pinned.y, pinned.text);
    },
    arrive() {
      choices.demo('hill', 1500);
    },
    leave: choices.rest,
  };
}
