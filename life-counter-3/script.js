/* =========================================================
   Life Counter 3.0
   ========================================================= */

// ---------- ARMAZENAMENTO ----------
function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    toast("Não foi possível salvar (memória cheia?)");
  }
}

// ---------- ESTADO ----------
const MAX = 6;

function emptyCommander() {
  // commander[alvo][origem] = [comandante 1, comandante 2 (partner)]
  return Array.from({ length: MAX }, () =>
    Array.from({ length: MAX }, () => [0, 0]));
}

// Aceita o formato antigo (um número por origem) e converte para [n, 0]
function normalizeCommander(old) {
  const out = emptyCommander();
  if (!old) return out;
  for (let t = 0; t < MAX; t++) {
    const row = old[t];
    if (!row) continue;
    for (let s = 0; s < MAX; s++) {
      const v = row[s];
      out[t][s] = Array.isArray(v)
        ? [Math.max(0, +v[0] || 0), Math.max(0, +v[1] || 0)]
        : [Math.max(0, +v || 0), 0];
    }
  }
  return out;
}

function normalizePartner(old) {
  return Array.from({ length: MAX }, (_, i) => !!(old && old[i]));
}

let game = load("game", null) || {
  players: 4,
  startingLife: 40,
  lives: [40, 40, 40, 40],
  commander: emptyCommander(),
  partner: normalizePartner(null),
  monarch: null,
  poison: Array(MAX).fill(0),
  history: [],
  undoStack: []
};

// Ajustes para dados salvos por versões antigas
game.commander = normalizeCommander(game.commander);
game.partner = normalizePartner(game.partner);
if (game.layout4 !== "cross") game.layout4 = "grid";
if (!Number.isInteger(game.monarch) || game.monarch < 0 || game.monarch >= game.players) game.monarch = null;
if (!Array.isArray(game.poison)) game.poison = Array(MAX).fill(0);
for (let i = 0; i < MAX; i++) {
  if (!(game.poison[i] >= 0)) game.poison[i] = 0;
}
if (!Array.isArray(game.history)) game.history = [];
game.history = game.history.filter(h => typeof h === "object" && h !== null);
if (!Array.isArray(game.undoStack)) game.undoStack = [];
while (game.lives.length < game.players) game.lives.push(game.startingLife);

let arts = load("arts", []);
if (!Array.isArray(arts)) arts = [];
while (arts.length < MAX) arts.push(null);
// Cor personalizada de cada jogador (null = cor padrão do estilo)
const PLAYER_COLORS = [
  { n: "Vermelho",     c: "#c93b3b" },
  { n: "Laranja",      c: "#d9772b" },
  { n: "Mostarda",     c: "#c49a1a" },
  { n: "Verde",        c: "#3a9a5b" },
  { n: "Verde-água",   c: "#1f9a96" },
  { n: "Azul",         c: "#3b82d6" },
  { n: "Azul-marinho", c: "#2f4fa8" },
  { n: "Roxo",         c: "#8450c4" },
  { n: "Rosa",         c: "#d1508f" },
  { n: "Vinho",        c: "#8e2a44" },
  { n: "Marrom",       c: "#8a5a34" },
  { n: "Cinza",        c: "#6b7683" }
];
let colors = load("colors", []);
if (!Array.isArray(colors)) colors = [];
colors = Array.from({ length: MAX }, (_, i) =>
  PLAYER_COLORS.some(x => x.c === colors[i]) ? colors[i] : null);

let skin = load("skin", "rustic");
let wakeLockEnabled = load("wakeLockEnabled", false);

function save() {
  store("game", game);
}

// ---------- AVISO RÁPIDO ----------
let toastTimer = null;
function toast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

// ---------- TEMA ----------
const SKINS = [
  { id: "rustic", name: "Rústico",   color: "#1c130c", fonts: null },
  { id: "future", name: "Futurista", color: "#04060c", fonts: null },
  { id: "pixel",  name: "8-bit",     color: "#0b0b1e", fonts: "family=Press+Start+2P&family=VT323" },
  { id: "deco",   name: "Art Déco",  color: "#0c0c10", fonts: "family=Limelight&family=Josefin+Sans:wght@400;700" },
  { id: "steam",  name: "Steampunk", color: "#17100a", fonts: "family=Rye&family=Special+Elite" },
  { id: "synth",  name: "Synthwave", color: "#0d0221", fonts: "family=Audiowide&family=Exo+2:wght@600;700" },
  { id: "clean",  name: "Simples",   color: "#101114", fonts: null },
  { id: "ukiyo",  name: "Ukiyo-e",   color: "#0f1624", fonts: "family=Shippori+Mincho:wght@600;800&family=Zen+Kaku+Gothic+New:wght@500;700" },
  { id: "blueprint", name: "Blueprint", color: "#0a2a4f", fonts: "family=IBM+Plex+Mono:wght@500;600" },
  { id: "cosmos", name: "Cosmos",       color: "#07031a", fonts: "family=Michroma&family=Outfit:wght@500;700" }
];

// As fontes dos estilos novos só são baixadas quando necessárias
const fontsLoaded = new Set();
function loadSkinFonts(s) {
  if (!s.fonts || fontsLoaded.has(s.id)) return;
  fontsLoaded.add(s.id);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${s.fonts}&display=swap`;
  document.head.appendChild(link);
}

function applySkin(name) {
  const s = SKINS.find(x => x.id === name) || SKINS[0];
  skin = s.id;
  document.documentElement.dataset.skin = skin;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", s.color);
  loadSkinFonts(s);
  document.querySelectorAll("#skinGrid .skin-card").forEach(b => {
    const on = b.dataset.s === skin;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
  const btn = document.getElementById("skinBtn");
  if (btn) btn.textContent = `Estilo: ${s.name}`;
  store("skin", skin);
}

// Cada cartão de pré-visualização usa as variáveis do próprio estilo
// Os estilos ficam em páginas (SKINS_PER_PAGE por vez) para a lista não precisar rolar
const SKINS_PER_PAGE = 6;
let skinPage = 0;

function skinPages() {
  return Math.ceil(SKINS.length / SKINS_PER_PAGE);
}

function showSkinPage(p) {
  skinPage = Math.min(Math.max(0, p), skinPages() - 1);
  document.querySelectorAll("#skinGrid .skin-card").forEach((card, i) => {
    card.hidden = Math.floor(i / SKINS_PER_PAGE) !== skinPage;
  });
  document.querySelectorAll("#skinPager [data-page]").forEach(d => {
    const on = +d.dataset.page === skinPage;
    d.classList.toggle("on", on);
    d.setAttribute("aria-current", on ? "page" : "false");
  });
  const prev = document.getElementById("skinPrev");
  const next = document.getElementById("skinNext");
  if (prev) prev.disabled = skinPage === 0;
  if (next) next.disabled = skinPage === skinPages() - 1;
}

function showSkinPageOf(id) {
  const i = SKINS.findIndex(x => x.id === id);
  showSkinPage(Math.floor(Math.max(0, i) / SKINS_PER_PAGE));
}

function buildSkinGrid() {
  const grid = document.getElementById("skinGrid");
  grid.innerHTML = "";
  SKINS.forEach(s => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "skin-card";
    b.dataset.s = s.id;
    b.innerHTML = `
      <span class="sc-tile" data-skin="${s.id}">
        <b>40</b>
        <span class="sc-dots"><i></i><i></i><i></i><i></i></span>
      </span>
      <span class="sc-name">${s.name}</span>`;
    b.addEventListener("click", () => applySkin(s.id));
    grid.appendChild(b);
  });

  // setas e bolinhas das páginas
  const pager = document.getElementById("skinPager");
  pager.innerHTML = "";
  pager.hidden = skinPages() < 2;
  const mk = (cls, label, text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip " + cls;
    b.setAttribute("aria-label", label);
    b.textContent = text;
    return b;
  };
  const prev = mk("pg-arrow", "Página anterior", "‹");
  prev.id = "skinPrev";
  prev.addEventListener("click", () => showSkinPage(skinPage - 1));
  pager.appendChild(prev);
  for (let i = 0; i < skinPages(); i++) {
    const d = mk("pg-dot", `Página ${i + 1}`, "");
    d.dataset.page = i;
    d.addEventListener("click", () => showSkinPage(i));
    pager.appendChild(d);
  }
  const next = mk("pg-arrow", "Próxima página", "›");
  next.id = "skinNext";
  next.addEventListener("click", () => showSkinPage(skinPage + 1));
  pager.appendChild(next);

  // deslizar para o lado também troca de página
  let x0 = null;
  grid.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  grid.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) showSkinPage(skinPage + (dx < 0 ? 1 : -1));
  }, { passive: true });

  showSkinPageOf(skin);
}

// ---------- LAYOUT (gira cada jogador conforme a tela) ----------
let lastOrientation = null;

function layoutSpec() {
  const portrait = window.innerHeight >= window.innerWidth;
  const n = game.players;

  // 4 jogadores em cruz: 1 · 2 · 1
  if (n === 4 && game.layout4 === "cross") {
    return portrait
      ? { cols: "1fr 1fr", rows: "1fr 1.5fr 1fr", rot: [180, 90, -90, 0],
          place: ["1 / -1", "1 / 2", "2 / 3", "1 / -1"], rowPlace: ["1", "2", "2", "3"] }
      : { cols: "1fr 2fr 1fr", rows: "1fr 1fr", rot: [90, 180, 0, -90],
          place: ["1 / 2", "2 / 3", "2 / 3", "3 / 4"], rowPlace: ["1 / 3", "1 / 2", "2 / 3", "1 / 3"] };
  }

  // rot = rotação de cada jogador; span = jogador que ocupa a linha inteira;
  // place = coluna de cada jogador (quando as linhas têm quantidades diferentes)
  if (portrait) {
    if (n === 2) return { cols: "1fr", rows: "1fr 1fr", rot: [180, 0] };
    if (n === 3) return { cols: "1fr 1fr", rows: "1fr 1fr", rot: [90, -90, 0], span: 2 };
    if (n === 4) return { cols: "1fr 1fr", rows: "1fr 1fr", rot: [90, -90, 90, -90] };
    if (n === 5) return { cols: "1fr 1fr", rows: "1fr 1fr 1fr", rot: [90, -90, 90, -90, 0], span: 4 };
    return { cols: "1fr 1fr", rows: "1fr 1fr 1fr", rot: [90, -90, 90, -90, 90, -90] };
  }
  if (n === 2) return { cols: "1fr 1fr", rows: "1fr", rot: [90, -90] };
  if (n === 3) return { cols: "1fr 1fr", rows: "1fr 1fr", rot: [180, 180, 0], span: 2 };
  if (n === 4) return { cols: "1fr 1fr", rows: "1fr 1fr", rot: [180, 180, 0, 0] };
  if (n === 5) return {
    cols: "repeat(6, 1fr)", rows: "1fr 1fr",
    rot: [180, 180, 180, 0, 0],
    place: ["1 / 3", "3 / 5", "5 / 7", "1 / 4", "4 / 7"]
  };
  return { cols: "repeat(3, 1fr)", rows: "1fr 1fr", rot: [180, 180, 180, 0, 0, 0] };
}

function layout() {
  const board = document.getElementById("board");
  const spec = layoutSpec();
  lastOrientation = window.innerHeight >= window.innerWidth;

  document.documentElement.dataset.players = game.players;
  document.documentElement.dataset.shape =
    game.players === 4 && game.layout4 === "cross" ? "cross" : "grid";
  board.style.gridTemplateColumns = spec.cols;
  board.style.gridTemplateRows = spec.rows;
  board.innerHTML = "";

  for (let id = 0; id < game.players; id++) {
    const cell = createPlayer(id, spec.rot[id]);
    if (spec.place) cell.style.gridColumn = spec.place[id];
    if (spec.rowPlace) cell.style.gridRow = spec.rowPlace[id];
    else if (spec.span === id) cell.style.gridColumn = "1 / -1";
    board.appendChild(cell);
    updatePlayer(id);
  }
  save();
}

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const portrait = window.innerHeight >= window.innerWidth;
    if (portrait !== lastOrientation) layout();
  }, 120);
});

// ---------- JOGADOR ----------
function createPlayer(id, rot) {
  const p = document.createElement("section");
  p.className = "player";
  p.dataset.id = id;
  p.dataset.rot = rot;
  p.style.setProperty("--i", id);
  p.style.setProperty("--r", rot + "deg");
  if (Math.abs(rot) === 90) p.classList.add("side");
  if (game.players >= 5) p.classList.add("dense");

  p.innerHTML = `
    <div class="pi">
      <div class="art"></div>
      <div class="zone left" aria-label="Tirar vida">−</div>
      <div class="zone right" aria-label="Adicionar vida">+</div>
      <div class="content">
        <div class="life"><span class="crown-badge" aria-hidden="true"><svg><use href="#i-crown"/></svg></span><span class="num"></span><span class="delta"></span></div>
        <div class="namebar">
          <button type="button" class="name" aria-label="Jogador ${id + 1}">${game.players >= 4 ? "J" + (id + 1) : "Jogador " + (id + 1)}</button>
          <button type="button" class="artBtn" aria-label="Imagem de fundo do jogador ${id + 1}">
            <svg><use href="#i-img"/></svg>
          </button>
          <button type="button" class="artBtn crownBtn" aria-pressed="false" aria-label="Monarca: jogador ${id + 1}">
            <svg><use href="#i-crown"/></svg>
          </button>
        </div>
        <div class="cmd"></div>
        <div class="poison"></div>
      </div>
      <div class="credit-mini"></div>
      <div class="win-tag"><svg><use href="#i-crown"/></svg><span>VENCEU</span></div>
      ${"" /* DESATIVADO: aviso "ELIMINADO" (atrapalhava com muitos jogadores). Para reativar, troque este trecho por: <div class="rip"><span>ELIMINADO</span></div> */}
    </div>`;

  bindLifeControl(p.querySelector(".left"), id, -1);
  bindLifeControl(p.querySelector(".right"), id, 1);
  p.querySelector(".name").addEventListener("click", () => openCommander(id));
  p.querySelector(".artBtn:not(.crownBtn)").addEventListener("click", () => openArt(id));
  p.querySelector(".crownBtn").addEventListener("click", () => setMonarch(id));

  paintArt(p, id);
  return p;
}

function cellOf(id) {
  return document.querySelector(`.player[data-id="${id}"]`);
}

function paintArt(cell, id) {
  const art = cell.querySelector(".art");
  const credit = cell.querySelector(".credit-mini");
  const a = arts[id];
  if (a && a.src) {
    art.style.backgroundImage = `url("${a.src.replace(/"/g, "%22")}")`;
    art.classList.add("has");
    credit.textContent = a.artist ? `${a.name} · Arte: ${a.artist}` : (a.name || "");
  } else {
    art.style.backgroundImage = "";
    art.classList.remove("has");
    credit.textContent = "";
  }
}

function isDead(id) {
  if (game.lives[id] <= 0) return true;
  if (game.poison[id] >= 10) return true;
  // 21 de um mesmo comandante; o 2º comandante (partner) só conta se ativado
  for (let s = 0; s < game.players; s++) {
    if (s === id) continue;
    const [a, b] = game.commander[id][s];
    if (a >= 21 || (game.partner[s] && b >= 21)) return true;
  }
  return false;
}

// ---------- VITÓRIA ----------
// Vence quem for o único jogador ainda vivo
function currentWinner() {
  if (game.players < 2) return null;
  let alive = null;
  for (let i = 0; i < game.players; i++) {
    if (isDead(i)) continue;
    if (alive !== null) return null;
    alive = i;
  }
  return alive;
}

let winnerTimer = null;

function queueWinnerCheck() {
  clearTimeout(winnerTimer);
  winnerTimer = setTimeout(checkWinner, 400);
}

// Quem for o último vivo ganha a marca "VENCEU" na própria área (igual ao antigo ELIMINADO)
function checkWinner() {
  const w = currentWinner();
  document.querySelectorAll(".player").forEach(p => {
    p.classList.toggle("winner", w !== null && +p.dataset.id === w);
  });
}

function updatePlayer(id, bump) {
  const cell = cellOf(id);
  if (!cell) return;
  cell.querySelector(".num").textContent = game.lives[id];
  cell.classList.toggle("dead", isDead(id));

  const isMonarch = game.monarch === id;
  cell.classList.toggle("monarch", isMonarch);
  cell.querySelector(".crownBtn").setAttribute("aria-pressed", isMonarch);

  const cmd = [];
  for (let s = 0; s < game.players; s++) {
    if (s === id) continue;
    const [a, b] = game.commander[id][s];
    const two = game.partner[s];
    if (a > 0 || (two && b > 0)) cmd.push(`J${s + 1}: ${two ? a + "/" + b : a}`);
  }
  cell.querySelector(".cmd").textContent = cmd.length ? "Comandante · " + cmd.join("  ") : "";
  cell.querySelector(".poison").textContent = game.poison[id] > 0 ? `☠ Poison ${game.poison[id]}` : "";

  queueWinnerCheck();

  if (bump) {
    const life = cell.querySelector(".life");
    life.classList.remove("bump");
    void life.offsetWidth;
    life.classList.add("bump");
    setTimeout(() => life.classList.remove("bump"), 120);
  }
}

// Mostra o acumulado (+3 / −5) ao lado da vida
const deltaTimers = {};
function showDelta(id, total) {
  const cell = cellOf(id);
  if (!cell) return;
  const d = cell.querySelector(".delta");
  d.textContent = (total > 0 ? "+" : "−") + Math.abs(total);
  d.className = "delta show " + (total > 0 ? "pos" : "neg");
  clearTimeout(deltaTimers[id]);
  deltaTimers[id] = setTimeout(() => d.classList.remove("show"), 1800);
}

// ---------- TOQUE: toque simples e segurar para repetir ----------
function bindLifeControl(el, id, value) {
  let holdTimer = null;
  let repeatTimer = null;
  let active = false;

  const stop = () => {
    clearTimeout(holdTimer);
    clearInterval(repeatTimer);
    el.classList.remove("press");
    active = false;
  };

  el.addEventListener("pointerdown", e => {
    if (active) return;
    e.preventDefault();
    active = true;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    el.classList.add("press");
    changeLife(id, value);
    holdTimer = setTimeout(() => {
      repeatTimer = setInterval(() => changeLife(id, value), 110);
    }, 450);
  });

  el.addEventListener("pointerup", stop);
  el.addEventListener("pointercancel", stop);
  el.addEventListener("lostpointercapture", stop);
  el.addEventListener("contextmenu", e => e.preventDefault());
}

// ---------- DESFAZER ----------
function snapshot() {
  game.undoStack.push(JSON.stringify({
    lives: game.lives,
    commander: game.commander,
    partner: game.partner,
    monarch: game.monarch,
    poison: game.poison,
    history: game.history
  }));
  if (game.undoStack.length > 50) game.undoStack.shift();
}

function undo() {
  if (!game.undoStack.length) {
    toast("Nada para desfazer");
    return;
  }
  const last = JSON.parse(game.undoStack.pop());
  game.lives = last.lives;
  game.commander = normalizeCommander(last.commander);
  if (last.partner) game.partner = normalizePartner(last.partner);
  game.monarch = Number.isInteger(last.monarch) ? last.monarch : null;
  game.poison = last.poison || Array(MAX).fill(0);
  game.history = last.history || [];
  for (let i = 0; i < game.players; i++) updatePlayer(i);
  save();
  toast("Ação desfeita");
}

// ---------- VIDA ----------
const MERGE_MS = 2500;

function changeLife(id, value) {
  const now = Date.now();
  const last = game.history[0];
  const merge = last && last.type === "life" && last.p === id && now - last.t < MERGE_MS;

  if (!merge) snapshot();

  game.lives[id] += value;

  if (merge) {
    last.d += value;
    last.life = game.lives[id];
    last.t = now;
  } else {
    game.history.unshift({ type: "life", p: id, d: value, life: game.lives[id], t: now });
    if (game.history.length > 200) game.history.pop();
  }

  updatePlayer(id, true);
  showDelta(id, game.history[0].d);
  if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
  save();
}

// ---------- CONFIGURAÇÕES ----------
function setPlayers(n) {
  game.players = n;
  game.lives = game.lives.slice(0, n);
  while (game.lives.length < n) game.lives.push(game.startingLife);
  if (game.monarch !== null && game.monarch >= n) game.monarch = null;
  markSetup();
  layout();
  // com 4 jogadores o modal fica aberto para escolher a disposição
  if (n !== 4) closeModal();
}

function setLayout4(v) {
  game.layout4 = v === "cross" ? "cross" : "grid";
  markSetup();
  layout();
  closeModal();
}

function setLife(value) {
  snapshot();
  game.startingLife = value;
  for (let i = 0; i < game.players; i++) game.lives[i] = value;
  for (let i = 0; i < game.players; i++) updatePlayer(i);
  markSetup();
  save();
  toast(`Vida inicial: ${value}`);
}

function markSetup() {
  document.querySelectorAll("#playersSeg button").forEach(b =>
    b.classList.toggle("on", +b.dataset.v === game.players));
  document.querySelectorAll("#lifeSeg button").forEach(b =>
    b.classList.toggle("on", +b.dataset.v === game.startingLife));
  document.getElementById("layoutBox").hidden = game.players !== 4;
  document.querySelectorAll("#layoutSeg button").forEach(b =>
    b.classList.toggle("on", b.dataset.l === game.layout4));
}

function resetMatch() {
  snapshot();
  game.lives = Array(game.players).fill(game.startingLife);
  game.commander = emptyCommander();
  game.poison = Array(MAX).fill(0);
  game.monarch = null;
  game.history = [];
  for (let i = 0; i < game.players; i++) updatePlayer(i);
  save();
  toast("Partida reiniciada");
}

// ---------- MODAIS (com animação e botão voltar do Android) ----------
const modalStack = [];
let skipPop = false;

function openModal(id) {
  const m = document.getElementById(id);
  if (!m || m.classList.contains("open")) return;
  [...m.querySelector(".modal").children].forEach((c, i) => c.style.setProperty("--i", i));
  m.classList.add("open");
  modalStack.push(id);
  try { history.pushState({ modal: id }, ""); } catch (e) {}
}

function closeModal(fromPop) {
  const id = modalStack.pop();
  if (!id) return;
  document.getElementById(id).classList.remove("open");
  if (!fromPop) {
    try {
      if (history.state && history.state.modal) {
        skipPop = true;
        history.back();
      }
    } catch (e) {}
  }
}

window.addEventListener("popstate", () => {
  if (skipPop) { skipPop = false; return; }
  if (modalStack.length) closeModal(true);
});

function bindModals() {
  document.querySelectorAll("[data-modal]").forEach(ov => {
    ov.addEventListener("click", e => {
      if (e.target === ov) closeModal();
    });
  });
  document.querySelectorAll("[data-close]").forEach(b =>
    b.addEventListener("click", () => closeModal()));
  document.querySelectorAll("[data-open]").forEach(b =>
    b.addEventListener("click", () => {
      if (b.dataset.open === "historyModal") renderHistory();
      openModal(b.dataset.open);
    }));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && modalStack.length) closeModal();
  });
}

let confirmAction = null;
function askConfirm(text, label, fn) {
  document.getElementById("confirmText").textContent = text;
  document.getElementById("confirmYes").textContent = label;
  confirmAction = fn;
  openModal("confirmModal");
}

// ---------- HISTÓRICO ----------
function renderHistory() {
  const div = document.getElementById("historyContent");
  if (!game.history.length) {
    div.innerHTML = `<div class="history-empty">Nenhuma alteração ainda.</div>`;
    return;
  }
  div.innerHTML = "";
  game.history.forEach(h => {
    const row = document.createElement("div");
    row.className = "history-item";
    const left = document.createElement("span");
    const right = document.createElement("b");
    const time = new Date(h.t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (h.type === "cmd") {
      const who = h.slot === 1 ? " (Cmdr 2)" : (game.partner[h.from] ? " (Cmdr 1)" : "");
      left.textContent = `${time} · J${h.p + 1} ← comandante J${h.from + 1}${who}`;
      right.textContent = `${h.d > 0 ? "+" : "−"}${Math.abs(h.d)} (${h.total})`;
    } else if (h.type === "monarch") {
      left.textContent = h.p === null
        ? `${time} · Monarca removido`
        : `${time} · 👑 Jogador ${h.p + 1} vira Monarca`;
    } else {
      left.textContent = `${time} · Jogador ${h.p + 1}`;
      right.textContent = `${h.d > 0 ? "+" : "−"}${Math.abs(h.d)} → ${h.life}`;
    }
    row.append(left, right);
    div.appendChild(row);
  });
}

// ---------- MONARCA ----------
function setMonarch(id) {
  const prev = game.monarch;
  snapshot();
  game.monarch = prev === id ? null : id;
  game.history.unshift({ type: "monarch", p: game.monarch, from: prev, t: Date.now() });
  if (game.history.length > 200) game.history.pop();
  for (let i = 0; i < game.players; i++) updatePlayer(i);
  if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  save();
  toast(game.monarch === null ? "Ninguém é o Monarca" : `👑 Jogador ${id + 1} é o Monarca`);
}

// ---------- COMMANDER DAMAGE ----------
let commanderPlayer = 0;

function openCommander(player) {
  commanderPlayer = player;
  document.getElementById("commanderTitle").textContent =
    `Dano de comandante — Jogador ${player + 1}`;
  renderCommander();
  openModal("commanderModal");
}

function partnerChip(src) {
  const c = document.createElement("button");
  c.type = "button";
  c.className = "chip" + (game.partner[src] ? " on" : "");
  c.textContent = "Partner";
  c.setAttribute("aria-pressed", game.partner[src]);
  c.addEventListener("click", () => togglePartner(src));
  return c;
}

function cdRow(label, player, src, slot, chip) {
  const v = game.commander[player][src][slot];
  const row = document.createElement("div");
  row.className = "cd-row has-color" + (v >= 21 ? " lethal" : "");
  row.style.setProperty("--cc", `var(--p${src})`);

  const left = document.createElement("div");
  left.className = "cd-label";
  const text = document.createElement("span");
  text.textContent = label;
  left.appendChild(text);
  if (chip) left.appendChild(chip);

  const controls = document.createElement("div");
  controls.className = "cd-controls";
  controls.innerHTML = `
    <button type="button" aria-label="Diminuir">−</button>
    <b>${v}</b>
    <button type="button" aria-label="Aumentar">+</button>`;
  const [minus, plus] = controls.querySelectorAll("button");
  minus.addEventListener("click", () => changeCommander(player, src, slot, -1));
  plus.addEventListener("click", () => changeCommander(player, src, slot, 1));

  row.append(left, controls);
  return row;
}

function renderCommander() {
  const player = commanderPlayer;
  const box = document.getElementById("commanderContent");
  box.innerHTML = "";

  for (let s = 0; s < game.players; s++) {
    if (s === player) continue;
    if (game.partner[s]) {
      box.appendChild(cdRow(`Jogador ${s + 1} · Cmdr 1`, player, s, 0, partnerChip(s)));
      box.appendChild(cdRow(`Jogador ${s + 1} · Cmdr 2`, player, s, 1, null));
    } else {
      box.appendChild(cdRow(`Do Jogador ${s + 1}`, player, s, 0, partnerChip(s)));
    }
  }

  const pv = game.poison[player];
  const label = document.createElement("div");
  label.className = "label";
  label.textContent = "Poison Counters";
  box.appendChild(label);
  const prow = document.createElement("div");
  prow.className = "cd-row" + (pv >= 10 ? " lethal" : "");
  prow.innerHTML = `
    <span>☠ Poison</span>
    <div class="cd-controls">
      <button type="button" aria-label="Diminuir poison">−</button>
      <b>${pv}</b>
      <button type="button" aria-label="Aumentar poison">+</button>
    </div>`;
  const [pMinus, pPlus] = prow.querySelectorAll("button");
  pMinus.addEventListener("click", () => changePoison(player, -1));
  pPlus.addEventListener("click", () => changePoison(player, 1));
  box.appendChild(prow);
}

function togglePartner(src) {
  snapshot();
  game.partner[src] = !game.partner[src];
  renderCommander();
  for (let i = 0; i < game.players; i++) updatePlayer(i);
  save();
}

function changePoison(player, val) {
  const cur = game.poison[player];
  if (cur + val < 0) return;
  snapshot();
  game.poison[player] = cur + val;
  renderCommander();
  updatePlayer(player);
  save();
}

function changeCommander(player, from, slot, val) {
  const pair = game.commander[player][from];
  const cur = pair[slot];
  if (cur + val < 0) return;
  snapshot();
  pair[slot] = cur + val;
  // dano de comandante também tira vida
  game.lives[player] -= val;
  game.history.unshift({ type: "cmd", p: player, from, slot, d: val, total: cur + val, t: Date.now() });
  if (game.history.length > 200) game.history.pop();
  renderCommander();
  updatePlayer(player, true);
  save();
}

// ---------- DADOS ----------
let rolling = false;

function rollDie(sides) {
  if (rolling) return;
  sides = Math.floor(sides);
  if (!(sides >= 2 && sides <= 1000)) {
    toast("Escolha um dado de 2 a 1000 lados");
    return;
  }
  rolling = true;
  const out = document.getElementById("diceResult");
  const info = document.getElementById("diceInfo");
  const result = 1 + Math.floor(Math.random() * sides);
  info.textContent = `Rolando d${sides}…`;
  out.classList.add("roll");

  let n = 0;
  const timer = setInterval(() => {
    n++;
    if (n < 10) {
      out.textContent = 1 + Math.floor(Math.random() * sides);
    } else {
      clearInterval(timer);
      out.textContent = result;
      out.classList.remove("roll");
      info.textContent = `d${sides} → ${result}`;
      rolling = false;
    }
  }, 60);
}

// ---------- SORTEIO ----------
let drawing = false;
function drawFirstPlayer() {
  if (drawing) return;
  closeModal();
  drawing = true;
  const cells = [...document.querySelectorAll(".player")];
  cells.forEach(c => c.classList.remove("pick", "chosen"));
  const chosen = Math.floor(Math.random() * game.players);
  const total = game.players * 3 + chosen + 1; // termina exatamente no escolhido
  let k = 0;
  let delay = 70;

  const tick = () => {
    cells.forEach(c => c.classList.remove("pick"));
    cells[k % game.players].classList.add("pick");
    k++;
    if (k < total) {
      delay *= 1.08;
      setTimeout(tick, delay);
    } else {
      cells[chosen].classList.add("chosen");
      toast(`Jogador ${chosen + 1} começa!`);
      setTimeout(() => {
        cells[chosen].classList.remove("pick", "chosen");
        drawing = false;
      }, 4000);
    }
  };
  setTimeout(tick, 320);
}

// ---------- TELA SEMPRE LIGADA ----------
let wakeLockSentinel = null;

async function applyWakeLock(on) {
  if (!("wakeLock" in navigator)) return;
  try {
    if (on && !wakeLockSentinel && document.visibilityState === "visible") {
      wakeLockSentinel = await navigator.wakeLock.request("screen");
      wakeLockSentinel.addEventListener("release", () => { wakeLockSentinel = null; });
    } else if (!on && wakeLockSentinel) {
      const lock = wakeLockSentinel;
      wakeLockSentinel = null;
      await lock.release();
    }
  } catch (err) {
    wakeLockSentinel = null;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && wakeLockEnabled) applyWakeLock(true);
});

function updateWakeLockButton() {
  const btn = document.getElementById("wakeLockButton");
  btn?.classList.toggle("on", wakeLockEnabled);
  btn?.setAttribute("aria-checked", wakeLockEnabled);
}

async function toggleWakeLock() {
  wakeLockEnabled = !wakeLockEnabled;
  store("wakeLockEnabled", wakeLockEnabled);
  updateWakeLockButton();
  await applyWakeLock(wakeLockEnabled);
  if (wakeLockEnabled && !("wakeLock" in navigator)) toast("Este aparelho não suporta essa função");
}

// ---------- TELA CHEIA ----------
// O navegador só deixa entrar em tela cheia depois de um toque da pessoa.
// Por isso: botão no menu + lembrar da escolha e entrar de novo no primeiro toque da próxima visita.
const fsRoot = document.documentElement;
const fsSupported = !!(fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen);
const jaEmAppInstalado = window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
let fullscreenWanted = load("fullscreenWanted", false);

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

async function enterFullscreen() {
  try {
    if (fsRoot.requestFullscreen) await fsRoot.requestFullscreen({ navigationUI: "hide" });
    else fsRoot.webkitRequestFullscreen();
  } catch (e) {}
}

async function exitFullscreen() {
  try {
    if (document.exitFullscreen) await document.exitFullscreen();
    else document.webkitExitFullscreen?.();
  } catch (e) {}
}

function updateFullscreenButton() {
  const btn = document.getElementById("fullscreenBtn");
  if (!btn) return;
  btn.hidden = !fsSupported || jaEmAppInstalado;   // iPhone não permite; app instalado já é tela cheia
  btn.classList.toggle("on", isFullscreen());
  btn.setAttribute("aria-checked", isFullscreen());
}

function onFullscreenChange() {
  fullscreenWanted = isFullscreen();
  store("fullscreenWanted", fullscreenWanted);
  updateFullscreenButton();
}

function bindFullscreen() {
  document.getElementById("fullscreenBtn")?.addEventListener("click", () =>
    isFullscreen() ? exitFullscreen() : enterFullscreen());
  document.addEventListener("fullscreenchange", onFullscreenChange);
  document.addEventListener("webkitfullscreenchange", onFullscreenChange);

  // se na última vez a pessoa estava em tela cheia, volta no primeiro toque
  if (fullscreenWanted && fsSupported && !jaEmAppInstalado) {
    const tentar = () => {
      document.removeEventListener("pointerup", tentar, true);
      document.removeEventListener("pointerdown", tentar, true);
      if (!isFullscreen()) enterFullscreen();
    };
    document.addEventListener("pointerup", tentar, true);
    document.addEventListener("pointerdown", tentar, true);
  }
  updateFullscreenButton();
}

// ---------- COR DO JOGADOR ----------
function applyColors() {
  const root = document.documentElement.style;
  for (let i = 0; i < MAX; i++) {
    if (colors[i]) root.setProperty(`--p${i}`, colors[i]);
    else root.removeProperty(`--p${i}`);
  }
}

function markColors() {
  document.querySelectorAll("#colorSwatches [data-c]").forEach(b => {
    const on = b.dataset.c === (colors[artPlayer] || "");
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
  });
}

function setPlayerColor(id, hex) {
  colors[id] = hex || null;
  store("colors", colors);
  applyColors();
  markColors();
}

function buildSwatches() {
  const box = document.getElementById("colorSwatches");
  box.innerHTML = "";
  PLAYER_COLORS.forEach(({ n, c }) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip swatch";
    b.dataset.c = c;
    b.style.setProperty("--sw", c);
    b.setAttribute("aria-label", n);
    b.title = n;
    b.addEventListener("click", () => setPlayerColor(artPlayer, c));
    box.appendChild(b);
  });
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "chip";
  reset.dataset.c = "";
  reset.textContent = "Padrão";
  reset.addEventListener("click", () => setPlayerColor(artPlayer, null));
  box.appendChild(reset);
}

// ---------- IMAGEM DO JOGADOR (Scryfall + galeria) ----------
let artPlayer = 0;
let onlyCommanders = true;
let nextPage = null;
let searchTimer = null;
let searchSeq = 0;

function openArt(id) {
  artPlayer = id;
  document.getElementById("artTitle").textContent = `Imagem e cor — Jogador ${id + 1}`;
  document.getElementById("artRemove").hidden = !arts[id];
  markColors();
  openModal("artModal");
}

function setArt(id, data) {
  arts[id] = data;
  store("arts", arts);
  const cell = cellOf(id);
  if (cell) paintArt(cell, id);
}

function switchTab(tab) {
  document.querySelectorAll("#artTabs button").forEach(b =>
    b.classList.toggle("on", b.dataset.tab === tab));
  document.getElementById("tab-search").hidden = tab !== "search";
  document.getElementById("tab-upload").hidden = tab !== "upload";
}

function artStatus(msg) {
  document.getElementById("artStatus").textContent = msg;
}

function cardFaces(card) {
  const out = [];
  if (card.image_uris && card.image_uris.art_crop) {
    out.push({ src: card.image_uris.art_crop, name: card.name, artist: card.artist || "" });
  } else if (Array.isArray(card.card_faces)) {
    card.card_faces.forEach(f => {
      if (f.image_uris && f.image_uris.art_crop) {
        out.push({ src: f.image_uris.art_crop, name: f.name || card.name, artist: f.artist || card.artist || "" });
      }
    });
  }
  return out;
}

function addResults(cards, replace) {
  const grid = document.getElementById("artResults");
  if (replace) grid.innerHTML = "";
  cards.flatMap(cardFaces).forEach(face => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "thumb";
    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = face.name;
    img.src = face.src;
    const cap = document.createElement("span");
    cap.textContent = face.name;
    b.append(img, cap);
    b.addEventListener("click", () => {
      setArt(artPlayer, face);
      closeModal();
      toast(`${face.name} aplicada ao Jogador ${artPlayer + 1}`);
    });
    grid.appendChild(b);
  });
}

async function scryfall(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.details || "erro");
    err.status = res.status;
    throw err;
  }
  return json;
}

function failMessage(err) {
  if (err && err.status === 404) return "Nada encontrado. Tente outro nome (em inglês costuma funcionar melhor).";
  if (!navigator.onLine) return "Sem internet. A busca precisa de conexão; imagens já escolhidas continuam salvas.";
  return "Não consegui acessar o Scryfall daqui. No app instalado ou no site a busca funciona; você ainda pode usar uma imagem da galeria.";
}

async function searchArt(more) {
  const q = document.getElementById("artQuery").value.trim();
  const moreBtn = document.getElementById("artMore");
  if (!more && q.length < 2) {
    document.getElementById("artResults").innerHTML = "";
    moreBtn.hidden = true;
    artStatus("Digite o nome de uma carta ou personagem (em inglês funciona melhor).");
    return;
  }
  const seq = ++searchSeq;
  const query = q + (onlyCommanders ? " is:commander" : "");
  const url = more && nextPage
    ? nextPage
    : `https://api.scryfall.com/cards/search?unique=art&order=edhrec&q=${encodeURIComponent(query)}`;

  artStatus("Buscando…");
  try {
    const json = await scryfall(url);
    if (seq !== searchSeq) return;
    addResults(json.data || [], !more);
    nextPage = json.has_more ? json.next_page : null;
    moreBtn.hidden = !nextPage;
    artStatus(`${json.total_cards} resultado(s). Toque numa arte para aplicar.`);
  } catch (err) {
    if (seq !== searchSeq) return;
    if (!more) document.getElementById("artResults").innerHTML = "";
    moreBtn.hidden = true;
    artStatus(failMessage(err));
  }
}

async function randomCommander() {
  artStatus("Sorteando um comandante…");
  try {
    const card = await scryfall("https://api.scryfall.com/cards/random?q=" + encodeURIComponent("is:commander"));
    addResults([card], true);
    document.getElementById("artMore").hidden = true;
    artStatus(`${card.name} — toque para aplicar, ou sorteie de novo.`);
  } catch (err) {
    artStatus(failMessage(err));
  }
}

// Reduz a foto da galeria para caber no armazenamento
function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1000;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("imagem inválida")); };
    img.src = url;
  });
}

function bindArt() {
  document.querySelectorAll("#artTabs button").forEach(b =>
    b.addEventListener("click", () => switchTab(b.dataset.tab)));

  document.getElementById("artQuery").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => searchArt(false), 450);
  });
  document.getElementById("artQuery").addEventListener("keydown", e => {
    if (e.key === "Enter") { clearTimeout(searchTimer); searchArt(false); e.target.blur(); }
  });

  document.getElementById("onlyCmd").addEventListener("click", e => {
    onlyCommanders = !onlyCommanders;
    e.currentTarget.classList.toggle("on", onlyCommanders);
    searchArt(false);
  });
  document.getElementById("randomCmd").addEventListener("click", randomCommander);
  document.getElementById("artMore").addEventListener("click", () => searchArt(true));

  document.getElementById("artRemove").addEventListener("click", () => {
    setArt(artPlayer, null);
    closeModal();
    toast("Imagem removida");
  });

  document.getElementById("artFile").addEventListener("change", async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const src = await readImage(file);
      setArt(artPlayer, { src, name: "", artist: "" });
      closeModal();
      toast(`Imagem aplicada ao Jogador ${artPlayer + 1}`);
    } catch (err) {
      toast("Não consegui abrir essa imagem");
    }
  });
}

// ---------- INÍCIO ----------
function init() {
  buildSkinGrid();
  applySkin(skin);
  applyColors();
  buildSwatches();
  bindModals();
  bindArt();

  document.getElementById("menuButton").addEventListener("click", () => openModal("menuModal"));
  // ao abrir a tela de estilos, carrega as fontes de todos para a pré-visualização
  document.getElementById("skinBtn").addEventListener("click", () => {
    SKINS.forEach(loadSkinFonts);
    showSkinPageOf(skin);   // abre na página do estilo atual
  });
  document.querySelectorAll("#playersSeg button").forEach(b =>
    b.addEventListener("click", () => setPlayers(+b.dataset.v)));
  document.querySelectorAll("#layoutSeg button").forEach(b =>
    b.addEventListener("click", () => setLayout4(b.dataset.l)));
  document.querySelectorAll("#lifeSeg button").forEach(b =>
    b.addEventListener("click", () => setLife(+b.dataset.v)));

  document.getElementById("drawBtn").addEventListener("click", drawFirstPlayer);
  document.querySelectorAll("#diceSeg button").forEach(b =>
    b.addEventListener("click", () => rollDie(+b.dataset.d)));
  const diceCustom = document.getElementById("diceCustom");
  document.getElementById("diceCustomBtn").addEventListener("click", () => rollDie(+diceCustom.value));
  diceCustom.addEventListener("keydown", e => {
    if (e.key === "Enter") { rollDie(+diceCustom.value); e.target.blur(); }
  });
  document.getElementById("undoBtn").addEventListener("click", undo);
  document.getElementById("wakeLockButton").addEventListener("click", toggleWakeLock);
  document.getElementById("resetBtn").addEventListener("click", () =>
    askConfirm("Reiniciar a partida?", "Reiniciar", resetMatch));
  document.getElementById("confirmYes").addEventListener("click", () => {
    const fn = confirmAction;
    confirmAction = null;
    closeModal();            // fecha confirmação
    closeModal();            // fecha o menu por trás
    if (fn) fn();
  });

  markSetup();
  updateWakeLockButton();
  bindFullscreen();
  layout();
  if (wakeLockEnabled) applyWakeLock(true);
}

init();