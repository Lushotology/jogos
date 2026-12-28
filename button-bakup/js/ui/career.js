"use strict";
/* Modo carreira: liga com acesso e rebaixamento, Copa do Brasil, torneios continentais e Mundial */
let career = load("fb_career", null);
function saveCareer() { save("fb_career", career); }
const bySkill = ids => ids.slice().sort((a, b) => TEAMS[b].skill - TEAMS[a].skill || Math.random() - 0.5);
const unique = list => [...new Set(list)];
const isBR = id => id.startsWith("BRA_") || (id.startsWith("MY.") && Object.values(career.divs).some(d => d.includes(id)));
const careerDiv = () => ["A", "B", "C"].find(d => career.divs[d].includes(career.team));
const divDef = d => ({ id: "car_liga", name: "Série " + d + " " + career.year, type: d === "C" ? "seriec" : "league", dbl: d !== "C" && career.dbl, teams: career.divs[d].slice() });

function startCareer(team, opts, dbl) {
  const divs = { A: BLOCKS.BRA_A.ids.slice(), B: BLOCKS.BRA_B.ids.slice(), C: BLOCKS.BRA_C.ids.slice() };
  if (!Object.values(divs).some(d => d.includes(team))) divs.C[divs.C.indexOf(bySkill(divs.C).pop())] = team;   // time novo começa na C
  career = { team, opts, dbl, year: 2027, season: 1, divs, qual: { lib: [], sula: [] }, cont: null, mundial: false, history: [], comps: {} };
  if (divs.A.includes(team)) career.cont = TEAMS[team].skill >= 4 ? "lib" : "sula";
  startSeason(); stack.length = 0; openCareer();
}
function startSeason() {
  const me = career.team, add = (key, def) => { career.comps[key] = Object.assign(Champ.create(def, me, {}), { career: true, key, opts: career.opts }); };
  career.comps = {};
  add("liga", divDef(careerDiv()));
  const A = career.divs.A;
  add("cdb", { id: "car_cdb", name: "Copa do Brasil", type: "cup", legs: 2, teams: unique([me, ...A, ...bySkill(career.divs.B)]).slice(0, 32) });
  if (career.cont) {
    const lib = career.cont === "lib", foreign = COMP_BY_ID.lib.teams.filter(id => !id.startsWith("BRA_"));
    const brLib = unique([...(lib ? [me] : []), ...career.qual.lib, ...bySkill(A)]).filter(id => lib || id !== me).slice(0, 10);
    let teams;
    if (lib) teams = brLib.concat(foreign);
    else {
      const br = unique([me, ...career.qual.sula, ...bySkill(A)]).filter(id => id === me || !brLib.includes(id)).slice(0, 10);
      teams = br.concat("ARG.slo", "ARG.rce");
      teams = unique(teams.concat(bySkill(career.divs.B.concat(career.divs.C).filter(id => !brLib.includes(id))))).slice(0, 32);
    }
    add("cont", { id: "car_cont", name: lib ? "Copa Libertadores" : "Copa Sul-Americana", type: "groups", groups: 8, legs: 2, groupDbl: true, teams });
  }
  if (career.mundial) {
    const base = COMP_BY_ID.mwc, out = base.teams.includes(me) ? null : "BRA_A.flu", swap = x => x === out ? me : x;
    add("mundial", Object.assign({}, base, { teams: base.teams.map(swap), fixed: base.fixed.map(g => g.map(swap)) }));
  }
  saveCareer();
}
/* fecha o ano: classificações, acesso, rebaixamento e vagas */
function endSeason() {
  const me = career.team, div = careerDiv(), liga = career.comps.liga, tables = {};
  let upC = null;
  for (const d of ["A", "B", "C"]) {
    const st = d === div ? liga : Champ.create(divDef(d), "", {});
    tables[d] = Champ.leagueTable(st).map(x => x.t);
    if (d === "C") upC = st.promoted;
  }
  const { A, B, C } = career.divs, downA = tables.A.slice(-4), upB = tables.B.slice(0, 4), downB = tables.B.slice(-4);
  const titles = Object.values(career.comps).filter(c => c.champion === me).map(c => Champ.compName(c));
  const champs = ["cdb", "cont"].map(k => career.comps[k] && career.comps[k].champion).filter((id, i) => id && isBR(id) && (i === 0 || career.cont === "lib"));
  const qual = { lib: unique(champs.concat(tables.A.slice(0, 6))), sula: tables.A.slice(6, 12) };
  const wonLib = career.cont === "lib" && career.comps.cont.champion === me, pos = tables[div].indexOf(me) + 1;
  career.divs = {
    A: A.filter(id => !downA.includes(id)).concat(upB),
    B: B.filter(id => !upB.includes(id) && !downB.includes(id)).concat(downA, upC),
    C: C.filter(id => !upC.includes(id)).concat(downB)
  };
  const now = careerDiv();
  career.history.unshift({ year: career.year, div, pos, titles, move: now === div ? "" : now < div ? "subiu" : "caiu" });
  career.qual = qual; career.mundial = wonLib;
  career.cont = qual.lib.includes(me) ? "lib" : now === "A" && qual.sula.includes(me) ? "sula" : null;
  career.year++; career.season++;
  startSeason();
}
function openCareer() {
  champ = load("fb_champ", null);
  if (career && !(TEAMS[career.team] && career.comps.liga)) career = null;
  const body = $("careerBody");
  if (!career) {
    body.innerHTML = `<div class="card"><p>Escolha um clube brasileiro ou um time seu e jogue temporada após temporada: acesso, rebaixamento, Copa do Brasil, torneios continentais e Mundial.</p></div><button class="btn pri" data-act="new">Começar carreira</button>`;
  } else {
    const t = TEAMS[career.team], comps = Object.entries(career.comps), over = comps.every(([, c]) => c.stage === "done");
    const status = c => { const s = Champ.status(c); if (s === "champion") return "🏆 Campeão"; if (c.stage === "done") return "Encerrado"; const n = Champ.next(c); return n ? n.label : "Em andamento"; };
    body.innerHTML = `<div class="teambtn">${kitHTML(t)}<span><b>${esc(t.name)}</b><small>Temporada ${career.season} · ${career.year} · Série ${careerDiv()}</small></span></div>` +
      comps.map(([k, c]) => `<button class="btn room" data-comp="${k}"><span>${esc(Champ.compName(c))}<small>${esc(status(c))}</small></span></button>`).join("") +
      (over ? `<button class="btn pri" data-act="end">Encerrar temporada</button>` : "") +
      (career.history.length ? `<div class="card"><h3>Histórico</h3>${career.history.slice(0, 8).map(h => `<p class="sub">${h.year}: Série ${h.div}, ${h.pos}º${h.move ? " (" + h.move + ")" : ""}${h.titles.length ? " · 🏆 " + h.titles.map(esc).join(", ") : ""}</p>`).join("")}</div>` : "") +
      `<button class="btn ghost" data-act="quit">Apagar carreira</button>`;
  }
  go("s-career", false);
}
$("careerBody").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; sfx.click();
  if (b.dataset.comp) { champ = career.comps[b.dataset.comp]; openHub(); }
  else if (b.dataset.act === "end") { endSeason(); openCareer(); $("s-career").scrollTop = 0; }
  else if (b.dataset.act === "quit") { if (confirm("Apagar a carreira salva?")) { career = null; save("fb_career", null); openCareer(); } }
  else if (b.dataset.act === "new") openPicker("Seu clube", id => {
    pendingComp = { id: "career", custom: false, type: "league", name: "Modo carreira" }; pendingTeam = id; openChampOpts(false);
  }, ["MY", "BRA_A", "BRA_B", "BRA_C"]);
};
$("mCareer").onclick = () => { sfx.click(); openCareer(); };
$("careerBack").onclick = () => { sfx.click(); stack.length = 0; refreshMenu(); go("s-menu", false); };
