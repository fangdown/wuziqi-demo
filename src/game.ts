export const BOARD_SIZE = 15;

export const Cell = {
  Empty: 0,
  Black: 1,
  White: 2,
} as const;

export type CellValue = (typeof Cell)[keyof typeof Cell];
export type Player = typeof Cell.Black | typeof Cell.White;

export type GameResult = "playing" | "black_win" | "white_win" | "draw";

export type GameMode = "pvp" | "pve";

export type GameState = {
  board: CellValue[][];
  current: Player;
  result: GameResult;
  lastMove: { row: number; col: number } | null;
  mode: GameMode;
  /** PvE：玩家执子；电脑为另一方 */
  humanPlayer: Player;
};

function emptyBoard(): CellValue[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => Cell.Empty),
  );
}

export function createGame(
  options?: Partial<{ mode: GameMode; humanPlayer: Player }>,
): GameState {
  return {
    board: emptyBoard(),
    current: Cell.Black,
    result: "playing",
    lastMove: null,
    mode: options?.mode ?? "pvp",
    humanPlayer: options?.humanPlayer ?? Cell.Black,
  };
}

const DIRS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function countInLine(
  board: CellValue[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: Player,
): number {
  let n = 1;
  let r = row + dr;
  let c = col + dc;
  while (
    r >= 0 &&
    r < BOARD_SIZE &&
    c >= 0 &&
    c < BOARD_SIZE &&
    board[r][c] === player
  ) {
    n++;
    r += dr;
    c += dc;
  }
  r = row - dr;
  c = col - dc;
  while (
    r >= 0 &&
    r < BOARD_SIZE &&
    c >= 0 &&
    c < BOARD_SIZE &&
    board[r][c] === player
  ) {
    n++;
    r -= dr;
    c -= dc;
  }
  return n;
}

function hasWin(
  board: CellValue[][],
  row: number,
  col: number,
  player: Player,
): boolean {
  return DIRS.some(
    ([dr, dc]) => countInLine(board, row, col, dr, dc, player) >= 5,
  );
}

function isBoardFull(board: CellValue[][]): boolean {
  return board.every((row) => row.every((cell) => cell !== Cell.Empty));
}

/**
 * Attempts to place the current player's stone. Mutates `game` when legal.
 * @returns whether the move was applied
 */
export function tryMove(game: GameState, row: number, col: number): boolean {
  if (game.result !== "playing") return false;
  if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE)
    return false;
  if (game.board[row][col] !== Cell.Empty) return false;

  const player = game.current;
  game.board[row][col] = player;
  game.lastMove = { row, col };

  if (hasWin(game.board, row, col, player)) {
    game.result = player === Cell.Black ? "black_win" : "white_win";
    return true;
  }

  if (isBoardFull(game.board)) {
    game.result = "draw";
    return true;
  }

  game.current = player === Cell.Black ? Cell.White : Cell.Black;
  return true;
}

export function resetGame(game: GameState): void {
  game.board = emptyBoard();
  game.current = Cell.Black;
  game.result = "playing";
  game.lastMove = null;
  // mode / humanPlayer 保留，便于连续多局同设置
}
