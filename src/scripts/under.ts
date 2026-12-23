/**
 * Tells the fixed header what colour it is sitting on. Sections declare it with
 * `data-ground`; the live stage changes colour without moving, so it reports in.
 */
const root = document.documentElement;
const grounds = [...document.querySelectorAll<HTMLElement>('[data-ground]')];
let stage: string | null = null;

export function look() {
  let now = grounds[0]?.dataset.ground ?? 'deep';
  let last = grounds[0];
  for (const el of grounds) {
    if (el.getBoundingClientRect().top > 36) break;
    now = el.dataset.ground ?? now;
    last = el;
  }
  if (stage && last?.closest('.stage')) now = stage;
  if (root.dataset.under !== now) root.dataset.under = now;
}

export function stageIs(ground: string) {
  if (ground === stage) return;
  stage = ground;
  look();
}

addEventListener('scroll', look, { passive: true });
addEventListener('resize', look, { passive: true });
look();
