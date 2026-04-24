import "./style.css";
import { chooseAiMove } from "./ai.ts";
import {
  BOARD_SIZE,
  Cell,
  createGame,
  resetGame,
  tryMove,
  type CellValue,
  type GameMode,
  type GameState,
  type Player,
} from "./game.ts";

const app = document.querySelector<HTMLDivElement>("#app")!;

let aiTurnToken = 0;
let toastHideTimer: ReturnType<typeof setTimeout> | null = null;
let lastToastSignature: string | null = null;

function removeToastNow(): void {
  if (toastHideTimer) {
    clearTimeout(toastHideTimer);
    toastHideTimer = null;
  }
  document.getElementById("gomoku-toast")?.remove();
}

function dismissToastAnimated(): void {
  const el = document.getElementById("gomoku-toast");
  if (!el) return;
  el.classList.remove("toast--visible");
  let finished = false;
  const finish = (): void => {
    if (finished) return;
    finished = true;
    el.remove();
  };
  el.addEventListener("transitionend", finish, { once: true });
  window.setTimeout(finish, 280);
}

function toastSignature(game: GameState): string {
  if (game.result === "playing") return "";
  const { row, col } = game.lastMove ?? { row: -1, col: -1 };
  return `${game.result}-${row}-${col}`;
}

function showEndToast(game: GameState): void {
  if (game.result === "playing") return;
  const sig = toastSignature(game);
  if (sig === lastToastSignature) return;
  lastToastSignature = sig;

  removeToastNow();
  const el = document.createElement("div");
  el.id = "gomoku-toast";
  el.className =
    game.result === "draw" ? "toast toast--draw" : "toast toast--win";
  el.setAttribute("role", "alert");
  el.setAttribute("aria-live", "assertive");
  el.textContent = resultMessage(game);
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.classList.add("toast--visible");
  });
  toastHideTimer = window.setTimeout(() => {
    toastHideTimer = null;
    dismissToastAnimated();
  }, 4200);
}

function aiPlayer(game: GameState): Player {
  return game.humanPlayer === Cell.Black ? Cell.White : Cell.Black;
}

function cellLabel(row: number, col: number): string {
  return `第 ${row + 1} 行，第 ${col + 1} 列`;
}

function sideName(p: Player): string {
  return p === Cell.Black ? "黑" : "白";
}

function resultMessage(game: GameState): string {
  switch (game.result) {
    case "playing":
      if (game.mode === "pve") {
        if (game.current === game.humanPlayer) {
          return `该你（${sideName(game.humanPlayer)}）行棋`;
        }
        return `电脑（${sideName(aiPlayer(game))}）思考中…`;
      }
      return game.current === Cell.Black ? "黑方行棋" : "白方行棋";
    case "black_win":
      if (game.mode === "pve") {
        if (game.humanPlayer === Cell.Black) return "你胜（黑方）";
        return "电脑胜（黑方）";
      }
      return "黑方胜";
    case "white_win":
      if (game.mode === "pve") {
        if (game.humanPlayer === Cell.White) return "你胜（白方）";
        return "电脑胜（白方）";
      }
      return "白方胜";
    case "draw":
      return "和棋";
  }
}

function cellDisabled(game: GameState, cell: CellValue): boolean {
  if (game.result !== "playing" || cell !== Cell.Empty) return true;
  if (game.mode === "pve" && game.current !== game.humanPlayer) return true;
  return false;
}

function scheduleAiMove(game: GameState): void {
  if (game.mode !== "pve" || game.result !== "playing") return;
  if (game.current !== aiPlayer(game)) return;

  const token = ++aiTurnToken;
  window.setTimeout(() => {
    if (token !== aiTurnToken) return;
    if (game.mode !== "pve" || game.result !== "playing") return;
    if (game.current !== aiPlayer(game)) return;

    const ai = aiPlayer(game);
    const { row, col } = chooseAiMove(game.board, ai);
    tryMove(game, row, col);
    render(game);
  }, 160);
}

function render(game: GameState): void {
  if (game.result === "playing") {
    lastToastSignature = null;
    removeToastNow();
  }

  const statusId = "game-status";
  app.innerHTML = `
    <div class="gomoku">
      <div class="gomoku__shell">
        <header class="gomoku__header">
          <h1 class="gomoku__title">五子棋</h1>
          <div class="gomoku__controls" role="group" aria-label="对局设置">
            <label class="gomoku__field">
              <span class="gomoku__label">模式</span>
              <select id="sel-mode" class="gomoku__select" aria-label="对局模式">
                <option value="pvp" ${game.mode === "pvp" ? "selected" : ""}>双人对弈</option>
                <option value="pve" ${game.mode === "pve" ? "selected" : ""}>人机对弈</option>
              </select>
            </label>
            <label class="gomoku__field" id="wrap-side">
              <span class="gomoku__label">执子</span>
              <select id="sel-side" class="gomoku__select" aria-label="人机执子" ${game.mode === "pvp" ? "disabled" : ""}>
                <option value="${Cell.Black}" ${game.humanPlayer === Cell.Black ? "selected" : ""}>我执黑（先手）</option>
                <option value="${Cell.White}" ${game.humanPlayer === Cell.White ? "selected" : ""}>我执白（后手）</option>
              </select>
            </label>
          </div>
          <div class="gomoku__meta-row">
            <p id="${statusId}" class="gomoku__status" role="status" aria-live="polite">${resultMessage(
              game,
            )}</p>
            <button type="button" class="gomoku__btn gomoku__btn--primary" id="btn-new">新局</button>
          </div>
        </header>
        <section class="gomoku__board-panel" aria-label="棋盘">
          <div
            class="gomoku__board-wrap"
            role="grid"
            aria-label="十五路棋盘，双方轮流落子，五连为胜"
            aria-rowcount="${BOARD_SIZE}"
            aria-colcount="${BOARD_SIZE}"
          >
            <div class="gomoku__board gomoku__board--wood" id="board"></div>
          </div>
        </section>
      </div>
    </div>
  `;

  const boardEl = app.querySelector<HTMLDivElement>("#board")!;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell: CellValue = game.board[r][c];
      const isLast =
        game.lastMove?.row === r &&
        game.lastMove?.col === c &&
        cell !== Cell.Empty;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.dataset.row = String(r);
      btn.dataset.col = String(c);
      btn.setAttribute("role", "gridcell");
      btn.setAttribute("aria-rowindex", String(r + 1));
      btn.setAttribute("aria-colindex", String(c + 1));
      btn.setAttribute("aria-label", cellLabel(r, c));
      btn.disabled = cellDisabled(game, cell);

      if (cell === Cell.Black) {
        btn.classList.add("cell--black");
        btn.setAttribute("aria-label", `${cellLabel(r, c)}，黑子`);
      } else if (cell === Cell.White) {
        btn.classList.add("cell--white");
        btn.setAttribute("aria-label", `${cellLabel(r, c)}，白子`);
      }

      if (isLast) btn.classList.add("cell--last");

      boardEl.append(btn);
    }
  }

  boardEl.addEventListener("click", (e) => {
    const t = (e.target as HTMLElement).closest("button.cell");
    if (!t || !(t instanceof HTMLButtonElement) || t.disabled) return;
    const row = Number(t.dataset.row);
    const col = Number(t.dataset.col);
    if (Number.isNaN(row) || Number.isNaN(col)) return;
    if (tryMove(game, row, col)) render(game);
  });

  app
    .querySelector<HTMLButtonElement>("#btn-new")!
    .addEventListener("click", () => {
      aiTurnToken++;
      resetGame(game);
      render(game);
    });

  app
    .querySelector<HTMLSelectElement>("#sel-mode")!
    .addEventListener("change", (e) => {
      const v = (e.target as HTMLSelectElement).value as GameMode;
      aiTurnToken++;
      game.mode = v;
      resetGame(game);
      render(game);
    });

  app
    .querySelector<HTMLSelectElement>("#sel-side")!
    .addEventListener("change", (e) => {
      const v = Number((e.target as HTMLSelectElement).value) as Player;
      if (v !== Cell.Black && v !== Cell.White) return;
      aiTurnToken++;
      game.humanPlayer = v;
      resetGame(game);
      render(game);
    });

  scheduleAiMove(game);

  if (game.result !== "playing") {
    showEndToast(game);
  }
}

const game = createGame();
render(game);
