import { stageIs } from '../under';
import { boardPixels, chessScene } from './chessScene';
import { LAND_TILT, LAND_TURN, crowd, type Boxes } from './crowd';
import { grains } from './grains';
import { loadLand, valleyScene } from './valleyScene';
import { voiceScene } from './voiceScene';

const root = document.documentElement;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix = (a: number[], b: number[], x: number) => a.map((v, i) => v + (b[i]! - v) * x);
const DEEP = [16, 36, 125];
const LIFT = [27, 61, 187];
const INK = [11, 20, 55];

const land = loadLand();
let points: Awaited<ReturnType<typeof crowd>> | null = null;
const chess = chessScene((move) => {
  if (points) void boardPixels(points.side, move).then(points.setBoard);
});
const valley = valleyScene(land);
const voice = voiceScene();

async function start() {
  const stage = document.getElementById('stage')!;
  const backdrop = stage.querySelector<HTMLElement>('.backdrop')!;
  const canvas = document.getElementById('crowd') as HTMLCanvasElement;
  const tide = document.getElementById('tide')!;
  const cue = document.getElementById('cue')!;
  const scenes = [...stage.querySelectorAll<HTMLElement>('.scene')];
  const pins = scenes.map((s) => s.querySelector<HTMLElement>('.pin')!);
  const frames = scenes.map((s) => s.querySelector<HTMLElement>('.frame')!);
  const slot = (name: string) => stage.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
  const dust = grains(
    document.getElementById('grains') as HTMLCanvasElement,
    cue.querySelector('span')!,
  );

  chess.open();
  points = await crowd(canvas);
  const p = points;
  void land.then(({ land: l, photo }) => p.setLand(l, photo));
  valley.connect(p);

  let tops: number[] = [];
  let go: number[] = [];
  let boxes: Boxes;
  function measure() {
    tops = scenes.map((s) => s.getBoundingClientRect().top + scrollY);
    go = scenes.map(
      (s) =>
        (Number(getComputedStyle(s).getPropertyValue('--go')) * pins[0]!.clientHeight) / 100,
    );
    const inPin = (name: string) => {
      const el = slot(name);
      const r = el.getBoundingClientRect();
      const pin = el.closest('.pin')!.getBoundingClientRect();
      return { x: r.left - pin.left, y: r.top - pin.top, w: r.width, h: r.height };
    };
    const k = inPin('knight');
    const b = inPin('board');
    const l = inPin('land');
    const w = inPin('wave');
    boxes = {
      w: backdrop.clientWidth,
      h: backdrop.clientHeight,
      knight: {
        x: k.x + k.w * 0.53,
        y: k.y + k.h * 0.47,
        scale: Math.min(k.h * 0.97, k.w * 1.12, 960),
      },
      board: { x: b.x, y: b.y, w: b.w },
      land: {
        x: l.x + l.w * 0.54,
        y: l.y + l.h * 0.47,
        // A phone has little height left over, so the land may run off the bottom.
        scale: innerWidth > 820 ? Math.min(l.w * 0.86, l.h * 1.16) : Math.min(l.w, l.h * 1.55),
      },
      wave: { x: -w.w * 0.01, y: w.y + w.h * 0.5, w: w.w * 1.02, half: w.h * 0.46 },
    };
    p.resize(boxes);
    dust.measure();
    chess.draw();
  }

  /** How far through the four pictures the page is scrolled: 0 to 3. */
  function goal() {
    for (let k = 1; k < scenes.length; k++) {
      const from = tops[k]! - go[k - 1]!;
      if (scrollY < from) return k - 1;
      if (scrollY < tops[k]!) return k - 1 + (scrollY - from) / go[k - 1]!;
    }
    return scenes.length - 1;
  }

  measure();
  let t = goal();
  let was = 0;
  let clock = 0;
  let arrival = t > 0.5 ? 1 : 0;
  let slow = 0;
  let yaw = -0.42;
  let pitch = 0.06;
  let aimX = 0;
  let aimY = 0;
  let pointer = { x: -9999, y: -9999 };
  let begun = t > 0.02;
  let settled = -1;
  let running = false;
  let near = true;

  function frame(now: number) {
    const dt = Math.min(0.05, (now - was) / 1000 || 0);
    was = now;
    clock += dt;
    slow += (dt - slow) * 0.05;
    if (slow > 0.026 && clock > 1.2) {
      p.ease();
      slow = 0.016;
    }

    const at = goal();
    if (at > 0.02) begun = true;
    // Until the first scroll, the knight keeps starting to come apart by itself.
    const beat = (clock - 2.6) % 5;
    const peek = !begun && clock > 2.6 && beat < 2 ? Math.sin((Math.PI * beat) / 2) ** 2 : 0;
    const aim = Math.max(at, peek * 0.21);
    if (Math.abs(aim - t) > 1.2) t = aim;
    t += (aim - t) * (1 - Math.exp(-dt * 7));
    if (Math.abs(aim - t) < 0.0006) t = aim;
    arrival = Math.min(1, arrival + dt / 1.5);

    yaw +=
      (-0.42 + aimX * 0.42 + Math.sin(clock * 0.32) * 0.07 - yaw) * (1 - Math.exp(-dt * 4));
    pitch += (0.06 + aimY * 0.14 - pitch) * (1 - Math.exp(-dt * 4));

    const here = Math.round(t);
    const rest = Math.abs(t - here) < 0.006 && scrollY >= tops[here]! - 1 ? here : -1;
    if (rest !== settled) {
      if (settled >= 0) [null, chess, valley, voice][settled]?.leave();
      if (rest >= 0) [null, chess, valley, voice][rest]?.arrive();
      settled = rest;
    }
    scenes.forEach((s, k) => {
      s.classList.toggle('here', k === here);
      s.classList.toggle('settled', k === rest);
      frames[k]!.style.opacity = String(1 - smooth(0.2, 0.42, t - k));
    });
    cue.style.opacity = String(1 - smooth(0, 0.06, begun ? t : 0));
    if (t < 0.06) dust.draw(dt, peek);

    const ground = mix(mix(DEEP, LIFT, smooth(0.2, 0.9, t)), INK, smooth(1.15, 1.8, t));
    backdrop.style.backgroundColor = `rgb(${ground.map(Math.round).join(' ')})`;
    const edge = boxes.h * (1 - smooth(2.12, 2.92, t));
    tide.style.transform = `translateY(${edge}px)`;
    stageIs(edge < 40 ? 'amber' : 'stage');

    // Once the board is whole, the real one takes over and nothing needs drawing.
    canvas.style.opacity = rest === 1 ? '0' : '1';
    if (rest !== 1) {
      p.draw(
        {
          t,
          clock,
          arrival,
          tide: t > 2 ? edge : 1e6,
          yaw,
          pitch,
          landYaw: LAND_TURN + aimX * 0.16 + Math.sin(clock * 0.21) * 0.05,
          landPitch: LAND_TILT + aimY * 0.06,
          pointer,
          wave: voice.step(dt, clock),
        },
        dt,
      );
    }
    valley.follow(rest === 2);

    if (near && !document.hidden) requestAnimationFrame(frame);
    else running = false;
  }
  function wake() {
    if (running) return;
    running = true;
    was = performance.now();
    requestAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) => {
    near = entry!.isIntersecting;
    if (near) wake();
  }).observe(stage);
  document.addEventListener('visibilitychange', wake);
  const again = () => {
    measure();
    wake();
  };
  new ResizeObserver(again).observe(backdrop);
  void document.fonts.ready.then(again);
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      const v = backdrop.getBoundingClientRect();
      pointer = { x: event.clientX - v.left, y: event.clientY - v.top };
      aimX = clamp(((pointer.x - v.width * 0.68) / v.width) * 1.6, -1, 1);
      aimY = clamp((pointer.y - v.height / 2) / v.height, -1, 1);
    },
    { passive: true },
  );
  // Tabbing into a screen that is still coming together brings it into place.
  stage.addEventListener('focusin', (event) => {
    const k = scenes.findIndex((s) => s.contains(event.target as Node));
    if (k >= 0 && Math.abs(goal() - k) > 0.01) scrollTo({ top: tops[k]! });
  });
  cue.addEventListener('click', (event) => {
    event.preventDefault();
    scrollTo({ top: tops[1]!, behavior: 'smooth' });
  });

  wake();
}

if (root.classList.contains('live')) {
  start().catch((error: unknown) => {
    console.warn('Showing the still version:', error);
    root.classList.remove('live');
    points = null;
    if (!chess.move()) chess.play('d4');
  });
}
