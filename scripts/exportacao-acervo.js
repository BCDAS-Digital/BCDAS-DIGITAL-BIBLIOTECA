
let exportacaoEmAndamento = false;

const tamanhoLoteExportacao = 500;

const colunasExportacaoAcervo = [
    { campo: "id", titulo: "Código do livro" },
    { campo: "titulo", titulo: "Título" },
    { campo: "autores", titulo: "Autores" },
    { campo: "categoria", titulo: "Categoria" },
    { campo: "editora", titulo: "Editora" },
    { campo: "ano_publicacao", titulo: "Ano de publicação" },
    { campo: "isbn", titulo: "ISBN" },
    { campo: "quantidade_exemplares", titulo: "Quantidade de exemplares" },
    { campo: "sinopse", titulo: "Sinopse" },
    { campo: "capa", titulo: "Arquivo da capa" },
    { campo: "data_cadastro", titulo: "Data de cadastro", data: true }
];

const colunasExportacaoMovimentacoes = [
    { campo: "id", titulo: "Código da movimentação" },
    { campo: "livro_id", titulo: "Código do livro" },
    { campo: "titulo", titulo: "Título" },
    { campo: "isbn", titulo: "ISBN" },
    { campo: "tipo", titulo: "Tipo de movimentação" },
    { campo: "quantidade", titulo: "Quantidade movimentada" },
    { campo: "quantidade_anterior", titulo: "Quantidade anterior" },
    { campo: "quantidade_posterior", titulo: "Quantidade posterior" },
    { campo: "motivo", titulo: "Motivo" },
    { campo: "administrador", titulo: "Responsável" },
    { campo: "data_movimentacao", titulo: "Data da movimentação", data: true }
];

const exibirMensagemExportacao = (texto, tipo) => {
    const mensagem = document.getElementById(
        "mensagem-exportacao"
    );

    mensagem.className =
        "alert alert-" + tipo + " mt-3 mb-0";

    mensagem.textContent = texto;

    mensagem.hidden = false;
};

const bloquearExportacao = (bloquear) => {
    document.getElementById(
        "exportar-acervo"
    ).disabled = bloquear;

    document.getElementById(
        "exportar-movimentacoes"
    ).disabled = bloquear;
};

const formatarDataExportacao = (valor) => {
    if (!valor) {
        return "";
    }

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) {
        return "";
    }

    return data.toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
};

const formatarCampoCsv = (valor) => {
    if (valor === null || valor === undefined) {
        return '""';
    }

    let texto = String(valor);

    if (
        typeof valor === "string"
        && /^[\s\uFEFF]*[=+\-@\t\r\n]/.test(texto)
    ) {
        texto = "'" + texto;
    }

    texto = texto.replace(/"/g, '""');

    return '"' + texto + '"';
};

const gerarConteudoCsv = (registros, colunas) => {
    const linhas = [];

    const cabecalho = colunas
        .map(coluna => formatarCampoCsv(coluna.titulo))
        .join(";");

    linhas.push(cabecalho);

    registros.forEach(registro => {

        const linha = colunas.map(coluna => {

            let valor = registro[coluna.campo];

            if (coluna.data) {
                valor = formatarDataExportacao(valor);
            }

            return formatarCampoCsv(valor);

        }).join(";");

        linhas.push(linha);

    });

    return "\uFEFF" + linhas.join("\r\n");
};

const recuperarRegistrosExportacao = async (
    consultar
) => {
    const registros = [];

    let ultimoId = "0";

    while (true) {

        const lote = await consultar(ultimoId);

        if (lote.length === 0) {
            break;
        }


        registros.push(...lote);

        const proximoId = String(
            lote[lote.length - 1].id
        );


        if (
            !/^[0-9]+$/.test(proximoId)
            || BigInt(proximoId) <= BigInt(ultimoId)
        ) {
            throw new Error(
                "Não foi possível avançar na exportação."
            );
        }

        ultimoId = proximoId;


        exibirMensagemExportacao(
            registros.length + " registros recuperados...",
            "info"
        );


        if (lote.length < tamanhoLoteExportacao) {
            break;
        }
    }

    return registros;
};

const obterDataNomeExportacao = () => {
    const partes = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const ano = partes.find(
        parte => parte.type === "year"
    ).value;

    const mes = partes.find(
        parte => parte.type === "month"
    ).value;

    const dia = partes.find(
        parte => parte.type === "day"
    ).value;

    return ano + "-" + mes + "-" + dia;
};

const baixarArquivoCsv = (conteudo, nomeArquivo) => {
    const arquivo = new Blob(
        [conteudo],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const endereco = URL.createObjectURL(arquivo);

    const link = document.createElement("a");

    link.href = endereco;

    link.download = nomeArquivo;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(endereco);
    }, 1000);
};

const realizarExportacao = async (
    consultar,
    colunas,
    nomeBase
) => {
    if (exportacaoEmAndamento) {
        return;
    }

    exportacaoEmAndamento = true;

    bloquearExportacao(true);

    exibirMensagemExportacao(
        "Preparando a exportação...",
        "info"
    );

    try {

        const autorizado =
            await verificarAdministradorAcervo();

        if (!autorizado) {

            throw new Error(
                "Sua sessão não possui autorização para exportar dados."
            );

        }


        const registros =
            await recuperarRegistrosExportacao(
                consultar
            );


        if (registros.length === 0) {

            exibirMensagemExportacao(
                "Nenhum registro encontrado para exportação.",
                "warning"
            );

            return;

        }


        const conteudo = gerarConteudoCsv(
            registros,
            colunas
        );


        const nomeArquivo =
            nomeBase
            + "-"
            + obterDataNomeExportacao()
            + ".csv";


        baixarArquivoCsv(
            conteudo,
            nomeArquivo
        );


        exibirMensagemExportacao(
            "Arquivo preparado com sucesso! "
            + registros.length
            + " registros exportados.",
            "success"
        );

    } catch (error) {

        console.error(
            "Erro ao exportar dados:",
            error
        );

        exibirMensagemExportacao(
            "Não foi possível concluir a exportação. "
            + "Tente novamente.",
            "danger"
        );

    } finally {

        exportacaoEmAndamento = false;

        bloquearExportacao(false);

    }
};

const iniciarExportacaoAcervo = () => {
    const botaoAcervo = document.getElementById(
        "exportar-acervo"
    );

    const botaoMovimentacoes = document.getElementById(
        "exportar-movimentacoes"
    );


    if (!botaoAcervo || !botaoMovimentacoes) {
        return;
    }


    botaoAcervo.addEventListener("click", () => {

        realizarExportacao(
            exportarLivrosAcervo,
            colunasExportacaoAcervo,
            "acervo-bcdas"
        );

    });


    botaoMovimentacoes.addEventListener("click", () => {

        realizarExportacao(
            exportarMovimentacoesAcervo,
            colunasExportacaoMovimentacoes,
            "movimentacoes-bcdas"
        );

    });
};

document.addEventListener(
    "DOMContentLoaded",
    iniciarExportacaoAcervo
);
