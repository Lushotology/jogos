(() => {
"use strict";

/* =========================================================
   UTILIDADES
   ========================================================= */
const $ = id => document.getElementById(id);
const load = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); }
  catch (e) { return fallback; }
};
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* =========================================================
   MOTOR DO SUDOKU
   ========================================================= */
// Níveis: quantas pistas ficam e qual técnica basta para resolver.
//  naked   = só "números óbvios" (célula com um único candidato)
//  singles = óbvios + "único lugar possível" na linha/coluna/bloco
//  unique  = qualquer puzzle com solução única (pode pedir técnicas avançadas)
const LEVELS = {
  facil:   { name: "Fácil",   clues: 40, rule: "naked",   desc: "Só números óbvios" },
  medio:   { name: "Médio",   clues: 33, rule: "singles", desc: "Sem precisar de chute" },
  dificil: { name: "Difícil", clues: 28, rule: "unique",  desc: "Exige mais raciocínio" },
  mestre:  { name: "Mestre",  clues: 24, rule: "unique",  desc: "Poucas pistas, sem perdão" }
};

const ROWOF = [], COLOF = [], BOXOF = [], PEERS = [], UNITS = [];
for (let i = 0; i < 81; i++) {
  ROWOF[i] = (i / 9) | 0;
  COLOF[i] = i % 9;
  BOXOF[i] = ((ROWOF[i] / 3) | 0) * 3 + ((COLOF[i] / 3) | 0);
}
for (let i = 0; i < 81; i++) {
  const set = new Set();
  for (let j = 0; j < 81; j++) {
    if (j !== i && (ROWOF[j] === ROWOF[i] || COLOF[j] === COLOF[i] || BOXOF[j] === BOXOF[i])) set.add(j);
  }
  PEERS[i] = [...set];
}
for (let u = 0; u < 9; u++) {
  UNITS.push([...Array(81).keys()].filter(i => ROWOF[i] === u));
  UNITS.push([...Array(81).keys()].filter(i => COLOF[i] === u));
  UNITS.push([...Array(81).keys()].filter(i => BOXOF[i] === u));
}
const POP = new Uint8Array(512);
for (let m = 1; m < 512; m++) POP[m] = POP[m >> 1] + (m & 1);

// Conta soluções (até "limit"); com randomize, serve para sortear uma grade completa
function countSolutions(puzzle, limit, randomize) {
  const g = puzzle.slice();
  const R = new Array(9).fill(0), C = new Array(9).fill(0), B = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    if (g[i]) { const bit = 1 << (g[i] - 1); R[ROWOF[i]] |= bit; C[COLOF[i]] |= bit; B[BOXOF[i]] |= bit; }
  }
  let count = 0, first = null;

  function rec() {
    let best = -1, bm = 0, bc = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ~(R[ROWOF[i]] | C[COLOF[i]] | B[BOXOF[i]]) & 511;
      const c = POP[m];
      if (c < bc) { bc = c; best = i; bm = m; if (c < 2) break; }
    }
    if (best < 0) { count++; if (!first) first = g.slice(); return count >= limit; }
    if (bc === 0) return false;
    const digits = [];
    for (let d = 0; d < 9; d++) if (bm & (1 << d)) digits.push(d);
    if (randomize) shuffle(digits);
    const r = ROWOF[best], c = COLOF[best], b = BOXOF[best];
    for (const d of digits) {
      const bit = 1 << d;
      g[best] = d + 1; R[r] |= bit; C[c] |= bit; B[b] |= bit;
      const stop = rec();
      g[best] = 0; R[r] &= ~bit; C[c] &= ~bit; B[b] &= ~bit;
      if (stop) return true;
    }
    return false;
  }
  rec();
  return { count, first };
}

// Resolve só com técnicas simples. Se conseguir, o puzzle não precisa de chute.
function solvableBySingles(puzzle, useHidden) {
  const g = puzzle.slice();
  const R = new Array(9).fill(0), C = new Array(9).fill(0), B = new Array(9).fill(0);
  const put = (i, d) => {
    g[i] = d;
    const bit = 1 << (d - 1);
    R[ROWOF[i]] |= bit; C[COLOF[i]] |= bit; B[BOXOF[i]] |= bit;
  };
  const cand = i => ~(R[ROWOF[i]] | C[COLOF[i]] | B[BOXOF[i]]) & 511;
  for (let i = 0; i < 81; i++) if (g[i]) put(i, g[i]);

  for (;;) {
    let progress = false, empty = 0;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      empty++;
      const m = cand(i);
      if (m === 0) return false;
      if (POP[m] === 1) { put(i, Math.log2(m) + 1); progress = true; }
    }
    if (!progress && useHidden && empty) {
      outer:
      for (const unit of UNITS) {
        for (let d = 1; d <= 9; d++) {
          let spot = -1, n = 0;
          for (const i of unit) {
            if (!g[i] && (cand(i) & (1 << (d - 1)))) { spot = i; n++; if (n > 1) break; }
          }
          if (n === 1) { put(spot, d); progress = true; break outer; }
        }
      }
    }
    if (!empty) return true;
    if (!progress) return false;
  }
}

function generate(levelKey) {
  const L = LEVELS[levelKey];
  const solution = countSolutions(Array(81).fill(0), 1, true).first;
  const puzzle = solution.slice();
  let clues = 81;
  for (const i of shuffle([...Array(81).keys()])) {
    if (clues <= L.clues) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    let ok;
    if (L.rule === "naked") ok = solvableBySingles(puzzle, false);
    else if (L.rule === "singles") ok = solvableBySingles(puzzle, true);
    else ok = countSolutions(puzzle, 2).count === 1;
    if (ok) clues--; else puzzle[i] = keep;
  }
  return { puzzle, solution, clues };
}

window.SudokuEngine = { generate, countSolutions, solvableBySingles, LEVELS };

/* =========================================================
   CONFIGURAÇÕES E ESTADO
   ========================================================= */
const S = Object.assign(
  { check: true, same: true, clock: true, theme: "auto", wake: false, fullWanted: false },
  load("sudoku:settings", {})
);
const saveSettings = () => store("sudoku:settings", S);
let best = load("sudoku:best", {});          // melhor tempo por nível
let g = null;                                // partida atual
let sel = null;                              // célula selecionada
let notesMode = false;
let paused = false;
let moves = [];

/* =========================================================
   TABULEIRO NA TELA
   ========================================================= */
const boardEl = $("board");
const cells = [];

function buildBoard() {
  boardEl.innerHTML = "";
  for (let i = 0; i < 81; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cell";
    b.setAttribute("role", "gridcell");
    if (COLOF[i] % 3 === 2 && COLOF[i] !== 8) b.classList.add("c3");
    if (ROWOF[i] % 3 === 2 && ROWOF[i] !== 8) b.classList.add("r3");
    b.innerHTML = '<span class="v"></span><span class="notes">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<i>${d}</i>`).join("") + "</span>";
    b.addEventListener("click", () => select(i));
    boardEl.appendChild(b);
    cells.push(b);
  }
}

function buildPad() {
  const pad = $("pad");
  pad.innerHTML = "";
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.d = d;
    b.innerHTML = `<b>${d}</b><small></small>`;
    b.addEventListener("click", () => enterDigit(d));
    pad.appendChild(b);
  }
}

const isGiven = i => g.puzzle[i] !== 0;

function hasDuplicate(i) {
  const v = g.values[i];
  if (!v) return false;
  return PEERS[i].some(p => g.values[p] === v);
}

function paint() {
  if (!g) return;
  const sv = sel !== null ? g.values[sel] : 0;
  const selPeers = sel !== null ? new Set(PEERS[sel]) : null;

  for (let i = 0; i < 81; i++) {
    const el = cells[i];
    const v = g.values[i];
    const given = isGiven(i);
    el.classList.toggle("given", given);
    el.classList.toggle("user", !given && v !== 0);
    el.classList.toggle("sel", i === sel);
    el.classList.toggle("peer", !!selPeers && selPeers.has(i));
    el.classList.toggle("same", S.same && sv !== 0 && v === sv && i !== sel);
    const wrong = !given && v !== 0 && ((S.check && v !== g.solution[i]) || hasDuplicate(i));
    el.classList.toggle("err", wrong);

    el.querySelector(".v").textContent = v || "";
    const notes = el.querySelector(".notes");
    const show = v === 0 && g.notes[i] !== 0;
    notes.classList.toggle("on", show);
    if (show) {
      for (let d = 0; d < 9; d++) {
        notes.children[d].classList.toggle("on", !!(g.notes[i] & (1 << d)));
      }
    }
    el.setAttribute("aria-label",
      `Linha ${ROWOF[i] + 1}, coluna ${COLOF[i] + 1}, ` + (v ? `número ${v}` : "vazio"));
  }

  // teclado numérico: quantas faltam de cada número
  const placed = new Array(10).fill(0);
  for (let i = 0; i < 81; i++) if (g.values[i] && g.values[i] === g.solution[i]) placed[g.values[i]]++;
  document.querySelectorAll("#pad button").forEach(b => {
    const d = +b.dataset.d;
    const left = 9 - placed[d];
    b.disabled = left <= 0;
    b.querySelector("small").textContent = left > 0 ? left : "";
  });

  $("levelName").textContent = LEVELS[g.level].name;
  $("mistakes").textContent = `Erros: ${g.mistakes}`;
  $("notesBtn").classList.toggle("on", notesMode);
  $("notesBtn").setAttribute("aria-pressed", notesMode);
  $("undoBtn").disabled = moves.length === 0;
  paintTimer();
}

function fmt(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const mm = String(m).padStart(2, "0"), ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function paintTimer() {
  $("timer").textContent = g ? fmt(g.seconds) : "00:00";
  $("timerBtn").hidden = !S.clock;
  $("timerIcon").setAttribute("href", paused ? "#i-play" : "#i-pause");
  $("timerBtn").setAttribute("aria-label", paused ? "Continuar" : "Pausar");
  $("pausedCover").hidden = !paused;
}

/* =========================================================
   JOGADAS
   ========================================================= */
function persist() {
  if (!g) return;
  store("sudoku:game", g);
}

function pushHistory() {
  moves.push({ v: g.values.slice(), n: g.notes.slice() });
  if (moves.length > 150) moves.shift();
}

function select(i) {
  sel = i;
  paint();
}

function removeNoteFromPeers(i, d) {
  const bit = ~(1 << (d - 1));
  for (const p of PEERS[i]) g.notes[p] &= bit;
}

function enterDigit(d) {
  if (!g || g.done || paused || sel === null || isGiven(sel)) return;
  if (notesMode) {
    if (g.values[sel] !== 0) return;
    pushHistory();
    g.notes[sel] ^= (1 << (d - 1));
  } else if (g.values[sel] === d) {
    eraseCell();                      // tocar de novo no mesmo número apaga
    return;
  } else {
    pushHistory();
    g.values[sel] = d;
    g.notes[sel] = 0;
    removeNoteFromPeers(sel, d);
    if (d !== g.solution[sel]) {
      g.mistakes++;
      shake(sel);
    }
  }
  persist();
  paint();
  checkWin();
}

function eraseCell() {
  if (!g || g.done || paused || sel === null || isGiven(sel)) return;
  if (g.values[sel] === 0 && g.notes[sel] === 0) return;
  pushHistory();
  g.values[sel] = 0;
  g.notes[sel] = 0;
  persist();
  paint();
}

function undo() {
  if (!g || g.done || paused || !moves.length) return;
  const h = moves.pop();
  g.values = h.v;
  g.notes = h.n;
  persist();
  paint();
}

function hint() {
  if (!g || g.done || paused) return;
  let target = null;
  if (sel !== null && !isGiven(sel) && g.values[sel] !== g.solution[sel]) target = sel;
  else {
    for (let i = 0; i < 81; i++) if (g.values[i] !== g.solution[i]) { target = i; break; }
  }
  if (target === null) return;
  pushHistory();
  sel = target;
  g.values[target] = g.solution[target];
  g.notes[target] = 0;
  removeNoteFromPeers(target, g.solution[target]);
  g.hints++;
  persist();
  paint();
  checkWin();
}

function shake(i) {
  const el = cells[i];
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function toggleNotes() {
  notesMode = !notesMode;
  paint();
}

function checkWin() {
  if (!g || g.done) return;
  for (let i = 0; i < 81; i++) if (g.values[i] !== g.solution[i]) return;
  g.done = true;
  persist();
  const prev = best[g.level];
  const record = prev === undefined || g.seconds < prev;
  if (record) { best[g.level] = g.seconds; store("sudoku:best", best); }
  $("winLevel").textContent = `Nível ${LEVELS[g.level].name}`;
  $("winTime").textContent = fmt(g.seconds);
  $("winMistakes").textContent = g.mistakes;
  $("winHints").textContent = g.hints;
  $("winRecord").hidden = !record;
  sel = null;
  paint();
  setTimeout(() => openModal("winModal"), 450);
}

/* =========================================================
   NOVO JOGO
   ========================================================= */
function newGame(levelKey) {
  $("busy").hidden = false;
  // deixa a tela desenhar o aviso antes de calcular
  setTimeout(() => {
    const { puzzle, solution } = generate(levelKey);
    g = {
      level: levelKey,
      puzzle, solution,
      values: puzzle.slice(),
      notes: new Array(81).fill(0),
      seconds: 0, mistakes: 0, hints: 0, done: false
    };
    sel = null; moves = []; notesMode = false; paused = false;
    persist();
    paint();
    $("busy").hidden = true;
  }, 40);
}

function restartGame() {
  g.values = g.puzzle.slice();
  g.notes = new Array(81).fill(0);
  g.seconds = 0; g.mistakes = 0; g.hints = 0; g.done = false;
  sel = null; moves = []; paused = false;
  persist();
  paint();
}

/* =========================================================
   CRONÔMETRO
   ========================================================= */
setInterval(() => {
  if (!g || g.done || paused || document.hidden || modalStack.length) return;
  g.seconds++;
  paintTimer();
  if (g.seconds % 5 === 0) persist();
}, 1000);

function setPaused(p) {
  if (!g || g.done) return;
  paused = p;
  paintTimer();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) persist();
});

/* =========================================================
   JANELAS (menu, nível, recordes...)
   ========================================================= */
const modalStack = [];

function openModal(id) {
  const ov = $(id);
  if (ov.classList.contains("open")) return;
  ov.classList.add("open");
  modalStack.push(id);
  history_push();
  refreshStack();
}

function closeModal() {
  const id = modalStack.pop();
  if (id) $(id).classList.remove("open", "under");
  refreshStack();
}

function refreshStack() {
  modalStack.forEach((id, idx) => $(id).classList.toggle("under", idx < modalStack.length - 1));
}

// o botão "voltar" do celular fecha a janela aberta
function history_push() { try { window.history.pushState({ m: 1 }, ""); } catch (e) {} }
window.addEventListener("popstate", () => { if (modalStack.length) closeModal(); });

function closeAllModals() {
  while (modalStack.length) closeModal();
}

function askConfirm(text, label, action) {
  $("confirmText").textContent = text;
  $("confirmYes").textContent = label;
  $("confirmYes").onclick = () => { closeModal(); action(); };
  openModal("confirmModal");
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

function buildLevels() {
  const box = $("levels");
  box.innerHTML = "";
  Object.entries(LEVELS).forEach(([key, L], idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "level-btn";
    b.innerHTML = `<span class="lv-dots">${"●".repeat(idx + 1)}<i>${"●".repeat(3 - idx)}</i></span>
      <span class="lv-text"><b>${L.name}</b><small>${L.desc}</small></span>`;
    b.addEventListener("click", () => { closeAllModals(); newGame(key); });
    box.appendChild(b);
  });
}

function showRecords() {
  const box = $("recordsList");
  box.innerHTML = Object.entries(LEVELS).map(([key, L]) =>
    `<div class="rec"><span>${L.name}</span><b>${best[key] !== undefined ? fmt(best[key]) : "—"}</b></div>`
  ).join("");
  openModal("recordsModal");
}

/* =========================================================
   AJUSTES: tela sempre ligada, tela cheia, tema, etc.
   ========================================================= */
// --- Tela sempre ligada
let wakeLock = null;
async function requestWake() {
  if (!S.wake || !("wakeLock" in navigator) || document.hidden) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => { wakeLock = null; });
  } catch (e) {}
}
async function releaseWake() {
  try { await wakeLock?.release(); } catch (e) {}
  wakeLock = null;
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && S.wake) requestWake();
});

// --- Tela cheia (o navegador só permite depois de um toque)
const root = document.documentElement;
const fsSupported = !!(root.requestFullscreen || root.webkitRequestFullscreen);
const installed = window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

async function enterFs() {
  try {
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: "hide" });
    else root.webkitRequestFullscreen();
  } catch (e) {}
}
async function exitFs() {
  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else document.webkitExitFullscreen?.();
  } catch (e) {}
}

function onFsChange() {
  S.fullWanted = isFs();
  saveSettings();
  syncToggles();
}

function syncToggles() {
  const set = (id, on) => {
    const b = $(id);
    b.classList.toggle("on", !!on);
    b.setAttribute("aria-checked", !!on);
  };
  set("wakeBtn", S.wake);
  set("fsBtn", isFs());
  set("checkBtn", S.check);
  set("sameBtn", S.same);
  set("clockBtn", S.clock);
  const hideFs = installed || !fsSupported;
  $("fsBtn").hidden = hideFs;
  $("fsNote").hidden = !(!fsSupported && !installed);
  document.querySelectorAll("#themeSeg button").forEach(b => {
    const on = b.dataset.theme === S.theme;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
}

function applyTheme() {
  if (S.theme === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", S.theme);
  const dark = S.theme === "dark" || (S.theme === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#15171d" : "#f3eee3");
}

function bindSettings() {
  $("wakeBtn").addEventListener("click", () => {
    if (!("wakeLock" in navigator)) { toast("Este aparelho não suporta essa função"); return; }
    S.wake = !S.wake;
    saveSettings();
    S.wake ? requestWake() : releaseWake();
    syncToggles();
  });
  $("fsBtn").addEventListener("click", () => (isFs() ? exitFs() : enterFs()));
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  $("checkBtn").addEventListener("click", () => { S.check = !S.check; saveSettings(); syncToggles(); paint(); });
  $("sameBtn").addEventListener("click", () => { S.same = !S.same; saveSettings(); syncToggles(); paint(); });
  $("clockBtn").addEventListener("click", () => { S.clock = !S.clock; saveSettings(); syncToggles(); paintTimer(); });
  document.querySelectorAll("#themeSeg button").forEach(b =>
    b.addEventListener("click", () => { S.theme = b.dataset.theme; saveSettings(); applyTheme(); syncToggles(); }));

  // se a pessoa estava em tela cheia da última vez, volta no primeiro toque
  if (S.fullWanted && fsSupported && !installed) {
    const again = () => {
      document.removeEventListener("pointerup", again, true);
      document.removeEventListener("pointerdown", again, true);
      if (!isFs()) enterFs();
    };
    document.addEventListener("pointerup", again, true);
    document.addEventListener("pointerdown", again, true);
  }
  if (S.wake) requestWake();
  syncToggles();
}

/* =========================================================
   BOTÕES E TECLADO
   ========================================================= */
function bindUI() {
  $("menuBtn").addEventListener("click", () => openModal("menuModal"));
  document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => {
    // fecha pelo histórico, para o botão "voltar" não ficar fora de sincronia
    try { window.history.back(); } catch (e) { closeModal(); }
  }));
  document.querySelectorAll(".overlay").forEach(ov => ov.addEventListener("click", e => {
    if (e.target === ov && ov.id !== "winModal") { try { window.history.back(); } catch (x) { closeModal(); } }
  }));

  $("newBtn").addEventListener("click", () => openModal("levelModal"));
  $("restartBtn").addEventListener("click", () => askConfirm("Reiniciar este jogo?", "Reiniciar", () => { closeAllModals(); restartGame(); }));
  $("recordsBtn").addEventListener("click", showRecords);

  $("undoBtn").addEventListener("click", undo);
  $("eraseBtn").addEventListener("click", eraseCell);
  $("notesBtn").addEventListener("click", toggleNotes);
  $("hintBtn").addEventListener("click", hint);
  $("timerBtn").addEventListener("click", () => setPaused(!paused));
  $("pausedCover").addEventListener("click", () => setPaused(false));

  $("winAgain").addEventListener("click", () => { closeAllModals(); newGame(g.level); });
  $("winLevels").addEventListener("click", () => { closeAllModals(); openModal("levelModal"); });

  document.addEventListener("keydown", e => {
    if (modalStack.length || !g) return;
    if (e.key >= "1" && e.key <= "9") { enterDigit(+e.key); return; }
    if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { eraseCell(); return; }
    if (e.key.toLowerCase() === "n") { toggleNotes(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    const move = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (move !== undefined) {
      e.preventDefault();
      const from = sel === null ? 40 : sel;
      let to = from + move;
      if ((e.key === "ArrowLeft" && COLOF[from] === 0) || (e.key === "ArrowRight" && COLOF[from] === 8)) to = from;
      if (to >= 0 && to < 81) select(to);
    }
  });
}

/* =========================================================
   INÍCIO
   ========================================================= */
function init() {
  applyTheme();
  buildBoard();
  buildPad();
  buildLevels();
  bindUI();
  bindSettings();

  const saved = load("sudoku:game", null);
  const valid = saved && Array.isArray(saved.puzzle) && saved.puzzle.length === 81 && LEVELS[saved.level] && !saved.done;
  if (valid) {
    g = saved;
    moves = [];
    paint();
  } else {
    newGame(saved && LEVELS[saved.level] ? saved.level : "medio");
  }
}

init();
})();
