"use strict";
/* HUD, entrada por toque, laço principal e Service Worker */
/* ---------- HUD (só mexe no DOM quando algo muda) ---------- */
function setTxt(id, v) { if (hudLast[id] !== v) { hudLast[id] = v; $(id).textContent = v; } }
function updateHud() {
  const g = game; if (!g) return;
  setTxt("sA", g.score[0]); setTxt("sB", g.score[1]);
  const clk = (g.phase === "pens") ? "" : fmtTime(g.timeLeft); setTxt("clock", g.phase === "sudden" ? "⚡" : clk || "—");
  $("sudden").classList.toggle("hide", g.phase !== "sudden" || g.ended); setTxt("per", g.periodLabel());
  const act = (g.state === "turn" || g.state === "moving") ? g.turn : g.state === "penAim" || g.state === "penMove" ? g.pen.sh : -1;
  const key = "act" + act; if (hudLast.act !== key) { hudLast.act = key; $("hA").classList.toggle("act", act === 0); $("hB").classList.toggle("act", act === 1); }
  // faixa inferior
  const humans = g.ctrl.filter(c => c === "human").length;
  let txt = "", side = -1;
  if (g.state === "turn" || g.state === "penAim") {
    side = g.state === "penAim" ? g.pen.sh : g.turn; const t = g.teams[side], me = g.ctrl[side] === "human";
    txt = g.state === "penAim" ? (me ? "Pênalti: bata! " : "Pênalti: ") + t.name : g.online ? (side === g.local ? "Sua vez" : "Vez do adversário") : me ? (humans > 1 ? "Vez de " + t.name : "Sua vez") : t.name + " está pensando…";
  } else if (g.state === "moving" || g.state === "penMove") txt = "Bola em jogo…";
  if (g.online && g.waiting) { txt = g.waiting; side = -1; }
  const tkey = side + "|" + txt;
  if (hudLast.turn !== tkey) { hudLast.turn = tkey; $("turnTxt").innerHTML = txt ? (side >= 0 ? kitHTML(g.teams[side], side === 1, "xs") : "") + esc(txt) : ""; $("turn").classList.toggle("hide", !txt); }
  // pênaltis
  if (g.phase === "pens" && g.pen) {
    const html = [0, 1].map(s => { const k = g.pen.kicks[s], n = Math.max(5, k.length); let m = ""; for (let i = 0; i < n; i++) m += k[i] === "g" ? '<span class="g">●</span>' : k[i] === "x" ? '<span class="x">✕</span>' : '<span class="o">○</span>'; return `<div><b>${esc(g.teams[s].name.slice(0, 12))}</b> ${m} <b>${g.pen.sc[s]}</b></div>`; }).join("");
    if (hudLast.pens !== html) { hudLast.pens = html; $("pens").innerHTML = html; } $("pens").classList.remove("hide");
  } else $("pens").classList.add("hide");
  // banner
  const bn = g.banner;
  if (hudLast.bn !== bn) { hudLast.bn = bn; const el = $("banner"); el.className = bn && bn.kind ? bn.kind : ""; el.innerHTML = bn ? `<div class="t">${esc(bn.text)}</div>${bn.sub ? `<div class="s">${esc(bn.sub)}</div>` : ""}` : ""; }
}

/* ---------- entrada: toque e mouse ---------- */
const MIN_DRAG = 14, ptrs = new Map();
cv.addEventListener("pointerdown", e => {
  sfx.unlock();
  if (!game || game.paused || game.ended) return;
  const p = toWorld(e.clientX, e.clientY);
  if (!game.aim) {
    let best = null, bd = 1e9;
    for (const b of game.aimables()) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < b.r * 1.7 && d < bd) { best = b; bd = d; } }
    if (best) { game.aim = { body: best, x: p.x, y: p.y, id: e.pointerId }; ptrs.set(e.pointerId, "aim"); cv.setPointerCapture(e.pointerId); e.preventDefault(); return; }
  }
  // goleiro controlável (qualquer hora)
  let kb = null, kd = 1e9;
  for (const k of game.W.bodies) if (k.type === "k" && !k.auto && (game.local == null || k.team === game.local)) { const d = Math.max(Math.abs(p.x - k.x) - 40, 0) + Math.max(Math.abs(p.y - k.y) - k.L, 0); if (d < 60 && d < kd) { kb = k; kd = d; } }
  if (kb) { ptrs.set(e.pointerId, kb); kb.ty = p.y; cv.setPointerCapture(e.pointerId); e.preventDefault(); }
});
cv.addEventListener("pointermove", e => {
  const m = ptrs.get(e.pointerId); if (!m || !game) return;
  const p = toWorld(e.clientX, e.clientY);
  if (m === "aim") { if (game.aim) { game.aim.x = p.x; game.aim.y = p.y; } } else m.ty = p.y;
});
function endPtr(e, cancel) {
  const m = ptrs.get(e.pointerId); if (!m) return; ptrs.delete(e.pointerId);
  if (m !== "aim" || !game || !game.aim) return;
  const a = game.aim, d = Math.hypot(a.body.x - a.x, a.body.y - a.y);
  if (!cancel && d >= MIN_DRAG && game.aimSide() >= 0) game.flick(a.body, Math.atan2(a.body.y - a.y, a.body.x - a.x), Math.min(d, MAX_DRAG) / MAX_DRAG);
  else game.aim = null;
}
cv.addEventListener("pointerup", e => endPtr(e, false));
cv.addEventListener("pointercancel", e => endPtr(e, true));
document.addEventListener("keydown", e => { if (e.key === "Escape" && game) { if (game.aim) { game.aim = null; ptrs.clear(); } else pause(!game.paused); } });
cv.addEventListener("contextmenu", e => e.preventDefault());

/* ---------- laço principal ---------- */
let lastT = performance.now();
function frame(t) {
  const dt = (t - lastT) / 1000; lastT = t;
  // partida só na horizontal: em pé, fica congelada com o aviso para girar
  const upright = !!game && !game.ended && window.innerHeight > window.innerWidth;
  $("rotate").classList.toggle("hide", !upright);
  if (upright && game.aim) { game.aim = null; ptrs.clear(); }
  if (game) {
    if (game.online && net.role === "guest") net.guestTick(dt, upright);
    else {
      const hold = upright || !!(game.online && net.guestHold);
      if (!hold) game.update(dt);
      if (game.online) net.hostTick(dt, hold);
    }
    if (game) updateHud();
  }
  render(game, null, t / 1000);
  requestAnimationFrame(frame);
}
window.addEventListener("resize", resizeView);
window.addEventListener("orientationchange", () => setTimeout(resizeView, 150));
resizeView(); refreshMenu();
requestAnimationFrame(frame);
if (window.visualViewport) window.visualViewport.addEventListener("resize", resizeView);
if ("serviceWorker" in navigator && location.protocol !== "file:") window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
window.__fb = { get game() { return game; }, startMatch, Match, Champ, TEAMS, S, sfx };
