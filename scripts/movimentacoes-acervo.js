let paginaHistorico = 1;
let totalPaginasHistorico = 1;
let requisicaoHistorico = 0;

const registrosPorPaginaHistorico = 20;

const formatarDataMovimentacao = (data) => {
    return new Date(data).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const criarCelulaHistorico = (texto, classe) => {
    const celula = document.createElement("td");

    celula.textContent = texto;

    if (classe) {
        celula.className = classe;
    }

    return celula;
};

const criarLinhaHistorico = (movimentacao) => {
    const linha = document.createElement("tr");

    const informacoes = document.createElement("td");

    informacoes.className = "gerenciamento-livro";

    const titulo = document.createElement("strong");

    titulo.textContent = movimentacao.titulo;

    const isbn = document.createElement("span");

    isbn.textContent =
        "ISBN: " + (movimentacao.isbn || "Não informado");

    informacoes.append(titulo, isbn);

    const entrada = movimentacao.tipo === "ENTRADA";

    const tipo = criarCelulaHistorico(
        (entrada ? "+" : "−") + movimentacao.quantidade,
        entrada
            ? "movimentacao-entrada"
            : "movimentacao-saida"
    );

    const anterior = criarCelulaHistorico(
        movimentacao.quantidade_anterior
    );

    const posterior = criarCelulaHistorico(
        movimentacao.quantidade_posterior
    );

    const motivo = criarCelulaHistorico(
        movimentacao.motivo
    );

    const administrador = criarCelulaHistorico(
        movimentacao.administrador
    );

    const data = criarCelulaHistorico(
        formatarDataMovimentacao(
            movimentacao.data_movimentacao
        )
    );

    linha.append(
        informacoes,
        tipo,
        anterior,
        posterior,
        motivo,
        administrador,
        data
    );

    return linha;
};

const atualizarPaginacaoHistorico = (total) => {
    totalPaginasHistorico = Math.max(
        1,
        Math.ceil(total / registrosPorPaginaHistorico)
    );

    document.getElementById("total-historico").textContent =
        total === 1
            ? "1 movimentação encontrada"
            : total + " movimentações encontradas";

    document.getElementById("pagina-historico").textContent =
        "Página " + paginaHistorico
        + " de " + totalPaginasHistorico;

    document.getElementById("anterior-historico").disabled =
        paginaHistorico <= 1;

    document.getElementById("proximo-historico").disabled =
        paginaHistorico >= totalPaginasHistorico;

    document.getElementById("paginacao-historico").hidden =
        totalPaginasHistorico <= 1;
};

const carregarHistorico = async () => {
    const requisicaoAtual = ++requisicaoHistorico;

    const lista = document.getElementById(
        "lista-historico"
    );

    const mensagem = document.getElementById(
        "mensagem-historico"
    );

    const pesquisa = document.getElementById(
        "pesquisa-historico"
    ).value.trim();

    lista.replaceChildren();

    mensagem.hidden = false;

    mensagem.textContent = "Carregando movimentações...";

    document.getElementById(
        "paginacao-historico"
    ).hidden = true;

    document.getElementById(
        "total-historico"
    ).textContent = "";

    try {
        const resultado = await consultarMovimentacoesAcervo(
            pesquisa,
            paginaHistorico
        );

        if (requisicaoAtual !== requisicaoHistorico) {
            return;
        }

        atualizarPaginacaoHistorico(resultado.total);

        if (resultado.movimentacoes.length === 0) {

            mensagem.textContent =
                "Nenhuma movimentação encontrada.";

            return;
        }

        mensagem.hidden = true;

        resultado.movimentacoes.forEach(movimentacao => {
            lista.appendChild(
                criarLinhaHistorico(movimentacao)
            );
        });

    } catch (error) {
        if (requisicaoAtual !== requisicaoHistorico) {
            return;
        }

        console.error(
            "Erro ao consultar histórico:",
            error
        );

        mensagem.textContent =
            "Não foi possível carregar o histórico. Tente novamente.";

        mensagem.hidden = false;
    }
};

const iniciarHistorico = async () => {
    const usuario = await protegerPaginaAcervo();

    if (!usuario) {
        return;
    }

    document.getElementById(
        "form-historico"
    ).addEventListener("submit", (e) => {

        e.preventDefault();

        paginaHistorico = 1;

        carregarHistorico();
    });

    document.getElementById(
        "anterior-historico"
    ).addEventListener("click", () => {

        if (paginaHistorico > 1) {
            paginaHistorico--;

            carregarHistorico();
        }
    });

    document.getElementById(
        "proximo-historico"
    ).addEventListener("click", () => {

        if (paginaHistorico < totalPaginasHistorico) {
            paginaHistorico++;

            carregarHistorico();
        }
    });

    document.getElementById(
        "carregando-historico"
    ).hidden = true;

    document.getElementById(
        "conteudo-historico"
    ).hidden = false;

    await carregarHistorico();
};

document.addEventListener(
    "DOMContentLoaded",
    iniciarHistorico
);