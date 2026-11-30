let paginaGerenciamento = 1;
let totalPaginasGerenciamento = 1;
let requisicaoGerenciamento = 0;

let livroMovimentacao = null;
let tipoMovimentacao = null;

let operacaoMovimentacao = null;
let movimentacaoPendente = null;
let movimentacaoEmAndamento = false;

const livrosPorPaginaGerenciamento = 12;

const exibirMensagemGerenciamento = (texto, sucesso) => {
    const mensagem = document.getElementById(
        "mensagem-gerenciamento"
    );

    mensagem.className = sucesso
        ? "alert alert-success"
        : "alert alert-danger";

    mensagem.textContent = texto;
    mensagem.hidden = false;
};

const carregarCategoriasGerenciamento = async () => {
    const categorias = await consultarCategoriasAcervo();

    const campo = document.getElementById(
        "categoria-gerenciamento"
    );

    campo.replaceChildren(
        new Option("Todas as categorias", "")
    );

    categorias.forEach(categoria => {
        campo.appendChild(
            new Option(categoria.nome, categoria.id)
        );
    });
};

const criarBotaoMovimentacao = (livro, tipo) => {
    const botao = document.createElement("button");

    botao.type = "button";

    botao.className = tipo === "ENTRADA"
        ? "btn acervo-botao"
        : "btn acervo-botao-secundario";

    botao.textContent = tipo === "ENTRADA"
        ? "+"
        : "−";

    const descricao = tipo === "ENTRADA"
        ? "Adicionar exemplares de "
        : "Remover exemplares de ";

    botao.title = descricao + livro.titulo;

    botao.setAttribute(
        "aria-label",
        descricao + livro.titulo
    );

    if (
        tipo === "SAIDA"
        && livro.quantidade_exemplares === 0
    ) {
        botao.disabled = true;
    }

    botao.addEventListener("click", () => {
        abrirMovimentacao(livro, tipo);
    });

    return botao;
};

const criarBotaoEdicaoLivro = (livro) => {
    const botao = document.createElement("a");

    botao.className =
        "btn acervo-botao-secundario gerenciamento-editar";

    botao.textContent = "Editar";

    botao.href =
        "cadastro-livro.html?id=" +
        encodeURIComponent(livro.id);

    botao.title =
        "Editar informações de " + livro.titulo;

    botao.setAttribute(
        "aria-label",
        "Editar informações de " + livro.titulo
    );

    return botao;
};

const criarLinhaGerenciamento = (livro) => {
    const linha = document.createElement("tr");

    const informacoes = document.createElement("td");

    informacoes.className = "gerenciamento-livro";

    const titulo = document.createElement("strong");

    titulo.textContent = livro.titulo;

    const autor = document.createElement("span");

    autor.textContent = livro.autores;

    const editora = document.createElement("span");

    editora.textContent =
        "Editora: " + (livro.editora || "Não informada");

    const isbn = document.createElement("span");

    isbn.textContent =
        "ISBN: " + (livro.isbn || "Não informado");

    informacoes.append(
        titulo,
        autor,
        editora,
        isbn
    );

    const categoria = document.createElement("td");

    categoria.textContent = livro.categoria;

    const quantidade = document.createElement("td");

    quantidade.className = "gerenciamento-quantidade";

    quantidade.textContent = livro.quantidade_exemplares;

    if (livro.quantidade_exemplares === 0) {
        quantidade.classList.add(
            "gerenciamento-sem-exemplares"
        );
    }

    const acoes = document.createElement("td");

    const botoes = document.createElement("div");

    botoes.className = "gerenciamento-botoes";

    botoes.append(
        criarBotaoMovimentacao(livro, "SAIDA"),
        criarBotaoMovimentacao(livro, "ENTRADA"),
        criarBotaoEdicaoLivro(livro)
    );

    acoes.appendChild(botoes);


    linha.append(
        informacoes,
        categoria,
        quantidade,
        acoes
    );

    return linha;
};

const atualizarPaginacaoGerenciamento = (total) => {
    totalPaginasGerenciamento = Math.max(
        1,
        Math.ceil(total / livrosPorPaginaGerenciamento)
    );

    document.getElementById("total-gerenciamento").textContent =
        total === 1
            ? "1 livro encontrado"
            : total + " livros encontrados";

    document.getElementById("pagina-gerenciamento").textContent =
        "Página " + paginaGerenciamento
        + " de " + totalPaginasGerenciamento;

    document.getElementById("anterior-gerenciamento").disabled =
        paginaGerenciamento <= 1;

    document.getElementById("proximo-gerenciamento").disabled =
        paginaGerenciamento >= totalPaginasGerenciamento;

    document.getElementById("paginacao-gerenciamento").hidden =
        totalPaginasGerenciamento <= 1;
};

const carregarGerenciamento = async () => {
    const requisicaoAtual = ++requisicaoGerenciamento;

    const lista = document.getElementById(
        "lista-gerenciamento"
    );

    const mensagem = document.getElementById(
        "mensagem-gerenciamento"
    );

    const pesquisa = document.getElementById(
        "pesquisa-gerenciamento"
    ).value.trim();

    const categoria = document.getElementById(
        "categoria-gerenciamento"
    ).value;

    lista.replaceChildren();

    mensagem.hidden = false;
    mensagem.className = "alert alert-light";
    mensagem.textContent = "Carregando livros...";

    document.getElementById("paginacao-gerenciamento").hidden = true;

    document.getElementById("total-gerenciamento").textContent = "";

    try {
        const autorizado = await verificarAdministradorAcervo();

        if (!autorizado) {
            window.location.replace("login-acervo.html");

            return false;
        }

        const resultado = await consultarLivrosAcervo(
            pesquisa,
            categoria,
            "titulo-az",
            paginaGerenciamento,
            true
        );

        if (requisicaoAtual !== requisicaoGerenciamento) {
            return false;
        }

        const ultimaPagina = Math.max(
            1,
            Math.ceil(
                resultado.total / livrosPorPaginaGerenciamento
            )
        );

        if (paginaGerenciamento > ultimaPagina) {
            paginaGerenciamento = ultimaPagina;

            return carregarGerenciamento();
        }

        atualizarPaginacaoGerenciamento(resultado.total);

        if (resultado.livros.length === 0) {
            mensagem.textContent = "Nenhum livro encontrado.";

            return true;
        }

        mensagem.hidden = true;

        resultado.livros.forEach(livro => {
            lista.appendChild(
                criarLinhaGerenciamento(livro)
            );
        });

        return true;

    } catch (error) {
        if (requisicaoAtual !== requisicaoGerenciamento) {
            return false;
        }

        console.error(
            "Erro ao carregar gerenciamento:",
            error
        );

        exibirMensagemGerenciamento(
            "Não foi possível consultar o acervo. Tente novamente.",
            false
        );

        return false;
    }
};

const atualizarPreviaMovimentacao = () => {
    const campo = document.getElementById(
        "quantidade-movimentacao"
    );

    const quantidade = Number(campo.value);

    const previsao = document.getElementById(
        "quantidade-prevista"
    );

    const botao = document.getElementById(
        "confirmar-movimentacao"
    );

    if (!livroMovimentacao) {
        botao.disabled = true;

        return;
    }

    const quantidadeAtual =
        livroMovimentacao.quantidade_exemplares;

    const novaQuantidade = tipoMovimentacao === "ENTRADA"
        ? quantidadeAtual + quantidade
        : quantidadeAtual - quantidade;

    const valido =
        Number.isInteger(quantidade)
        && quantidade > 0
        && quantidade <= 2147483647
        && novaQuantidade >= 0
        && novaQuantidade <= 2147483647;

    previsao.textContent = valido
        ? novaQuantidade
        : "Inválida";

    botao.disabled =
        !valido || movimentacaoEmAndamento;
};

const atualizarMotivoMovimentacao = () => {
    const motivo = document.getElementById(
        "motivo-movimentacao"
    );

    const outro = document.getElementById(
        "outro-motivo"
    );

    const mostrar = motivo.value === "Outros";

    document.getElementById(
        "campo-outro-motivo"
    ).hidden = !mostrar;

    outro.required = mostrar;
};

const abrirMovimentacao = (livro, tipo) => {
    if (movimentacaoEmAndamento) {
        return;
    }

    livroMovimentacao = livro;
    tipoMovimentacao = tipo;

    operacaoMovimentacao = crypto.randomUUID();
    movimentacaoPendente = null;

    document.getElementById(
        "form-movimentacao"
    ).reset();

    document.getElementById(
        "mensagem-movimentacao"
    ).hidden = true;

    document.getElementById(
        "titulo-movimentacao"
    ).textContent = tipo === "ENTRADA"
        ? "Adicionar exemplares"
        : "Remover exemplares";

    document.getElementById(
        "livro-movimentacao"
    ).textContent = livro.titulo;

    document.getElementById(
        "quantidade-atual"
    ).textContent = livro.quantidade_exemplares;

    const campoQuantidade = document.getElementById(
        "quantidade-movimentacao"
    );

    campoQuantidade.value = 1;

    campoQuantidade.max = tipo === "SAIDA"
        ? livro.quantidade_exemplares
        : 2147483647 - livro.quantidade_exemplares;

    const campoMotivo = document.getElementById(
        "motivo-movimentacao"
    );

    const motivos = tipo === "ENTRADA"
        ? [
            "Doação",
            "Aquisição",
            "Correção de quantidade",
            "Outros"
        ]
        : [
            "Deterioração",
            "Extravio",
            "Descarte",
            "Correção de quantidade",
            "Outros"
        ];

    campoMotivo.replaceChildren(
        new Option("Selecione o motivo", "")
    );

    motivos.forEach(motivo => {
        campoMotivo.appendChild(
            new Option(motivo, motivo)
        );
    });

    atualizarMotivoMovimentacao();

    atualizarPreviaMovimentacao();

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modal-movimentacao"),
        {
            backdrop: "static",
            keyboard: false
        }
    );

    modal.show();
};

const bloquearMovimentacao = (bloquear) => {
    const formulario = document.getElementById(
        "form-movimentacao"
    );

    formulario.querySelectorAll(
        "input, select, textarea, button"
    ).forEach(campo => {
        campo.disabled = bloquear;
    });

    document.getElementById(
        "confirmar-movimentacao"
    ).textContent = bloquear
        ? "Registrando..."
        : "Confirmar";
};

const realizarMovimentacao = async (e) => {
    e.preventDefault();

    if (
        movimentacaoEmAndamento
        || !livroMovimentacao
    ) {
        return;
    }

    const mensagem = document.getElementById(
        "mensagem-movimentacao"
    );

    mensagem.hidden = true;

    const quantidade = Number(
        document.getElementById(
            "quantidade-movimentacao"
        ).value
    );

    let motivo = document.getElementById(
        "motivo-movimentacao"
    ).value;

    if (motivo === "Outros") {
        motivo = document.getElementById(
            "outro-motivo"
        ).value.trim();
    }

    if (!movimentacaoPendente) {

        if (
            !Number.isInteger(quantidade)
            || quantidade <= 0
            || quantidade > 2147483647
            || !motivo
        ) {
            mensagem.textContent =
                "Informe uma quantidade e um motivo válidos.";

            mensagem.hidden = false;

            return;
        }

        movimentacaoPendente = {
            livroId: livroMovimentacao.id,
            tipo: tipoMovimentacao,
            quantidade: quantidade,
            motivo: motivo,
            operacaoId: operacaoMovimentacao
        };
    }

    movimentacaoEmAndamento = true;

    bloquearMovimentacao(true);

    try {
        const operacao = movimentacaoPendente;

        await movimentarExemplaresAcervo(
            operacao.livroId,
            operacao.tipo,
            operacao.quantidade,
            operacao.motivo,
            operacao.operacaoId
        );

        movimentacaoPendente = null;

        const modal = bootstrap.Modal.getOrCreateInstance(
            document.getElementById("modal-movimentacao")
        );

        movimentacaoEmAndamento = false;

        modal.hide();

        const atualizado = await carregarGerenciamento();

        if (atualizado) {
            exibirMensagemGerenciamento(
                "Quantidade de exemplares atualizada com sucesso!",
                true
            );
        } else {
            exibirMensagemGerenciamento(
                "Movimentação registrada. Atualize a página para consultar o saldo.",
                true
            );
        }

    } catch (error) {
        console.error(
            "Erro ao movimentar exemplares:",
            error
        );

        if (error.code === "P0001") {

            movimentacaoPendente = null;

            operacaoMovimentacao = crypto.randomUUID();

            mensagem.textContent = error.message;

        } else {

            mensagem.textContent =
                "Não foi possível confirmar a operação. "
                + "Utilize o botão Tentar novamente para reenviar "
                + "a mesma movimentação sem duplicá-la.";

        }

        mensagem.hidden = false;

    } finally {
        movimentacaoEmAndamento = false;

        bloquearMovimentacao(false);

        if (movimentacaoPendente) {

            document.getElementById(
                "quantidade-movimentacao"
            ).disabled = true;

            document.getElementById(
                "motivo-movimentacao"
            ).disabled = true;

            document.getElementById(
                "outro-motivo"
            ).disabled = true;

            document.getElementById(
                "confirmar-movimentacao"
            ).textContent = "Tentar novamente";

        } else {
            atualizarPreviaMovimentacao();
        }
    }
};

const abrirAdicaoRapida = async () => {
    const parametros = new URLSearchParams(
        window.location.search
    );

    if (!parametros.has("adicionar")) {
        return;
    }

    const id = parametros.get("adicionar");

    try {

        if (
            !id
            || !/^[1-9][0-9]*$/.test(id)
            || !Number.isSafeInteger(Number(id))
        ) {

            throw new Error(
                "Identificador de livro inválido."
            );

        }

        const livro = await consultarLivroEdicao(id);

        if (!livro) {

            throw new Error("Livro não encontrado.");

        }

        abrirMovimentacao(
            livro,
            "ENTRADA"
        );

        document.getElementById(
            "motivo-movimentacao"
        ).value = "Doação";

        atualizarMotivoMovimentacao();

    } catch (error) {

        console.error(
            "Erro ao abrir adição rápida:",
            error
        );

        exibirMensagemGerenciamento(
            "Não foi possível abrir a entrada de exemplares.",
            false
        );

    } finally {

        parametros.delete("adicionar");

        const endereco = window.location.pathname
            + (parametros.toString()
                ? "?" + parametros.toString()
                : "")
            + window.location.hash;

        window.history.replaceState(
            null,
            "",
            endereco
        );

    }
};

const iniciarGerenciamento = async () => {
    const usuario = await protegerPaginaAcervo();

    if (!usuario) {
        return;
    }

    try {
        await carregarCategoriasGerenciamento();

        const formulario = document.getElementById(
            "form-gerenciamento"
        );

        formulario.addEventListener("submit", (e) => {
            e.preventDefault();

            paginaGerenciamento = 1;

            carregarGerenciamento();
        });

        formulario.addEventListener("reset", (e) => {
            e.preventDefault();

            document.getElementById(
                "pesquisa-gerenciamento"
            ).value = "";

            document.getElementById(
                "categoria-gerenciamento"
            ).value = "";

            paginaGerenciamento = 1;

            carregarGerenciamento();
        });

        document.getElementById(
            "categoria-gerenciamento"
        ).addEventListener("change", () => {

            paginaGerenciamento = 1;

            carregarGerenciamento();
        });

        document.getElementById(
            "anterior-gerenciamento"
        ).addEventListener("click", () => {

            if (paginaGerenciamento > 1) {
                paginaGerenciamento--;

                carregarGerenciamento();
            }
        });

        document.getElementById(
            "proximo-gerenciamento"
        ).addEventListener("click", () => {

            if (
                paginaGerenciamento
                < totalPaginasGerenciamento
            ) {
                paginaGerenciamento++;

                carregarGerenciamento();
            }
        });

        document.getElementById(
            "quantidade-movimentacao"
        ).addEventListener(
            "input",
            atualizarPreviaMovimentacao
        );

        document.getElementById(
            "motivo-movimentacao"
        ).addEventListener(
            "change",
            atualizarMotivoMovimentacao
        );

        document.getElementById(
            "form-movimentacao"
        ).addEventListener(
            "submit",
            realizarMovimentacao
        );

        document.getElementById(
            "modal-movimentacao"
        ).addEventListener(
            "hide.bs.modal",
            (e) => {
                if (movimentacaoEmAndamento) {
                    e.preventDefault();
                    return;
                }

                if (movimentacaoPendente) {
                    const fechar = window.confirm(
                        "A operação ainda não foi confirmada. "
                        + "Consulte o histórico antes de registrar "
                        + "uma nova movimentação. Deseja sair?"
                    );

                    if (!fechar) {
                        e.preventDefault();
                    }
                }
            }
        );

        document.getElementById(
            "carregando-gerenciamento"
        ).hidden = true;

        document.getElementById(
            "conteudo-gerenciamento"
        ).hidden = false;

        const carregado = await carregarGerenciamento();

        if (carregado) {

            await abrirAdicaoRapida();

        }

        const parametros = new URLSearchParams(
            window.location.search
        );

        if (carregado && parametros.has("editado")) {

            exibirMensagemGerenciamento(
                "Informações do livro atualizadas com sucesso!",
                true
            );

            parametros.delete("editado");

            const endereco = window.location.pathname
                + (parametros.toString()
                    ? "?" + parametros.toString()
                    : "")
                + window.location.hash;

            window.history.replaceState(
                null,
                "",
                endereco
            );

        }

    } catch (error) {
        console.error(
            "Erro ao iniciar gerenciamento:",
            error
        );

        document.getElementById(
            "carregando-gerenciamento"
        ).textContent =
            "Não foi possível carregar o gerenciamento. "
            + "Atualize a página.";
    }
};

document.addEventListener(
    "DOMContentLoaded",
    iniciarGerenciamento
);