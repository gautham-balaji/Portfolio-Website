import { MOVES, at, layout, piecesUrl } from '@/lib/chess';
import { REPLIES } from '@/lib/chessData';
import { picks } from './picks';

type Move = (typeof MOVES)[number];
const byId = <T extends Element = HTMLElement>(id: string) =>
  document.getElementById(id) as unknown as T;

const put = (el: HTMLElement, square: string) => {
  el.style.left = `${at(square).x * 12.5}%`;
  el.style.top = `${at(square).y * 12.5}%`;
};

/** The finished board as pixels, `w` a side: what the points are coloured from. */
export function boardPixels(w: number, move?: Move): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = reject;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = w;
      const q = canvas.getContext('2d', { willReadFrequently: true })!;
      const u = w / 8;
      const fill = (square: string, color: string) => {
        q.fillStyle = color;
        q.fillRect(at(square).x * u, at(square).y * u, u, u);
      };
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          q.fillStyle = (x + y) % 2 ? '#6586e8' : '#e3eafd';
          q.fillRect(x * u, y * u, u, u);
        }
      if (move) {
        fill(move.from, '#f7dc9d');
        fill(move.to, '#ffc247');
      } else MOVES.forEach((m) => fill(m.from, '#ffc247'));
      q.drawImage(img, 0, 0, w, w);
      resolve(q.getImageData(0, 0, w, w).data);
    };
    img.src = piecesUrl(layout(move));
  });
}

export function chessScene(onBoard: (move?: Move) => void) {
  const board = byId('board');
  const fan = byId<SVGSVGElement>('fan');
  const answer = byId('chess-answer');
  const pin = board.closest<HTMLElement>('.pin')!;
  let move: Move | undefined = MOVES[0];

  const choices = picks('chess', (id) => play(MOVES.find((m) => m.san === id)));

  function play(next?: Move) {
    move = next;
    board.classList.toggle('open', !next);
    board.querySelectorAll<HTMLElement>('.mv').forEach((el) => {
      const own = MOVES.find((m) => m.san === el.dataset.id)!;
      put(el, own === next ? own.to : own.from);
    });
    if (next) {
      put(board.querySelector('.from')!, next.from);
      put(board.querySelector('.to')!, next.to);
      board.querySelectorAll('s').forEach((el, i) => {
        const square = (next.gains as readonly string[])[i];
        if (square) put(el, square);
        else el.removeAttribute('style');
      });
      const replies = REPLIES[next.san]!;
      answer.innerHTML = `<ul>${next.why.map((w) => `<li>${w}</li>`).join('')}<li>Fears ${replies[0]![0]} most, out of ${replies.length} replies</li></ul>`;
    } else {
      answer.innerHTML =
        '<p>White to play after 1. c4 e5. These are the three moves it likes most.</p>';
    }
    board.setAttribute(
      'aria-label',
      next
        ? `Chess board after 1. c4 e5, with ${next.san} played`
        : 'Chess board after 1. c4 e5, White to play',
    );
    draw();
    onBoard(next);
  }

  /** The replies it weighed, fanned out behind the board where there is room. */
  function draw() {
    const v = pin.getBoundingClientRect();
    const b = board.getBoundingClientRect();
    const rows = move ? REPLIES[move.san]! : [];
    const x0 = b.left - v.left;
    const y0 = b.top - v.top;
    const right = x0 + b.width;
    const step = (v.height - 150) / (rows.length || 1);
    const roomy = v.width - right > 170 && step > 14 && rows.length > 0;
    fan.classList.toggle('drawn', roomy);
    if (!roomy) return;
    const lx = Math.min(right + (v.width - right) * 0.56, v.width - 118);
    fan.innerHTML = rows
      .map(([san, uci], k) => {
        const sq = at(uci.slice(2, 4));
        const sx = x0 + ((sq.x + 0.5) * b.width) / 8;
        const sy = y0 + ((sq.y + 0.5) * b.width) / 8;
        const y = 104 + k * step + (k ? 6 : 0);
        const top = k ? '' : ' class="top"';
        const bend = lx - right;
        return `<path${top} pathLength="1" stroke-dasharray="1" style="animation-delay:${k * 12}ms" d="M${sx} ${sy}H${right - 6}C${right + bend * 0.55} ${sy} ${right + bend * 0.45} ${y} ${lx} ${y}"/><text${top} x="${lx + 9}" y="${y + 4.5}">${san}</text>`;
      })
      .join('');
  }

  // People will try the board itself. The three pieces that can move work;
  // anywhere else points back to the choices.
  board.addEventListener('click', (event) => {
    const box = board.getBoundingClientRect();
    const x = Math.floor(((event.clientX - box.left) / box.width) * 8);
    const y = Math.floor(((event.clientY - box.top) / box.height) * 8);
    const hit = MOVES.find((m) => at(m.from).x === x && at(m.from).y === y);
    choices.touch();
    if (hit) choices.choose(hit.san);
    else choices.look();
  });

  return {
    draw,
    move: () => move,
    play: choices.choose,
    /** Clear the board so there is something left to choose. */
    open() {
      choices.show('');
      play(undefined);
    },
    arrive() {
      if (move) return;
      choices.look();
      choices.demo('d4', 4200);
    },
    leave: choices.rest,
  };
}
