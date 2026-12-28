"use strict";
/* Partida: turnos, regras, relógio, prorrogação, morte súbita e pênaltis */
/* =========================================================
   PARTIDA — turnos, regras, relógio, gols, prorrogação e pênaltis
   ========================================================= */
const FORM = {
  1: [[0.30, 0.50]],
  2: [[0.22, 0.33], [0.22, 0.67]],
  3: [[0.17, 0.50], [0.33, 0.27], [0.33, 0.73]],
  4: [[0.16, 0.30], [0.16, 0.70], [0.34, 0.27], [0.34, 0.73]],
  5: [[0.13, 0.50], [0.25, 0.25], [0.25, 0.75], [0.38, 0.34], [0.38, 0.66]]
};
const EXTRA_TIME = 60;
const PEN_X = FW - 130;

class Match {
  constructor(cfg) {
    this.cfg = cfg;
    this.teams = cfg.t.map((id, i) => dressed(id, cfg.kits && cfg.kits[i]));
    this.score = [0, 0];
    this.phase = "reg";
    this.timeLeft = cfg.dur;
    this.timeUp = false;
    this.state = "intro"; this.stateT = 0; this.moveT = 0;
    this.turn = cfg.kick != null ? cfg.kick : (Math.random() < 0.5 ? 0 : 1);
    this.kickoff = this.turn;
    this.paused = false; this.ended = false; this.endT = 0;
    this.acc = 0; this.keeperT = 0; this.simMs = 0;
    this.ai = null; this.aim = null; this.particles = [];
    this.banner = null; this.pen = null; this.penInfo = null;
    this.buildWorld();
    this.setBanner("Começa o jogo!", "Saída de bola: " + this.teams[this.turn].name, 1.3);
    sfx.whistle();
  }
  get ctrl() { return this.cfg.ctrl; }
  setBanner(text, sub, dur, kind) { this.banner = { text, sub: sub || "", t: 0, dur: dur || 1.5, kind: kind || "" }; }

  buildWorld() {
    const bodies = [mkBody("ball", FW / 2, CY, -1)];
    for (let s = 0; s < 2; s++) {
      FORM[this.cfg.qty].forEach((f, i) => bodies.push(mkBody("b", s === 0 ? f[0] * FW : FW - f[0] * FW, f[1] * FH, s, { team: s, idx: i })));
      if (this.cfg.gk === 0) continue;                 // partida sem goleiro
      const k = mkBody("k", s === 0 ? KEEP_X : FW - KEEP_X, CY, s, { team: s });
      if (this.ctrl[s] === "human" && this.cfg.kmanual[s]) k.auto = false; else applyKeeper(k, this.cfg.diff, this.teams[s].skill);
      bodies.push(k);
    }
    this.W = newWorld(bodies); this.W.log = true;
    this.placeFormation();
  }
  placeFormation() {
    let n = [0, 0];
    for (const b of this.W.bodies) {
      if (b.type === "ball") { b.x = FW / 2; b.y = CY; }
      else if (b.type === "b") { const f = FORM[this.cfg.qty][b.idx]; b.x = b.side === 0 ? f[0] * FW : FW - f[0] * FW; b.y = f[1] * FH; }
      else { b.y = CY; b.ty = CY; b.vy = 0; }
      if (b.type !== "k") { b.vx = 0; b.vy = 0; }
    }
  }
  get ball() { return ballOf(this.W); }
  buttons(side) { return this.W.bodies.filter(b => b.type === "b" && b.side === side); }
  keeper(team) { return this.W.bodies.find(b => b.type === "k" && b.team === team); }

  /* quem pode mexer agora (para a entrada de toque) */
  aimSide() {
    if (this.paused || this.ended) return -1;
    if (this.state === "turn" && this.ctrl[this.turn] === "human" && (this.local == null || this.local === this.turn)) return this.turn;
    if (this.state === "penAim" && this.ctrl[this.pen.sh] === "human" && (this.local == null || this.local === this.pen.sh)) return this.pen.sh;
    return -1;
  }
  aimables() {
    const s = this.aimSide(); if (s < 0) return [];
    if (this.state === "penAim") return this.W.bodies.filter(b => b.type === "b");
    return this.buttons(s);
  }

  /* a jogada: o botão recebe velocidade e o turno só termina quando tudo parar */
  flick(body, ang, power01) {
    if (this.state !== "turn" && this.state !== "penAim") return false;
    const v = clamp(power01, 0, 1) * MAX_LAUNCH * S.power;
    body.vx = Math.cos(ang) * v; body.vy = Math.sin(ang) * v;
    this.ai = null; this.aim = null;
    if (this.state === "penAim") { this.state = "penMove"; for (const k of this.W.bodies) if (k.type === "k") k.armed = true; }
    else this.state = "moving";
    this.stateT = 0; this.moveT = 0;
    sfx.hit(300 + v * 0.5);
    return true;
  }

  update(dtReal) {
    if (this.paused || this.ended && this.state !== "over") return;
    // relógio e animações usam o tempo real (limitado a 0,5 s); a física usa fatias menores para ficar estável
    const dt = Math.min(dtReal, 0.5), dtPhys = Math.min(dtReal, 0.1);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
    this.updateParticles(dt);
    if (this.state === "over") { this.endT += dt; if (this.endT > 1.6 && !this.reported) { this.reported = true; this.cfg.onEnd && this.cfg.onEnd(this.result); } return; }

    this.simMs += dt * 1000;
    this.acc += dtPhys * S.speed;
    let n = 0;
    while (this.acc >= STEP && n < 14) { this.stepPhysics(); this.acc -= STEP; n++; }
    if (n >= 14) this.acc = 0;
    this.processEvents();
    this.stateT += dt;

    // relógio: conta tempo real, só enquanto a bola está em jogo
    if ((this.state === "turn" || this.state === "moving") && (this.phase === "reg" || this.phase === "extra")) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.timeUp = true; if (this.state === "turn") { this.ai = null; this.aim = null; this.endRegulation(); return; } }
    }
    this.machine(dt);
  }

  stepPhysics() {
    const W = this.W, pens = this.phase === "pens";
    this.keeperT += STEP;
    if (this.keeperT > 0.35) {
      this.keeperT = 0;
      for (const k of W.bodies) if (k.type === "k" && k.auto) k.err = (Math.random() * 2 - 1) * (k.errMax || 0);
    }
    for (const k of W.bodies) if (k.type === "k" && (!pens || k.armed)) keeperThink(W, k, STEP);
    physStep(W, STEP);
    if (this.state === "moving" || this.state === "turn") {
      const g = goalCheck(W); if (g >= 0) this.onGoal(g);
    } else if (this.state === "penMove") {
      const g = goalCheck(W); if (g === 1) this.penResult(true);
    }
  }
  processEvents() {
    const ev = this.W.ev; let cnt = 0;
    for (const e of ev) {
      if (cnt > 4) break;
      if (e.t === "hit" && e.imp > 40) { sfx.hit(e.imp); cnt++; if (e.imp > 500) vibrate(8); }
      else if (e.t === "wall" && e.imp > 120) { sfx.wall(e.imp); cnt++; }
      else if (e.t === "post") { sfx.post(); vibrate(15); cnt++; }
    }
    ev.length = 0;
  }

  machine(dt) {
    switch (this.state) {
      case "intro": if (this.stateT > 1.3) { this.state = "turn"; this.stateT = 0; } break;
      case "turn": this.runAI(); break;
      case "moving": {
        this.moveT += dt;
        if (this.moveT > 5.5) this.W.brake = true;
        if (this.moveT > 8) { for (const b of this.W.bodies) if (b.type !== "k") { b.vx = 0; b.vy = 0; } }
        if (this.moveT > 0.3 && settled(this.W)) this.afterMove();
        break;
      }
      case "goal":
        if (this.stateT > 2.2) {
          if (this.phase === "sudden" || (TIE_RULE === "penalties" && this.phase === "extra")) return this.endMatch();      // gol decisivo
          if (this.timeUp) return this.endRegulation();
          this.resetKickoff(this.kickoffNext);
        }
        break;
      case "penIntro": if (this.stateT > 1.6) this.penSetup(); break;
      case "penAim": this.runAI(); break;
      case "penMove": {
        this.moveT += dt;
        if ((this.moveT > 0.4 && settled(this.W)) || this.moveT > 3.6) this.penResult(false);
        break;
      }
      case "penResult": if (this.stateT > 1.7) this.penNext(); break;
    }
  }

  afterMove() {
    this.W.brake = false;
    if (this.timeUp) return this.endRegulation();
    this.turn = 1 - this.turn; this.state = "turn"; this.stateT = 0;
  }
  resetKickoff(side) {
    this.placeFormation(); this.W.brake = false;
    this.turn = side; this.state = "turn"; this.stateT = 0; this.ai = null;
  }

  onGoal(vacated) {
    const scorer = 1 - vacated;
    this.score[scorer]++;
    this.state = "goal"; this.stateT = 0;
    this.kickoffNext = vacated;
    this.setBanner("GOL!", this.teams[scorer].name, 2.0, "goal");
    this.spawnConfetti(scorer, vacated);
    sfx.goal(); vibrate([60, 40, 120]);
    this.ai = null; this.aim = null;
  }

  /* ---------- fim do tempo, prorrogação, pênaltis (esquece isso ai parça...)---------- */
  endRegulation() {
    this.ai = null; this.aim = null;
    const tie = this.total(0) === this.total(1);
    if (tie && this.cfg.needWinner && TIE_RULE === "suddenDeath") {
      if (this.phase === "reg") {
        this.phase = "extra"; this.timeLeft = EXTRA_TIME; this.timeUp = false; this.wentExtra = true;
        this.setBanner("Prorrogação", "1 minuto de jogo", 2.2);
      } else {
        this.phase = "sudden"; this.timeLeft = 0; this.timeUp = false; this.wentSudden = true;
        this.setBanner("⚡ MORTE SÚBITA", "O próximo gol decide!", 2.6);
      }
      sfx.whistle(); this.resetKickoff(Math.random() < 0.5 ? 0 : 1); return;
    }
    if (tie && this.cfg.needWinner) {          // regra antiga (TIE_RULE = "penalties")
      if (this.phase === "reg" && this.cfg.extra) {
        this.phase = "extra"; this.timeLeft = EXTRA_TIME; this.timeUp = false;
        this.setBanner("Prorrogação", "Gol de ouro: quem marcar primeiro vence", 2.2);
        sfx.whistle(); this.resetKickoff(Math.random() < 0.5 ? 0 : 1); return;
      }
      return this.startPens();
    }
    this.endMatch();
  }
  endMatch(forcedWinner) {
    this.ended = true; this.state = "over"; this.stateT = 0; this.endT = 0;
    const pen = this.pen ? this.pen.sc.slice() : null;
    let winner = -1;
    if (pen) winner = pen[0] > pen[1] ? 0 : 1;
    else if (this.total(0) !== this.total(1) && (this.cfg.needWinner || !this.cfg.agg)) winner = this.total(0) > this.total(1) ? 0 : 1;
    this.result = { score: this.score.slice(), pen, winner, et: !!this.wentExtra, sd: !!this.wentSudden };
    this.setBanner("Fim de jogo", winner >= 0 ? "Vitória: " + this.teams[winner].name : "Empate", 1.6);
    sfx.whistle(); if (winner >= 0) sfx.win();
  }
  startPens() {
    this.phase = "pens"; this.state = "penIntro"; this.stateT = 0;
    this.pen = { sh: Math.random() < 0.5 ? 0 : 1, kicks: [[], []], n: [0, 0], sc: [0, 0] };
    this.setBanner("Disputa de pênaltis", this.score[0] + " × " + this.score[1], 1.6);
    sfx.whistle();
  }
  penSetup() {
    const sh = this.pen.sh, df = 1 - sh;
    const ball = mkBody("ball", PEN_X, CY, -1);
    const shooter = mkBody("b", PEN_X - 110, CY, sh, { team: sh });
    const k = mkBody("k", FW - KEEP_X, CY, 1, { team: df });
    if (this.ctrl[df] === "human" && this.cfg.kmanual[df]) k.auto = false; else applyKeeper(k, this.cfg.diff, this.teams[df].skill);
    k.armed = false;
    if (k.auto) k.spd *= 1.9;          // no pênalti o goleiro "se joga"
    this.W = newWorld([ball, shooter, k]); this.W.log = true;
    this.state = "penAim"; this.stateT = 0; this.moveT = 0; this.ai = null;
  }
  penResult(goal) {
    if (this.state !== "penMove") return;
    const sh = this.pen.sh;
    this.pen.kicks[sh].push(goal ? "g" : "x");
    if (goal) { this.pen.sc[sh]++; this.setBanner("GOL!", this.teams[sh].name, 1.6, "goal"); sfx.goal(); vibrate([50, 30, 90]); this.spawnConfetti(sh, 1 - sh); }
    else { this.setBanner("Defendeu!", "", 1.5); sfx.miss(); }
    this.state = "penResult"; this.stateT = 0;
  }
  penNext() {
    const p = this.pen, sh = p.sh;
    p.n[sh]++;
    const [a, b] = p.sc, [na, nb] = p.n;
    let done = false;
    if (na === nb && na >= 5 && a !== b) done = true;
    else if (na <= 5 && nb <= 5 && (a > b + (5 - nb) || b > a + (5 - na))) done = true;
    if (!done && na >= 25 && na === nb) { if (a === b) p.sc[Math.random() < 0.5 ? 0 : 1]++; done = true; }
    if (done) return this.endMatch();
    p.sh = 1 - sh; this.penSetup();
  }

  /* ---------- IA ---------- */
  runAI() {
    const side = this.state === "penAim" ? this.pen.sh : this.turn;
    if (this.ctrl[side] !== "ai") return;
    if (!this.ai) {
      const L = AI_LEVELS[this.cfg.diff] || AI_LEVELS.medium, skill = this.teams[side].skill;
      const shooter = this.state === "penAim" ? this.W.bodies.find(b => b.type === "b") : null;
      this.ai = { gen: aiPlan(this.W, side, this.cfg.diff, skill, S.power, shooter), t0: this.simMs, wait: rnd(L.think[0], L.think[1]), res: null };
    }
    const a = this.ai, t0 = performance.now();
    while (!a.res && performance.now() - t0 < 7) { const r = a.gen.next(); if (r.done) { a.res = r.value; break; } }
    if (a.res && this.simMs - a.t0 >= a.wait) {
      const body = this.W.bodies[a.res.i];
      this.flick(body, a.res.ang, a.res.p);
    }
  }

  /* ---------- efeitos ---------- */
  spawnConfetti(scorer, vacated) {
    const t = this.teams[scorer], cols = [t.c1, t.c2, t.c3 || "#fff", "#ffd24a"];
    const gx = vacated === 0 ? 0 : FW;
    for (let i = 0; i < 70; i++) this.particles.push({ x: gx + (vacated === 0 ? 30 : -30), y: CY + rnd(-90, 90), vx: rnd(-250, 250) + (vacated === 0 ? 220 : -220), vy: rnd(-380, 120), life: rnd(1.4, 2.4), t: 0, c: pick(cols), s: rnd(5, 10), r: rnd(0, 6) });
  }
  updateParticles(dt) {
    for (const p of this.particles) { p.t += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 8; }
    this.particles = this.particles.filter(p => p.t < p.life);
  }
  /* para HUD */
  /* gols somados ao jogo de ida, quando houver */
  total(i) { return this.score[i] + (this.cfg.agg ? this.cfg.agg[i] : 0); }
  periodLabel() { const agg = this.cfg.agg ? "Agr. " + this.total(0) + "×" + this.total(1) : ""; return this.phase === "reg" && agg ? agg : this.phase === "sudden" ? "Morte súbita" : this.phase === "extra" ? "Prorrogação" : this.phase === "pens" ? "Pênaltis" : ""; }
  setPaused(p) { this.paused = p; }
}
