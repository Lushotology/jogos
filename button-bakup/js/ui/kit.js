"use strict";
/* Editor de uniforme (partida de exibição e online) */
const KIT_COLORS = ["#ffffff", "#111111", "#e30613", "#7b1e3a", "#f28c00", "#f2d000", "#0b7a3e", "#6ecb3c", "#7ec8f0", "#1d4fa3", "#0a1f5c", "#6b2c91", "#ff5fa2", "#8a8f98"];
let kitEdit = null;
function openKit(teamId, away, current, done) {
  const t = TEAMS[teamId];
  kitEdit = { teamId, away, done, kit: cleanKit(current), draft: cleanKit(current) || { style: kitStyle(t, away), c1: t.c1.toLowerCase(), c2: t.c2.toLowerCase(), c3: (t.c3 || t.c2).toLowerCase() } };
  renderKit(); showOver("s-kit"); $("s-kit").scrollTop = 0;
}
function renderKit() {
  const { teamId, away, draft, kit } = kitEdit, t = TEAMS[teamId];
  const shown = kit ? dressed(teamId, kit) : t;
  $("kitPreview").innerHTML = `${kitHTML(shown, away, "xl")}<b>${esc(t.name)}</b><small class="sub">${kit ? "Personalizado" : "Original"}</small>`;
  $("kitStyles").innerHTML = KIT_STYLES.map(s => `<button data-v="${s.v}" class="${draft.style === s.v ? "on" : ""}">${kitHTML(Object.assign({}, draft, { style: s.v, trim: true }), false, "md").replace('class="kit', 'aria-hidden="true" class="kit')}<span>${s.t}</span></button>`).join("");
  for (const key of ["c1", "c2", "c3"]) {
    const own = !KIT_COLORS.includes(draft[key].toLowerCase());
    $("kit_" + key).innerHTML = KIT_COLORS.map(c => `<button data-v="${c}" aria-label="Cor ${c}" style="background:${c}" class="${draft[key].toLowerCase() === c ? "on" : ""}"></button>`).join("") +
      `<label class="${own ? "on" : ""}" style="${own ? "background:" + draft[key] : ""}">+<input type="color" value="${draft[key]}" aria-label="Outra cor"></label>`;
  }
}
function setKit(key, value) { kitEdit.draft[key] = value; kitEdit.kit = Object.assign({}, kitEdit.draft); renderKit(); }
$("kitStyles").onclick = e => { const b = e.target.closest("button"); if (b) { sfx.click(); setKit("style", b.dataset.v); } };
for (const key of ["c1", "c2", "c3"]) {
  $("kit_" + key).onclick = e => { const b = e.target.closest("button"); if (b) { sfx.click(); setKit(key, b.dataset.v); } };
  $("kit_" + key).onchange = e => { if (e.target.type === "color") setKit(key, e.target.value); };
}
$("kitReset").onclick = () => { sfx.click(); const t = TEAMS[kitEdit.teamId]; kitEdit.kit = null; kitEdit.draft = { style: kitStyle(t, kitEdit.away), c1: t.c1.toLowerCase(), c2: t.c2.toLowerCase(), c3: (t.c3 || t.c2).toLowerCase() }; renderKit(); };
$("kitOk").onclick = () => { sfx.click(); hideOver("s-kit"); kitEdit.done(kitEdit.kit); };
$("kitCancel").onclick = () => { sfx.click(); hideOver("s-kit"); };
