"use strict";
/* Jogo online para 2 pessoas. O anfitrião roda a física e envia o estado;
   o convidado só desenha e envia as jogadas. */
const net = (() => {
  const LIB = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
  const PREFIX = "fbotao27-";
  const SLOTS = 20;                         // vagas na lista pública de salas
  let listed = true, browser = null, browseId = 0;
  let peers = [], conn = null, role = null, code = "", name = "", pass = "";
  let myKit = load("fb_netkit", null);
  let room = null, sendT = 0, events = [], lastState = 0, attempt = 0;
  const api = { get role() { return role; }, guestHold: false };
  const msg = t => { $("oMsg").textContent = t; };
  const send = m => { if (conn && conn.open) conn.send(m); };
  const slug = s => norm(s).trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const validTeam = (id, f) => Object.prototype.hasOwnProperty.call(TEAMS, id) ? id : f;
  /* times criados pelo jogador viajam com nome e cores */
  const defOf = id => /^MY\./.test(id) && TEAMS[id] ? { id, name: TEAMS[id].name, c1: TEAMS[id].c1, c2: TEAMS[id].c2, c3: TEAMS[id].c3, style: TEAMS[id].style, skill: TEAMS[id].skill } : null;
  const learn = d => { if (d && /^MY\.[a-z0-9]{1,12}$/.test(d.id) && !myTeams.some(t => t.id === d.id)) putTeam(d.id, d); };

  function loadLib() {
    if (window.Peer) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement("script"); s.src = LIB; s.onload = ok;
      s.onerror = () => { s.remove(); fail(); }; document.head.appendChild(s);
    });
  }
  function reset() {
    attempt++;
    const c = conn, p = peers; conn = null; peers = []; role = null; room = null; api.guestHold = false;
    try { c && c.close(); } catch (e) {}
    p.forEach(x => { try { x.destroy(); } catch (e) {} });
  }
  api.leave = (text) => {
    if (game && game.online) leaveGame();
    reset(); hideOver("s-result"); hideOver("s-pause"); hideOver("s-kit");
    stack.length = 0; stack.push("s-menu"); go("s-online", false); msg(text || ""); browse();
  };

  /* ----- anfitrião ----- */
  function listen(id, handler) {
    return new Promise((ok, fail) => {
      const p = new Peer(id); peers.push(p);
      p.on("open", ok);
      p.on("error", e => fail(e));
      p.on("connection", handler || (c => accept(c, id)));
      p.on("disconnected", () => { if (!p.destroyed) p.reconnect(); });
    });
  }
 /* responde a quem está montando a lista; sala com senha não revela o código */
  function answerInfo(c) {
    c.on("data", d => {
      if (!d || d.t !== "info" || role !== "host" || !room) return;
      c.send({ t: "info", name: name || "Sala de " + TEAMS[room.host].name, locked: !!name, code: name ? null : code, full: !!conn, qty: room.o.qty, dur: room.o.dur });
    });
  }
  /* ocupa a primeira vaga livre da lista */
  async function publishRoom(my) {
    const first = Math.floor(Math.random() * SLOTS);
    for (let i = 0; i < SLOTS && my === attempt; i++) {
      try { await listen(PREFIX + "dir-" + (first + i) % SLOTS, answerInfo); return true; }
      catch (e) { const p = peers.pop(); p && p.destroy(); if (!e || e.type !== "unavailable-id") break; }
    }
    return false;
  }
  function stopBrowse() { browseId++; if (browser) { try { browser.destroy(); } catch (e) {} browser = null; } }
  async function browse() {
    stopBrowse(); const my = browseId, list = $("roomList"), info = t => { $("roomMsg").textContent = t; };
    list.innerHTML = ""; info("Procurando salas…");
    try { await loadLib(); } catch (e) { return info("Sem conexão com a internet."); }
    if (my !== browseId) return;
    const p = browser = new Peer(), seen = new Set();
    p.on("error", e => { if (my === browseId && e.type !== "peer-unavailable") info("Não foi possível buscar as salas."); });
    p.on("open", () => {
      for (let i = 0; i < SLOTS; i++) {
        const c = p.connect(PREFIX + "dir-" + i, { reliable: true });
        c.on("open", () => c.send({ t: "info" }));
        c.on("data", d => { if (my === browseId && d && d.t === "info" && !seen.has(i)) { seen.add(i); addRoom(d); info(""); } });
      }
    });
    setTimeout(() => { if (my !== browseId) return; if (!seen.size) info("Nenhuma sala disponível agora. Crie a sua!"); stopBrowse(); }, 5000);
  }
  function addRoom(d) {
    const title = String(d.name).slice(0, 30), b = document.createElement("button");
    b.className = "btn room"; b.disabled = !!d.full;
    b.innerHTML = `<span>${d.locked ? "🔒 " : ""}${esc(title)}<small>${+d.qty}×${+d.qty} · ${fmtTime(+d.dur || 0)}${d.full ? " · cheia" : d.locked ? " · pede senha" : " · toque para entrar"}</small></span>`;
    b.onclick = () => {
      sfx.click();
      if (d.locked) { $("jRoom").value = title; $("jPass").value = ""; $("jPass").focus(); msg("Digite a senha e toque em Entrar."); $("jPass").scrollIntoView({ block: "center" }); }
      else { $("jRoom").value = String(d.code || ""); $("jPass").value = ""; join(); }
    };
    $("roomList").appendChild(b);
  }
  function accept(c, id) {
    c.on("data", d => {
      if (!d || role !== "host") return;
      if (c === conn) return hostData(d);
      if (d.t !== "hello") return;
      const byName = !id.startsWith(PREFIX + "c-");
      const refuse = why => { c.send({ t: "no", why }); setTimeout(() => c.close(), 500); };
      if (conn) return refuse("A sala já está cheia.");
      if (byName && d.pass !== pass) return refuse("Senha incorreta.");
      conn = c; learn(d.def); room.guest = validTeam(d.team, "SEL.arg"); room.guestKeeper = d.keeper === "manual" ? "manual" : "auto"; room.guestKit = cleanKit(d.kit);
      renderLobby(); sendRoom();
    });
    c.on("close", () => {
      if (c !== conn || role !== "host") return;
      conn = null; room.guest = null; api.guestHold = false;
      if (game && game.online) { leaveGame(); hideOver("s-result"); api.showLobby(); $("lInfo").insertAdjacentHTML("beforeend", "<p class='gold'>O adversário saiu.</p>"); }
      else renderLobby();
    });
  }
  async function create() {
    name = $("oName").value.trim(); pass = $("oPass").value;
    if (name && (!slug(name) || !pass)) return msg("Para usar um nome, use letras ou números e defina uma senha.");
    stopBrowse(); reset(); const my = attempt; msg("Criando sala…");
    try {
      await loadLib(); if (my !== attempt) return;
      const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      code = Array.from({ length: 5 }, () => pick(abc)).join("");
      role = "host";
      room = { hostKit: cleanKit(myKit), guestKit: null, host: setup.A, guest: null, guestKeeper: "auto", o: { qty: S.qty, dur: isPreset(S.dur) ? S.dur : 120, tie: 0, gk: 1, pitch: S.pitch, keeper: S.keeper } };
      await listen(PREFIX + "c-" + code.toLowerCase());
      if (name) await listen(PREFIX + "n-" + slug(name));
      if (my !== attempt) return;
      const shown = listed && await publishRoom(my);
      if (my !== attempt) return;
      room.listed = shown;
      msg(""); api.showLobby();
    } catch (e) {
      if (my !== attempt) return;
      reset(); msg(e && e.type === "unavailable-id" ? "Já existe uma sala com esse nome. Escolha outro." : "Não foi possível criar a sala. Verifique a internet.");
    }
  }
  function sendRoom() { if (role === "host") send({ t: "room", def: defOf(room.host), host: room.host, hostKit: room.hostKit, o: room.o }); }
  function hostData(d) {
    if (d.t === "team") { learn(d.def); room.guest = validTeam(d.team, room.guest); room.guestKeeper = d.keeper === "manual" ? "manual" : "auto"; room.guestKit = cleanKit(d.kit); renderLobby(); }
    else if (!game || !game.online) return;
    else if (d.t === "hold") api.guestHold = !!d.on;
    else if (d.t === "flick") {
      const b = game.W.bodies[d.i];
      const turn = game.state === "penAim" ? game.pen.sh : game.turn;
      if (b && b.type === "b" && turn === 1 && (b.side === 1 || game.state === "penAim") && Number.isFinite(d.ang) && Number.isFinite(d.p) && !api.guestHold) game.flick(b, d.ang, clamp(d.p, 0, 1));
    } else if (d.t === "keeper") {
      const k = game.keeper(1); if (k && !k.auto && Number.isFinite(d.y)) k.ty = d.y;
    }
  }
  function start() {
    if (role !== "host" || !conn || !room.guest) return;
    const o = room.o, m = { t: "start", defs: [defOf(room.host), defOf(room.guest)], a: room.host, b: room.guest, kits: [room.hostKit, room.guestKit], o, gk: room.guestKeeper };
    send(m); api.guestHold = false;
    launch(m, 0);
    const events0 = game.processEvents.bind(game);      // copia os sons para o convidado
    game.processEvents = () => { events.push(...game.W.ev.slice(0, 4).map(e => ({ t: e.t, imp: e.imp }))); events0(); };
  }
  api.hostTick = (dt, hold) => {
    sendT += dt; if (sendT < 1 / 30) return; sendT = 0;
    const g = game;
    g.waiting = hold ? "Aguardando o adversário girar o celular…" : "";
    send({ t: "s", bodies: g.W.bodies.map(b => ({ type: b.type, x: b.x, y: b.y, r: b.r, L: b.L, rot: b.rot, side: b.side, team: b.team, auto: b.auto, ty: b.ty })),
      score: g.score, phase: g.phase, timeLeft: g.timeLeft, state: g.state, turn: g.turn, banner: g.banner, pen: g.pen, hold, ev: events.splice(0, 8) });
  };
  api.matchEnded = r => { if (role === "host") send({ t: "end", r }); };

  /* ----- convidado ----- */
  async function join() {
    const q = $("jRoom").value.trim(), p = $("jPass").value;
    if (!slug(q)) return msg("Digite o código ou o nome da sala.");
    stopBrowse(); reset(); const my = attempt; msg("Procurando sala…");
    try { await loadLib(); } catch (e) { return msg("Sem conexão com a internet."); }
    if (my !== attempt) return;
    role = "guest";
    const peer = new Peer(); peers.push(peer);
    const ids = [];
    if (/^[a-z0-9]{5}$/i.test(q)) ids.push(PREFIX + "c-" + q.toLowerCase());
    ids.push(PREFIX + "n-" + slug(q));
    const fail = text => { if (my === attempt) { reset(); api.leave(text); } };
    let next = 0;
    const tryNext = () => {
      if (my !== attempt) return;
      if (next >= ids.length) return fail("Sala não encontrada.");
      const c = peer.connect(ids[next++], { reliable: true });
      c.on("open", () => { conn = c; c.send({ t: "hello", pass: p, def: defOf(setup.B), team: setup.B, keeper: S.keeper, kit: cleanKit(myKit) }); });
      c.on("data", d => { if (my === attempt && d) guestData(d); });
      c.on("close", () => { if (my === attempt && c === conn) api.leave("A sala foi encerrada."); });
    };
    peer.on("open", tryNext);
    peer.on("error", e => { if (e.type === "peer-unavailable") tryNext(); else fail("Falha na conexão. Tente outra rede ou o Wi-Fi."); });
    setTimeout(() => { if (my === attempt && !room) fail("A sala não respondeu. Tente outra rede ou o Wi-Fi."); }, 15000);
  }
  function guestData(d) {
    if (d.t === "no") return api.leave(d.why);
    if (d.t === "room") {
      learn(d.def);
      const first = !room;
      room = { host: validTeam(d.host, "SEL.bra"), hostKit: cleanKit(d.hostKit), guest: room ? room.guest : setup.B, guestKit: room ? room.guestKit : cleanKit(myKit), o: d.o };
      if (first) { msg(""); api.showLobby(); } else renderLobby();
    } else if (d.t === "start") {
      (d.defs || []).forEach(learn);
      d.a = validTeam(d.a, "SEL.bra"); d.b = validTeam(d.b, "SEL.arg");
      hideOver("s-result"); if (game) leaveGame();
      launch(d, 1); lastState = performance.now();
    } else if (!game || !game.online) return;
    else if (d.t === "s") apply(d);
    else if (d.t === "end" && !game.ended) { game.ended = true; if (d.r.winner >= 0) sfx.win(); finishMatch(d.r); }
  }
  function apply(d) {
    const g = game, W = g.W, mine = g.keeper(1), myTy = mine && !mine.auto ? mine.ty : null;
    lastState = performance.now();
    if (W.bodies.length === d.bodies.length && d.bodies.every((b, i) => b.type === W.bodies[i].type)) d.bodies.forEach((b, i) => Object.assign(W.bodies[i], b));
    else { W.bodies = d.bodies; g.aim = null; }
    if (myTy != null && g.keeper(1)) g.keeper(1).ty = myTy;
    if (d.score[0] + d.score[1] > g.score[0] + g.score[1]) {
      const s = d.score[1] > g.score[1] ? 1 : 0;
      g.spawnConfetti(s, 1 - s); sfx.goal(); vibrate([60, 40, 120]);
    } else if (d.phase !== g.phase) sfx.whistle();
    if (d.banner) { if (!g.banner || g.banner.text !== d.banner.text || g.banner.sub !== d.banner.sub) g.banner = d.banner; } else g.banner = null;
    Object.assign(g, { score: d.score, phase: d.phase, timeLeft: d.timeLeft, state: d.state, turn: d.turn, pen: d.pen });
    g.hold = d.hold;
    if (g.aim && g.aimSide() < 0) g.aim = null;
    d.ev.forEach(e => { if (e.t === "hit" && e.imp > 40) sfx.hit(e.imp); else if (e.t === "wall" && e.imp > 120) sfx.wall(e.imp); else if (e.t === "post") sfx.post(); });
  }
  api.guestTick = (dt, upright) => {
    const g = game;
    g.updateParticles(Math.min(dt, 0.5));
    sendT += dt;
    if (sendT >= 0.1 || upright !== g.wasUpright) {
      sendT = 0; g.wasUpright = upright; send({ t: "hold", on: upright });
    }
    const k = g.keeper(1); if (k && !k.auto && k.ty !== g.sentY) { g.sentY = k.ty; send({ t: "keeper", y: k.ty }); }
    g.waiting = performance.now() - lastState > 2000 ? "Aguardando o anfitrião…" : g.hold ? "Partida pausada: aguardando girar o celular…" : "";
  };

  /* ----- comum ----- */
  function launch(m, local) {
    hideOver("s-kit");
    events = []; sendT = 0;
    const o = m.o;
    startMatch({ kind: "online", local, t: [m.a, m.b], kits: m.kits, ctrl: ["human", "human"], needWinner: !!o.tie,
      km: [o.keeper === "manual", m.gk === "manual"], opts: { qty: clamp(o.qty | 0, 1, 5), dur: clamp(+o.dur || 120, 20, 3600), pitch: o.pitch, gk: o.gk === 0 ? 0 : 1 } });
    if (local === 1) {
      const g = game;
      g.flick = (body, ang, p) => { send({ t: "flick", i: g.W.bodies.indexOf(body), ang, p }); g.aim = null; };
    }
  }
  api.showLobby = () => { if (!role) return api.leave(); stack.length = 0; stack.push("s-menu", "s-online"); go("s-lobby", false); renderLobby(); };
  function teamCard(id, away, label, kit) {
    if (!id) return `<span><b>Aguardando adversário…</b><small>${label}</small></span>`;
    const t = dressed(id, kit);
    return `${kitHTML(t, away)}<span><small>${label}</small><b>${esc(t.name)}</b></span>`;
  }
  function renderLobby() {
    if (!room) return;
    const host = role === "host";
    $("lInfo").innerHTML = host
      ? `<p class="sub">Passe este código para o adversário</p><div class="code">${code}</div>${name ? `<p class="sub">Ou o nome “${esc(name)}” com a sua senha.</p>` : ""}<p class="sub">${room.listed ? "A sala aparece na lista de salas disponíveis." : "Sala fora da lista pública."}</p>`
      : `<p>Você entrou na sala. Escolha seu time e espere o anfitrião começar.</p>`;
    $("lMine").innerHTML = teamCard(host ? room.host : room.guest, !host, "Seu time (toque para trocar)", host ? room.hostKit : room.guestKit);
    $("lOther").innerHTML = teamCard(host ? room.guest : room.host, host, "Adversário", host ? room.guestKit : room.hostKit);
    if (host) renderOpts($("lOpts"), room.o, ["qty", "dur", "tie", "gk", "keeper", "pitch"], sendRoom);
    else {
      const o = room.o, pt = PITCH_OPTS.find(x => x.v === o.pitch);
      $("lOpts").innerHTML = `<div class="card sub">${+o.qty}×${+o.qty}, ${fmtTime(+o.dur)} de jogo, ${o.tie ? "prorrogação e morte súbita" : "empate vale"}, ${o.gk === 0 ? "sem goleiro" : "com goleiro"}, gramado ${pt ? pt.t.toLowerCase() : ""}.</div><div class="lab">Controle do seu goleiro</div><div class="seg" id="lKeep"></div>`;
      segment($("lKeep"), KEEP_OPTS, S.keeper, v => { S.keeper = v; saveS(); send({ t: "team", def: defOf(room.guest), team: room.guest, keeper: v, kit: room.guestKit }); });
    }
    $("lStart").classList.toggle("hide", !host);
    $("lStart").textContent = "▶ Começar partida"; $("lStart").disabled = !(conn && room.guest);
  }
  /* avisa o outro lado sobre meu time e uniforme */
  function publish() {
    if (role === "host") sendRoom(); else send({ t: "team", def: defOf(room.guest), team: room.guest, keeper: S.keeper, kit: room.guestKit });
    renderLobby();
  }
  function setMyKit(kit) {
    myKit = kit; save("fb_netkit", kit);
    if (!room) return;
    if (role === "host") room.hostKit = kit; else room.guestKit = kit;
    publish();
  }
  $("lMine").onclick = () => openPicker("Seu time", id => {
    if (!room) return;
    if (role === "host") room.host = id; else room.guest = id;
    setMyKit(null);
  });
  $("lKit").onclick = () => { if (room) openKit(role === "host" ? room.host : room.guest, role !== "host", role === "host" ? room.hostKit : room.guestKit, setMyKit); };
  $("mOnline").onclick = () => { sfx.unlock(); sfx.click(); msg(""); go("s-online"); browse(); };
  $("roomRefresh").onclick = () => { sfx.click(); browse(); };
  $("oPublic").onclick = () => { listed = !listed; $("oPublic").classList.toggle("on", listed); sfx.click(); };
  $("oCreate").onclick = () => { sfx.unlock(); create(); };
  $("oJoin").onclick = () => { sfx.unlock(); join(); };
  $("lStart").onclick = () => { sfx.unlock(); start(); };
  $("lLeave").onclick = () => { sfx.click(); api.leave(); };
  return api;
})();
