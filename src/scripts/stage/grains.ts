/** Amber grains that keep falling out of the scroll cue, towards the next screen. */
export function grains(canvas: HTMLCanvasElement, words: HTMLElement) {
  const q = canvas.getContext('2d', { willReadFrequently: true })!;
  let w = 0;
  let h = 0;
  let letters: [number, number][] = [];
  const falling: { x: number; y: number; vx: number; vy: number; r: number; born: number }[] =
    [];
  let clock = 0;
  let owed = 0;

  function measure() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Find the ink, so grains start on a letter and not between them.
    const style = getComputedStyle(words);
    q.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    q.textBaseline = 'middle';
    q.fillText(words.textContent, words.offsetLeft, words.offsetTop + words.offsetHeight / 2);
    const px = q.getImageData(
      0,
      0,
      Math.max(1, Math.round(w)),
      Math.max(1, Math.round(h)),
    ).data;
    letters = [];
    for (let y = 0; y < Math.round(h); y += 2)
      for (let x = 0; x < Math.round(w); x += 2)
        if (px[(y * Math.round(w) + x) * 4 + 3]! > 120) letters.push([x, y]);
    q.setTransform(dpr, 0, 0, dpr, 0, 0);
    q.clearRect(0, 0, w, h);
  }

  return {
    measure,
    /** `rush` goes from 0 to 1 while the knight loosens. */
    draw(dt: number, rush: number) {
      clock += dt;
      owed += dt * (55 + rush * 280);
      while (owed > 1 && letters.length) {
        owed--;
        const [x, y] = letters[(Math.random() * letters.length) | 0]!;
        falling.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 10,
          vy: 4 + Math.random() * 14,
          r: 0.9 + Math.random() * 1.4,
          born: clock,
        });
      }
      q.clearRect(0, 0, w, h);
      q.fillStyle = '#ffc247';
      for (let i = falling.length - 1; i >= 0; i--) {
        const g = falling[i]!;
        g.vy += 95 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (g.y > h) {
          falling.splice(i, 1);
          continue;
        }
        q.globalAlpha = Math.min(1, (clock - g.born) * 6);
        q.beginPath();
        q.arc(g.x, g.y, g.r, 0, 6.2832);
        q.fill();
      }
      q.globalAlpha = 1;
    },
  };
}
