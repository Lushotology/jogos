"use strict";
/* Visualização das chaves */
/* Chaves do mata-mata: uma coluna por fase, ligadas por linhas até o campeão. */
function drawBracket(el, c) {
  const W = 168, H = 62, GAP = 26, SLOT = H + 10;
  const n0 = c.ko[0].ties.length, total = Math.log2(n0) + 1, height = n0 * SLOT;
  const Y = (r, i) => (i + 0.5) * Math.pow(2, r) * SLOT, X = r => r * (W + GAP);
  const row = (f, id, away, g) => {
    if (!id) return `<div class="bt empty">A definir</div>`;
    const pen = f.pa != null ? ` <small>(${away ? f.pb : f.pa})</small>` : "";
    const k = away ? 1 : 0;
    const legs = f.legs === 2 && f.l1 ? `<small class="leg">${f.l1[k]}${f.done && f.l2 ? " " + f.l2[k] : ""}</small>` : "";
    return `<div class="bt ${f.done && f.w === id ? "w" : ""} ${id === c.user ? "me" : ""}">${kitHTML(TEAMS[id], away, "xs")}<span>${esc(TEAMS[id].name)}</span>${legs}<b>${f.done && f.a && f.b ? g + pen : ""}</b></div>`;
  };
  let cards = "", lines = "", names = [];
  for (let r = 0; r < total; r++) {
    const count = n0 >> r, rd = c.ko[r];
    names.push(rd ? rd.name : Champ.koName(count * 2));
    for (let i = 0; i < count; i++) {
      const f = rd ? rd.ties[i] : { a: null, b: null, done: false };
      const tag = f.sd ? "morte súbita" : f.et ? "prorrogação" : f.pa != null ? "pênaltis" : "";
      cards += `<div class="bm" style="left:${X(r)}px;top:${Y(r, i) - H / 2}px;width:${W}px;height:${H}px">${row(f, f.a, false, f.ga)}${row(f, f.b, true, f.gb)}${tag ? `<em>${tag}</em>` : ""}</div>`;
      const x1 = X(r) + W, x2 = X(r + 1), y1 = Y(r, i), y2 = r + 1 < total ? Y(r + 1, i >> 1) : y1, xm = x1 + GAP / 2;
      lines += `<path class="${f.done && f.w ? "w" : ""}" d="M${x1} ${y1}H${xm}V${y2}H${x2}"/>`;
    }
  }
  const t = c.champion && TEAMS[c.champion];
  cards += `<div class="bchamp" style="left:${X(total)}px;top:${height / 2 - 55}px">${t ? kitHTML(t, false, "lg") : "<span class=\"q\">🏆</span>"}<b>${t ? esc(t.name) : "Campeão"}</b></div>`;
  const width = X(total) + 120;
  el.innerHTML = `<div class="tabs brnav">${names.map((n, r) => `<button data-r="${r}">${n}</button>`).join("")}</div><div class="br"><div style="position:relative;width:${width}px;height:${Math.max(height, 130)}px"><svg width="${width}" height="${height}">${lines}</svg>${cards}</div></div>`;
  const br = el.querySelector(".br");
  const show = (r, smooth) => {
    const rd = c.ko[r], mine = rd ? rd.ties.findIndex(f => f.a === c.user || f.b === c.user) : -1;
    br.scrollTo({ left: Math.max(0, X(r === total - 1 && total > 1 ? r - 1 : r) - 4), top: Math.max(0, (mine >= 0 ? Y(r, mine) : r ? height / 2 : 0) - br.clientHeight / 2), behavior: smooth ? "smooth" : "auto" });
  };
  el.querySelector(".brnav").onclick = e => { const b = e.target.closest("button"); if (b) show(+b.dataset.r, true); };
  show(c.ko.length - 1, false);
}
