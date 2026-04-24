import { BOARD_SIZE, Cell, type CellValue, type Player } from "./game.ts";

const DIRS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

type RayEnd = "out" | "empty" | "blocked";

function rayFrom(
  board: CellValue[][],
  r: number,
  c: number,
  dr: number,
  dc: number,
  player: Player,
): { stones: number; end: RayEnd } {
  let n = 0;
  let tr = r + dr;
  let tc = c + dc;
  while (
    tr >= 0 &&
    tr < BOARD_SIZE &&
    tc >= 0 &&
    tc < BOARD_SIZE &&
    board[tr][tc] === player
  ) {
    n++;
    tr += dr;
    tc += dc;
  }
  let end: RayEnd;
  if (tr < 0 || tr >= BOARD_SIZE || tc < 0 || tc >= BOARD_SIZE) end = "out";
  else if (board[tr][tc] === Cell.Empty) end = "empty";
  else end = "blocked";
  return { stones: n, end };
}

function axisThreat(
  board: CellValue[][],
  r: number,
  c: number,
  dr: number,
  dc: number,
  player: Player,
): number {
  const fwd = rayFrom(board, r, c, dr, dc, player);
  const bwd = rayFrom(board, r, c, -dr, -dc, player);
  const run = 1 + fwd.stones + bwd.stones;
  const leftOpen = fwd.end === "empty";
  const rightOpen = bwd.end === "empty";
  const open = leftOpen && rightOpen;

  if (run >= 5) return 100_000;
  if (run === 4) return open ? 14_000 : 4_500;
  if (run === 3) return open ? 1_800 : 420;
  if (run === 2) return open ? 120 : 35;
  return open ? 10 : 3;
}

function cellScore(
  board: CellValue[][],
  r: number,
  c: number,
  player: Player,
): number {
  if (board[r][c] !== Cell.Empty) return -1;
  let s = 0;
  for (const [dr, dc] of DIRS) {
    s += axisThreat(board, r, c, dr, dc, player);
  }
  return s;
}

function wouldWin(
  board: CellValue[][],
  r: number,
  c: number,
  player: Player,
): boolean {
  if (board[r][c] !== Cell.Empty) return false;
  board[r][c] = player;
  const ok = DIRS.some(([dr, dc]) => {
    const n =
      1 +
      countSame(board, r, c, dr, dc, player) +
      countSame(board, r, c, -dr, -dc, player);
    return n >= 5;
  });
  board[r][c] = Cell.Empty;
  return ok;
}

function countSame(
  board: CellValue[][],
  r: number,
  c: number,
  dr: number,
  dc: number,
  player: Player,
): number {
  let n = 0;
  let tr = r + dr;
  let tc = c + dc;
  while (
    tr >= 0 &&
    tr < BOARD_SIZE &&
    tc >= 0 &&
    tc < BOARD_SIZE &&
    board[tr][tc] === player
  ) {
    n++;
    tr += dr;
    tc += dc;
  }
  return n;
}

function collectCandidates(board: CellValue[][]): [number, number][] {
  const occupied: [number, number][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== Cell.Empty) occupied.push([r, c]);
    }
  }
  if (occupied.length === 0) return [[7, 7]];

  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [r0, c0] of occupied) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
        if (board[r][c] !== Cell.Empty) continue;
        const key = `${r},${c}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push([r, c]);
      }
    }
  }
  return out;
}

/**
 * Heuristic move picker for five-in-a-row. Strong enough for casual play;
 * does not implement full threat-space search.
 */
export function chooseAiMove(
  board: CellValue[][],
  ai: Player,
): {
  row: number;
  col: number;
} {
  const human: Player = ai === Cell.Black ? Cell.White : Cell.Black;
  const candidates = collectCandidates(board);

  let bestScore = -Infinity;
  const best: [number, number][] = [];

  for (const [r, c] of candidates) {
    if (board[r][c] !== Cell.Empty) continue;

    if (wouldWin(board, r, c, ai)) {
      return { row: r, col: c };
    }

    const mustBlock = wouldWin(board, r, c, human);
    const attack = cellScore(board, r, c, ai);
    const defense = cellScore(board, r, c, human);
    let score = attack * 1.05 + defense * 0.98;
    if (mustBlock) score = Math.max(score, 500_000);

    if (score > bestScore) {
      bestScore = score;
      best.length = 0;
      best.push([r, c]);
    } else if (score === bestScore) {
      best.push([r, c]);
    }
  }

  const pick = best[Math.floor(Math.random() * best.length)]!;
  return { row: pick[0], col: pick[1] };
}
