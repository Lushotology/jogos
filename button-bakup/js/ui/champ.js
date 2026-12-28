"use strict";
/* Menu de torneios, central do campeonato, campeão e tabelas */
/* ---------- menu de torneios ---------- */
const canContinue = () => !!(champ && !champ.career && champ.stage !== "done" && Champ.compOf(champ) && champ.teams.every(id => TEAMS[id]));
/* salva no lugar certo: torneio avulso ou carreira */
function persist() { if (champ && champ.career) saveCareer(); else save("fb_champ", champ); }
function renderChampMenu() {
  champ = load("fb_champ", null);
  $("chContinue").disabled = !canContinue();
  $("chContinueInfo").textContent = canContinue() ? Champ.compName(champ) + " com " + TEAMS[champ.user].name : "Nenhum torneio salvo";
}
$("chNew").onclick = () => { sfx.click(); renderComps(); go("s-comps"); };
$("chContinue").onclick = () => { if (!canContinue()) return; sfx.click(); openHub(); };

const COMP_GROUPS = ["Brasil", "América do Sul", "Europa", "Mundo"];
const COMP_IMG = { pl: "eng", liga: "esp", seriea: "ita", bund: "ger", l1: "fra" };
let compTab = "Brasil";
function renderComps() {
  const desc = c => c.formats ? "32 ou 48 seleções" : c.teams.length + " times, " + (c.type === "league" ? "pontos corridos" : c.type === "seriec" ? "com fases finais" : c.type === "cup" ? "mata-mata" : "grupos") + (c.legs === 2 ? ", ida e volta" : "");
  $("compTabs").innerHTML = COMP_GROUPS.map(g => `<button data-g="${g}" class="${g === compTab ? "on" : ""}">${g}</button>`).join("");
  $("compList").innerHTML = COMPS.filter(c => c.grp === compTab).map(c => `<button class="ccard" data-id="${c.id}"><img src="img/comps/${COMP_IMG[c.id] || c.id}.png" alt=""><b>${esc(c.name.replace("Campeonato ", "").replace(" (formato simplificado)", "").replace("Série ", "Série\u00a0"))}</b><small>${desc(c)}</small></button>`).join("");
}
$("compTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; compTab = b.dataset.g; sfx.click(); renderComps(); };

let pendingComp = null, fmt = 32;
let pendingTeam = null, copts = null, editing = false;
const matchOpts = () => ({ qty: S.qty, dur: S.dur, diff: S.ai, keeper: S.keeper, pitch: S.pitch, gk: 1 });
function openChampOpts(edit) {
  editing = edit;
  const id = edit ? champ.user : pendingTeam, comp = edit ? Champ.compOf(champ) : pendingComp;
  copts = Object.assign(matchOpts(), { dbl: 0 }, edit ? champ.opts : null);
  $("coptsTeam").innerHTML = `${kitHTML(TEAMS[id])}<span><b>${esc(TEAMS[id].name)}</b><small>${esc(comp.name)}</small></span>`;
  renderOpts($("coptsBody"), copts, (!edit && comp.type === "league" && !comp.custom ? ["dbl"] : []).concat("qty", "dur", "diff", "gk", "keeper", "pitch"));
  $("coptsGo").textContent = edit ? "Salvar opções" : "▶ Iniciar torneio";
  go("s-copts");
}
$("coptsGo").onclick = () => {
  sfx.click();
  const { dbl, ...opts } = copts;
  if (editing) {
    champ.opts = opts;
    if (champ.career) { career.opts = opts; Object.values(career.comps).forEach(c => c.opts = opts); }
    persist(); openHub(); return;
  }
  if (pendingComp.id === "career") { startCareer(pendingTeam, opts, !!dbl); return; }
  champ = load("fb_champ", null);
  if (canContinue() && Champ.status(champ) === "playing" && !confirm("Começar um novo torneio apaga o torneio salvo. Continuar?")) return;
  champ = Champ.create(pendingComp.custom ? pendingComp : withTeam(pendingComp, pendingTeam), pendingTeam, { dbl: !!dbl, fmt });
  champ.opts = opts; save("fb_champ", champ);
  stack.length = 0; stack.push("s-menu"); openHub();
};
const cgrid = TeamGrid($("cteamGrid"), $("cteamQ"), id => { pendingTeam = id; openChampOpts(false); });
/* time criado pelo jogador numa competição oficial: entra no lugar do participante mais fraco */
function withTeam(comp, id) {
  const c = comp.formats ? Object.assign({}, comp, comp.formats[fmt]) : comp;
  if (c.teams.includes(id)) return comp.id;
  const out = c.teams.slice().sort((a, b) => TEAMS[a].skill - TEAMS[b].skill)[0], swap = x => x === out ? id : x;
  const def = Object.assign({}, c, { teams: c.teams.map(swap), fixed: c.fixed && c.fixed.map(g => g.map(swap)) });
  delete def.formats; return def;
}
const teamsOfComp = () => pendingComp.formats ? pendingComp.formats[fmt].teams : pendingComp.teams;
function setCompGrid() {
  const ids = teamsOfComp().concat(myTeams.map(t => t.id)), groups = groupsOf(ids);
  // poucos times por país (copas continentais): começa por uma aba com todos
  cgrid.set(groups.length > 1 ? [{ key: "", label: "Todos", ids }].concat(groups) : groups);
}
$("compList").onclick = e => {
  const b = e.target.closest(".ccard"); if (!b) return; sfx.click();
  pendingComp = COMP_BY_ID[b.dataset.id]; fmt = 32;
  $("cteamTitle").textContent = pendingComp.name.replace("Campeonato ", "");
  const X = cgrid.extra;
  X.innerHTML = pendingComp.formats ? `<button data-f="32" class="gopt on">32</button><button data-f="48" class="gopt">48</button>` : "";
  X.onclick = ev => {
    const o = ev.target.closest(".gopt"); if (!o) return; sfx.click();
    fmt = +o.dataset.f; X.querySelectorAll(".gopt").forEach(x => x.classList.toggle("on", x === o)); setCompGrid();
  };
  go("s-cteam"); setCompGrid();
};

function openHub() {
  if (!champ) { go("s-menu", false); return; }
  $("hubTitle").textContent = Champ.compName(champ);
  const mine = champ.career;
  const u = TEAMS[champ.user], n = Champ.next(champ), st = Champ.status(champ);
  const B = $("hubBtns"); B.innerHTML = "";
  const add = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = txt; b.onclick = () => { sfx.click(); fn(); }; B.appendChild(b); };
  let html = `<div class="row" style="justify-content:flex-start;gap:12px">${kitHTML(u, n && n.away === champ.user)}<b style="flex:none;font-size:1.1rem">${esc(u.name)}</b></div>`;
  if (n) {
    const a = TEAMS[n.home], b = TEAMS[n.away];
    html += `<p class="sub" style="margin:12px 0 8px">${esc(n.label)}${n.agg ? "<br>Na ida: " + esc(b.name) + " " + n.agg[1] + " × " + n.agg[0] + " " + esc(a.name) : ""}</p><div class="row" style="text-align:center"><div>${kitHTML(a)}<br><b>${esc(a.name)}</b></div><div class="big" style="font-size:1.6rem;flex:none">×</div><div>${kitHTML(b, true)}<br><b>${esc(b.name)}</b></div></div>`;
    add("▶ Jogar partida", "pri", () => playChamp(n));
    add("⚙️ Opções das partidas", "", () => openChampOpts(true));
    add("⏩ Simular partida", "", () => { Champ.simUser(champ); persist(); afterChampMatch(); });
  } else if (st === "champion") html += `<p style="margin-top:12px;font-weight:800;color:var(--gold)">🏆 Seu time foi campeão!</p>`;
  else html += `<p style="margin-top:12px;font-weight:700">${st === "out" ? "Seu time foi eliminado." : "Campeonato encerrado."}</p>` + (champ.champion ? `<div class="champline">${kitHTML(TEAMS[champ.champion])}<span>Campeão: <b>${esc(TEAMS[champ.champion].name)}</b></span></div>` : "");
  add(champ.stage === "league" ? "📊 Classificação" : "📊 Tabelas e chaves", "", () => openStand());
  if (mine) add("Voltar à carreira", "ghost", () => openCareer());
  else add(champ.stage === "done" || st === "out" ? "Novo campeonato" : "Sair para o menu", "ghost", () => { if (champ.stage === "done") { champ = null; save("fb_champ", null); } stack.length = 0; refreshMenu(); go(champ ? "s-menu" : "s-champs", false); renderChampMenu(); });
  $("hubNext").innerHTML = html;
  $("hubBack").onclick = () => { if (mine) return openCareer(); stack.length = 0; refreshMenu(); go("s-menu", false); };
  go("s-hub", false);
}
function playChamp(n) {
  const u = champ.user;
  startMatch({ t: [n.home, n.away], agg: n.agg, ctrl: [n.home === u ? "human" : "ai", n.away === u ? "human" : "ai"], needWinner: n.ko, kind: "champ", opts: champ.opts, fix: n.f, label: n.label });
}
function afterChampMatch() {
  const st = Champ.status(champ);
  if (st === "champion" || (champ.stage === "done" && st !== "playing")) { showChampion(); return; }
  if (st === "out") { showChampion(); return; }
  openHub();
}
function showChampion() {
  const st = Champ.status(champ), win = st === "champion";
  const champId = champ.champion, t = champId ? TEAMS[champId] : null;
  $("chComp").textContent = Champ.compName(champ);
  $("chKit").innerHTML = t ? kitHTML(t, false, "xl") : "";
  $("chName").textContent = t ? t.name : "Fim da linha";
  $("chMsg").textContent = win ? "Campeão! Parabéns!" : "É o campeão. " + TEAMS[champ.user].name + " não levou desta vez.";
  const B = $("chBtns"); B.innerHTML = "";
  const add = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = txt; b.onclick = fn; B.appendChild(b); };
  add(champ.ko ? "📊 Ver chaves" : "📊 Ver classificação", "", () => { hideOver("s-champion"); openHub(); openStand(); });
  add("Continuar", "pri", () => { hideOver("s-champion"); openHub(); });
  if (win) { sfx.win(); vibrate([80, 60, 160]); }
  hideAllScreens(); showOver("s-champion");
}
function openStand() {
  const c = champ, tabs = [];
  if (c.rounds) tabs.push(["lg", c.groups || c.ko ? "1ª fase" : "Classificação"]);
  if (c.groups) c.groups.forEach((g, i) => tabs.push(["g" + i, "Grupo " + String.fromCharCode(65 + i)]));
  if (c.groups && c.groups.length === 12) tabs.push(["3rd", "3º colocados"]);
  if (c.ko) tabs.unshift(["ko", "Chaves"]);
  const mine = c.groups ? c.groups.findIndex(g => g.teams.includes(c.user)) : -1;
  let cur = c.stage === "ko" || (c.stage === "done" && c.ko) ? "ko" : c.stage === "groups" && mine >= 0 ? "g" + mine : "lg";
  if (!tabs.some(t => t[0] === cur)) cur = tabs[0][0];
  $("standTitle").textContent = Champ.compName(c);
  const draw = () => {
    $("standTabs").innerHTML = tabs.map(([k, l]) => `<button data-k="${k}" class="${k === cur ? "on" : ""}">${l}</button>`).join("");
    const mini = id => kitHTML(TEAMS[id], false, "xs");
    const tbl = (rows, qual) => `<table><thead><tr><th>#</th><th style="text-align:left">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.t === c.user ? "me" : ""} ${qual && i < qual ? "q" : ""}"><td>${i + 1}</td><td class="n">${mini(r.t)} ${esc(TEAMS[r.t].name)}</td><td><b>${r.p}</b></td><td>${r.j}</td><td>${r.v}</td><td>${r.e}</td><td>${r.d}</td><td>${r.gp}</td><td>${r.gc}</td><td>${r.gp - r.gc}</td></tr>`).join("")}</tbody></table>`;
    let h = "";
    if (cur === "lg") h = tbl(Champ.leagueTable(c), Champ.compOf(c).type === "seriec" ? 8 : 0);
    else if (cur[0] === "g") h = tbl(Champ.groupTable(c, +cur.slice(1)), 2) + `<p class="sub" style="margin-top:8px">${c.groups.length === 12 ? "Os dois primeiros e os 8 melhores terceiros avançam." : "Os dois primeiros avançam."}</p>`;
    else if (cur === "3rd") h = tbl(Champ.thirdsTable(c), 8) + `<p class="sub" style="margin-top:8px">Os 8 melhores terceiros avançam.</p>`;
    const ko = cur === "ko";
    $("standBody").classList.toggle("card", !ko); $("s-stand").classList.toggle("wide", ko);
    if (ko) drawBracket($("standBody"), c); else $("standBody").innerHTML = h;
  };
  $("standTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; cur = b.dataset.k; draw(); };
  go("s-stand"); draw();
}
