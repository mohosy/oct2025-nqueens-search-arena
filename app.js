const boardCanvas = document.getElementById("boardCanvas");
const chartCanvas = document.getElementById("chartCanvas");
const bctx = boardCanvas.getContext("2d");
const cctx = chartCanvas.getContext("2d");

const ui = {
  size: document.getElementById("size"),
  speed: document.getElementById("speed"),
  strategy: document.getElementById("strategy"),
  sizeVal: document.getElementById("sizeVal"),
  speedVal: document.getElementById("speedVal"),
  toggleBtn: document.getElementById("toggleBtn"),
  stepBtn: document.getElementById("stepBtn"),
  restartBtn: document.getElementById("restartBtn"),
  stats: document.getElementById("stats")
};

const state = {
  running: true,
  n: 10,
  stack: [],
  cols: new Set(),
  diag1: new Set(),
  diag2: new Set(),
  rowChoiceIndex: [],
  visited: 0,
  backtracks: 0,
  solved: false,
  history: []
};

function syncLabels() {
  ui.sizeVal.textContent = ui.size.value;
  ui.speedVal.textContent = ui.speed.value;
}

function columnOrder(n) {
  const mode = ui.strategy.value;
  const arr = Array.from({ length: n }, (_, i) => i);

  if (mode === "left") return arr;
  if (mode === "random") {
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  const center = (n - 1) / 2;
  return arr.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
}

function resetSearch() {
  state.n = Number(ui.size.value);
  state.stack = [];
  state.cols.clear();
  state.diag1.clear();
  state.diag2.clear();
  state.rowChoiceIndex = Array.from({ length: state.n }, () => 0);
  state.visited = 0;
  state.backtracks = 0;
  state.solved = false;
  state.history = [];
}

function isSafe(r, c) {
  return !state.cols.has(c) && !state.diag1.has(r - c) && !state.diag2.has(r + c);
}

function placeQueen(r, c) {
  state.stack.push({ r, c });
  state.cols.add(c);
  state.diag1.add(r - c);
  state.diag2.add(r + c);
}

function removeQueen() {
  const q = state.stack.pop();
  if (!q) return;
  state.cols.delete(q.c);
  state.diag1.delete(q.r - q.c);
  state.diag2.delete(q.r + q.c);
}

function solverStep() {
  if (state.solved) return;

  const n = state.n;
  const row = state.stack.length;

  if (row === n) {
    state.solved = true;
    return;
  }

  const order = columnOrder(n);
  let idx = state.rowChoiceIndex[row] || 0;
  let moved = false;

  while (idx < n) {
    const c = order[idx];
    state.visited += 1;

    if (isSafe(row, c)) {
      placeQueen(row, c);
      state.rowChoiceIndex[row] = idx + 1;
      if (row + 1 < n) state.rowChoiceIndex[row + 1] = 0;
      moved = true;
      break;
    }

    idx += 1;
  }

  if (!moved) {
    state.rowChoiceIndex[row] = 0;
    if (state.stack.length === 0) {
      state.solved = true;
      return;
    }

    const prev = state.stack[state.stack.length - 1];
    removeQueen();
    state.backtracks += 1;
    state.rowChoiceIndex[prev.r] = (state.rowChoiceIndex[prev.r] || 0);
  }

  state.history.push(state.stack.length);
  if (state.history.length > 320) state.history.shift();
}

function queenAt(r, c) {
  return state.stack.some((q) => q.r === r && q.c === c);
}

function conflictHeat(r, c) {
  let k = 0;
  if (state.cols.has(c)) k += 1;
  if (state.diag1.has(r - c)) k += 1;
  if (state.diag2.has(r + c)) k += 1;
  return k;
}

function drawBoard() {
  bctx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
  const n = state.n;
  const cell = boardCanvas.width / n;

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const dark = (r + c) % 2 === 0;
      bctx.fillStyle = dark ? "rgba(47, 73, 54, 0.95)" : "rgba(31, 51, 38, 0.95)";
      bctx.fillRect(c * cell, r * cell, cell, cell);

      const heat = conflictHeat(r, c);
      if (!queenAt(r, c) && heat > 0 && r >= state.stack.length) {
        bctx.fillStyle = `rgba(255, 130, 110, ${0.08 + heat * 0.06})`;
        bctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }

  for (const q of state.stack) {
    const x = q.c * cell + cell * 0.5;
    const y = q.r * cell + cell * 0.5;

    bctx.fillStyle = "rgba(227, 255, 170, 0.98)";
    bctx.beginPath();
    bctx.arc(x, y, cell * 0.28, 0, Math.PI * 2);
    bctx.fill();

    bctx.strokeStyle = "rgba(80, 112, 60, 0.95)";
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(x - cell * 0.18, y + cell * 0.12);
    bctx.lineTo(x + cell * 0.18, y - cell * 0.12);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(x - cell * 0.18, y - cell * 0.12);
    bctx.lineTo(x + cell * 0.18, y + cell * 0.12);
    bctx.stroke();
  }

  bctx.strokeStyle = "rgba(198, 244, 161, 0.45)";
  bctx.lineWidth = 2;
  bctx.strokeRect(1, 1, boardCanvas.width - 2, boardCanvas.height - 2);
}

function drawChart() {
  cctx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
  cctx.fillStyle = "rgba(16, 24, 18, 0.95)";
  cctx.fillRect(0, 0, chartCanvas.width, chartCanvas.height);

  const left = 44;
  const right = chartCanvas.width - 16;
  const top = 16;
  const bottom = chartCanvas.height - 24;

  cctx.strokeStyle = "rgba(174, 220, 155, 0.16)";
  for (let y = top; y <= bottom; y += 30) {
    cctx.beginPath();
    cctx.moveTo(left, y);
    cctx.lineTo(right, y);
    cctx.stroke();
  }

  const hist = state.history;
  if (hist.length > 1) {
    cctx.strokeStyle = "rgba(218, 255, 152, 0.95)";
    cctx.lineWidth = 2;
    cctx.beginPath();
    for (let i = 0; i < hist.length; i += 1) {
      const x = left + (i / (hist.length - 1)) * (right - left);
      const y = bottom - (hist[i] / state.n) * (bottom - top);
      if (i === 0) cctx.moveTo(x, y);
      else cctx.lineTo(x, y);
    }
    cctx.stroke();
  }

  cctx.fillStyle = "#d7f2c0";
  cctx.font = "12px monospace";
  cctx.fillText("Search Depth History", left + 6, top + 2);
}

function updateStats() {
  const solvedText = state.stack.length === state.n ? "Solved" : (state.solved ? "Exhausted" : "Searching");
  ui.stats.innerHTML = [
    `Status: <strong>${solvedText}</strong>`,
    `Placed Queens: <strong>${state.stack.length}/${state.n}</strong>`,
    `Visited Nodes: <strong>${state.visited}</strong>`,
    `Backtracks: <strong>${state.backtracks}</strong>`
  ].join("<br />");
}

function tick() {
  if (state.running) {
    const steps = Number(ui.speed.value);
    for (let i = 0; i < steps; i += 1) solverStep();
  }

  drawBoard();
  drawChart();
  updateStats();

  requestAnimationFrame(tick);
}

ui.size.addEventListener("input", () => {
  syncLabels();
  resetSearch();
});

ui.speed.addEventListener("input", syncLabels);
ui.strategy.addEventListener("change", resetSearch);

ui.toggleBtn.addEventListener("click", () => {
  state.running = !state.running;
  ui.toggleBtn.textContent = state.running ? "Pause" : "Resume";
});

ui.stepBtn.addEventListener("click", () => {
  solverStep();
});

ui.restartBtn.addEventListener("click", () => {
  resetSearch();
});

syncLabels();
resetSearch();
requestAnimationFrame(tick);
