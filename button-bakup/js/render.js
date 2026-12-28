"use strict";
/* Desenho do campo, botões, mira e efeitos */
/* =========================================================
   DESENHO — campo, botões, seta de mira, efeitos
   ========================================================= */
const cv = $("cv"), cx = cv.getContext("2d");
const view = { pitch: "listras", w: 0, h: 0, dpr: 1, rot: 0, scale: 1, top: 0, bottom: 0 };

/* margens de segurança (recortes de câmera) lidas do CSS */
function safeInsets() {
  const s = getComputedStyle($("safe"));
  return { t: parseFloat(s.paddingTop) || 0, r: parseFloat(s.paddingRight) || 0, b: parseFloat(s.paddingBottom) || 0, l: parseFloat(s.paddingLeft) || 0 };
}
/* O campo é sempre horizontal, com o placar na barra de cima. */
function resizeView() {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  view.w = window.innerWidth; view.h = window.innerHeight;
  cv.width = Math.round(view.w * view.dpr); cv.height = Math.round(view.h * view.dpr);
  cv.style.width = view.w + "px"; cv.style.height = view.h + "px";
  view.rot = 0;
  const ins = safeInsets(), aw = view.w - ins.l - ins.r, ah = view.h - ins.t - ins.b;
  const pw = FW + 2 * GD + 10, ph = FH + 30;                 // campo + redes + bordas
  view.top = 42; view.bottom = 2;
  const fh = ah - view.top - view.bottom;
  view.scale = Math.min((aw - 4) / pw, fh / ph);
  view.cx = ins.l + aw / 2; view.cy = ins.t + view.top + fh / 2;
}
/* tela → campo */
function toWorld(px, py) {
  let x = px - view.cx, y = py - view.cy;
  const c = Math.cos(-view.rot), s = Math.sin(-view.rot);
  const rx = x * c - y * s, ry = x * s + y * c;
  return { x: rx / view.scale + FW / 2, y: ry / view.scale + FH / 2 };
}

const NET = "rgba(255,255,255,.35)";
const PITCH_OPTS = [{ v: "listras", t: "Listrado" }, { v: "xadrez", t: "Xadrez" }, { v: "noite", t: "Noturno" }];
/* só muda o visual: a física é a mesma nos três */
function paintGrass(c, kind) {
  if (kind === "xadrez") {
    const sw = FW / 10, sh = FH / 8;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? "#2f9446" : "#247d3a"; c.fillRect(i * sw, j * sh, sw + 0.5, sh + 0.5); }
  } else if (kind === "noite") {
    c.fillStyle = "#12452f"; c.fillRect(0, 0, FW, FH);
    c.save(); c.beginPath(); c.rect(0, 0, FW, FH); c.clip();
    c.strokeStyle = "#165238"; c.lineWidth = 55;
    for (let r = 120; r < 640; r += 110) { c.beginPath(); c.arc(FW / 2, CY, r, 0, Math.PI * 2); c.stroke(); }
    const g = c.createRadialGradient(FW / 2, CY, 80, FW / 2, CY, 600);
    g.addColorStop(0, "rgba(190,255,220,.14)"); g.addColorStop(1, "rgba(0,0,0,.3)");
    c.fillStyle = g; c.fillRect(0, 0, FW, FH); c.restore();
  } else {
    const n = 10, sw = FW / n;
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#238a40" : "#1f7a3a"; c.fillRect(i * sw, 0, sw, FH); }
  }
}
function drawPitch(c) {
  // fundo da mesa + gramado com faixas
  paintGrass(c, view.pitch);
  // bordas de madeira (com abertura nos gols)
  const rail = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  c.lineCap = "butt";
  for (const [w, col, o] of [[14, "#5a3a1e", 7], [3, "#7a5230", 1.5]]) {
    c.lineWidth = w; c.strokeStyle = col;
    rail(-o, -o, FW + o, -o); rail(-o, FH + o, FW + o, FH + o);
    rail(-o, -o, -o, CY - GH); rail(-o, CY + GH, -o, FH + o);
    rail(FW + o, -o, FW + o, CY - GH); rail(FW + o, CY + GH, FW + o, FH + o);
  }
  c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.85)"; c.fillStyle = "rgba(255,255,255,.85)";
  c.strokeRect(0, 0, FW, FH);
  c.beginPath(); c.moveTo(FW / 2, 0); c.lineTo(FW / 2, FH); c.stroke();
  c.beginPath(); c.arc(FW / 2, CY, 92, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(FW / 2, CY, 5, 0, Math.PI * 2); c.fill();
  for (const s of [0, 1]) {
    const x0 = s === 0 ? 0 : FW, d = s === 0 ? 1 : -1;
    c.strokeRect(s === 0 ? 0 : FW - 170, CY - 210, 170, 420);             // grande área
    c.strokeRect(s === 0 ? 0 : FW - 70, CY - 110, 70, 220);               // pequena área
    c.beginPath(); c.arc(x0 + d * 120, CY, 5, 0, Math.PI * 2); c.fill();  // marca do pênalti
    const half = Math.acos((170 - 120) / 92), mid = d > 0 ? 0 : Math.PI;
    c.beginPath(); c.arc(x0 + d * 120, CY, 92, mid - half, mid + half); c.stroke();   // meia-lua
    // gol + rede
    c.fillStyle = "rgba(10,25,15,.55)"; c.fillRect(s === 0 ? -GD : FW, CY - GH, GD, GH * 2);
    c.strokeStyle = NET; c.lineWidth = 1.2;
    c.beginPath();
    for (let y = CY - GH; y <= CY + GH; y += 14) { c.moveTo(s === 0 ? -GD : FW, y); c.lineTo(s === 0 ? 0 : FW + GD, y); }
    for (let k = 0; k <= GD; k += 10) { const xx = s === 0 ? -GD + k : FW + k; c.moveTo(xx, CY - GH); c.lineTo(xx, CY + GH); }
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 4; c.fillStyle = "rgba(255,255,255,.85)";
    c.beginPath(); c.moveTo(s === 0 ? 0 : FW, CY - GH); c.lineTo(s === 0 ? -GD : FW + GD, CY - GH); c.lineTo(s === 0 ? -GD : FW + GD, CY + GH); c.lineTo(s === 0 ? 0 : FW, CY + GH); c.stroke();
    c.lineWidth = 3;
  }
  // traves
  c.fillStyle = "#fff";
  for (const p of POSTS) { c.beginPath(); c.arc(p[0], p[1], POST_R, 0, Math.PI * 2); c.fill(); }
}

const KIT_STYLES = [
  { v: "classico", t: "Clássico" }, { v: "listras", t: "Listrado" }, { v: "faixas", t: "Faixas" }, { v: "diagonal", t: "Diagonal" }, { v: "metades", t: "Metades" },
  { v: "xadrez", t: "Xadrez" }, { v: "peito", t: "Faixa no peito" }, { v: "cruz", t: "Cruz" }, { v: "gomos", t: "Gomos" }
];
/* sem personalização: casa usa o clássico e visitante joga listrado */
const kitStyle = (T, away) => T.style || (away ? "listras" : "classico");
/* desenho da segunda cor dentro de uma caixa de meia largura hw e meia altura hh (já recortada) */
function paintPattern(c, style, x, y, hw, hh, col) {
  const w = hw * 2, h = hh * 2, x0 = x - hw, y0 = y - hh;
  c.fillStyle = col;
  if (style === "listras") for (let i = 1; i < 7; i += 2) c.fillRect(x0 + i * w / 7, y0, w / 7, h);
  else if (style === "faixas") for (let i = 1; i < 7; i += 2) c.fillRect(x0, y0 + i * h / 7, w, h / 7);
  else if (style === "diagonal") { c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); c.fillRect(-hw * 0.34, -hw - hh, hw * 0.68, (hw + hh) * 2); c.restore(); }
  else if (style === "metades") c.fillRect(x, y0, hw, h);
  else if (style === "xadrez") { const s = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j * s < h; j++) if ((i + j) % 2) c.fillRect(x0 + i * s, y0 + j * s, s, s); }
  else if (style === "peito") c.fillRect(x0, y - hh * 0.34, w, hh * 0.68);
  else if (style === "cruz") { c.fillRect(x - hw * 0.24, y0, hw * 0.48, h); c.fillRect(x0, y - hw * 0.24, w, hw * 0.48); }
  else if (style === "gomos") for (let i = 0; i < 8; i += 2) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, hw + hh, i * Math.PI / 4, (i + 1) * Math.PI / 4); c.fill(); }
}
function drawButton(c, b, team, hi, t) {
  const r = b.r, T = team;
  c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(b.x + 3, b.y + 5, r, r * 0.92, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = T.c1; c.beginPath(); c.arc(b.x, b.y, r, 0, Math.PI * 2); c.fill();
  const style = kitStyle(T, b.side === 1);
  if (style === "classico") { c.lineWidth = 5; c.strokeStyle = T.c2; c.beginPath(); c.arc(b.x, b.y, r - 6, 0, Math.PI * 2); c.stroke(); }
  else {
    c.save(); c.beginPath(); c.arc(b.x, b.y, r, 0, Math.PI * 2); c.clip(); paintPattern(c, style, b.x, b.y, r, r, T.c2); c.restore();
    c.fillStyle = T.c1; c.beginPath(); c.arc(b.x, b.y, r * 0.42, 0, Math.PI * 2); c.fill();
  }
  if (T.trim) { c.lineWidth = 3.5; c.strokeStyle = T.c3; c.beginPath(); c.arc(b.x, b.y, r - 1.8, 0, Math.PI * 2); c.stroke(); }   // terceira cor na borda
  c.fillStyle = T.c3 || T.c2; c.beginPath(); c.arc(b.x, b.y, r * 0.28, 0, Math.PI * 2); c.fill();
  c.lineWidth = 2.5; c.strokeStyle = "rgba(0,0,0,.55)"; c.beginPath(); c.arc(b.x, b.y, r - 0.5, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.arc(b.x - 1, b.y - 1, r - 3, Math.PI * 1.1, Math.PI * 1.55); c.stroke();
  if (hi) {
    const k = 0.5 + 0.5 * Math.sin(t * 6);
    c.lineWidth = 3; c.strokeStyle = `rgba(255,236,120,${0.35 + 0.5 * k})`;
    c.beginPath(); c.arc(b.x, b.y, r + 5 + k * 3, 0, Math.PI * 2); c.stroke();
  }
}
function drawKeeper(c, k, team) {
  const L = k.L, w = k.r;
  c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.roundRect(k.x - w + 3, k.y - L + 4, w * 2, L * 2, w); c.fill();
  c.fillStyle = team.c2; c.beginPath(); c.roundRect(k.x - w, k.y - L, w * 2, L * 2, w); c.fill();
  c.fillStyle = team.c1; c.beginPath(); c.roundRect(k.x - w, k.y - L * 0.45, w * 2, L * 0.9, w * 0.6); c.fill();
  const style = kitStyle(team, k.team === 1);
  if (style !== "classico") {
    c.save(); c.beginPath(); c.roundRect(k.x - w, k.y - L, w * 2, L * 2, w); c.clip();
    c.fillStyle = team.c1; c.fillRect(k.x - w, k.y - L, w * 2, L * 2); paintPattern(c, style, k.x, k.y, w, L, team.c2);
    c.restore();
  }
  if (team.trim) { c.fillStyle = team.c3; c.fillRect(k.x - w, k.y - 5, w * 2, 10); }
  c.lineWidth = 2; c.strokeStyle = "rgba(0,0,0,.6)"; c.beginPath(); c.roundRect(k.x - w, k.y - L, w * 2, L * 2, w); c.stroke();
  if (!k.auto) { c.strokeStyle = "rgba(255,236,120,.9)"; c.setLineDash([5, 5]); c.beginPath(); c.roundRect(k.x - w - 6, k.y - L - 6, w * 2 + 12, L * 2 + 12, w + 4); c.stroke(); c.setLineDash([]); }
}
function drawBall(c, b) {
  c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(b.x + 2, b.y + 3.5, b.r, b.r * 0.9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
  c.fillStyle = "#222"; c.beginPath();
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * 4.2, Math.sin(a) * 4.2); } c.fill();
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2 + Math.PI / 5; c.beginPath(); c.arc(Math.cos(a) * 9, Math.sin(a) * 9, 2.6, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.lineWidth = 1.5; c.strokeStyle = "rgba(0,0,0,.55)"; c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.stroke();
}
function aimColor(p) { const r = Math.round(60 + 195 * p), g = Math.round(230 - 120 * Math.max(0, p - 0.5) * 2); return `rgb(${r},${g},70)`; }
function drawAim(c, b, ptr) {
  const dx = b.x - ptr.x, dy = b.y - ptr.y, dist = Math.hypot(dx, dy);
  const p = clamp(dist / MAX_DRAG, 0, 1);
  if (dist < 12) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(b.x, b.y, b.r + 10, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); return; }
  const ux = dx / dist, uy = dy / dist, len = 34 + p * 190, col = aimColor(p);
  c.save();
  // linha de puxar (do botão até o dedo)
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3; c.setLineDash([4, 7]);
  c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - ux * Math.min(dist, MAX_DRAG), b.y - uy * Math.min(dist, MAX_DRAG)); c.stroke(); c.setLineDash([]);
  // seta de lançamento
  const sx = b.x + ux * (b.r + 4), sy = b.y + uy * (b.r + 4), ex = b.x + ux * (b.r + len), ey = b.y + uy * (b.r + len);
  const nx = -uy, ny = ux, hw = 11 + p * 8;
  c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 8;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(sx + nx * 4, sy + ny * 4); c.lineTo(ex - ux * 22 + nx * 5 + nx * p * 2, ey - uy * 22 + ny * 5 + ny * p * 2);
  c.lineTo(ex - ux * 22 + nx * hw, ey - uy * 22 + ny * hw); c.lineTo(ex, ey);
  c.lineTo(ex - ux * 22 - nx * hw, ey - uy * 22 - ny * hw); c.lineTo(ex - ux * 22 - nx * 5 - nx * p * 2, ey - uy * 22 - ny * 5 - ny * p * 2);
  c.lineTo(sx - nx * 4, sy - ny * 4); c.closePath(); c.fill();
  c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.85)"; c.stroke();
  c.restore();
  // medidor de força
  c.lineWidth = 5; c.strokeStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.arc(b.x, b.y, b.r + 11, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = col; c.beginPath(); c.arc(b.x, b.y, b.r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); c.stroke();
}

let lastDraw = 0;
function render(match, ptr, time) {
  cx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  cx.fillStyle = "#0b1a10"; cx.fillRect(0, 0, view.w, view.h);
  if (!match) return;
  cx.save();
  cx.translate(view.cx, view.cy); cx.rotate(view.rot); cx.scale(view.scale, view.scale); cx.translate(-FW / 2, -FH / 2);
  drawPitch(cx);
  const W = match.W, T = match.teams;
  const aimables = match.aimables(), aimBody = match.aim ? match.aim.body : null;
  for (const b of W.bodies) {
    if (b.type === "k") drawKeeper(cx, b, T[b.team]);
  }
  for (const b of W.bodies) {
    if (b.type === "b") drawButton(cx, b, T[b.team], aimables.includes(b) && !aimBody, time);
  }
  const ball = ballOf(W); if (ball) drawBall(cx, ball);
  if (aimBody) drawAim(cx, aimBody, match.aim);
  // confete
  for (const p of match.particles) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = clamp((p.life - p.t) * 1.5, 0, 1); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
  cx.restore();
}
