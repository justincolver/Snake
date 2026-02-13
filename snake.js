(function () {
  "use strict";

  var SnakeLogic = window.SnakeLogic;
  var ROWS = 20;
  var COLS = 20;
  var TICK_MS = 140;
  var HIGH_SCORES_KEY = "snake_high_scores_v1";

  var boardEl = document.getElementById("board");
  var ctx = boardEl.getContext("2d");
  var scoreEl = document.getElementById("score");
  var bestScoreEl = document.getElementById("bestScore");
  var highScoresEl = document.getElementById("highScores");
  var statusEl = document.getElementById("status");
  var restartBtn = document.getElementById("restart");
  var pauseBtn = document.getElementById("pause");
  var TURN_LEFT = { up: "left", left: "down", down: "right", right: "up" };
  var TURN_RIGHT = { up: "right", right: "down", down: "left", left: "up" };

  var state = SnakeLogic.createInitialState({ rows: ROWS, cols: COLS, randomFn: Math.random });
  var highScores = loadHighScores();
  var lastSavedGameOverScore = -1;

  function getCellSize() {
    return boardEl.width / COLS;
  }

  function loadHighScores() {
    try {
      var raw = localStorage.getItem(HIGH_SCORES_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(function (n) { return Number.isFinite(n); })
        .sort(function (a, b) { return b - a; })
        .slice(0, 5);
    } catch (err) {
      return [];
    }
  }

  function saveHighScores() {
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(highScores));
  }

  function recordScoreIfNeeded() {
    if (!state.isGameOver || state.score <= 0 || state.score === lastSavedGameOverScore) {
      return;
    }
    lastSavedGameOverScore = state.score;
    highScores = highScores.concat(state.score).sort(function (a, b) { return b - a; }).slice(0, 5);
    saveHighScores();
  }

  function renderHighScores() {
    highScoresEl.innerHTML = "";
    if (!highScores.length) {
      var empty = document.createElement("li");
      empty.textContent = "No scores yet";
      highScoresEl.appendChild(empty);
    } else {
      highScores.forEach(function (score) {
        var li = document.createElement("li");
        li.textContent = String(score);
        highScoresEl.appendChild(li);
      });
    }
    bestScoreEl.textContent = String(highScores[0] || 0);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, boardEl.width, boardEl.height);
    g.addColorStop(0, "#bdeaff");
    g.addColorStop(1, "#9ad6f3");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, boardEl.width, boardEl.height);

    var centerX = boardEl.width * 0.4;
    var centerY = boardEl.height * 0.38;
    for (var i = 0; i < 18; i += 1) {
      var a = (Math.PI * 2 * i) / 18;
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + Math.cos(a) * 260, centerY + Math.sin(a) * 260);
      ctx.stroke();
    }
  }

  function drawSnakeSegment(seg, cell) {
    var px = seg.x * cell;
    var py = seg.y * cell;
    var outerPad = cell * 0.05;
    var innerPad = cell * 0.18;
    var radius = cell * 0.36;

    ctx.fillStyle = "#6b4a91";
    roundRect(px + outerPad, py + outerPad, cell - outerPad * 2, cell - outerPad * 2, radius);
    ctx.fill();

    ctx.fillStyle = "#72e81f";
    roundRect(px + innerPad, py + innerPad, cell - innerPad * 2, cell - innerPad * 2, radius * 0.8);
    ctx.fill();

    ctx.fillStyle = "#43cf09";
    roundRect(px + cell * 0.3, py + innerPad, cell * 0.4, cell - innerPad * 2, cell * 0.2);
    ctx.fill();
  }

  function drawHead(head, cell) {
    var cx = head.x * cell + cell / 2;
    var cy = head.y * cell + cell / 2;
    var eyeOffsetX = cell * 0.25;
    var eyeOffsetY = cell * 0.28;
    var eyeR = cell * 0.2;
    var pupilR = cell * 0.08;

    drawSnakeSegment(head, cell);

    ctx.fillStyle = "#f7f7ff";
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX, cy - eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX, cy - eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#472f67";
    ctx.beginPath();
    ctx.arc(cx - eyeOffsetX + pupilR, cy - eyeOffsetY + pupilR, pupilR, 0, Math.PI * 2);
    ctx.arc(cx + eyeOffsetX + pupilR, cy - eyeOffsetY + pupilR, pupilR, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFood(food, cell) {
    var cx = food.x * cell + cell / 2;
    var cy = food.y * cell + cell / 2;
    var r = cell * 0.35;

    var glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2);
    glow.addColorStop(0, "rgba(255,255,170,0.8)");
    glow.addColorStop(1, "rgba(255,255,170,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2, 0, Math.PI * 2);
    ctx.fill();

    var apple = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    apple.addColorStop(0, "#ffdb2d");
    apple.addColorStop(0.5, "#ff6c1c");
    apple.addColorStop(1, "#d61d00");
    ctx.fillStyle = apple;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#6b4a91";
    ctx.lineWidth = cell * 0.07;
    ctx.stroke();

    ctx.strokeStyle = "#6a3f1e";
    ctx.lineWidth = cell * 0.08;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.2, cy - r * 1.3);
    ctx.stroke();

    ctx.fillStyle = "#37b94f";
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.35, cy - r * 1.18, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function render() {
    var cell = getCellSize();
    drawBackground();

    if (state.food) {
      drawFood(state.food, cell);
    }

    for (var s = state.snake.length - 1; s > 0; s -= 1) {
      drawSnakeSegment(state.snake[s], cell);
    }
    drawHead(state.snake[0], cell);

    scoreEl.textContent = String(state.score);

    if (state.isGameOver) {
      statusEl.textContent = "Game Over";
    } else if (state.isPaused) {
      statusEl.textContent = "Paused";
    } else {
      statusEl.textContent = "Running";
    }

    pauseBtn.textContent = state.isPaused ? "Resume" : "Pause";
    recordScoreIfNeeded();
    renderHighScores();
  }

  function restart() {
    state = SnakeLogic.createInitialState({ rows: ROWS, cols: COLS, randomFn: Math.random });
    lastSavedGameOverScore = -1;
    render();
  }

  function tick() {
    state = SnakeLogic.step(state, Math.random);
    render();
  }

  function setDirection(direction) {
    state = SnakeLogic.requestDirection(state, direction);
  }

  function turn(side) {
    var basis = state.requestedDirection || state.direction;
    var next = side === "left" ? TURN_LEFT[basis] : TURN_RIGHT[basis];
    if (next) {
      setDirection(next);
    }
  }

  document.addEventListener("keydown", function (event) {
    var key = event.key.toLowerCase();

    if (key === "arrowleft" || key === "a") turn("left");
    if (key === "arrowright" || key === "d") turn("right");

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

  document.querySelectorAll("[data-turn]").forEach(function (button) {
    button.addEventListener("click", function () {
      turn(button.getAttribute("data-turn"));
    });
  });

  setInterval(tick, TICK_MS);
  renderHighScores();
  render();
})();
