"use strict";
/* Telas, navegação, menu principal, tela cheia e orientação */
let game = null, champ = load("fb_champ", null), curMatch = null, hudLast = {};
const stack = [];
/* botão do time em HTML: é o próprio desenho do campo; away = visitante */
const kitCache = new Map();
function kitURL(t, away) {
  const key = [kitStyle(t, away), t.c1, t.c2, t.c3, t.trim].join();
  if (!kitCache.has(key)) {
    const cv2 = document.createElement("canvas"); cv2.width = cv2.height = 128;
    const c = cv2.getContext("2d"); c.translate(64, 64); c.scale(2.3, 2.3);
    drawButton(c, { x: -0.6, y: -1.2, r: 26, side: away ? 1 : 0 }, t, false, 0);
    kitCache.set(key, cv2.toDataURL());
  }
  return kitCache.get(key);
}
const kitHTML = (t, away, cls) => `<i class="kit ${cls || ""}" style="background-image:url(${kitURL(t, away)})"></i>`;
/* uniforme personalizado: só aceita estilo conhecido e cores #RRGGBB (também vale para dados vindos da rede) */
const cleanKit = k => k && KIT_STYLES.some(s => s.v === k.style) && /^#[0-9a-f]{6}$/i.test(k.c1) && /^#[0-9a-f]{6}$/i.test(k.c2) ? { style: k.style, c1: k.c1, c2: k.c2, c3: /^#[0-9a-f]{6}$/i.test(k.c3) ? k.c3 : k.c2 } : null;
const dressed = (id, kit) => cleanKit(kit) ? Object.assign({}, TEAMS[id], cleanKit(kit), { trim: true }) : TEAMS[id];
const dotsHTML = t => `<span class="dots">${[t.c1, t.c2, t.c3].filter(Boolean).map(c => `<i class="chip" style="background:${c}"></i>`).join("")}</span>`;
const screens = () => document.querySelectorAll(".screen:not(.over)");

function go(id, push = true) {
  const cur = [...screens()].find(s => s.classList.contains("on"));
  if (push && cur && cur.id !== id) stack.push(cur.id);
  screens().forEach(s => s.classList.toggle("on", s.id === id));
  const el = $(id); if (el) el.scrollTop = 0;
  if (typeof refreshGrids === "function") refreshGrids();
}
function back() { const id = stack.pop() || "s-menu"; go(id, false); }
const showOver = id => $(id).classList.add("on");
const hideOver = id => $(id).classList.remove("on");
function hideAllScreens() { document.querySelectorAll(".screen").forEach(s => s.classList.remove("on")); }
function segment(el, opts, cur, cb) {
  el.innerHTML = opts.map(o => `<button data-v="${o.v}" class="${String(o.v) === String(cur) ? "on" : ""}">${o.t}</button>`).join("");
  el.onclick = e => { const b = e.target.closest("button"); if (!b) return; const v = b.dataset.v; el.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); cb(v); sfx.click(); };
}
function bindSwitch(el, get, set) { const sync = () => el.classList.toggle("on", !!get()); el.onclick = () => { set(!get()); sync(); saveS(); sfx.click(); }; sync(); }
const QTY_OPTS = [1, 2, 3, 4, 5].map(n => ({ v: n, t: n + "×" + n }));
const DUR_OPTS = [{ v: 60, t: "1 min" }, { v: 120, t: "2 min" }, { v: 180, t: "3 min" }, { v: 300, t: "5 min" }, { v: 600, t: "10 min" }, { v: "c", t: "Outro" }];
const GK_OPTS = [{ v: "1", t: "Com goleiro" }, { v: "0", t: "Sem goleiro" }];
const KEEP_OPTS = [{ v: "auto", t: "Automático" }, { v: "manual", t: "Controlável" }];
/* bloco de opções reutilizado pelo torneio e pela sala online; altera o objeto "o" */
function renderOpts(el, o, rows, changed) {
  const def = {
    qty: ["Botões por time", QTY_OPTS], dur: ["Duração", DUR_OPTS.filter(d => d.v !== "c")], diff: ["Nível da IA", AI_OPTS],
    gk: ["Goleiros", GK_OPTS], keeper: ["Controle do seu goleiro", KEEP_OPTS], tie: ["Se empatar", [{ v: "0", t: "Empate vale" }, { v: "1", t: "Prorrogação e morte súbita" }]],
    pitch: ["Gramado", null], dbl: ["Turnos", [{ v: "0", t: "Só ida" }, { v: "1", t: "Ida e volta" }]]
  };
  el.innerHTML = rows.map(k => `<div class="lab">${def[k][0]}</div><div class="seg" data-k="${k}"></div>`).join("");
  rows.forEach(k => segment(el.querySelector(`[data-k="${k}"]`), def[k][1] || PITCH_OPTS, o[k], v => { o[k] = k === "qty" || k === "dur" || k === "tie" || k === "dbl" || k === "gk" ? +v : v; changed && changed(); }));
}
const AI_OPTS = [{ v: "easy", t: "Fácil" }, { v: "medium", t: "Médio" }, { v: "hard", t: "Difícil" }];
const isPreset = d => [60, 120, 180, 300, 600].includes(d);


/* ---------- tela cheia e orientação ---------- */
const fsOK = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
const isTouch = window.matchMedia("(pointer: coarse)").matches;
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
let autoFS = false;
function enterFS() {
  const el = document.documentElement;
  try { return Promise.resolve((el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: "hide" })); } catch (e) { return Promise.reject(e); }
}
function exitFS() { try { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); r && r.catch(() => {}); } catch (e) {} }
function toggleFS() {
  S.fs = !fsOn(); autoFS = false; saveS();
  if (S.fs) enterFS().catch(() => {}); else exitFS();
}
async function lockLandscape() {
  if (!isTouch || !screen.orientation || !screen.orientation.lock) return;
  try { await screen.orientation.lock("landscape"); }
  catch (e) {                               // no navegador, só dá para travar em tela cheia
    if (!fsOK || fsOn()) return;
    try { await enterFS(); autoFS = true; await screen.orientation.lock("landscape"); } catch (e2) {}
  }
  if (!game) releaseLandscape();
}
function releaseLandscape() {
  try { screen.orientation.unlock(); } catch (e) {}
  if (autoFS && !S.fs && fsOn()) exitFS();
  autoFS = false;
}
if (!fsOK) { $("bFs").classList.add("hide"); $("swFs").classList.add("hide"); }
document.addEventListener("click", () => { if (S.fs && fsOK && !fsOn()) enterFS().catch(() => {}); }, { once: true, capture: true });

let wl = null;
async function wakeOn() { try { if ("wakeLock" in navigator && !wl) { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null; }); } } catch (e) {} }
function wakeOff() { try { wl && wl.release(); } catch (e) {} wl = null; }

/* ---------- menu principal ---------- */
function refreshMenu() {
  champ = load("fb_champ", null);        // o torneio avulso salvo (a carreira fica à parte)
  const b = $("mContinue");
  if (champ && champ.stage !== "done" && champ.teams.every(id => TEAMS[id])) { b.classList.remove("hide"); b.textContent = "▶ Continuar: " + Champ.compName(champ); } else b.classList.add("hide");
}
$("mContinue").onclick = () => openHub();
$("mExhibit").onclick = () => openSetup();
$("mChamp").onclick = () => { sfx.click(); renderChampMenu(); go("s-champs"); };
$("mSettings").onclick = () => { renderSettings(); go("s-settings"); };
$("mHelp").onclick = () => go("s-help");
document.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { sfx.click(); back(); });
