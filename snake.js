(function () {
  "use strict";

  var SnakeLogic = window.SnakeLogic;
  var ROWS = 20;
  var COLS = 20;
  var TICK_MS = 140;

  var gridEl = document.getElementById("grid");
  var scoreEl = document.getElementById("score");
  var statusEl = document.getElementById("status");
  var restartBtn = document.getElementById("restart");
  var pauseBtn = document.getElementById("pause");

  var state = SnakeLogic.createInitialState({ rows: ROWS, cols: COLS, randomFn: Math.random });

  var cells = [];
  for (var i = 0; i < ROWS * COLS; i += 1) {
    var cell = document.createElement("div");
    cell.className = "cell";
    gridEl.appendChild(cell);
    cells.push(cell);
  }

  function cellIndex(x, y) {
    return y * COLS + x;
  }

  function render() {
    for (var c = 0; c < cells.length; c += 1) {
      cells[c].className = "cell";
    }

    if (state.food) {
      cells[cellIndex(state.food.x, state.food.y)].classList.add("food");
    }

    for (var s = 0; s < state.snake.length; s += 1) {
      var segment = state.snake[s];
      cells[cellIndex(segment.x, segment.y)].classList.add("snake");
    }

    scoreEl.textContent = String(state.score);

    if (state.isGameOver) {
      statusEl.textContent = "Game Over";
    } else if (state.isPaused) {
      statusEl.textContent = "Paused";
    } else {
      statusEl.textContent = "Running";
    }

    pauseBtn.textContent = state.isPaused ? "Resume" : "Pause";
  }

  function restart() {
    state = SnakeLogic.createInitialState({ rows: ROWS, cols: COLS, randomFn: Math.random });
    render();
  }

  function tick() {
    state = SnakeLogic.step(state, Math.random);
    render();
  }

  function setDirection(direction) {
    state = SnakeLogic.requestDirection(state, direction);
  }

  document.addEventListener("keydown", function (event) {
    var key = event.key.toLowerCase();

    if (key === "arrowup" || key === "w") setDirection("up");
    if (key === "arrowdown" || key === "s") setDirection("down");
    if (key === "arrowleft" || key === "a") setDirection("left");
    if (key === "arrowright" || key === "d") setDirection("right");

    if (key === " ") {
      event.preventDefault();
      state = SnakeLogic.togglePause(state);
      render();
    }

    if (key === "enter") {
      restart();
    }
  });

  restartBtn.addEventListener("click", restart);
  pauseBtn.addEventListener("click", function () {
    state = SnakeLogic.togglePause(state);
    render();
  });

  document.querySelectorAll("[data-direction]").forEach(function (button) {
    button.addEventListener("click", function () {
      setDirection(button.getAttribute("data-direction"));
    });
  });

  setInterval(tick, TICK_MS);
  render();
})();
