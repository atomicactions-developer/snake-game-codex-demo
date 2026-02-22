import test from "node:test";
import assert from "node:assert/strict";
import {
  DIRECTIONS,
  createTwoPlayerInitialState,
  setDirectionTwoPlayer,
  tickTwoPlayer,
} from "../src/snakeLogic.mjs";

function makeBaseTwoPlayerState() {
  return {
    p1: {
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: [
        { x: 15, y: 15 },
        { x: 16, y: 15 },
        { x: 17, y: 15 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };
}

test("2P: both snakes move independently each tick", () => {
  const state = makeBaseTwoPlayerState();
  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.deepEqual(next.p1.snake[0], { x: 5, y: 4 });
  assert.deepEqual(next.p2.snake[0], { x: 14, y: 15 });
});

test("2P: opposite direction is ignored per player", () => {
  const state = makeBaseTwoPlayerState();
  const changed = setDirectionTwoPlayer(state, "p1", "LEFT");
  assert.deepEqual(changed.p1.pendingDirection, DIRECTIONS.RIGHT);
});

test("2P: second direction change in same tick is ignored per player", () => {
  const state = makeBaseTwoPlayerState();
  const first = setDirectionTwoPlayer(state, "p2", "UP");
  const second = setDirectionTwoPlayer(first, "p2", "RIGHT");
  assert.deepEqual(second.p2.pendingDirection, DIRECTIONS.UP);
});

test("2P: invalid player key or direction is ignored", () => {
  const state = makeBaseTwoPlayerState();
  const badPlayer = setDirectionTwoPlayer(state, "p3", "UP");
  assert.equal(badPlayer, state);
  const badDirection = setDirectionTwoPlayer(state, "p1", "BAD");
  assert.equal(badDirection, state);
});

test("2P: self-collision defeats that player", () => {
  const state = {
    p1: {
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
      score: 0,
    },
    p2: {
      snake: [
        { x: 15, y: 10 },
        { x: 16, y: 10 },
        { x: 17, y: 10 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.winner, "p2");
  assert.equal(next.result, "p2_wins");
});

test("2P: P2 self-collision gives P1 win", () => {
  const state = {
    p1: {
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: [
        { x: 7, y: 7 },
        { x: 8, y: 7 },
        { x: 8, y: 8 },
        { x: 7, y: 8 },
        { x: 6, y: 8 },
        { x: 6, y: 7 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.winner, "p1");
});

test("2P: head-to-body collision defeats attacker", () => {
  const state = {
    p1: {
      snake: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: [
        { x: 8, y: 5 },
        { x: 7, y: 5 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
      ],
      direction: DIRECTIONS.UP,
      pendingDirection: DIRECTIONS.UP,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.winner, "p2");
  assert.equal(next.result, "p2_wins");
});

test("2P: P2 head-to-body collision defeats P2", () => {
  const state = {
    p1: {
      snake: [
        { x: 10, y: 9 },
        { x: 9, y: 9 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ],
      direction: DIRECTIONS.DOWN,
      pendingDirection: DIRECTIONS.DOWN,
      score: 0,
    },
    p2: {
      snake: [
        { x: 9, y: 11 },
        { x: 10, y: 11 },
        { x: 11, y: 11 },
      ],
      direction: DIRECTIONS.UP,
      pendingDirection: DIRECTIONS.UP,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.winner, "p1");
  assert.equal(next.result, "p1_wins");
});

test("2P: same-cell head-to-head is a draw", () => {
  const state = {
    p1: {
      snake: [
        { x: 4, y: 5 },
        { x: 3, y: 5 },
        { x: 2, y: 5 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: [
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 8, y: 5 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.winner, null);
  assert.equal(next.result, "draw");
});

test("2P: crossing heads (swap cells) also ends as draw", () => {
  const state = {
    p1: {
      snake: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 0,
    },
    p2: {
      snake: [
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 8, y: 5 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 0,
    },
    food: { x: 0, y: 0 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.finished, true);
  assert.equal(next.result, "draw");
});

test("2P: first to 10 points wins immediately", () => {
  const state = {
    p1: {
      snake: [
        { x: 4, y: 5 },
        { x: 3, y: 5 },
        { x: 2, y: 5 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 9,
    },
    p2: {
      snake: [
        { x: 14, y: 10 },
        { x: 15, y: 10 },
        { x: 16, y: 10 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 4,
    },
    food: { x: 5, y: 5 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(next.p1.score, 10);
  assert.equal(next.finished, true);
  assert.equal(next.winner, "p1");
  assert.equal(next.result, "p1_wins");
});

test("2P: if both reach 10 in same tick it is a draw", () => {
  const state = {
    p1: {
      snake: [
        { x: 4, y: 5 },
        { x: 3, y: 5 },
        { x: 2, y: 5 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 9,
    },
    p2: {
      snake: [
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 8, y: 5 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 9,
    },
    food: { x: 5, y: 5 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0.3);
  assert.equal(next.p1.score, 10);
  assert.equal(next.p2.score, 10);
  assert.equal(next.finished, true);
  assert.equal(next.winner, null);
  assert.equal(next.result, "draw");
});

test("2P: only eater gains score and length", () => {
  const state = {
    p1: {
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 },
      ],
      direction: DIRECTIONS.RIGHT,
      pendingDirection: DIRECTIONS.RIGHT,
      score: 1,
    },
    p2: {
      snake: [
        { x: 15, y: 15 },
        { x: 16, y: 15 },
        { x: 17, y: 15 },
      ],
      direction: DIRECTIONS.LEFT,
      pendingDirection: DIRECTIONS.LEFT,
      score: 2,
    },
    food: { x: 5, y: 4 },
    finished: false,
    winner: null,
    result: null,
  };

  const next = tickTwoPlayer(state, 20, 20, () => 0.2);
  assert.equal(next.p1.score, 2);
  assert.equal(next.p2.score, 2);
  assert.equal(next.p1.snake.length, 4);
  assert.equal(next.p2.snake.length, 3);
});

test("2P: finished game state is immutable on tick and direction change", () => {
  const state = {
    ...makeBaseTwoPlayerState(),
    finished: true,
    winner: "p1",
    result: "p1_wins",
  };
  const changed = setDirectionTwoPlayer(state, "p1", "UP");
  const ticked = tickTwoPlayer(state, 20, 20, () => 0);
  assert.equal(changed, state);
  assert.equal(ticked, state);
});

test("2P: initial spawn keeps snakes separate and food off both snakes", () => {
  const state = createTwoPlayerInitialState(20, 20, () => 0);
  const occupied = new Set(
    [...state.p1.snake, ...state.p2.snake].map((segment) => `${segment.x},${segment.y}`)
  );

  assert.equal(occupied.size, state.p1.snake.length + state.p2.snake.length);
  assert.notEqual(state.p1.snake[0].y, state.p2.snake[0].y);
  assert.ok(!occupied.has(`${state.food.x},${state.food.y}`));
});
