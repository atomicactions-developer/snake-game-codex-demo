import {
  TWO_PLAYER_WIN_SCORE,
  createInitialState,
  createTwoPlayerInitialState,
  restart,
  setDirection,
  setDirectionTwoPlayer,
  tick,
  tickTwoPlayer,
  togglePause,
} from "./snakeLogic.mjs";

const COLS = 20;
const ROWS = 20;
const TICK_MS = 140;
const BOOST_MULTIPLIER = 2;
const BOOST_DURATION_MS = 2000;
const BOOST_COOLDOWN_MS = 4000;
const FOOD_POP_MS = 140;

const boardEl = document.getElementById("board");
const gameLayoutEl = document.getElementById("game-layout");
const modePillEl = document.getElementById("mode-pill");
const statusPillEl = document.getElementById("status-pill");
const boostPillEl = document.getElementById("boost-pill");

const scoreCardP1El = document.getElementById("score-card-p1");
const scoreCardP2El = document.getElementById("score-card-p2");
const scoreSubtitleEl = document.getElementById("score-subtitle");
const scoreP1NameEl = document.getElementById("score-p1-name");
const scoreP1ValueEl = document.getElementById("score-p1-value");
const scoreP2NameEl = document.getElementById("score-p2-name");
const scoreP2ValueEl = document.getElementById("score-p2-value");

const controlsLegendEl = document.getElementById("controls-legend");
const controlsHelpEl = document.getElementById("controls-help");
const controlsEl = document.getElementById("controls");

const modeSelectEl = document.getElementById("mode-select");
const modeSingleBtn = document.getElementById("mode-single-btn");
const modeTwoBtn = document.getElementById("mode-two-btn");
const modeTwoSetupEl = document.getElementById("mode-two-setup");
const modeTwoStartBtn = document.getElementById("mode-two-start-btn");
const modeTwoCancelBtn = document.getElementById("mode-two-cancel-btn");
const p1NameInput = document.getElementById("p1-name-input");
const p2NameInput = document.getElementById("p2-name-input");

const restartBtn = document.getElementById("restart-btn");
const pauseBtn = document.getElementById("pause-btn");
const boostBtn = document.getElementById("boost-btn");
const restart2pBtn = document.getElementById("restart-2p-btn");
const backModeBtn = document.getElementById("back-mode-btn");
const dirButtons = document.querySelectorAll("[data-dir]");

const overlayEl = document.getElementById("result-overlay");
const resultMessageEl = document.getElementById("result-message");
const playAgainBtn = document.getElementById("play-again-btn");
const overlayBackModeBtn = document.getElementById("overlay-back-mode-btn");
const playerLegendEl = document.getElementById("player-legend");
const legendP1NameEl = document.getElementById("legend-p1-name");
const legendP2NameEl = document.getElementById("legend-p2-name");

const isTouchDevice =
  window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

let intervalId = null;
const cells = [];

let mode = null;
let singleState = null;
let twoState = null;
let p1Name = "Player 1";
let p2Name = "Player 2";
let selectingTwoPlayer = false;

let boostActiveUntil = 0;
let boostCooldownUntil = 0;
let foodPopUntil = 0;

function nowMs() {
  return Date.now();
}

function secondsLeft(untilMs, currentMs) {
  return Math.max(0, (untilMs - currentMs) / 1000);
}

function isBoostActive(currentMs = nowMs()) {
  return currentMs < boostActiveUntil;
}

function canUseBoost(currentMs = nowMs()) {
  return (
    mode === "single" &&
    currentMs >= boostCooldownUntil &&
    singleState &&
    !singleState.gameOver &&
    !singleState.paused
  );
}

function hideOverlay() {
  overlayEl.hidden = true;
}

function showOverlay(message) {
  resultMessageEl.textContent = message;
  overlayEl.hidden = false;
}

function clearBoardClasses() {
  for (const cell of cells) {
    cell.classList.remove(
      "cell--snake",
      "cell--snake-p1",
      "cell--snake-p2",
      "cell--food",
      "cell--food-pop"
    );
  }
}

function normalizeName(value, fallback) {
  const trimmed = String(value || "").trim();
  if (!trimmed) {
    return fallback;
  }
  return trimmed.slice(0, 20);
}

function indexFor(x, y) {
  return y * COLS + x;
}

function buildBoard() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < COLS * ROWS; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cells.push(cell);
    fragment.appendChild(cell);
  }
  boardEl.appendChild(fragment);
}

function drawFood(food, pop) {
  if (!food) {
    return;
  }
  const foodIdx = indexFor(food.x, food.y);
  const foodCell = cells[foodIdx];
  if (foodCell) {
    foodCell.classList.add("cell--food");
    if (pop) {
      foodCell.classList.add("cell--food-pop");
    }
  }
}

function drawSnake(snake, className) {
  for (const segment of snake) {
    const idx = indexFor(segment.x, segment.y);
    const cell = cells[idx];
    if (cell) {
      cell.classList.add(className);
    }
  }
}

function setNearWinClass(card, score, enabled = true) {
  if (enabled && score >= 8 && score < TWO_PLAYER_WIN_SCORE) {
    card.classList.add("score-card--near-win");
  } else {
    card.classList.remove("score-card--near-win");
  }
}

function renderModeUI() {
  const singleActive = mode === "single";
  const twoActive = mode === "two";
  const selectingMode = mode === null;

  modeSelectEl.hidden = !selectingMode;
  modeTwoSetupEl.hidden = !selectingMode || !selectingTwoPlayer;
  gameLayoutEl.hidden = selectingMode;

  pauseBtn.hidden = !singleActive;
  boostBtn.hidden = !singleActive;
  restartBtn.hidden = !singleActive;
  restart2pBtn.hidden = !twoActive;
  backModeBtn.hidden = selectingMode;
  playerLegendEl.hidden = !twoActive;
  scoreCardP2El.hidden = !twoActive;
  scoreSubtitleEl.hidden = !twoActive;
  scoreP1NameEl.hidden = !twoActive;
  scoreP2NameEl.hidden = !twoActive;
  boostPillEl.hidden = !singleActive;
  controlsEl.hidden = !(singleActive && isTouchDevice);
  controlsHelpEl.hidden = isTouchDevice;
}

function renderBoardAndStats() {
  const currentMs = nowMs();
  const showFoodPop = currentMs < foodPopUntil;
  clearBoardClasses();

  if (mode === "single" && singleState) {
    drawSnake(singleState.snake, "cell--snake");
    drawFood(singleState.food, showFoodPop);

    modePillEl.textContent = "Single";
    statusPillEl.textContent = singleState.gameOver
      ? "Game Over"
      : singleState.paused
        ? "Paused"
        : "Running";
    scoreP1NameEl.textContent = "Player 1";
    scoreP1ValueEl.textContent = String(singleState.score);
    boostPillEl.textContent = isBoostActive(currentMs)
      ? `Boost ${secondsLeft(boostActiveUntil, currentMs).toFixed(1)}s`
      : currentMs < boostCooldownUntil
        ? `Cooldown ${secondsLeft(boostCooldownUntil, currentMs).toFixed(1)}s`
        : "Boost Ready (B)";
    pauseBtn.textContent = singleState.paused ? "> Resume" : "|| Pause";
    boostBtn.disabled = !canUseBoost(currentMs);
    controlsLegendEl.textContent = "Single: Arrows or WASD. Space pause, R restart, B boost.";
    setNearWinClass(scoreCardP1El, singleState.score, false);
    scoreCardP2El.classList.remove("score-card--near-win");
    return;
  }

  if (mode === "two" && twoState) {
    drawSnake(twoState.p1.snake, "cell--snake-p1");
    drawSnake(twoState.p2.snake, "cell--snake-p2");
    drawFood(twoState.food, showFoodPop);

    modePillEl.textContent = "2 Players";
    statusPillEl.textContent = twoState.finished ? "Finished" : "Running";
    scoreP1NameEl.textContent = p1Name;
    scoreP1ValueEl.textContent = String(twoState.p1.score);
    scoreP2NameEl.textContent = p2Name;
    scoreP2ValueEl.textContent = String(twoState.p2.score);
    legendP1NameEl.textContent = `${p1Name} (Arrows)`;
    legendP2NameEl.textContent = `${p2Name} (WASD)`;
    controlsLegendEl.textContent = `${p1Name}: Arrows. ${p2Name}: WASD. First to ${TWO_PLAYER_WIN_SCORE}.`;
    setNearWinClass(scoreCardP1El, twoState.p1.score, true);
    setNearWinClass(scoreCardP2El, twoState.p2.score, true);
    return;
  }

  modePillEl.textContent = "Mode Select";
  statusPillEl.textContent = "Waiting";
  boostPillEl.textContent = "Boost Ready (B)";
  scoreP1NameEl.textContent = "Player 1";
  scoreP1ValueEl.textContent = "0";
  scoreP2NameEl.textContent = "Player 2";
  scoreP2ValueEl.textContent = "0";
  controlsLegendEl.textContent = "Pick a mode to start.";
  scoreCardP1El.classList.remove("score-card--near-win");
  scoreCardP2El.classList.remove("score-card--near-win");
}

function render() {
  renderModeUI();
  renderBoardAndStats();
}

function goToModeSelect() {
  mode = null;
  singleState = null;
  twoState = null;
  selectingTwoPlayer = false;
  boostActiveUntil = 0;
  boostCooldownUntil = 0;
  foodPopUntil = 0;
  hideOverlay();
  render();
}

function startSingle() {
  mode = "single";
  selectingTwoPlayer = false;
  singleState = createInitialState(COLS, ROWS, Math.random);
  twoState = null;
  boostActiveUntil = 0;
  boostCooldownUntil = 0;
  foodPopUntil = 0;
  hideOverlay();
  render();
}

function startTwoPlayer() {
  p1Name = normalizeName(p1NameInput.value, "Player 1");
  p2Name = normalizeName(p2NameInput.value, "Player 2");
  p1NameInput.value = p1Name;
  p2NameInput.value = p2Name;
  mode = "two";
  selectingTwoPlayer = false;
  twoState = createTwoPlayerInitialState(COLS, ROWS, Math.random);
  singleState = null;
  boostActiveUntil = 0;
  boostCooldownUntil = 0;
  foodPopUntil = 0;
  hideOverlay();
  render();
}

function tryActivateBoost() {
  const currentMs = nowMs();
  if (!canUseBoost(currentMs)) {
    return;
  }
  boostActiveUntil = currentMs + BOOST_DURATION_MS;
  boostCooldownUntil = boostActiveUntil + BOOST_COOLDOWN_MS;
}

function tickSingle() {
  if (!singleState) {
    return;
  }

  const steps = isBoostActive() ? BOOST_MULTIPLIER : 1;
  for (let i = 0; i < steps; i += 1) {
    const beforeScore = singleState.score;
    singleState = tick(singleState, COLS, ROWS, Math.random);
    if (singleState.score > beforeScore) {
      foodPopUntil = nowMs() + FOOD_POP_MS;
    }
    if (singleState.gameOver) {
      showOverlay("Game Over");
      break;
    }
  }
}

function tickTwo() {
  if (!twoState) {
    return;
  }

  const prevP1 = twoState.p1.score;
  const prevP2 = twoState.p2.score;
  twoState = tickTwoPlayer(twoState, COLS, ROWS, Math.random);
  if (twoState.p1.score > prevP1 || twoState.p2.score > prevP2) {
    foodPopUntil = nowMs() + FOOD_POP_MS;
  }
  if (!twoState.finished) {
    return;
  }

  if (twoState.result === "draw") {
    showOverlay("Draw");
    return;
  }
  if (twoState.winner === "p1") {
    showOverlay(`${p1Name} Wins`);
    return;
  }
  if (twoState.winner === "p2") {
    showOverlay(`${p2Name} Wins`);
  }
}

function gameTick() {
  if (mode === "single") {
    tickSingle();
  } else if (mode === "two") {
    tickTwo();
  }
  render();
}

function startLoop() {
  if (intervalId !== null) {
    clearInterval(intervalId);
  }
  intervalId = setInterval(gameTick, TICK_MS);
}

function restartCurrentMode() {
  if (mode === "single") {
    singleState = restart(COLS, ROWS, Math.random);
    boostActiveUntil = 0;
    boostCooldownUntil = 0;
    foodPopUntil = 0;
    hideOverlay();
    render();
    return;
  }

  if (mode === "two") {
    twoState = createTwoPlayerInitialState(COLS, ROWS, Math.random);
    foodPopUntil = 0;
    hideOverlay();
    render();
  }
}

function handleSingleDirection(dirName) {
  if (!singleState) {
    return;
  }
  singleState = setDirection(singleState, dirName);
  render();
}

function handleTwoDirection(playerKey, dirName) {
  if (!twoState) {
    return;
  }
  twoState = setDirectionTwoPlayer(twoState, playerKey, dirName);
  render();
}

function bindEvents() {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();

    if (mode === "single") {
      const map = {
        arrowup: "UP",
        w: "UP",
        arrowdown: "DOWN",
        s: "DOWN",
        arrowleft: "LEFT",
        a: "LEFT",
        arrowright: "RIGHT",
        d: "RIGHT",
      };

      if (key in map) {
        event.preventDefault();
        handleSingleDirection(map[key]);
        return;
      }
      if (key === " ") {
        event.preventDefault();
        singleState = togglePause(singleState);
        render();
        return;
      }
      if (key === "r") {
        event.preventDefault();
        restartCurrentMode();
        return;
      }
      if (key === "b") {
        event.preventDefault();
        tryActivateBoost();
        render();
      }
      return;
    }

    if (mode === "two") {
      const p1Map = {
        arrowup: "UP",
        arrowdown: "DOWN",
        arrowleft: "LEFT",
        arrowright: "RIGHT",
      };
      const p2Map = {
        w: "UP",
        s: "DOWN",
        a: "LEFT",
        d: "RIGHT",
      };

      if (key in p1Map) {
        event.preventDefault();
        handleTwoDirection("p1", p1Map[key]);
        return;
      }
      if (key in p2Map) {
        event.preventDefault();
        handleTwoDirection("p2", p2Map[key]);
        return;
      }
      if (key === "r") {
        event.preventDefault();
        restartCurrentMode();
      }
    }
  });

  modeSingleBtn.addEventListener("click", startSingle);
  modeTwoBtn.addEventListener("click", () => {
    selectingTwoPlayer = true;
    render();
    p1NameInput.focus();
  });
  modeTwoStartBtn.addEventListener("click", startTwoPlayer);
  modeTwoCancelBtn.addEventListener("click", () => {
    selectingTwoPlayer = false;
    render();
  });

  restartBtn.addEventListener("click", restartCurrentMode);
  pauseBtn.addEventListener("click", () => {
    if (mode !== "single" || !singleState) {
      return;
    }
    singleState = togglePause(singleState);
    render();
  });
  boostBtn.addEventListener("click", () => {
    tryActivateBoost();
    render();
  });
  restart2pBtn.addEventListener("click", restartCurrentMode);
  backModeBtn.addEventListener("click", goToModeSelect);
  playAgainBtn.addEventListener("click", restartCurrentMode);
  overlayBackModeBtn.addEventListener("click", goToModeSelect);

  for (const button of dirButtons) {
    button.addEventListener("click", () => {
      if (mode !== "single") {
        return;
      }
      const dir = button.getAttribute("data-dir");
      if (dir) {
        handleSingleDirection(dir);
      }
    });
  }
}

buildBoard();
bindEvents();
render();
startLoop();
