"use strict";
/* Inteligência artificial */
/* =========================================================
   INTELIGÊNCIA ARTIFICIAL
   A IA joga com as mesmas regras e a mesma física do jogador: ela testa cada jogada
   numa cópia do jogo (simulação) e só então "puxa" o botão, com um pouco de erro.
   Nunca teletransporta botões nem mexe na bola.
   ========================================================= */
const AI_LEVELS = {
  easy:   { near: 0, btns: 2, deltas: [-18, 0, 18], powers: [0.6, 0.9], shots: [0], shotPowers: [0.8], clears: false, jit: false, ang: 13, pow: 0.28, topN: 6, ksp: 110, kreact: 0.45, kerr: 75, think: [800, 1500] },
  medium: { near: 2, btns: 2, deltas: [-16, 0, 16], powers: [0.8, 1], shots: [-0.6, 0, 0.6], shotPowers: [1], clears: true, jit: false, ang: 5, pow: 0.10, topN: 2, ksp: 150, kreact: 0.7, kerr: 42, think: [450, 900] },
  hard:   { near: 2, btns: 3, deltas: [-20, -10, 0, 10, 20], powers: [0.7, 1], shots: [-0.8, -0.4, 0, 0.4, 0.8], shotPowers: [0.9, 1], clears: true, jit: true, ang: 1.6, pow: 0.035, topN: 1, ksp: 200, kreact: 0.95, kerr: 20, think: [300, 700] }
};
const AI_DT = 1 / 120;
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
const skillMul = sk => 1.45 - 0.22 * ((sk || 3) - 1);       // habilidade do time: 1 (erra mais) a 5 (erra menos)

function keeperParams(level, skill) {
  const L = AI_LEVELS[level] || AI_LEVELS.medium, m = skillMul(skill);
  return { spd: L.ksp * (0.85 + 0.06 * (skill || 3)), react: L.kreact, err: L.kerr * m };
}
function applyKeeper(k, level, skill) {
  const p = keeperParams(level, skill);
  k.spd = p.spd; k.react = p.react; k.errMax = p.err; k.err = 0; k.auto = true;
}

/* roda uma jogada numa cópia do jogo e devolve a pontuação (da perspectiva de "side") */
function simulate(W, bodyIdx, ang, power, side, pw, penMode) {
  const S2 = cloneWorld(W), bodies = S2.bodies;
  for (const b of bodies) b.touch = false;
  const mover = bodies[bodyIdx], ball = ballOf(S2);
  const v = power * MAX_LAUNCH * pw;
  mover.vx = Math.cos(ang) * v; mover.vy = Math.sin(ang) * v;
  for (const b of bodies) if (b.type === "k") { b.armed = true; b.err = (Math.random() * 2 - 1) * (b.errMax || 0); }
  let t = 0, goal = -1;
  const lim = penMode ? 3.0 : 3.4;
  let n = 0;
  while (t < lim) {
    if ((n & 3) === 0) for (let i = 0; i < bodies.length; i++) if (bodies[i].type === "k" && (!penMode || bodies[i].armed)) keeperThink(S2, bodies[i], AI_DT * 4);
    physStep(S2, AI_DT); t += AI_DT; n++;
    if ((n & 3) === 0) { goal = goalCheck(S2); if (goal >= 0) break; if (t > 0.4 && maxSpeed(S2) < 40) break; }
  }
  if (goal < 0) goal = goalCheck(S2);
  if (penMode) return goal === 1 ? 100000 - t * 100 : (ball.touch ? -50 : -200);
  const opp = 1 - side;
  if (goal >= 0) return goal === opp ? 100000 - t * 50 : -100000;
  const myGoalX = side === 0 ? 0 : FW, oppGoalX = side === 0 ? FW : 0;
  const progress = (side === 0 ? ball.x : FW - ball.x) / FW;
  let s = progress * 420;
  s -= Math.max(0, 1 - Math.hypot(ball.x - myGoalX, ball.y - CY) / 360) * 320;
  s += Math.max(0, 1 - Math.hypot(ball.x - oppGoalX, ball.y - CY) / 360) * 240;
  let dm = 1e9, dop = 1e9;
  for (const b of bodies) if (b.type === "b") { const d = Math.hypot(b.x - ball.x, b.y - ball.y); if (b.side === side) { if (d < dm) dm = d; } else if (d < dop) dop = d; }
  s += (dop - dm) * 0.35;
  if (!ball.touch) s -= 160;
  return s;
}

/* planejamento em "fatias" (generator) para não travar a tela */
function* aiPlan(W, side, level, skill, pw, penShooter) {
  const L = AI_LEVELS[level] || AI_LEVELS.medium, m = skillMul(skill);
  const ball = ballOf(W);
  const mine = [];
  W.bodies.forEach((b, i) => { if (b.type === "b" && b.side === side && (penShooter == null || b === penShooter)) mine.push(i); });
  let idxs;
  if (penShooter) idxs = mine;
  else {
    const byDist = mine.slice().sort((x, y) => Math.hypot(W.bodies[x].x - ball.x, W.bodies[x].y - ball.y) - Math.hypot(W.bodies[y].x - ball.x, W.bodies[y].y - ball.y));
    idxs = byDist.slice(0, L.near || 0);
    const rest = shuffle(byDist.slice(L.near || 0));
    while (idxs.length < Math.min(L.btns, mine.length) && rest.length) idxs.push(rest.pop());
  }
  const cands = [];
  for (const i of idxs) {
    const b = W.bodies[i];
    const base = penShooter ? Math.atan2(CY - b.y, (FW - 0) - b.x) : Math.atan2(ball.y - b.y, ball.x - b.x);
    const deltas = penShooter ? [-20, -15, -10, -6, -3, 0, 3, 6, 10, 15, 20] : L.deltas;
    for (const d of deltas) for (const p of L.powers) cands.push({ i, ang: base + d * Math.PI / 180, p });
    if (!penShooter && L.shots) {
      const goalX = side === 0 ? FW : 0;
      for (const k of L.shots) {
        const tx = goalX, ty = CY + k * GH * 0.85;
        const dx = tx - ball.x, dy = ty - ball.y, dl = Math.hypot(dx, dy) || 1;
        const px = ball.x - dx / dl * (R_BTN + R_BALL), py = ball.y - dy / dl * (R_BTN + R_BALL);
        const ang = Math.atan2(py - b.y, px - b.x);
        for (const p of L.shotPowers) { cands.push({ i, ang, p }); if (L.jit) cands.push({ i, ang: ang + 0.025, p }, { i, ang: ang - 0.025, p }); }
      }
      // chutão de alívio: manda a bola para longe do próprio gol
      const clearX = side === 0 ? FW * 0.75 : FW * 0.25;
      if (L.clears) for (const ty of [FH * 0.15, CY, FH * 0.85]) {
        const dx = clearX - ball.x, dy = ty - ball.y, dl = Math.hypot(dx, dy) || 1;
        const px = ball.x - dx / dl * (R_BTN + R_BALL), py = ball.y - dy / dl * (R_BTN + R_BALL);
        cands.push({ i, ang: Math.atan2(py - b.y, px - b.x), p: 1 });
      }
    }
  }
  shuffle(cands);
  const scored = [];
  for (const c of cands) {
    scored.push({ s: simulate(W, c.i, c.ang, c.p, side, pw, !!penShooter), c });
    yield;
  }
  scored.sort((a, b) => b.s - a.s);
  const choice = scored[Math.min(scored.length - 1, (Math.random() * L.topN) | 0)] || scored[0];
  const c = choice.c;
  return { i: c.i, s: choice.s, n: scored.length, ang: c.ang + gauss() * L.ang * m * Math.PI / 180, p: clamp(c.p * (1 + gauss() * L.pow * m), 0.25, 1) };
}
