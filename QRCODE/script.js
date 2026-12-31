"use strict";
const $ = s => document.querySelector(s);
/* cada tipo: [id, rótulo, placeholder] e como montar o texto do QR */
const TYPES = {
  "Link/Texto": { f: [["text", "Texto ou link", "https://exemplo.com"]], make: v => v.text },
  "Wi-Fi": {
    f: [["ssid", "Nome da rede", ""], ["pass", "Senha (vazio se for aberta)", ""]],
    make: v => { const e = s => s.replace(/([\\;,:"])/g, "\\$1"); return v.ssid && `WIFI:T:${v.pass ? "WPA" : "nopass"};S:${e(v.ssid)};P:${e(v.pass)};;`; }
  },
  "WhatsApp": {
    f: [["phone", "Número com DDD", "13 99999-9999"], ["msg", "Mensagem (opcional)", ""]],
    make: v => { let n = v.phone.replace(/\D/g, ""); if (n.length === 10 || n.length === 11) n = "55" + n; return n && `https://wa.me/${n}${v.msg ? "?text=" + encodeURIComponent(v.msg) : ""}`; }
  },
  "Pix": {
    f: [["key", "Chave Pix (celular: +5513999999999)", ""], ["name", "Nome de quem recebe", ""], ["city", "Cidade", ""], ["value", "Valor em R$ (opcional)", "10,00"]],
    make: pix
  }
};
/* Pix "copia e cola" (BR Code): campos id + tamanho + valor, com CRC16 no final */
function pix(v) {
  if (!v.key.trim() || !v.name.trim() || !v.city.trim()) return "";
  const clean = (s, n) => s.normalize("NFD").replace(/[^\x20-\x7e]/g, "").trim().slice(0, n);
  const f = (id, val) => id + String(val.length).padStart(2, "0") + val;
  const amount = Number(v.value.replace(/\./g, "").replace(",", "."));
  if (v.value.trim() && !(amount > 0)) return "";
  const data = f("00", "01") + f("26", f("00", "br.gov.bcb.pix") + f("01", v.key.trim())) + f("52", "0000") + f("53", "986") +
    (amount > 0 ? f("54", amount.toFixed(2)) : "") + f("58", "BR") + f("59", clean(v.name, 25)) + f("60", clean(v.city, 15)) + f("62", f("05", "***")) + "6304";
  let crc = 0xffff;
  for (const ch of data) { crc ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff; }
  return data + crc.toString(16).toUpperCase().padStart(4, "0");
}

let type = "Link/Texto", code = null, payload = "";
function tabs() {
  /* $("#tabs").innerHTML = Object.keys(TYPES).map(t => `<button class="${t === type ? "on" : ""}">${t}</button>`).join(""); */

  $("#tabs").innerHTML = Object.keys(TYPES)
  .filter(t => t === "Link/Texto")
  .map(t => `<button class="${t === type ? "on" : ""}">${t}</button>`)
  .join("");

  /* para reativar o wifi, zap e pix, só deixar a parte acima como comentario e remover o comentario acima */

  $("#fields").innerHTML = TYPES[type].f.map(([id, label, ph]) => `<label>${label}<input id="f_${id}" placeholder="${ph}" autocomplete="off"></label>`).join("");
  render();
}
function render() {
  const values = Object.fromEntries(TYPES[type].f.map(([id]) => [id, $("#f_" + id).value]));
  payload = TYPES[type].make(values) || ""; code = null;
  let message = payload ? "" : "Preencha os campos para gerar o código.";
  if (payload && typeof qrcode === "undefined") message = "Não consegui carregar a biblioteca. Verifique a internet.";
  else if (payload) {
    try {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
      code = qrcode(0, "M"); code.addData(payload); code.make();
    } catch (e) { code = null; message = "Texto longo demais para um QR Code."; }
  }
  const cv = $("#qr"); cv.hidden = !code;
  $("#png").disabled = $("#svg").disabled = !code;
  $("#copy").hidden = !(code && type === "Pix");
  if (code) {
    const n = code.getModuleCount(), s = 12, m = 4;           // margem de 4 módulos
    cv.width = cv.height = (n + m * 2) * s;
    const c = cv.getContext("2d");
    c.fillStyle = $("#bg").value; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = $("#fg").value;
    cells((x, y) => c.fillRect((x + m) * s, (y + m) * s, s, s));
    const light = h => [1, 3, 5].reduce((a, i, k) => a + parseInt(h.substr(i, 2), 16) * [0.299, 0.587, 0.114][k], 0);
    if (light($("#bg").value) - light($("#fg").value) < 100) message = "Atenção: use código escuro e fundo claro, ou a leitura pode falhar.";
  }
  $("#msg").textContent = message;
}
function cells(fn) {
  const n = code.getModuleCount();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) fn(x, y);
}
function download(href, name) { const a = document.createElement("a"); a.href = href; a.download = name; a.click(); }

$("#tabs").onclick = e => { if (e.target.tagName === "BUTTON") { type = e.target.textContent; tabs(); } };
$("#fields").oninput = $("#fg").oninput = $("#bg").oninput = render;
$("#png").onclick = () => download($("#qr").toDataURL("image/png"), "qrcode.png");
$("#svg").onclick = () => {
  const s = code.getModuleCount() + 8; let d = "";
  cells((x, y) => d += `M${x + 4} ${y + 4}h1v1h-1z`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="1024" height="1024" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="${$("#bg").value}"/><path d="${d}" fill="${$("#fg").value}"/></svg>`;
  download("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), "qrcode.svg");
};
$("#copy").onclick = () => navigator.clipboard.writeText(payload).then(() => $("#msg").textContent = "Código Pix copiado.", () => $("#msg").textContent = payload);
tabs();
