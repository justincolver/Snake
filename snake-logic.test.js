"use strict";

var assert = require("node:assert/strict");
var Snake = require("./snake-logic.js");

function randomSequence(values) {
  var idx = 0;
  return function () {
    var value = values[idx % values.length];
    idx += 1;
    return value;
  };
}

(function testMoveForward() {
  var state = Snake.createInitialState({ rows: 10, cols: 10, randomFn: randomSequence([0]) });
  var next = Snake.step(state, randomSequence([0]));
  assert.equal(next.snake[0].x, state.snake[0].x + 1);
  assert.equal(next.snake.length, state.snake.length);
})();

(function testGrowthOnFood() {
  var state = Snake.createInitialState({ rows: 10, cols: 10, randomFn: randomSequence([0]) });
  var head = state.snake[0];
  state = Object.assign({}, state, {
    food: { x: head.x + 1, y: head.y },
  });

  var next = Snake.step(state, randomSequence([0]));
  assert.equal(next.score, state.score + 1);
  assert.equal(next.snake.length, state.snake.length + 1);
})();

(function testWallWrapAround() {
  var state = Snake.createInitialState({ rows: 5, cols: 5, randomFn: randomSequence([0]) });
  state = Object.assign({}, state, {
    snake: [{ x: 4, y: 2 }, { x: 3, y: 2 }, { x: 2, y: 2 }],
    direction: "right",
    requestedDirection: "right",
  });

  var next = Snake.step(state, randomSequence([0]));
  assert.equal(next.isGameOver, false);
  assert.equal(next.snake[0].x, 0);
  assert.equal(next.snake[0].y, 2);
})();

(function testRejectReverseDirection() {
  var state = Snake.createInitialState({ rows: 10, cols: 10, randomFn: randomSequence([0]) });
  state = Snake.requestDirection(state, "left");
  var next = Snake.step(state, randomSequence([0]));
  assert.equal(next.direction, "right");
})();

(function testFoodPlacementAvoidsSnake() {
  var snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
  ];
  var food = Snake.placeFood(snake, 3, 3, randomSequence([0]));
  var onSnake = snake.some(function (segment) {
    return segment.x === food.x && segment.y === food.y;
  });
  assert.equal(onSnake, false);
})();

console.log("snake-logic tests passed");
