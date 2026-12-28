"use strict";
/* Meus times e torneio personalizado */
/* ---------- meus times ---------- */
let draft = null;
const newDraft = () => ({ id: null, name: "", c1: "#6b2c91", c2: "#f2d000", c3: "#ffffff", style: "classico", skill: 3 });
function teamInUse(id) { return [load("fb_champ", null), load("fb_career", null)].some(s => s && JSON.stringify(s).includes(`"${id}"`)); }
function renderMyTeams() {
  $("myList").innerHTML = myTeams.map(t => `<div class="teamrow"><div class="teambtn">${kitHTML(TEAMS[t.id])}<span><b>${esc(TEAMS[t.id].name)}</b><small>Força ${TEAMS[t.id].skill}</small></span></div><button class="kitbtn" data-edit="${t.id}">✏️<small>Editar</small></button><button class="kitbtn" data-del="${t.id}">🗑️<small>Apagar</small></button></div>`).join("");
  $("myFormTitle").textContent = draft.id ? "Editar time" : "Novo time";
  $("myName").value = draft.name;
  putTeam("MY.tmp", draft);
  $("myKit").innerHTML = `${kitHTML(TEAMS["MY.tmp"])}<span><b>Uniforme</b><small>Toque para escolher estilo e cores</small></span>`;
  segment($("mySkill"), [1, 2, 3, 4, 5].map(n => ({ v: n, t: n + "★" })), draft.skill, v => { draft.skill = +v; });
}
$("mTeams").onclick = () => { sfx.click(); draft = newDraft(); renderMyTeams(); go("s-teamsmy"); };
$("myName").oninput = () => { draft.name = $("myName").value; };
$("myKit").onclick = () => { putTeam("MY.tmp", draft); openKit("MY.tmp", false, draft, kit => { if (kit) { Object.assign(draft, kit); renderMyTeams(); } }); };
$("mySave").onclick = () => {
  if (!draft.name.trim()) { $("myName").focus(); return; }
  draft.id = draft.id || "MY." + Date.now().toString(36).slice(-8);
  const i = myTeams.findIndex(t => t.id === draft.id), t = Object.assign({}, draft, { name: draft.name.trim() });
  if (i >= 0) myTeams[i] = t; else myTeams.push(t);
  save("fb_myteams", myTeams); registerMyTeams(); kitCache.clear(); sfx.click(); draft = newDraft(); renderMyTeams();
};
$("myList").onclick = e => {
  const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
  if (ed) { draft = Object.assign({}, myTeams.find(t => t.id === ed.dataset.edit)); renderMyTeams(); $("myName").scrollIntoView({ block: "center" }); }
  if (del) {
    const id = del.dataset.del;
    if (teamInUse(id)) return alert("Este time está em um torneio ou carreira salva. Termine ou apague antes.");
    if (!confirm("Apagar este time?")) return;
    myTeams = myTeams.filter(t => t.id !== id); save("fb_myteams", myTeams); registerMyTeams();
    if (setup.A === id) setup.A = "SEL.bra"; if (setup.B === id) setup.B = "SEL.arg";
    draft = newDraft(); renderMyTeams();
  }
};

/* ---------- criar torneio ---------- */
const T_SIZES = { league: [4, 6, 8, 10, 12, 16, 20], groups: [8, 16, 32], cup: [4, 8, 16, 32] };
const tour = { type: "groups", size: 16, legs: 1, teams: [] };
function renderCreate() {
  segment($("tType"), [{ v: "league", t: "Pontos corridos" }, { v: "groups", t: "Grupos + mata-mata" }, { v: "cup", t: "Mata-mata" }], tour.type, v => { tour.type = v; if (!T_SIZES[v].includes(tour.size)) tour.size = T_SIZES[v][1]; renderCreate(); });
  segment($("tSize"), T_SIZES[tour.type].map(n => ({ v: n, t: n })), tour.size, v => { tour.size = +v; });
  $("tLegsLab").textContent = tour.type === "league" ? "Turnos" : "Ida e volta (a final é sempre jogo único)";
  segment($("tLegs"), [{ v: 1, t: "Só ida" }, { v: 2, t: "Ida e volta" }], tour.legs, v => { tour.legs = +v; });
}
$("chCreate").onclick = () => { sfx.click(); renderCreate(); go("s-create"); };

const multi = TeamGrid($("multiGrid"), $("multiQ"), id => {
  const i = tour.teams.indexOf(id);
  if (i >= 0) tour.teams.splice(i, 1); else if (tour.teams.length < tour.size) tour.teams.push(id);
  updateMulti();
});
multi.mark(id => tour.teams[0] === id ? "sel me" : tour.teams.includes(id) ? "sel" : "");
function updateMulti() {
  $("multiTitle").textContent = tour.teams.length + "/" + tour.size + (tour.teams.length ? " times" : " · 1º = você");
  $("multiGo").disabled = tour.teams.length !== tour.size;
  multi.draw();
}
$("tNext").onclick = () => {
  sfx.click(); const keep = tour.teams.filter(id => TEAMS[id]).slice(0, tour.size); tour.teams.length = 0; tour.teams.push(...keep);
  go("s-multi"); multi.set(BLOCK_ORDER.map(k => ({ key: k, label: BLOCKS[k].label, ids: BLOCKS[k].ids })).concat({ key: "", label: "Selecionados", ids: tour.teams })); updateMulti();
};
/* completa sorteando times do mesmo tipo (clubes ou seleções) do primeiro escolhido */
$("multiFill").onclick = () => {
  const sel = tour.teams.length && tour.teams.every(id => id.startsWith("SEL."));
  const pool = shuffle(BLOCK_ORDER.filter(k => k !== "MY" && (sel ? k === "SEL" : k !== "SEL")).flatMap(k => BLOCKS[k].ids).filter(id => !tour.teams.includes(id)));
  while (tour.teams.length < tour.size && pool.length) tour.teams.push(pool.pop());
  sfx.click(); updateMulti();
};
$("multiClear").onclick = () => { tour.teams.length = 0; sfx.click(); updateMulti(); };
$("multiGo").onclick = () => {
  if (tour.teams.length !== tour.size) return;
  sfx.click();
  pendingComp = { id: "custom", custom: true, name: $("tName").value.trim() || "Meu torneio", type: tour.type, teams: tour.teams.slice(),
    groups: tour.size / 4, dbl: tour.type === "league" && tour.legs === 2, groupDbl: tour.legs === 2, legs: tour.legs };
  pendingTeam = tour.teams[0]; openChampOpts(false);
};
