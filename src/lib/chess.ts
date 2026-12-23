import { PIECES } from './chessData';

/** The position on the homepage board: 1. c4 e5, White to move. */
export const FEN = 'rnbqkbnr/pppp1ppp/8/4p3/2P5/8/PP1PPPPP/RNBQKBNR';

export interface Move {
  san: string;
  /** Plain words for the button, so nobody has to read chess notation. */
  words: string;
  piece: string;
  from: string;
  to: string;
  /** Squares White covers after the move and did not before. */
  gains: readonly string[];
  /** The engine's own reasons, word for word. */
  why: readonly string[];
}

/** ExplainMate's three highest scored moves in that position, best first. */
export const MOVES = [
  {
    san: 'd4',
    words: 'Pawn to d4',
    piece: 'P',
    from: 'd2',
    to: 'd4',
    gains: ['c5', 'd4', 'e5', 'f4', 'g5', 'h6'],
    why: [
      'Strengthens control of the center',
      'Expands space with a pawn advance',
      'Increases board control by 6 squares',
    ],
  },
  {
    san: 'Nc3',
    words: 'Knight to c3',
    piece: 'N',
    from: 'b1',
    to: 'c3',
    gains: ['e4'],
    why: ['Develops a minor piece', 'Increases board control by 1 square'],
  },
  {
    san: 'Nf3',
    words: 'Knight to f3',
    piece: 'N',
    from: 'g1',
    to: 'f3',
    gains: ['d4', 'e5', 'g5', 'h4'],
    why: ['Develops a minor piece', 'Increases board control by 4 squares'],
  },
] as const satisfies readonly Move[];

/** Column and row of a square, counted from the top left. */
export const at = (square: string) => ({
  x: 'abcdefgh'.indexOf(square.charAt(0)),
  y: 8 - Number(square.charAt(1)),
});

/** Piece letters by square, with one move applied if given. */
export function layout(move?: Move): Record<string, string> {
  const out: Record<string, string> = {};
  FEN.split('/').forEach((row, r) => {
    let file = 0;
    for (const c of row) {
      if (Number(c)) file += Number(c);
      else out[`${'abcdefgh'.charAt(file++)}${8 - r}`] = c;
    }
  });
  if (move) {
    out[move.to] = move.piece;
    delete out[move.from];
  }
  return out;
}

export const svgUrl = (inner: string, size: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 2}" height="${size * 2}">${inner}</svg>`,
  )}`;

export const pieceUrl = (piece: string) => svgUrl(PIECES[piece] ?? '', 45);

export const piecesUrl = (position: Record<string, string>) =>
  svgUrl(
    Object.entries(position)
      .map(
        ([sq, c]) =>
          `<g transform="translate(${at(sq).x * 45} ${at(sq).y * 45})">${PIECES[c]}</g>`,
      )
      .join(''),
    360,
  );
