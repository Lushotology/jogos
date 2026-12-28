"use strict";
/* Campeonatos: pontos corridos, grupos e mata-mata */
/* =========================================================
   CAMPEONATOS — pontos corridos, fase de grupos e mata-mata
   Tudo é guardado em um objeto simples (JSON), então dá para salvar e continuar depois.
   ========================================================= */
const Champ = (() => {
  const fix = (a, b, extra) => Object.assign({ a, b, done: false, ga: 0, gb: 0, pa: null, pb: null, w: null }, extra || {});
  const poisson = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
  const sk = id => TEAMS[id].skill;
  /* definição do campeonato: fixa (COMPS) ou guardada no próprio save (torneio criado e carreira) */
  const compOf = st => st.def || COMP_BY_ID[st.comp];

  function simScore(a, b) {
    const d = sk(a) - sk(b);
    return [poisson(clamp(1.15 * (1 + 0.17 * d), 0.35, 2.7)), poisson(clamp(1.15 * (1 - 0.17 * d), 0.35, 2.7))];
  }
  function simPens(a, b) {
    const pa = 0.5 + (sk(a) - sk(b)) * 0.04;
    let A = 0, B = 0;
    for (let i = 0; i < 5; i++) { if (Math.random() < 0.75 + (pa - 0.5)) A++; if (Math.random() < 0.75 - (pa - 0.5)) B++; }
    while (A === B) { if (Math.random() < pa) A++; else B++; }
    return [A, B];
  }
  /* calendário de pontos corridos (método do círculo) */
  function roundRobin(teams, dbl) {
    const t = teams.slice(); if (t.length % 2) t.push(null);
    const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const m = [];
      for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) m.push(r % 2 ? fix(b, a) : fix(a, b)); }
      rounds.push(m);
      t.splice(1, 0, t.pop());
    }
    if (dbl) rounds.slice().forEach(rd => rounds.push(rd.map(f => fix(f.b, f.a))));
    return rounds;
  }
  function koName(n) { return n === 2 ? "Final" : n === 4 ? "Semifinais" : n === 8 ? "Quartas de final" : n === 16 ? "Oitavas de final" : n === 32 ? "16 avos de final" : "Fase " + n; }
  function koRound(list, legs) {      // list: ids (ou null para folga), em pares consecutivos; a final é sempre jogo único
    const ties = [];
    for (let i = 0; i < list.length; i += 2) {
      const a = list[i], b = list[i + 1];
      const f = fix(a, b, { ko: true });
      if (!a || !b) { f.done = true; f.w = a || b; }
      else if (legs === 2 && list.length > 2) f.legs = 2;
      ties.push(f);
    }
    return { name: koName(list.length), ties, leg: 1 };
  }
  function pow2(n) { let p = 1; while (p < n) p *= 2; return p; }

  function create(compId, user, opts) {
    const def = typeof compId === "object" ? compId : null;
    const base = def || COMP_BY_ID[compId], fmt = base.formats ? (opts && opts.fmt === 48 ? 48 : 32) : null;
    const c = fmt ? Object.assign({}, base, base.formats[fmt]) : base, st = { v: 1, fmt, comp: base.id, def, user, dbl: !!(opts && opts.dbl), stage: "", userOut: false, champion: null, teams: c.teams.slice() };
    if (c.type === "league" || c.type === "seriec") { st.stage = "league"; st.rounds = roundRobin(c.teams, c.type === "league" && (st.dbl || !!c.dbl)); st.r = 0; }
    else if (c.type === "cup") {
      st.stage = "ko";
      const list = shuffle(c.teams.slice()), size = pow2(list.length);
      const ordered = list.slice().sort((x, y) => sk(y) - sk(x)); // as melhores folgam se faltarem times
      const seeds = ordered.slice(0, size - list.length), rest = shuffle(ordered.slice(size - list.length));
      const arr = [];
      seeds.forEach(s => { arr.push(s, null); });
      for (let i = 0; i < rest.length; i += 2) arr.push(rest[i], rest[i + 1]);
      const pairs = [];
      for (let i = 0; i < arr.length; i += 2) pairs.push([arr[i], arr[i + 1]]);
      st.ko = [koRound(shuffle(pairs).flat(), c.legs)]; st.r = 0;
    } else {                                           // groups
      st.stage = "groups";
      const g = c.groups, pots = [];
      const sorted = c.teams.slice().sort((x, y) => sk(y) - sk(x) || (Math.random() - 0.5));
      for (let p = 0; p < 4; p++) pots.push(shuffle(sorted.slice(p * g, p * g + g)));
      st.groups = [];
      for (let i = 0; i < g; i++) { const tm = c.fixed ? c.fixed[i].slice() : pots.map(p => p[i]); st.groups.push({ teams: tm, rounds: roundRobin(tm, !!c.groupDbl) }); }
      st.r = 0;
    }
    advance(st);
    return st;
  }

  const curFix = st => st.stage === "league" ? st.rounds[st.r] : st.stage === "groups" ? st.groups.flatMap(g => g.rounds[st.r]) : st.stage === "ko" ? st.ko[st.r].ties : [];
  function setResult(f, ga, gb, pa, pb) {
    f.done = true; f.ga = ga; f.gb = gb; f.et = false; f.sd = false; f.pa = pa == null ? null : pa; f.pb = pb == null ? null : pb;
    if (f.ko) f.w = ga > gb ? f.a : ga < gb ? f.b : (pa > pb ? f.a : f.b);
  }
  const extraSim = (a, b) => {          // prorrogação (1 min) e, se continuar empatado, morte súbita
    const d = sk(a) - sk(b), x = poisson(clamp(0.4 * (1 + 0.17 * d), 0.1, 1)), y = poisson(clamp(0.4 * (1 - 0.17 * d), 0.1, 1));
    const sd = x === y, win = Math.random() < clamp(0.5 + d * 0.08, 0.15, 0.85);
    return { x: x + (sd && win ? 1 : 0), y: y + (sd && !win ? 1 : 0), sd };
  };
  function simFix(f) {
    let ga, gb;
    if (f.legs === 2) {
      if (!f.l1) { f.l1 = simScore(f.a, f.b); return; }
      const [hb, ha] = simScore(f.b, f.a); f.l2 = [ha, hb]; ga = f.l1[0] + ha; gb = f.l1[1] + hb;
    } else [ga, gb] = simScore(f.a, f.b);
    if (!f.ko || ga !== gb) return setResult(f, ga, gb);
    if (TIE_RULE === "penalties") { const [pa, pb] = simPens(f.a, f.b); return setResult(f, ga, gb, pa, pb); }
    const e = extraSim(f.a, f.b);
    if (f.l2) { f.l2[0] += e.x; f.l2[1] += e.y; }
    setResult(f, ga + e.x, gb + e.y); f.et = true; f.sd = e.sd;
  }
  /* jogo ainda por fazer na rodada atual (no mata-mata de ida e volta, depende da perna) */
  const pending = (st, f) => !f.done && !(st.stage === "ko" && f.legs === 2 && st.ko[st.r].leg === 1 && f.l1);
  function table(teams, fixes) {
    const T = {}; teams.forEach(t => T[t] = { t, p: 0, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 });
    for (const f of fixes) if (f.done) {
      const A = T[f.a], B = T[f.b]; if (!A || !B) continue;
      A.j++; B.j++; A.gp += f.ga; A.gc += f.gb; B.gp += f.gb; B.gc += f.ga;
      if (f.ga > f.gb) { A.v++; A.p += 3; B.d++; } else if (f.ga < f.gb) { B.v++; B.p += 3; A.d++; } else { A.e++; B.e++; A.p++; B.p++; }
    }
    return Object.values(T).sort((x, y) => y.p - x.p || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || TEAMS[x.t].name.localeCompare(TEAMS[y.t].name));
  }
  const leagueTable = st => table(st.teams, st.rounds.flat());
  const groupTable = (st, g) => table(st.groups[g].teams, st.groups[g].rounds.flat());

  /* 48 seleções: ranking dos terceiros colocados */
  function thirdsTable(st) {
    return st.groups.map((g, i) => Object.assign({ g: i }, groupTable(st, i)[2]))
      .sort((x, y) => y.p - x.p || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || TEAMS[x.t].name.localeCompare(TEAMS[y.t].name));
  }
  /* 16 avos: 8 melhores líderes × terceiros, 4 líderes × vices, 4 jogos entre vices.
     Sorteia até que ninguém enfrente um rival do próprio grupo. */
  function pairs48(st, w, r, thirds) {
    const grp = t => st.groups.findIndex(g => g.teams.includes(t));
    const rank = w.slice().sort((x, y) => { const a = groupTable(st, grp(x))[0], b = groupTable(st, grp(y))[0]; return b.p - a.p || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp; });
    let m;
    for (let k = 0; k < 500; k++) {
      const T = shuffle(thirds.slice()), R = shuffle(r.slice()), top = rank.slice(0, 8), low = rank.slice(8);
      const wt = top.map((t, i) => [t, T[i]]), wr = low.map((t, i) => [t, R[i]]), rr = [[R[4], R[5]], [R[6], R[7]], [R[8], R[9]], [R[10], R[11]]];
      m = [];
      for (let i = 0; i < 4; i++) m.push(wt[i * 2], rr[i], wt[i * 2 + 1], wr[i]);   // espalha os líderes pela chave
      if (m.every(([a, b]) => grp(a) !== grp(b))) break;
    }
    return m.flat();
  }

  /* termina a rodada (simula os jogos dos outros times) e passa para a próxima etapa */
  function advance(st) {
    for (let guard = 0; guard < 200 && st.stage !== "done"; guard++) {
      const fx = curFix(st);
      if (!st.userOut && fx.some(f => pending(st, f) && (f.a === st.user || f.b === st.user))) return;   // espera o usuário jogar
      fx.forEach(f => { if (pending(st, f)) simFix(f); });
      if (st.stage === "ko" && st.ko[st.r].leg === 1 && fx.some(f => !f.done)) { st.ko[st.r].leg = 2; continue; }
      if (st.stage === "league") {
        st.r++;
        if (st.r >= st.rounds.length) {
          const tb = leagueTable(st);
          if (compOf(st).type === "seriec") {          // 8 melhores em dois grupos de ida e volta
            const q = tb.slice(0, 8).map(x => x.t);
            st.groups = [[0, 3, 4, 7], [1, 2, 5, 6]].map(ix => { const tm = ix.map(i => q[i]); return { teams: tm, rounds: roundRobin(tm, true) }; });
            st.stage = "groups"; st.r = 0; if (!q.includes(st.user)) st.userOut = true;
          } else { st.stage = "done"; st.champion = tb[0].t; }
        }
      } else if (st.stage === "groups") {
        st.r++;
        if (st.r >= st.groups[0].rounds.length) {
          const w = [], r = [];
          st.groups.forEach((g, i) => { const t = groupTable(st, i); w.push(t[0].t); r.push(t[1].t); });
          if (compOf(st).type === "seriec") {          // campeões dos grupos fazem a final; 2 de cada grupo sobem
            st.promoted = [w[0], r[0], w[1], r[1]];
            st.stage = "ko"; st.ko = [koRound(w)]; st.r = 0;
            if (!w.includes(st.user)) st.userOut = true;
            continue;
          }
          const G = st.groups.length, best = G === 12 ? thirdsTable(st).slice(0, 8).map(x => x.t) : [];
          st.qual = { w, r, t: best };
          let list = [];
          if (G === 12) list = pairs48(st, w, r, best);
          else {
            for (let i = 0; i < G; i += 2) list.push(w[i], r[i + 1]);
            for (let i = 0; i < G; i += 2) list.push(w[i + 1], r[i]);
          }
          st.stage = "ko"; st.ko = [koRound(list, compOf(st).legs)]; st.r = 0;
          if (!list.includes(st.user)) st.userOut = true;
        }
      } else if (st.stage === "ko") {
        const rd = st.ko[st.r];
        const lost = rd.ties.find(f => f.done && f.a && f.b && (f.a === st.user || f.b === st.user) && f.w !== st.user);
        if (lost) st.userOut = true;
        if (rd.ties.length === 1) { st.stage = "done"; st.champion = rd.ties[0].w; break; }
        const nxt = rd.ties.map(f => f.w);
        st.ko.push(koRound(nxt, compOf(st).legs)); st.r++;
      }
    }
  }
  /* próxima partida do usuário, com texto de contexto; home/away é quem joga em casa */
  function next(st) {
    if (st.stage === "done" || st.userOut) return null;
    const f = curFix(st).find(x => pending(st, x) && (x.a === st.user || x.b === st.user));
    if (!f) return null;
    let label = "", home = f.a, away = f.b, agg = null, decides = !!f.ko;
    if (st.stage === "league") label = "Rodada " + (st.r + 1) + " de " + st.rounds.length;
    else if (st.stage === "groups") { const g = st.groups.findIndex(G => G.teams.includes(st.user)); label = "Fase de grupos · Grupo " + String.fromCharCode(65 + g) + " · Rodada " + (st.r + 1) + " de " + st.groups[0].rounds.length; }
    else {
      label = st.ko[st.r].name;
      if (f.legs === 2) {
        if (!f.l1) { label += " · Jogo de ida"; decides = false; }
        else { label += " · Jogo de volta"; home = f.b; away = f.a; agg = [f.l1[1], f.l1[0]]; }
      }
    }
    return { f, label, ko: decides, home, away, agg };
  }
  function record(st, f, res) {
    const [h, a] = res.score;
    if (f.legs === 2 && !f.l1) f.l1 = [h, a];
    else if (f.legs === 2) {
      f.l2 = [a, h];
      setResult(f, f.l1[0] + a, f.l1[1] + h, res.pen ? res.pen[1] : null, res.pen ? res.pen[0] : null);
      f.et = !!res.et; f.sd = !!res.sd;
    } else {
      setResult(f, h, a, res.pen ? res.pen[0] : null, res.pen ? res.pen[1] : null);
      f.et = !!res.et; f.sd = !!res.sd;
    }
    advance(st);
  }
  function simUser(st) { const n = next(st); if (!n) return; simFix(n.f); advance(st); }
  function status(st) {
    if (st.stage === "done") return st.champion === st.user ? "champion" : (st.userOut ? "out" : "finished");
    return st.userOut ? "out" : "playing";
  }
  const compName = st => compOf(st).name;
  return { create, next, record, simUser, advance, status, leagueTable, groupTable, thirdsTable, koName, compName, compOf };
})();
