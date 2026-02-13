(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory();
  } else {
    root.SnakeLogic = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  var OPPOSITES = {
    up: "down",
    down: "up",
    left: "right",
    right: "left",
  };

  function key(x, y) {
    return x + "," + y;
  }

  function samePosition(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function placeFood(snake, rows, cols, randomFn) {
    var occupied = new Set(snake.map(function (s) { return key(s.x, s.y); }));
    var free = [];
    var x;
    var y;

    for (y = 0; y < rows; y += 1) {
      for (x = 0; x < cols; x += 1) {
        if (!occupied.has(key(x, y))) {
          free.push({ x: x, y: y });
        }
      }
    }

    if (free.length === 0) {
      return null;
    }

    var idx = Math.floor(randomFn() * free.length);
    if (idx < 0) idx = 0;
    if (idx >= free.length) idx = free.length - 1;
    return free[idx];
  }

  function sanitizeDirection(currentDirection, requestedDirection) {
    if (!requestedDirection || !DIRECTIONS[requestedDirection]) {
      return currentDirection;
    }
    if (OPPOSITES[currentDirection] === requestedDirection) {
      return currentDirection;
    }
    return requestedDirection;
  }

  function createInitialState(config) {
    var rows = config.rows;
    var cols = config.cols;
    var randomFn = config.randomFn || Math.random;

    var head = { x: Math.floor(cols / 2), y: Math.floor(rows / 2) };
    var snake = [head, { x: head.x - 1, y: head.y }, { x: head.x - 2, y: head.y }];

    return {
      rows: rows,
      cols: cols,
      snake: snake,
      direction: "right",
      requestedDirection: "right",
      food: placeFood(snake, rows, cols, randomFn),
      score: 0,
      isPaused: false,
      isGameOver: false,
    };
  }

  function step(state, randomFn) {
    if (state.isPaused || state.isGameOver) {
      return state;
    }

    var nextDirection = sanitizeDirection(state.direction, state.requestedDirection);
    var delta = DIRECTIONS[nextDirection];
    var head = state.snake[0];
    var nextHead = {
      x: (head.x + delta.x + state.cols) % state.cols,
      y: (head.y + delta.y + state.rows) % state.rows,
    };

    var hitSelf = state.snake.some(function (segment) {
      return samePosition(segment, nextHead);
    });

    if (hitSelf) {
      return Object.assign({}, state, {
        direction: nextDirection,
        requestedDirection: nextDirection,
        isGameOver: true,
      });
    }

    var ateFood = state.food && samePosition(nextHead, state.food);
    var nextSnake = [nextHead].concat(state.snake);

    if (!ateFood) {
      nextSnake.pop();
    }

    var nextFood = ateFood
      ? placeFood(nextSnake, state.rows, state.cols, randomFn || Math.random)
      : state.food;

    return Object.assign({}, state, {
      snake: nextSnake,
      direction: nextDirection,
      requestedDirection: nextDirection,
      food: nextFood,
      score: state.score + (ateFood ? 1 : 0),
      isGameOver: nextFood === null,
    });
  }

  function requestDirection(state, direction) {
    if (!DIRECTIONS[direction]) {
      return state;
    }

    return Object.assign({}, state, {
      requestedDirection: direction,
    });
  }

  function togglePause(state) {
    if (state.isGameOver) {
      return state;
    }
    return Object.assign({}, state, {
      isPaused: !state.isPaused,
    });
  }

  return {
    DIRECTIONS: DIRECTIONS,
    createInitialState: createInitialState,
    placeFood: placeFood,
    requestDirection: requestDirection,
    sanitizeDirection: sanitizeDirection,
    step: step,
    togglePause: togglePause,
  };
});
