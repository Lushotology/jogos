"use strict";
/* Configurações e regras */
/* ---------- Configurações (salvas sozinhas) ---------- */
const DEF = { qty: 5, dur: 120, ai: "medium", sfx: 0.7, music: false, vib: true, speed: 1, power: 1, keeper: "auto", extra: false, ctrl: "ha", fs: false, pitch: "listras", gk: 1 };
const S = Object.assign({}, DEF, load("fb_settings", {}));
const saveS = () => save("fb_settings", S);


/* ---------- Regra de desempate nos mata-matas ----------
   "suddenDeath": prorrogação de 1 min jogada inteira e, se persistir o empate, morte súbita.
   "penalties":   regra antiga (prorrogação opcional com gol de ouro e disputa de pênaltis).
   Todo o código dos pênaltis continua em match.js e champ.js: basta trocar o valor abaixo. */
const TIE_RULE = "suddenDeath";
