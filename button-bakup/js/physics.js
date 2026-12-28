"use strict";
/* Física e goleiro automático */
/* =========================================================
   FÍSICA — o mesmo motor é usado pelo jogador, pela IA (nas simulações) e pelos pênaltis
   ========================================================= */
const FW = 1000, FH = 640, CY = FH / 2;      // campo (unidades do jogo)
const GH = 120;                                 // meia abertura do gol
const GD = 50;                                  // profundidade da rede
const R_BTN = 26, R_BALL = 11, POST_R = 5;
const KEEP_L = 26, KEEP_R = 9, KEEP_X = 24;
const STEP = 1 / 240;                           // passo fixo da física
const MAX_DRAG = 130, MAX_LAUNCH = 1500;
const SETTLE_V = 7;

const MAT = {
  btn:  { m: 4,   fk: 1.7,  fc: 32, e: 0.82, vmax: 1800 },
  ball: { m: 1,   fk: 1.45, fc: 44, e: 0.90, vmax: 1900 }
};
const POSTS = [[0, CY - GH], [0, CY + GH], [FW, CY - GH], [FW, CY + GH]];

function mkBody(type, x, y, side, extra) {
  const base = type === "ball" ? MAT.ball : MAT.btn;
  const b = { type, x, y, vx: 0, vy: 0, r: type === "ball" ? R_BALL : R_BTN, m: base.m, fk: base.fk, fc: base.fc, e: base.e, vmax: base.vmax, side, rot: 0 };
  if (type === "k") { b.r = KEEP_R; b.L = KEEP_L; b.m = 1e6; b.ty = y; b.spd = 380; b.auto = true; b.react = 0.8; b.err = 0; }
  return Object.assign(b, extra || {});
}
function newWorld(bodies) { return { bodies, ev: [], brake: false, log: false }; }
function cloneWorld(W) { return { bodies: W.bodies.map(b => Object.assign({}, b)), ev: [], brake: W.brake, log: false }; }
const ballOf = W => W.bodies.find(b => b.type === "ball");

/* colisão círculo × círculo (massas diferentes, restituição, correção de posição) */
function colCircles(W, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
  const ia = 1 / a.m, ib = 1 / b.m, s = ia + ib, ov = rr - d;
  a.x -= nx * ov * ia / s; a.y -= ny * ov * ia / s;
  b.x += nx * ov * ib / s; b.y += ny * ov * ib / s;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const e = (a.type === "ball" || b.type === "ball") ? 0.9 : 0.82;
    const j = -(1 + e) * vn / s;
    a.vx -= j * ia * nx; a.vy -= j * ia * ny;
    b.vx += j * ib * nx; b.vy += j * ib * ny;
    if (W.log) W.ev.push({ t: "hit", a, b, imp: -vn });
    a.touch = b.touch = true;
    if (a.type === "ball") W.lastBall = b; else if (b.type === "ball") W.lastBall = a;
  }
}
/* colisão com o goleiro (barra que desliza; imóvel nas outras direções) */
function colKeeper(W, k, c) {
  const cy = clamp(c.y, k.y - k.L, k.y + k.L), dx = c.x - k.x, dy = c.y - cy, rr = c.r + k.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  let d = Math.sqrt(d2), nx, ny;
  if (d < 1e-6) { nx = k.side === 0 ? 1 : -1; ny = 0; d = 0; } else { nx = dx / d; ny = dy / d; }
  c.x += nx * (rr - d); c.y += ny * (rr - d);
  const rvx = c.vx, rvy = c.vy - k.vy, vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const e = c.type === "ball" ? 0.55 : 0.6;
    c.vx += -(1 + e) * vn * nx; c.vy += -(1 + e) * vn * ny;
    if (W.log) W.ev.push({ t: "hit", a: k, b: c, imp: -vn });
    c.touch = true; if (c.type === "ball") W.lastBall = k;
  }
}
function colPost(W, c, px, py) {
  const dx = c.x - px, dy = c.y - py, rr = c.r + POST_R, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
  c.x += nx * (rr - d); c.y += ny * (rr - d);
  const vn = c.vx * nx + c.vy * ny;
  if (vn < 0) { c.vx -= 1.7 * vn * nx; c.vy -= 1.7 * vn * ny; if (W.log) W.ev.push({ t: "post", a: c, imp: -vn }); }
}
function wallBody(W, b) {
  const r = b.r;
  if (b.type !== "ball") {
    if (b.x < r) { b.x = r; if (b.vx < 0) b.vx *= -0.8; }
    if (b.x > FW - r) { b.x = FW - r; if (b.vx > 0) b.vx *= -0.8; }
    if (b.y < r) { b.y = r; if (b.vy < 0) b.vy *= -0.8; }
    if (b.y > FH - r) { b.y = FH - r; if (b.vy > 0) b.vy *= -0.8; }
    return;
  }
  const e = 0.86;
  if (b.y < r && (b.x > -1 && b.x < FW + 1)) { b.y = r; if (b.vy < 0) { b.vy *= -e; if (W.log) W.ev.push({ t: "wall", imp: -b.vy }); } }
  if (b.y > FH - r && (b.x > -1 && b.x < FW + 1)) { b.y = FH - r; if (b.vy > 0) { b.vy *= -e; if (W.log) W.ev.push({ t: "wall", imp: b.vy }); } }
  for (let s = 0; s < 2; s++) {
    const u = s === 0 ? b.x : FW - b.x;
    let vu = s === 0 ? b.vx : -b.vx;
    let nu = u, changed = false;
    if (u < 0) {                                    // bola dentro da rede
      if (u < -GD + r) { nu = -GD + r; if (vu < 0) { vu *= -0.2; changed = true; } else changed = true; }
      const lo = CY - GH + r, hi = CY + GH - r;
      if (b.y < lo) { b.y = lo; if (b.vy < 0) b.vy *= -0.25; }
      if (b.y > hi) { b.y = hi; if (b.vy > 0) b.vy *= -0.25; }
      if (b.y < CY - GH || b.y > CY + GH) { /* garantia */ }
    } else if (u < r && Math.abs(b.y - CY) >= GH) { // linha de fundo fora da boca do gol
      nu = r; if (vu < 0) { vu *= -e; if (W.log) W.ev.push({ t: "wall", imp: -vu }); } changed = true;
    }
    if (changed) { if (s === 0) { b.x = nu; b.vx = vu; } else { b.x = FW - nu; b.vx = -vu; } }
  }
}

function physStep(W, dt) {
  const B = W.bodies, n = B.length;
  for (let i = 0; i < n; i++) {
    const b = B[i];
    if (b.type === "k") {
      const lo = CY - GH + b.L * 0.95, hi = CY + GH - b.L * 0.95;
      const ty = clamp(b.ty, lo, hi);
      let dy = ty - b.y; const mv = b.spd * dt;
      if (dy > mv) dy = mv; else if (dy < -mv) dy = -mv;
      b.vy = dy / dt; b.y += dy;
      continue;
    }
    const sp2 = b.vx * b.vx + b.vy * b.vy;
    if (sp2 > 0) {
      const sp = Math.sqrt(sp2);
      if (b._dt !== dt) { b._dt = dt; b.d1 = Math.exp(-b.fk * dt); b.d2 = Math.exp(-b.fk * 1.7 * dt); }
      let ns = sp * (sp < 150 ? b.d2 : b.d1) - b.fc * (sp < 70 ? 3.2 : 1) * dt;
      if (W.brake) ns *= 0.94;
      if (ns < 2.5) ns = 0;
      const f = ns / sp; b.vx *= f; b.vy *= f;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.type === "ball") b.rot += Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt / b.r;
  }
  for (let i = 0; i < n; i++) {
    const a = B[i]; if (a.type === "k") continue;
    for (let j = i + 1; j < n; j++) { const c = B[j]; if (c.type !== "k") colCircles(W, a, c); }
  }
  for (let i = 0; i < n; i++) {
    const k = B[i]; if (k.type !== "k") continue;
    for (let j = 0; j < n; j++) { const c = B[j]; if (c.type !== "k") colKeeper(W, k, c); }
  }
  for (let i = 0; i < n; i++) {
    const b = B[i]; if (b.type === "k") continue;
    if (b.type === "ball") for (let p = 0; p < 4; p++) colPost(W, b, POSTS[p][0], POSTS[p][1]);
    wallBody(W, b);
    const sq = b.vx * b.vx + b.vy * b.vy;
    if (sq > b.vmax * b.vmax) { const f = b.vmax / Math.sqrt(sq); b.vx *= f; b.vy *= f; }
  }
}
/* gol: devolve o lado do GOL que foi vazado (0 = esquerdo, 1 = direito) ou -1 */
function goalCheck(W) {
  const b = ballOf(W);
  if (!b || Math.abs(b.y - CY) >= GH - 2) return -1;
  if (b.x < -2) return 0;
  if (b.x > FW + 2) return 1;
  return -1;
}
function maxSpeed(W) { let m = 0; for (const b of W.bodies) if (b.type !== "k") { const s = b.vx * b.vx + b.vy * b.vy; if (s > m) m = s; } return Math.sqrt(m); }
const settled = W => { const L = SETTLE_V * SETTLE_V; for (const b of W.bodies) if (b.type !== "k" && b.vx * b.vx + b.vy * b.vy >= L) return false; return true; };

/* ---------- goleiro automático (mesma lógica para humano e IA) ---------- */
function keeperThink(W, k, dt) {
  if (!k.auto) return;
  const b = ballOf(W); if (!b) return;
  const dir = k.side === 0 ? -1 : 1;              // sentido da bola em direção ao gol dele
  const kx = k.x; let target;
  const towards = b.vx * dir > 40;
  if (towards) {
    const t = (kx - b.x) / b.vx;
    let y = b.y + b.vy * t;
    y = Math.abs(((y % (2 * FH)) + 2 * FH) % (2 * FH));  // reflexão nas laterais
    if (y > FH) y = 2 * FH - y;
    target = y + k.err;
  } else {
    const near = Math.abs(b.x - kx) < FW * 0.4 ? 0.8 : 0.35;
    target = CY + (b.y - CY) * near + k.err * 0.4;
  }
  k.ty += (target - k.ty) * Math.min(1, dt * 14 * k.react);
}
