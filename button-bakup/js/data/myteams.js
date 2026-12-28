"use strict";
/* Times criados pelo jogador (ficam no aparelho) */
let myTeams = load("fb_myteams", []);
function cleanTeamDef(d) {
  const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : "#888888";
  return { name: String(d.name || "Meu time").slice(0, 18), c1: hex(d.c1), c2: hex(d.c2), c3: d.c3 ? hex(d.c3) : null, trim: !!d.c3,
    style: /^[a-z]{3,10}$/.test(d.style) ? d.style : "classico", skill: clamp(d.skill | 0 || 3, 1, 5) };
}
const putTeam = (id, d) => { TEAMS[id] = Object.assign({ id, country: "Meus times", league: "Meus times" }, cleanTeamDef(d)); };
function registerMyTeams() {
  if (BLOCKS.MY) BLOCKS.MY.ids.forEach(id => { if (!myTeams.some(t => t.id === id)) delete TEAMS[id]; });
  myTeams.forEach(t => putTeam(t.id, t));
  const i = BLOCK_ORDER.indexOf("MY"); if (i >= 0) BLOCK_ORDER.splice(i, 1);
  if (myTeams.length) { BLOCKS.MY = { key: "MY", label: "Meus times", country: "Meus times", ids: myTeams.map(t => t.id) }; BLOCK_ORDER.unshift("MY"); }
  else delete BLOCKS.MY;
}
registerMyTeams();
