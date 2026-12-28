"use strict";
/* Partida avulsa, resultado, pausa e configurações */
/* ---------- partida avulsa ---------- */
const setup = { ctrl: "ha", A: "SEL.bra", B: "SEL.arg" };
Object.assign(setup, load("fb_setup", {}));
if (!TEAMS[setup.A] || !TEAMS[setup.B]) { setup.A = "SEL.bra"; setup.B = "SEL.arg"; }
const saveSetup = () => save("fb_setup", { ctrl: setup.ctrl, A: setup.A, B: setup.B, kitA: setup.kitA, kitB: setup.kitB });
function openSetup() {
  if (!["ha", "hh", "aa"].includes(setup.ctrl)) setup.ctrl = "ha";
  renderSetup(); go("s-setup");
}
function renderSetup() {
  segment($("ctrlSeg"), [{ v: "ha", t: "Jogador × IA" }, { v: "hh", t: "Jogador × Jogador" }, { v: "aa", t: "IA × IA" }], setup.ctrl, v => { setup.ctrl = v; renderSetup(); });
  const lab = s => s === 0 ? (setup.ctrl === "aa" ? "IA" : "Jogador 1") : (setup.ctrl === "hh" ? "Jogador 2" : "IA");
  ["A", "B"].forEach((k, i) => { const t = dressed(setup[k], setup["kit" + k]); $("pick" + k).innerHTML = `${kitHTML(t, i === 1)}<span><small>${setup.ctrl === "aa" ? "Time " + (i + 1) : lab(i)}</small><b>${esc(t.name)}</b><small>${esc(t.league)}</small></span>`; });
  segment($("qtySeg"), QTY_OPTS, S.qty, v => { S.qty = +v; saveS(); });
  segment($("durSeg"), DUR_OPTS, isPreset(S.dur) ? S.dur : "c", v => { if (v === "c") { $("durCustom").classList.remove("hide"); $("durIn").value = S.dur; } else { S.dur = +v; $("durCustom").classList.add("hide"); saveS(); } });
  $("durCustom").classList.toggle("hide", isPreset(S.dur)); $("durIn").value = S.dur;
  segment($("aiSeg"), AI_OPTS, S.ai, v => { S.ai = v; saveS(); });
  segment($("gkSeg"), GK_OPTS, S.gk, v => { S.gk = +v; saveS(); });
  segment($("kpSeg"), KEEP_OPTS, S.keeper, v => { S.keeper = v; saveS(); });
  segment($("ptSeg"), PITCH_OPTS, S.pitch, v => { S.pitch = v; saveS(); });
  $("aiBox").classList.toggle("hide", setup.ctrl === "hh");
}
$("durIn").onchange = () => { S.dur = clamp(Math.round(+$("durIn").value) || 120, 20, 3600); $("durIn").value = S.dur; saveS(); };
$("pickA").onclick = () => openPicker("Time 1", id => { setup.A = id; setup.kitA = null; renderSetup(); });
$("pickB").onclick = () => openPicker("Time 2", id => { setup.B = id; setup.kitB = null; renderSetup(); });
/* sorteia um time (diferente do adversário) */
["A", "B"].forEach(k => $("dice" + k).onclick = () => {
  const other = setup[k === "A" ? "B" : "A"];
  setup[k] = pick(Object.values(BLOCKS).flatMap(b => b.ids).filter(id => id !== other && id !== setup[k])); setup["kit" + k] = null;
  sfx.click(); saveSetup(); renderSetup();
});
["A", "B"].forEach((k, i) => $("kit" + k + "Btn").onclick = () => openKit(setup[k], i === 1, setup["kit" + k], kit => { setup["kit" + k] = kit; saveSetup(); renderSetup(); }));
$("goMatch").onclick = () => {
  sfx.unlock(); saveSetup();
  const ctrl = setup.ctrl === "ha" ? ["human", "ai"] : setup.ctrl === "hh" ? ["human", "human"] : ["ai", "ai"];
  startMatch({ t: [setup.A, setup.B], kits: [setup.kitA, setup.kitB], ctrl, needWinner: false, kind: "free" });
};

/* ---------- iniciar / terminar partida ---------- */
function startMatch(o) {
  sfx.unlock();
  curMatch = o;
  const m = Object.assign({ qty: S.qty, dur: S.dur, diff: S.ai, keeper: S.keeper, pitch: S.pitch, gk: o.opts ? 1 : S.gk }, o.opts);
  const km = o.km || o.ctrl.map(c => c === "human" && m.keeper === "manual");
  view.pitch = m.pitch;
  game = new Match({ gk: m.gk, agg: o.agg, kits: o.kits, t: o.t, ctrl: o.ctrl, qty: m.qty, dur: m.dur, needWinner: !!o.needWinner, extra: !!(S.extra && o.needWinner), diff: m.diff, kmanual: km, kick: o.ctrl[0] === "human" && o.ctrl[1] === "ai" ? 0 : o.ctrl[0] === "ai" && o.ctrl[1] === "human" ? 1 : undefined, onEnd: finishMatch });
  game.online = o.kind === "online"; game.local = game.online ? o.local : null;
  $("pRestart").classList.toggle("hide", game.online); $("pSettings").classList.toggle("hide", game.online);
  hideAllScreens(); hideOver("s-pause"); hideOver("s-result");
  $("hud").classList.remove("hide"); hudLast = {};
  const T = game.teams;
  $("nA").textContent = T[0].name; $("nB").textContent = T[1].name;
  $("kA").innerHTML = kitHTML(T[0], false, "xs"); $("kB").innerHTML = kitHTML(T[1], true, "xs");
  resizeView(); wakeOn(); lockLandscape(); if (S.music) sfx.musicStart();
}
function leaveGame() {
  game = null; $("hud").classList.add("hide"); $("rotate").classList.add("hide"); wakeOff(); sfx.musicStop(); hideOver("s-pause");
  setTimeout(() => { if (!game) releaseLandscape(); }, 0);
}
function finishMatch(r) {
  const o = curMatch, T = game.teams, g = game;
  if (o.kind === "champ") { Champ.record(champ, o.fix, r); persist(); }
  $("resTitle").textContent = o.kind === "champ" ? Champ.compName(champ) + " · " + o.label : "Fim de jogo";
  const w = r.winner;
  $("resWinner").classList.toggle("hide", w < 0);
  if (w >= 0) $("resWinner").innerHTML = `${kitHTML(T[w], w === 1, "xl")}<h2>${esc(T[w].name)}</h2>`;
  $("resScore").textContent = r.score[0] + " × " + r.score[1];
  $("resTeams").innerHTML = `${esc(T[0].name)} × ${esc(T[1].name)}` + (r.pen ? `<br>Pênaltis: ${r.pen[0]} × ${r.pen[1]}` : r.sd ? "<br>Decidido na morte súbita" : r.et && w >= 0 ? "<br>Decidido na prorrogação" : "");
  $("resMsg").textContent = w < 0 ? "Empate" : o.agg ? "Classificado!" : "Vitória!";
  if (o.agg) $("resTeams").insertAdjacentHTML("beforeend", `<br>Agregado: ${r.score[0] + o.agg[0]} × ${r.score[1] + o.agg[1]}`);
  const B = $("resBtns"); B.innerHTML = "";
  const add = (txt, cls, fn) => { const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = txt; b.onclick = fn; B.appendChild(b); };
  if (o.kind === "online") { net.matchEnded(r); add("Voltar à sala", "pri", () => { hideOver("s-result"); leaveGame(); net.showLobby(); }); add("Sair da sala", "", () => { hideOver("s-result"); leaveGame(); net.leave(); }); }
  else if (o.kind === "champ") add("Continuar", "pri", () => { hideOver("s-result"); leaveGame(); afterChampMatch(); });
  else { add("Revanche", "pri", () => { hideOver("s-result"); leaveGame(); startMatch(o); }); add("Mudar times", "", () => { hideOver("s-result"); leaveGame(); stack.length = 0; go("s-setup", false); renderSetup(); }); add("Menu principal", "", () => { hideOver("s-result"); leaveGame(); stack.length = 0; refreshMenu(); go("s-menu", false); }); }
  showOver("s-result");
}

/* ---------- pausa ---------- */
function pause(on) {
  if (!game || game.ended) return;
  if (!game.online) game.setPaused(on); if (on) showOver("s-pause"); else hideOver("s-pause");
  if (on) game.aim = null;
}
$("bPause").onclick = () => { sfx.click(); pause(true); };
$("pResume").onclick = () => pause(false);
$("pRestart").onclick = () => { const o = curMatch; hideOver("s-pause"); leaveGame(); startMatch(o); };
$("pSettings").onclick = () => { renderSettings(); hideOver("s-pause"); $("s-settings").classList.add("over"); showOver("s-settings"); $("s-settings").dataset.fromPause = "1"; };
$("pQuit").onclick = () => { const o = curMatch; leaveGame(); stack.length = 0; if (o && o.kind === "online") return net.leave(); if (o && o.kind === "champ") openHub(); else { refreshMenu(); go("s-menu", false); } };
$("bFs").onclick = toggleFS;
$("swFs").onclick = () => { sfx.click(); toggleFS(); };
const syncFS = () => $("swFs").classList.toggle("on", fsOn());
document.addEventListener("fullscreenchange", () => { syncFS(); setTimeout(resizeView, 100); });
$("rQuit").onclick = () => $("pQuit").onclick();
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); else if (game && !game.paused) wakeOn(); });
window.addEventListener("blur", () => { if (game && !game.ended && !game.paused && S.pauseBlur) pause(true); });

/* ---------- configurações ---------- */
function renderSettings() {
  segment($("sQty"), QTY_OPTS, S.qty, v => { S.qty = +v; saveS(); });
  segment($("sDur"), DUR_OPTS, isPreset(S.dur) ? S.dur : "c", v => { if (v === "c") { $("sDurC").classList.remove("hide"); $("sDurIn").value = S.dur; } else { S.dur = +v; $("sDurC").classList.add("hide"); saveS(); } });
  $("sDurC").classList.toggle("hide", isPreset(S.dur)); $("sDurIn").value = S.dur;
  segment($("sPitch"), PITCH_OPTS, S.pitch, v => { S.pitch = v; view.pitch = v; saveS(); });
  segment($("sAi"), AI_OPTS, S.ai, v => { S.ai = v; saveS(); });
  segment($("sKeeper"), [{ v: "auto", t: "Automático" }, { v: "manual", t: "Controlável" }], S.keeper === "manual" ? "manual" : "auto", v => { S.keeper = v; saveS(); });
  const sv = () => { $("sfxV").textContent = Math.round(S.sfx * 100) + "%"; $("spdV").textContent = S.speed.toFixed(2) + "×"; $("powV").textContent = S.power.toFixed(2) + "×"; };
  $("sSfx").value = S.sfx; $("sSpeed").value = S.speed; $("sPower").value = S.power; sv();
  $("sSfx").oninput = e => { S.sfx = +e.target.value; sv(); saveS(); };
  $("sSfx").onchange = () => { sfx.unlock(); sfx.hit(500); };
  $("sSpeed").oninput = e => { S.speed = +e.target.value; sv(); saveS(); };
  $("sPower").oninput = e => { S.power = +e.target.value; sv(); saveS(); };
  bindSwitch($("swMusic"), () => S.music, v => { S.music = v; if (v) { sfx.unlock(); sfx.musicStart(); } else sfx.musicStop(); });
  bindSwitch($("swVib"), () => S.vib, v => { S.vib = v; if (v) vibrate(40); });
  bindSwitch($("swExtra"), () => S.extra, v => { S.extra = v; });
  $("swExtra").classList.toggle("hide", TIE_RULE !== "penalties");   // só vale na regra antiga
  syncFS();
}
$("sDurIn").onchange = () => { S.dur = clamp(Math.round(+$("sDurIn").value) || 120, 20, 3600); $("sDurIn").value = S.dur; saveS(); };
$("sReset").onclick = () => { Object.assign(S, DEF); saveS(); renderSettings(); };
const settingsBack = $("s-settings").querySelector("[data-back]");
settingsBack.onclick = () => {
  sfx.click();
  const el = $("s-settings");
  if (el.dataset.fromPause) { el.classList.remove("over", "on"); delete el.dataset.fromPause; showOver("s-pause"); } else back();
};
