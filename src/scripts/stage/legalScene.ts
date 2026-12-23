import { FIRST, HEIGHT, LEGAL, WIDTH, because, lit, names, nodes } from '@/lib/graph';
import { picks } from './picks';

export interface LegalView {
  light(judgment: number, near: number[]): void;
}

export function legalScene() {
  const svg = document.querySelector<SVGSVGElement>('#legal svg')!;
  const says = document.getElementById('legal-answer')!;
  const dots = [...svg.querySelectorAll('circle')];
  const lines = [...svg.querySelectorAll('line')];
  const labels = [...svg.querySelectorAll('text')];
  let view: LegalView | null = null;
  let now = FIRST;

  const choices = picks('legal', (id) => show(Number(id)));

  function show(i: number) {
    now = i;
    const { near, shared, lines: on } = lit(i);
    dots.forEach((dot, k) => {
      dot.classList.toggle('me', k === i);
      dot.classList.toggle('hot', near.includes(k));
      dot.classList.toggle('why', shared.includes(k));
    });
    lines.forEach((line, k) => line.classList.toggle('hot', on[k]));
    const fits = names(i);
    for (const label of labels) {
      const k = Number(label.dataset.node);
      const at = fits.get(k);
      label.setAttribute('visibility', at ? 'visible' : 'hidden');
      label.classList.toggle('why', shared.includes(k));
      if (!at) continue;
      label.setAttribute('x', String(at.x));
      label.setAttribute('y', String(at.y));
      label.setAttribute('text-anchor', at.anchor);
    }
    says.innerHTML = because(i);
    view?.light(i, near);
  }

  /** The nearest judgment, so nobody has to hit a dot this small exactly. */
  function under(event: MouseEvent) {
    const box = svg.getBoundingClientRect();
    const k = Math.max(WIDTH / box.width, HEIGHT / box.height);
    const x = (event.clientX - box.left - box.width / 2) * k + WIDTH / 2;
    const y = (event.clientY - box.top - box.height / 2) * k + HEIGHT / 2;
    let best = -1;
    let reach = 26 * k;
    nodes.forEach((n, i) => {
      if (n.kind !== 'judgment') return;
      const far = Math.hypot(n.x - x, n.y - y);
      if (far < reach) [best, reach] = [i, far];
    });
    return best;
  }
  let over = -1;
  svg.addEventListener('pointermove', (event) => {
    const i = event.pointerType === 'touch' ? -1 : under(event);
    if (i === over) return;
    dots[over]?.classList.remove('over');
    dots[i]?.classList.add('over');
    over = i;
    svg.style.cursor = i < 0 ? '' : 'pointer';
  });
  svg.addEventListener('pointerleave', () => {
    dots[over]?.classList.remove('over');
    over = -1;
  });
  svg.addEventListener('click', (event) => {
    const i = under(event);
    if (i < 0) return;
    choices.touch();
    choices.show(LEGAL.some((o) => Number(o.id) === i) ? String(i) : '');
    show(i);
  });

  return {
    connect(v: LegalView) {
      view = v;
      v.light(now, nodes[now]!.near!);
    },
    arrive() {
      choices.demo('40', 2600);
    },
    leave: choices.rest,
  };
}
