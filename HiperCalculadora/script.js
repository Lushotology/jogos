// ---------------------------------------
// Combinação (sem fatoriais gigantes)
// ---------------------------------------

function combinacao(n, k) {

    if (k < 0 || k > n) return 0;

    k = Math.min(k, n - k);

    let resultado = 1;

    for (let i = 1; i <= k; i++) {
        resultado *= (n - k + i);
        resultado /= i;
    }

    return resultado;
}

// ---------------------------------------
// Distribuição Hipergeométrica
// ---------------------------------------

function probHiper(N, n, K, k) {

    if (
        k < 0 ||
        k > K ||
        k > n ||
        n > N
    ) {
        return 0;
    }

    return (
        combinacao(K, k) *
        combinacao(N - K, n - k)
    ) /
    combinacao(N, n);
}

// ---------------------------------------

function porcentagem(valor) {
    return (valor * 100).toFixed(2) + "%";
}

// ---------------------------------------

function calcular() {

    const N = Number(document.getElementById("N").value);
    const n = Number(document.getElementById("n").value);
    const K = Number(document.getElementById("K").value);
    const k = Number(document.getElementById("k").value);

    // Validações

    if (
        !Number.isInteger(N) ||
        !Number.isInteger(n) ||
        !Number.isInteger(K) ||
        !Number.isInteger(k)
    ) {

        alert("Preencha todos os campos.");

        return;
    }

    if (N <= 0) {
        alert("O tamanho da população deve ser maior que zero.");
        return;
    }

    if (n > N) {
        alert("A amostra não pode ser maior que a população.");
        return;
    }

    if (K > N) {
        alert("O sucesso na população não pode ser maior que a população.");
        return;
    }

    if (k > K) {
        alert("O sucesso desejado não pode ser maior que o sucesso na população.");
        return;
    }

    // -----------------------------------
    // Exatamente k
    // -----------------------------------

    const exata =
        probHiper(
            N,
            n,
            K,
            k
        );

    // -----------------------------------
    // Até k
    // -----------------------------------

    let acumulada = 0;

    for (let i = 0; i <= k; i++) {

        acumulada += probHiper(
            N,
            n,
            K,
            i
        );

    }

    // -----------------------------------
    // k ou mais
    // -----------------------------------

    let maior = 0;

    for (
        let i = k;
        i <= Math.min(n, K);
        i++
    ) {

        maior += probHiper(
            N,
            n,
            K,
            i
        );

    }

    // -----------------------------------
    // Nenhuma
    // -----------------------------------

    const zero =
        probHiper(
            N,
            n,
            K,
            0
        );

    // -----------------------------------
    // Mostrar resultados
    // -----------------------------------

    document.getElementById(
        "resultado"
    ).hidden = false;

    document.getElementById(
        "principal"
    ).textContent =
    porcentagem(maior);

    document.getElementById(
        "maior"
    ).textContent =
    porcentagem(maior);

    document.getElementById(
        "menor"
    ).textContent =
    porcentagem(acumulada);

    document.getElementById(
        "exato"
    ).textContent =
    porcentagem(exata);

    document.getElementById(
        "zero"
    ).textContent =
    porcentagem(zero);

    // -----------------------------------
    // Interpretação amigável
    // -----------------------------------

    document.getElementById(
        "interpretacao"
    ).innerHTML =

        `<strong>Interpretação:</strong><br><br>

        Em média, a cada <strong>100 partidas</strong>,
        você alcançará esse resultado em cerca de
        <strong>${Math.round(maior * 100)}</strong>
        partidas.<br><br>

        A chance de encontrar
        <strong>${k}</strong>
        ou mais cartas desejadas é de
        <strong>${porcentagem(maior)}</strong>.`;
}

// ---------------------------------------
// ENTER CALCULA
// ---------------------------------------

document.addEventListener(
    "keydown",
    function (event) {

        if (event.key === "Enter") {
            calcular();
        }

    }
);

document.addEventListener("DOMContentLoaded", () => {

    const botao =
        document.getElementById("btnCalcular");

    if (botao) {
        botao.addEventListener(
            "click",
            calcular
        );
    }

});