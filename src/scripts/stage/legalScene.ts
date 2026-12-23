import { FIRST, HEIGHT, WIDTH, at, because, lit, names, nodes } from '@/lib/graph';
import { picks } from './picks';

export interface LegalView {
  light(judgment: number, near: number[]): void;
}

export function legalScene() {
  const svg = document.querySelector<SVGSVGElement>('#legal svg')!;
  const says = document.getElementById('legal-answer')!;
  const dots = [...svg.querySelectorAll('circle')];
  const hot = svg.querySelector('.hot')!;
  const labels = [...svg.querySelectorAll('text')];
  let view: LegalView | null = null;
  let now = FIRST;

  const choices = picks('legal', (id) => show(at(id)));

  function show(i: number) {
    now = i;
    const { near, shared, lines } = lit(i);
    dots.forEach((dot, k) => {
      dot.classList.toggle('me', k === i);
      dot.classList.toggle('hot', near.includes(k));
      dot.classList.toggle('why', shared.includes(k));
    });
    hot.replaceChildren(
      ...lines.map(([a, b]) => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const [from, to] = [nodes[a]!, nodes[b]!];
        line.setAttribute('x1', String(from.x));
        line.setAttribute('y1', String(from.y));
        line.setAttribute('x2', String(to.x));
        line.setAttribute('y2', String(to.y));
        return line;
      }),
    );
    const fits = names(i);
    for (const label of labels) {
      const k = Number(label.dataset.node);
      const spot = fits.get(k);
      label.setAttribute('visibility', spot ? 'visible' : 'hidden');
      label.classList.toggle('why', shared.includes(k));
      if (!spot) continue;
      label.setAttribute('x', String(spot.x));
      label.setAttribute('y', String(spot.y));
      label.setAttribute('text-anchor', spot.anchor);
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
    choices.show(nodes[i]!.id!);
    show(i);
  });

  return {
    connect(v: LegalView) {
      view = v;
      v.light(now, nodes[now]!.near!);
    },
    arrive() {
      choices.demo('2011_S_308', 2600);
    },
    leave: choices.rest,
  };
}
