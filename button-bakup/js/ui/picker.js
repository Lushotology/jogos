"use strict";
/* Escolha visual de times e seleções */
/* Grade de botões em páginas: sem listas longas. Deslize para o lado ou use as setas. */
const grids = [];
const refreshGrids = () => requestAnimationFrame(() => grids.forEach(g => g.draw()));
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FLAG = { SEL: "globe", BRA_A: "bra", BRA_B: "bra", BRA_C: "bra", MUN: "globe", MY: "globe", ARG: "arg", SULA: "sam", ENG: "eng", ESP: "esp", ITA: "ita", GER: "ger", FRA: "fra", EUR: "eur" };
const flagImg = k => `<img class="flag" src="img/comps/${FLAG[k]}.png" alt="">`;

function TeamGrid(root, search, onPick) {
  root.innerHTML = `<div class="gbar"><button class="gsel"></button><div class="gextra"></div><button class="gnav" data-d="-1" aria-label="Página anterior">‹</button><span class="gpage"></span><button class="gnav" data-d="1" aria-label="Próxima página">›</button></div><div class="garea"></div>`;
  const sel = root.querySelector(".gsel"), area = root.querySelector(".garea"), label = root.querySelector(".gpage");
  let groups = [], cur = 0, page = 0, menu = false, x0 = null, moved = false;
  let marked = null;                     // seleção múltipla: id -> "", "sel" ou "sel me"
  const api = {
    extra: root.querySelector(".gextra"),
    mark(fn) { marked = fn; },
    set(list) { groups = list; cur = 0; page = 0; menu = false; search.value = ""; api.draw(); },
    draw() {
      if (!area.clientWidth || !groups.length) return;
      const q = norm(search.value.trim()), g = groups[cur];
      sel.innerHTML = (q ? "🔎 Resultados" : (g.key ? flagImg(g.key) : "") + `<span>${esc(g.label)}</span>`) + (groups.length > 1 && !q ? " ▾" : "");
      if (menu && !q) {
        area.className = "garea menu"; label.textContent = ""; area.style.gridTemplateColumns = "";   // senão herda as colunas da grade de times
        root.querySelectorAll(".gnav,.gpage").forEach(x => x.classList.add("hide"));
        area.innerHTML = groups.map((x, i) => `<button class="gcat ${i === cur ? "on" : ""}" data-g="${i}">${x.key ? flagImg(x.key) : ""}<span>${esc(x.label)}</span></button>`).join("");
        return;
      }
      root.querySelectorAll(".gnav,.gpage").forEach(x => x.classList.remove("hide"));
      const ids = q ? [...new Set(groups.flatMap(x => x.ids))].filter(id => norm(TEAMS[id].name).includes(q)) : g.ids;
      const cols = Math.max(3, Math.floor(area.clientWidth / 92)), rows = Math.max(1, Math.floor((area.clientHeight + 6) / 92));
      const per = cols * rows, pages = Math.max(1, Math.ceil(ids.length / per));
      page = clamp(page, 0, pages - 1);
      area.className = "garea"; area.style.gridTemplateColumns = `repeat(${cols},1fr)`;
      area.innerHTML = ids.slice(page * per, page * per + per).map(id => `<button class="tcell ${marked ? marked(id) : ""}" data-id="${id}">${kitHTML(TEAMS[id], false, "md")}<span>${esc(TEAMS[id].name)}</span></button>`).join("") || `<p class="sub">Nenhum time encontrado.</p>`;
      label.textContent = (page + 1) + "/" + pages;
    }
  };
  const turn = d => {
    const pages = +(label.textContent.split("/")[1] || 1);
    if (menu) return;
    if (page + d >= 0 && page + d < pages) page += d;
    else if (!search.value.trim()) { cur = (cur + d + groups.length) % groups.length; page = d > 0 ? 0 : 999; }
    api.draw();
  };
  search.addEventListener("input", () => { page = 0; menu = false; api.draw(); });
  sel.onclick = () => { if (groups.length < 2 || search.value.trim()) return; menu = !menu; sfx.click(); api.draw(); };
  root.querySelectorAll(".gnav").forEach(b => b.onclick = () => { sfx.click(); turn(+b.dataset.d); });
  area.addEventListener("pointerdown", e => { x0 = e.clientX; moved = false; });
  area.addEventListener("pointerup", e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) { moved = true; turn(e.clientX < x0 ? 1 : -1); } x0 = null; });
  area.addEventListener("click", e => {
    if (moved) { moved = false; return; }
    const c = e.target.closest(".gcat"), t = e.target.closest(".tcell");
    if (c) { cur = +c.dataset.g; page = 0; menu = false; sfx.click(); api.draw(); }
    else if (t) { sfx.click(); onPick(t.dataset.id); }
  });
  grids.push(api);
  return api;
}
/* separa uma lista de times pelos blocos (países) a que pertencem */
const groupsOf = ids => BLOCK_ORDER.map(k => ({ key: k, label: BLOCKS[k].label, ids: BLOCKS[k].ids.filter(id => ids.includes(id)) })).filter(g => g.ids.length);

let pickCb = null;
const picker = TeamGrid($("teamGrid"), $("teamQ"), id => { const cb = pickCb; pickCb = null; back(); cb && cb(id); });
function openPicker(title, cb, keys) {
  pickCb = cb; $("teamsTitle").textContent = title;
  go("s-teams"); picker.set((keys ? keys.filter(k => BLOCKS[k]) : BLOCK_ORDER).map(k => ({ key: k, label: BLOCKS[k].label, ids: BLOCKS[k].ids })));
}
window.addEventListener("resize", refreshGrids);
