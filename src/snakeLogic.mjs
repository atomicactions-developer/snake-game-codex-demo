export const DIRECTIONS = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

export const TWO_PLAYER_WIN_SCORE = 10;

function samePos(a, b) {
  return a.x === b.x && a.y === b.y;
}

function addPos(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

function wrap(value, size) {
  return ((value % size) + size) % size;
}

function opposite(a, b) {
  return a.x === -b.x && a.y === -b.y;
}

export function spawnFood(snake, cols, rows, randomFn = Math.random) {
  const blocked = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const freeCells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const key = `${x},${y}`;
      if (!blocked.has(key)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const index = Math.floor(randomFn() * freeCells.length);
  return freeCells[index];
}

function spawnFoodFromSegments(segments, cols, rows, randomFn = Math.random) {
  const blocked = new Set(segments.map((segment) => `${segment.x},${segment.y}`));
  const freeCells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const key = `${x},${y}`;
      if (!blocked.has(key)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const index = Math.floor(randomFn() * freeCells.length);
  return freeCells[index];
}

function snakeContains(snake, pos) {
  return snake.some((segment) => samePos(segment, pos));
}

export function createInitialState(cols, rows, randomFn = Math.random) {
  const startX = Math.floor(cols / 2);
  const startY = Math.floor(rows / 2);
  const snake = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  const direction = DIRECTIONS.RIGHT;

  return {
    snake,
    direction,
    pendingDirection: direction,
    food: spawnFood(snake, cols, rows, randomFn),
    score: 0,
    gameOver: false,
    paused: false,
  };
}

export function createTwoPlayerInitialState(cols, rows, randomFn = Math.random) {
  const leftX = Math.max(2, Math.floor(cols * 0.25));
  const rightX = Math.min(cols - 3, Math.floor(cols * 0.75));
  let p1Y = Math.max(2, Math.floor(rows * 0.3));
  let p2Y = Math.min(rows - 3, Math.floor(rows * 0.7));
  if (p2Y <= p1Y) {
    p2Y = Math.min(rows - 2, p1Y + 2);
  }

  const p1Snake = [
    { x: leftX, y: p1Y },
    { x: leftX - 1, y: p1Y },
    { x: leftX - 2, y: p1Y },
  ];
  const p2Snake = [
    { x: rightX, y: p2Y },
    { x: rightX + 1, y: p2Y },
    { x: rightX + 2, y: p2Y },
  ];

  const food = spawnFoodFromSegments(
    [...p1Snake, ...p2Snake],
    cols,
    rows,
    randomFn
  );

  return {
    p1: {
      snake: p1Snake,
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: p2Snake,
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 0,
    },
    food,
    finished: false,
    winner: null,
    result: null,
  };
}

export function setDirection(state, dirName) {
  const next = DIRECTIONS[dirName];
  if (!next || state.gameOver) {
    return state;
  }

  if (state.pendingDirection !== state.direction) {
    return state;
  }

  if (state.snake.length > 1 && opposite(next, state.direction)) {
    return state;
  }

  return { ...state, pendingDirection: next };
}

export function setDirectionTwoPlayer(state, playerKey, dirName) {
  const next = DIRECTIONS[dirName];
  if (!next || state.finished) {
    return state;
  }

  if (playerKey !== "p1" && playerKey !== "p2") {
    return state;
  }

  const player = state[playerKey];
  if (player.pendingDirection !== player.direction) {
    return state;
  }

  if (player.snake.length > 1 && opposite(next, player.direction)) {
    return state;
  }

  return {
    ...state,
    [playerKey]: {
      ...player,
      pendingDirection: next,
    },
  };
}

export function togglePause(state) {
  if (state.gameOver) {
    return state;
  }
  return { ...state, paused: !state.paused };
}

export function restart(cols, rows, randomFn = Math.random) {
  return createInitialState(cols, rows, randomFn);
}

export function tick(state, cols, rows, randomFn = Math.random) {
  if (state.gameOver || state.paused) {
    return state;
  }

  const direction = state.pendingDirection;
  const head = state.snake[0];
  const movedHead = addPos(head, direction);
  const newHead = {
    x: wrap(movedHead.x, cols),
    y: wrap(movedHead.y, rows),
  };

  const willGrow = state.food && samePos(newHead, state.food);
  const bodyToCheck = willGrow ? state.snake : state.snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((segment) => samePos(segment, newHead));
  if (hitSelf) {
    return { ...state, direction, pendingDirection: direction, gameOver: true };
  }

  const nextSnake = [newHead, ...state.snake];
  if (!willGrow) {
    nextSnake.pop();
  }

  let nextFood = state.food;
  let nextScore = state.score;
  let nextGameOver = false;
  if (willGrow) {
    nextScore += 1;
    nextFood = spawnFood(nextSnake, cols, rows, randomFn);
    if (nextFood === null) {
      nextGameOver = true;
    }
  }

  return {
    ...state,
    snake: nextSnake,
    direction,
    pendingDirection: direction,
    food: nextFood,
    score: nextScore,
    gameOver: nextGameOver,
  };
}

export function tickTwoPlayer(state, cols, rows, randomFn = Math.random) {
  if (state.finished) {
    return state;
  }

  const p1Dir = state.p1.pendingDirection;
  const p2Dir = state.p2.pendingDirection;

  const p1Moved = addPos(state.p1.snake[0], p1Dir);
  const p2Moved = addPos(state.p2.snake[0], p2Dir);
  const p1Head = { x: wrap(p1Moved.x, cols), y: wrap(p1Moved.y, rows) };
  const p2Head = { x: wrap(p2Moved.x, cols), y: wrap(p2Moved.y, rows) };

  const p1WillGrow = state.food && samePos(p1Head, state.food);
  const p2WillGrow = state.food && samePos(p2Head, state.food);

  const p1Snake = [p1Head, ...state.p1.snake];
  const p2Snake = [p2Head, ...state.p2.snake];
  if (!p1WillGrow) {
    p1Snake.pop();
  }
  if (!p2WillGrow) {
    p2Snake.pop();
  }

  let food = state.food;
  let p1Score = state.p1.score;
  let p2Score = state.p2.score;
  if (p1WillGrow) {
    p1Score += 1;
  }
  if (p2WillGrow) {
    p2Score += 1;
  }
  if (p1WillGrow || p2WillGrow) {
    food = spawnFoodFromSegments([...p1Snake, ...p2Snake], cols, rows, randomFn);
  }

  const p1SelfHit = p1Snake.slice(1).some((segment) => samePos(segment, p1Head));
  const p2SelfHit = p2Snake.slice(1).some((segment) => samePos(segment, p2Head));
  const p1OtherHit = snakeContains(p2Snake, p1Head);
  const p2OtherHit = snakeContains(p1Snake, p2Head);

  const p1Dead = p1SelfHit || p1OtherHit;
  const p2Dead = p2SelfHit || p2OtherHit;

  let finished = false;
  let winner = null;
  let result = null;

  if (p1Dead && p2Dead) {
    finished = true;
    result = "draw";
  } else if (p1Dead) {
    finished = true;
    winner = "p2";
    result = "p2_wins";
  } else if (p2Dead) {
    finished = true;
    winner = "p1";
    result = "p1_wins";
  } else if (p1Score >= TWO_PLAYER_WIN_SCORE && p2Score >= TWO_PLAYER_WIN_SCORE) {
    finished = true;
    result = "draw";
  } else if (p1Score >= TWO_PLAYER_WIN_SCORE) {
    finished = true;
    winner = "p1";
    result = "p1_wins";
  } else if (p2Score >= TWO_PLAYER_WIN_SCORE) {
    finished = true;
    winner = "p2";
    result = "p2_wins";
  }

  return {
    p1: {
      snake: p1Snake,
      direction: p1Dir,
      pendingDirection: p1Dir,
      score: p1Score,
    },
    p2: {
      snake: p2Snake,
      direction: p2Dir,
      pendingDirection: p2Dir,
      score: p2Score,
    },
    food,
    finished,
    winner,
    result,
  };
}
