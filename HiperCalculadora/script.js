// ---------------------------------------
// Distribuição hipergeométrica
// (usa logaritmos: não estoura mesmo com decks enormes)
// ---------------------------------------
const logFat = [0];
function garantirFatorial(n) {
  for (let i = logFat.length; i <= n; i++) logFat[i] = logFat[i - 1] + Math.log(i);
}
function logComb(a, b) {
  return logFat[a] - logFat[b] - logFat[a - b];
}

// Chance de comprar exatamente i cópias
function probHiper(N, n, K, i) {
  if (i < 0 || i > K || i > n || n - i > N - K) return 0;
  return Math.exp(logComb(K, i) + logComb(N - K, n - i) - logComb(N, n));
}

// ---------------------------------------
// Utilidades
// ---------------------------------------
const $ = id => document.getElementById(id);
const CAMPOS = ["N", "n", "K", "k"];
const MINIMO = { N: 1, n: 0, K: 0, k: 0 };
const PADRAO = { N: 99, n: 7, K: 10, k: 1 };
const MAX_DECK = 100000;
const MAX_BARRAS = 24;

function pct(p) {
  if (p <= 0) return "0%";
  if (p >= 0.9995) return "100%";
  if (p < 0.0005) return "<0,1%";
  return (p * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
}

function ler(id) {
  const txt = $(id).value.trim();
  if (txt === "") return null;
  const x = Number(txt);
  return Number.isInteger(x) ? x : NaN;
}

function validar(v) {
  const vazios = CAMPOS.filter(c => v[c] === null);
  if (vazios.length) return { msg: "Preencha todos os campos.", ruins: vazios };
  const invalidos = CAMPOS.filter(c => Number.isNaN(v[c]) || v[c] < 0);
  if (invalidos.length) return { msg: "Use apenas números inteiros, sem negativos.", ruins: invalidos };
  if (v.N < 1) return { msg: "O deck precisa ter pelo menos 1 carta.", ruins: ["N"] };
  if (v.N > MAX_DECK) return { msg: "Use um deck de até 100.000 cartas.", ruins: ["N"] };
  if (v.n > v.N) return { msg: "Você não pode comprar mais cartas do que existem no deck.", ruins: ["n"] };
  if (v.K > v.N) return { msg: "As cópias não podem ser mais que o total de cartas do deck.", ruins: ["K"] };
  if (v.k > v.K) return { msg: "Você quer mais cópias do que existem no deck.", ruins: ["k"] };
  return null;
}

// ---------------------------------------
// Gráfico: uma barra para cada quantidade de cópias
// ---------------------------------------
function desenharGrafico(probs, k) {
  const chart = $("chart");
  const axis = $("axis");
  chart.innerHTML = "";

  // mostra só a faixa que importa (ignora a cauda de chances minúsculas)
  let ultimo = 0;
  probs.forEach((p, i) => { if (p >= 0.0005) ultimo = i; });
  const fim = Math.min(Math.max(k, ultimo), probs.length - 1);
  const ini = Math.max(0, fim - (MAX_BARRAS - 1));
  const total = fim - ini + 1;
  const maior = Math.max(...probs.slice(ini, fim + 1), 0.0001);

  chart.classList.toggle("compact", total > 12);
  const passo = total > 16 ? (total > 22 ? 3 : 2) : 1;
  const resumo = [];
  let eixo = "";

  for (let i = ini; i <= fim; i++) {
    const p = probs[i] || 0;
    const col = document.createElement("div");
    col.className = "col" + (i >= k ? " hit" : "");
    const wrap = document.createElement("div");
    wrap.className = "barwrap";
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.setProperty("--h", (p / maior * 88).toFixed(1) + "%");
    const val = document.createElement("span");
    val.className = "val";
    val.textContent = p >= 0.005 ? Math.round(p * 100) + "%" : "";
    bar.appendChild(val);
    wrap.appendChild(bar);
    col.appendChild(wrap);
    chart.appendChild(col);
    eixo += `<span>${(i - ini) % passo === 0 ? i : ""}</span>`;
    resumo.push(`${i}: ${pct(p)}`);
  }
  axis.innerHTML = eixo;
  chart.setAttribute("aria-label", "Chance de comprar exatamente cada quantidade de cópias. " + resumo.join("; "));
}

// ---------------------------------------
// Atualiza a tela
// ---------------------------------------
function atualizar() {
  const v = {};
  CAMPOS.forEach(c => { v[c] = ler(c); });
  const erro = validar(v);

  CAMPOS.forEach(c => {
    document.querySelector(`.stepper[data-field="${c}"]`)
      .classList.toggle("bad", !!erro && erro.ruins.includes(c));
  });
  marcarPresets();

  if (erro) {
    $("erro").textContent = erro.msg;
    $("erro").hidden = false;
    $("detalhes").hidden = true;
    $("readoutLabel").textContent = "Confira os números";
    $("readoutValue").textContent = "—";
    $("meterFill").style.transform = "scaleX(0)";
    return;
  }

  $("erro").hidden = true;
  $("detalhes").hidden = false;
  salvar(v);

  const { N, n, K, k } = v;
  garantirFatorial(N);

  const topo = Math.min(n, K);
  const probs = [];
  for (let i = 0; i <= topo; i++) probs.push(probHiper(N, n, K, i));

  const soma = (de, ate) => {
    let s = 0;
    for (let i = de; i <= ate; i++) s += probs[i] || 0;
    return Math.min(1, Math.max(0, s));
  };
  const maior = soma(k, topo);
  const menor = soma(0, Math.min(k, topo));
  const exato = probs[k] || 0;
  const zero = probs[0];

  $("readoutLabel").textContent = k === 1 ? "Pelo menos 1 cópia" : `Pelo menos ${k} cópias`;
  $("readoutValue").textContent = pct(maior);
  $("meterFill").style.transform = `scaleX(${maior})`;

  $("lblMaior").textContent = `${k} ou mais`;
  $("lblMenor").textContent = `${k} ou menos`;
  $("lblExato").textContent = `Exatamente ${k}`;
  $("maior").textContent = pct(maior);
  $("menor").textContent = pct(menor);
  $("exato").textContent = pct(exato);
  $("zero").textContent = pct(zero);

  $("interpretacao").innerHTML =
    `Em <strong>100 partidas</strong>, você compra <strong>${k}</strong> ou mais cópias em cerca de ` +
    `<strong>${Math.round(maior * 100)}</strong> delas.`;

  desenharGrafico(probs, k);
}

// ---------------------------------------
// Memória dos últimos valores
// ---------------------------------------
function salvar(v) {
  try { localStorage.setItem("hiper", JSON.stringify(v)); } catch (e) {}
}
function carregar() {
  let v = PADRAO;
  try {
    const salvo = JSON.parse(localStorage.getItem("hiper"));
    if (salvo && CAMPOS.every(c => Number.isInteger(salvo[c]) && salvo[c] >= 0)) v = salvo;
  } catch (e) {}
  CAMPOS.forEach(c => { $(c).value = v[c]; });
}

// ---------------------------------------
// Botões − e + (segurar repete) e atalhos
// ---------------------------------------
function passo(id, delta) {
  const atual = Number($(id).value) || 0;
  $(id).value = Math.max(MINIMO[id], atual + delta);
  atualizar();
}

function ligarStepper(box) {
  const id = box.dataset.field;
  box.querySelectorAll("button[data-step]").forEach(b => {
    const delta = +b.dataset.step;
    let espera = null, repete = null;
    const parar = () => { clearTimeout(espera); clearInterval(repete); };

    b.addEventListener("pointerdown", e => {
      e.preventDefault();
      passo(id, delta);
      espera = setTimeout(() => { repete = setInterval(() => passo(id, delta), 90); }, 420);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, parar));
    b.addEventListener("contextmenu", e => e.preventDefault());
    // teclado (Enter/Espaço) também funciona
    b.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); passo(id, delta); }
    });
  });
}

function marcarPresets() {
  document.querySelectorAll(".presets").forEach(grupo => {
    const atual = $(grupo.dataset.for).value.trim();
    grupo.querySelectorAll("button").forEach(b => {
      const on = b.dataset.v === atual;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  carregar();
  document.querySelectorAll(".stepper").forEach(ligarStepper);
  CAMPOS.forEach(c => {
    $(c).addEventListener("input", atualizar);
    $(c).addEventListener("keydown", e => { if (e.key === "Enter") e.target.blur(); });
    $(c).addEventListener("focus", e => e.target.select());
  });
  document.querySelectorAll(".presets button").forEach(b =>
    b.addEventListener("click", () => {
      $(b.parentElement.dataset.for).value = b.dataset.v;
      atualizar();
    }));
  atualizar();
});