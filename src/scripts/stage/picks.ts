const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** One row of choices with a marker that slides between them. */
export function picks(name: string, onChoose: (id: string) => void) {
  const root = document.querySelector<HTMLElement>(`[data-picks="${name}"]`)!;
  const mark = root.querySelector<HTMLElement>('.mark')!;
  const buttons = [...root.querySelectorAll('button')];
  let current = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  let touched = false;
  let timer = 0;

  function slide(from: number) {
    root.classList.toggle('chosen', current >= 0);
    const box = buttons[current];
    if (!box) return;
    // The edge facing the new choice leaves first and the other one follows.
    const ahead = '.2s cubic-bezier(.2,.7,.2,1)';
    const behind = '.3s cubic-bezier(.2,.7,.2,1) .04s';
    const [first, last] = current >= from ? [ahead, behind] : [behind, ahead];
    mark.style.transition =
      from < 0 || from === current || calm.matches
        ? 'none'
        : `right ${first},bottom ${first},left ${last},top ${last}`;
    mark.style.left = `${box.offsetLeft}px`;
    mark.style.top = `${box.offsetTop}px`;
    mark.style.right = `${root.clientWidth - box.offsetLeft - box.offsetWidth}px`;
    mark.style.bottom = `${root.clientHeight - box.offsetTop - box.offsetHeight}px`;
  }

  /** Move the marker. An unknown id clears it. */
  function show(id: string) {
    const from = current;
    current = buttons.findIndex((b) => b.dataset.id === id);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
    slide(from);
  }

  function choose(id: string) {
    show(id);
    onChoose(id);
  }

  root.addEventListener('click', (event) => {
    const id = (event.target as Element).closest('button')?.dataset.id;
    if (!id) return;
    touched = true;
    clearTimeout(timer);
    choose(id);
  });
  new ResizeObserver(() => slide(current)).observe(root);

  return {
    choose,
    show,
    current: () => buttons[current]?.dataset.id,
    /** Counts as the visitor having tried something, wherever they did it. */
    touch() {
      touched = true;
      clearTimeout(timer);
    },
    /** Run the eye down the choices. */
    look() {
      root.classList.remove('look');
      void root.offsetWidth;
      root.classList.add('look');
    },
    /** If nobody has tried anything after a while, show how it works, once. */
    demo(id: string, wait: number) {
      clearTimeout(timer);
      if (touched) return;
      timer = window.setTimeout(() => {
        if (touched || root.matches(':hover')) return;
        touched = true;
        choose(id);
      }, wait);
    },
    rest: () => clearTimeout(timer),
  };
}
