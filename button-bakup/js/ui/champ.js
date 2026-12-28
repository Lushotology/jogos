"use strict";
/* Menu de torneios, central do campeonato, campeão e tabelas */
/* ---------- menu de torneios ---------- */
const canContinue = () => !!(champ && champ.stage !== "done" && COMP_BY_ID[champ.comp]);
function renderChampMenu() {
  $("chContinue").disabled = !canContinue();
  $("chContinueInfo").textContent = canContinue() ? Champ.compName(champ) + " com " + TEAMS[champ.user].name : "Nenhum torneio salvo";
}
$("chNew").onclick = () => { sfx.click(); renderComps(); go("s-comps"); };
$("chContinue").onclick = () => { if (!canContinue()) return; sfx.click(); openHub(); };

const COMP_GROUPS = ["Brasil", "América do Sul", "Europa", "Seleções"];
const COMP_IMG = { pl: "eng", liga: "esp", seriea: "ita", bund: "ger", l1: "fra" };
let compTab = "Brasil";
function renderComps() {
  const desc = c => c.formats ? "32 ou 48 seleções" : c.teams.length + " times, " + (c.type === "league" ? "pontos corridos" : c.type === "cup" ? "mata-mata" : "grupos");
  $("compTabs").innerHTML = COMP_GROUPS.map(g => `<button data-g="${g}" class="${g === compTab ? "on" : ""}">${g}</button>`).join("");
  $("compList").innerHTML = COMPS.filter(c => c.grp === compTab).map(c => `<button class="ccard" data-id="${c.id}"><img src="img/comps/${COMP_IMG[c.id] || c.id}.png" alt=""><b>${esc(c.name.replace("Campeonato ", "").replace(" (formato simplificado)", "").replace("Série ", "Série\u00a0"))}</b><small>${desc(c)}</small></button>`).join("");
}
$("compTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; compTab = b.dataset.g; sfx.click(); renderComps(); };

let pendingComp = null, fmt = 32;
let pendingTeam = null, copts = null, editing = false;
const matchOpts = () => ({ qty: S.qty, dur: S.dur, diff: S.ai, keeper: S.keeper, pitch: S.pitch });
function openChampOpts(edit) {
  editing = edit;
  const id = edit ? champ.user : pendingTeam, comp = edit ? COMP_BY_ID[champ.comp] : pendingComp;
  copts = Object.assign(matchOpts(), { dbl: 0 }, edit ? champ.opts : null);
  $("coptsTeam").innerHTML = `${kitHTML(TEAMS[id])}<span><b>${esc(TEAMS[id].name)}</b><small>${esc(comp.name)}</small></span>`;
  renderOpts($("coptsBody"), copts, (!edit && comp.type === "league" ? ["dbl"] : []).concat("qty", "dur", "diff", "keeper", "pitch"));
  $("coptsGo").textContent = edit ? "Salvar opções" : "▶ Iniciar torneio";
  go("s-copts");
}
$("coptsGo").onclick = () => {
  sfx.click();
  const { dbl, ...opts } = copts;
  if (editing) { champ.opts = opts; save("fb_champ", champ); openHub(); return; }
  if (canContinue() && Champ.status(champ) === "playing" && !confirm("Começar um novo torneio apaga o torneio salvo. Continuar?")) return;
  champ = Champ.create(pendingComp.id, pendingTeam, { dbl: !!dbl, fmt });
  champ.opts = opts; save("fb_champ", champ);
  stack.length = 0; stack.push("s-menu"); openHub();
};
const cgrid = TeamGrid($("cteamGrid"), $("cteamQ"), id => { pendingTeam = id; openChampOpts(false); });
const teamsOfComp = () => pendingComp.formats ? pendingComp.formats[fmt].teams : pendingComp.teams;
function setCompGrid() {
  const ids = teamsOfComp(), groups = groupsOf(ids);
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
  const u = TEAMS[champ.user], n = Champ.next(champ), st = Champ.status(champ);
  const B = $("hubBtns"); B.innerHTML = "";
  const add = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = txt; b.onclick = () => { sfx.click(); fn(); }; B.appendChild(b); };
  let html = `<div class="row" style="justify-content:flex-start;gap:12px">${kitHTML(u, n && n.f.b === champ.user)}<b style="flex:none;font-size:1.1rem">${esc(u.name)}</b></div>`;
  if (n) {
    const a = TEAMS[n.f.a], b = TEAMS[n.f.b];
    html += `<p class="sub" style="margin:12px 0 8px">${esc(n.label)}</p><div class="row" style="text-align:center"><div>${kitHTML(a)}<br><b>${esc(a.name)}</b></div><div class="big" style="font-size:1.6rem;flex:none">×</div><div>${kitHTML(b, true)}<br><b>${esc(b.name)}</b></div></div>`;
    add("▶ Jogar partida", "pri", () => playChamp(n));
    add("⚙️ Opções das partidas", "", () => openChampOpts(true));
    add("⏩ Simular partida", "", () => { Champ.simUser(champ); save("fb_champ", champ); afterChampMatch(); });
  } else if (st === "champion") html += `<p style="margin-top:12px;font-weight:800;color:var(--gold)">🏆 Seu time foi campeão!</p>`;
  else html += `<p style="margin-top:12px;font-weight:700">${st === "out" ? "Seu time foi eliminado." : "Campeonato encerrado."}</p>` + (champ.champion ? `<div class="champline">${kitHTML(TEAMS[champ.champion])}<span>Campeão: <b>${esc(TEAMS[champ.champion].name)}</b></span></div>` : "");
  add(champ.stage === "league" ? "📊 Classificação" : "📊 Tabelas e chaves", "", () => openStand());
  add(champ.stage === "done" || st === "out" ? "Novo campeonato" : "Sair para o menu", "ghost", () => { if (champ.stage === "done") { champ = null; save("fb_champ", null); } stack.length = 0; refreshMenu(); go(champ ? "s-menu" : "s-champs", false); renderChampMenu(); });
  $("hubNext").innerHTML = html;
  $("hubBack").onclick = () => { stack.length = 0; refreshMenu(); go("s-menu", false); };
  go("s-hub", false);
}
function playChamp(n) {
  const u = champ.user, f = n.f;
  startMatch({ t: [f.a, f.b], ctrl: [f.a === u ? "human" : "ai", f.b === u ? "human" : "ai"], needWinner: n.ko, kind: "champ", opts: champ.opts, fix: f, label: n.label });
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
  if (c.stage === "league") tabs.push(["lg", "Classificação"]);
  if (COMP_BY_ID[c.comp].type === "groups") c.groups.forEach((g, i) => tabs.push(["g" + i, "Grupo " + String.fromCharCode(65 + i)]));
  if (c.groups && c.groups.length === 12) tabs.push(["3rd", "3º colocados"]);
  if (c.ko) tabs.unshift(["ko", "Chaves"]);
  if (c.stage === "done" && !tabs.length) tabs.push(["lg", "Classificação"]);
  const mine = c.groups ? c.groups.findIndex(g => g.teams.includes(c.user)) : -1;
  let cur = c.stage === "ko" || (c.stage === "done" && c.ko) ? "ko" : (mine >= 0 ? "g" + mine : tabs[0][0]);
  if (!tabs.some(t => t[0] === cur)) cur = tabs[0][0];
  $("standTitle").textContent = Champ.compName(c);
  const draw = () => {
    $("standTabs").innerHTML = tabs.map(([k, l]) => `<button data-k="${k}" class="${k === cur ? "on" : ""}">${l}</button>`).join("");
    const mini = id => kitHTML(TEAMS[id], false, "xs");
    const tbl = (rows, qual) => `<table><thead><tr><th>#</th><th style="text-align:left">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.t === c.user ? "me" : ""} ${qual && i < qual ? "q" : ""}"><td>${i + 1}</td><td class="n">${mini(r.t)} ${esc(TEAMS[r.t].name)}</td><td><b>${r.p}</b></td><td>${r.j}</td><td>${r.v}</td><td>${r.e}</td><td>${r.d}</td><td>${r.gp}</td><td>${r.gc}</td><td>${r.gp - r.gc}</td></tr>`).join("")}</tbody></table>`;
    let h = "";
    if (cur === "lg") h = tbl(Champ.leagueTable(c));
    else if (cur[0] === "g") h = tbl(Champ.groupTable(c, +cur.slice(1)), 2) + `<p class="sub" style="margin-top:8px">${c.groups.length === 12 ? "Os dois primeiros e os 8 melhores terceiros avançam." : "Os dois primeiros avançam."}</p>`;
    else if (cur === "3rd") h = tbl(Champ.thirdsTable(c), 8) + `<p class="sub" style="margin-top:8px">Os 8 melhores terceiros avançam.</p>`;
    const ko = cur === "ko";
    $("standBody").classList.toggle("card", !ko); $("s-stand").classList.toggle("wide", ko);
    if (ko) drawBracket($("standBody"), c); else $("standBody").innerHTML = h;
  };
  $("standTabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; cur = b.dataset.k; draw(); };
  go("s-stand"); draw();
}
