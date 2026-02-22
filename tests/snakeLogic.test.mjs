import test from "node:test";
import assert from "node:assert/strict";
import {
  createInitialState,
  restart,
  setDirection,
  spawnFood,
  tick,
  togglePause,
  DIRECTIONS,
} from "../src/snakeLogic.mjs";

test("snake moves one cell in current direction each tick", () => {
  const initial = {
    snake: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ],
    direction: DIRECTIONS.RIGHT,
    pendingDirection: DIRECTIONS.RIGHT,
    food: { x: 0, y: 0 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 20, 20, () => 0);

  assert.deepEqual(next.snake[0], { x: 6, y: 5 });
  assert.equal(next.snake.length, 3);
  assert.equal(next.score, 0);
  assert.equal(next.gameOver, false);
});

test("initial state starts with expected defaults", () => {
  const state = createInitialState(20, 20, () => 0);
  assert.equal(state.snake.length, 3);
  assert.deepEqual(state.direction, DIRECTIONS.RIGHT);
  assert.deepEqual(state.pendingDirection, DIRECTIONS.RIGHT);
  assert.equal(state.score, 0);
  assert.equal(state.paused, false);
  assert.equal(state.gameOver, false);
  assert.ok(state.food !== null);
  assert.equal(
    state.snake.some((segment) => segment.x === state.food.x && segment.y === state.food.y),
    false
  );
});

test("eating food grows snake and increments score", () => {
  const initial = {
    snake: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ],
    direction: DIRECTIONS.RIGHT,
    pendingDirection: DIRECTIONS.RIGHT,
    food: { x: 6, y: 5 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);

  assert.equal(next.snake.length, 4);
  assert.equal(next.score, 1);
  assert.equal(next.gameOver, false);
  assert.ok(!next.snake.some((segment) => segment.x === next.food.x && segment.y === next.food.y));
});

test("crossing right edge wraps to left edge", () => {
  const initial = {
    snake: [{ x: 9, y: 2 }],
    direction: DIRECTIONS.RIGHT,
    pendingDirection: DIRECTIONS.RIGHT,
    food: { x: 0, y: 0 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);
  assert.deepEqual(next.snake[0], { x: 0, y: 2 });
  assert.equal(next.gameOver, false);
});

test("crossing left edge wraps to right edge", () => {
  const initial = {
    snake: [{ x: 0, y: 2 }],
    direction: DIRECTIONS.LEFT,
    pendingDirection: DIRECTIONS.LEFT,
    food: { x: 5, y: 5 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);
  assert.deepEqual(next.snake[0], { x: 9, y: 2 });
  assert.equal(next.gameOver, false);
});

test("crossing top edge wraps to bottom edge", () => {
  const initial = {
    snake: [{ x: 4, y: 0 }],
    direction: DIRECTIONS.UP,
    pendingDirection: DIRECTIONS.UP,
    food: { x: 5, y: 5 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);
  assert.deepEqual(next.snake[0], { x: 4, y: 9 });
});

test("crossing bottom edge wraps to top edge", () => {
  const initial = {
    snake: [{ x: 4, y: 9 }],
    direction: DIRECTIONS.DOWN,
    pendingDirection: DIRECTIONS.DOWN,
    food: { x: 5, y: 5 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);
  assert.deepEqual(next.snake[0], { x: 4, y: 0 });
});

test("running into self triggers game over", () => {
  const initial = {
    snake: [
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
    ],
    direction: DIRECTIONS.RIGHT,
    pendingDirection: DIRECTIONS.RIGHT,
    food: { x: 0, y: 0 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(initial, 10, 10, () => 0);
  assert.equal(next.gameOver, true);
});

test("food spawn never lands on snake and is deterministic by RNG", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
  ];

  const food = spawnFood(snake, 4, 2, () => 0);
  assert.deepEqual(food, { x: 3, y: 0 });
});

test("food spawn returns null on full board", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ];
  const food = spawnFood(snake, 2, 2, () => 0);
  assert.equal(food, null);
});

test("opposite direction input is ignored", () => {
  const state = createInitialState(20, 20, () => 0.1);
  const changed = setDirection(state, "LEFT");
  assert.deepEqual(changed.pendingDirection, DIRECTIONS.RIGHT);
});

test("invalid direction input is ignored", () => {
  const state = createInitialState(20, 20, () => 0.1);
  const changed = setDirection(state, "BAD");
  assert.equal(changed, state);
});

test("a valid direction change applies on next tick", () => {
  const initial = {
    snake: [
      { x: 5, y: 5 },
      { x: 4, y: 5 },
      { x: 3, y: 5 },
    ],
    direction: DIRECTIONS.RIGHT,
    pendingDirection: DIRECTIONS.RIGHT,
    food: { x: 0, y: 0 },
    score: 0,
    gameOver: false,
    paused: false,
  };
  const changed = setDirection(initial, "UP");
  const next = tick(changed, 20, 20, () => 0);
  assert.deepEqual(next.snake[0], { x: 5, y: 4 });
  assert.deepEqual(next.direction, DIRECTIONS.UP);
});

test("second direction change before tick is ignored", () => {
  const initial = createInitialState(20, 20, () => 0.1);
  const first = setDirection(initial, "UP");
  const second = setDirection(first, "LEFT");
  assert.deepEqual(second.pendingDirection, DIRECTIONS.UP);
});

test("pause prevents movement and unpause resumes movement", () => {
  const initial = createInitialState(20, 20, () => 0.1);
  const paused = togglePause(initial);
  const whilePaused = tick(paused, 20, 20, () => 0);
  assert.deepEqual(whilePaused, paused);

  const resumed = togglePause(paused);
  const moved = tick(resumed, 20, 20, () => 0);
  assert.notDeepEqual(moved.snake[0], resumed.snake[0]);
});

test("togglePause does nothing when game is over", () => {
  const state = {
    ...createInitialState(20, 20, () => 0.1),
    gameOver: true,
  };
  const changed = togglePause(state);
  assert.equal(changed, state);
});

test("restart resets score and state flags", () => {
  const restarted = restart(20, 20, () => 0.2);
  assert.equal(restarted.score, 0);
  assert.equal(restarted.gameOver, false);
  assert.equal(restarted.paused, false);
  assert.equal(restarted.snake.length, 3);
});

test("when board is full after eating, game ends", () => {
  const state = {
    snake: [
      { x: 1, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 1 },
    ],
    direction: DIRECTIONS.DOWN,
    pendingDirection: DIRECTIONS.DOWN,
    food: { x: 1, y: 1 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = tick(state, 2, 2, () => 0);
  assert.equal(next.score, 1);
  assert.equal(next.food, null);
  assert.equal(next.gameOver, true);
});
