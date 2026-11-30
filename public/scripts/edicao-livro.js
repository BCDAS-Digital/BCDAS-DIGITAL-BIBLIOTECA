const parametrosLivro = new URLSearchParams(
    window.location.search
);

const idLivroEdicao = parametrosLivro.get("id");

const modoEdicaoLivro = parametrosLivro.has("id");

let capaOriginalLivro = null;
let versaoOriginalLivro = null;

const validarIdLivroEdicao = () => {
    if (
        !idLivroEdicao
        || !/^[1-9][0-9]*$/.test(idLivroEdicao)
        || !Number.isSafeInteger(Number(idLivroEdicao))
    ) {
        throw new Error("Identificador de livro inválido.");
    }
};

const preencherCampoEdicao = (id, valor) => {
    document.getElementById(id).value =
        valor ?? "";
};

const apresentarCapaOriginal = () => {
    limparPreviewCapa();

    const remover = document.getElementById(
        "remover-capa-livro"
    ).checked;

    if (!capaOriginalLivro || remover) {
        return;
    }

    const imagem = document.getElementById(
        "preview-capa"
    );

    imagem.src = obterCapaLivro(capaOriginalLivro);

    imagem.hidden = false;
};

const alternarRemocaoCapa = () => {
    const campo = document.getElementById(
        "capa-livro"
    );

    const remover = document.getElementById(
        "remover-capa-livro"
    );

    if (remover.checked) {

        campo.value = "";

        limparPreviewCapa();

    } else {

        apresentarCapaOriginal();

    }
};

const carregarLivroEdicao = async () => {
    validarIdLivroEdicao();

    const livro = await consultarLivroEdicao(
        idLivroEdicao
    );

    if (!livro) {
        throw new Error("Livro não encontrado.");
    }
    
    versaoOriginalLivro = livro.versao_bibliografica;

    if (
        typeof versaoOriginalLivro !== "string"
        || !/^[1-9][0-9]*$/.test(versaoOriginalLivro)
    ) {
        throw new Error(
            "Não foi possível identificar a versão do livro."
        );
    }

    document.title = "Editar livro";

    document.getElementById(
        "titulo-pagina-livro"
    ).textContent = "Editar livro";

    document.getElementById(
        "descricao-pagina-livro"
    ).textContent =
        "Atualize as informações da obra cadastrada no acervo.";

    preencherCampoEdicao(
        "titulo-livro",
        livro.titulo
    );

    preencherCampoEdicao(
        "categoria-livro",
        livro.categoria_id
    );

    preencherCampoEdicao(
        "editora-livro",
        livro.editora
    );

    preencherCampoEdicao(
        "ano-livro",
        livro.ano_publicacao
    );

    preencherCampoEdicao(
        "isbn-livro",
        livro.isbn
    );

    preencherCampoEdicao(
        "sinopse-livro",
        livro.sinopse
    );

    autoresSelecionados = livro.autores.map(autor => ({
        id: autor.id,
        nome: autor.nome,
        novo: false
    }));

    renderizarAutoresSelecionados();

    document.getElementById(
        "campo-quantidade-livro"
    ).hidden = true;

    document.getElementById(
        "quantidade-livro"
    ).required = false;

    document.getElementById(
        "limpar-campos-livro"
    ).hidden = true;

    document.getElementById(
        "cadastrar-livro"
    ).textContent = "Salvar alterações";

    const voltar = document.getElementById(
        "voltar-formulario-livro"
    );

    voltar.href = "gerenciar-acervo.html";

    voltar.textContent = "Voltar ao gerenciamento";


    capaOriginalLivro = livro.capa;

    document.getElementById(
        "campo-remover-capa"
    ).hidden = !capaOriginalLivro;

    apresentarCapaOriginal();

    document.getElementById(
        "remover-capa-livro"
    ).addEventListener(
        "change",
        alternarRemocaoCapa
    );


    document.getElementById(
        "capa-livro"
    ).addEventListener("change", () => {

        const campo = document.getElementById(
            "capa-livro"
        );

        if (campo.files.length > 0) {

            document.getElementById(
                "remover-capa-livro"
            ).checked = false;

        } else {

            apresentarCapaOriginal();

        }

    });
};

const realizarEdicaoLivro = async () => {
    if (cadastroEmAndamento) {
        return;
    }

    document.getElementById(
        "mensagem-cadastro"
    ).hidden = true;

    let novaCapa = null;

    let edicaoConfirmada = false;

    let erroBancoConfirmado = false;

    cadastroEmAndamento = true;

    bloquearCadastroLivro(true);

    try {

        const livro = obterDadosLivro();

        const arquivo = document.getElementById(
            "capa-livro"
        ).files[0];

        const removerCapa = document.getElementById(
            "remover-capa-livro"
        ).checked;

        validarCapaCadastro(arquivo);

        const autorizado =
            await verificarAdministradorAcervo();

        if (!autorizado) {

            throw new Error(
                "Sua sessão não possui autorização para editar livros."
            );

        }

        livro.capa = capaOriginalLivro;

        if (removerCapa) {

            livro.capa = null;

        }

        if (arquivo) {

            novaCapa = await enviarCapaLivro(arquivo);

            livro.capa = novaCapa;

        }

        try {

        await editarLivroAcervo(
            idLivroEdicao,
            livro,
            versaoOriginalLivro
        );

            edicaoConfirmada = true;

        } catch (error) {

            erroBancoConfirmado = [
                "23502",
                "23503",
                "23505",
                "23514",
                "22001",
                "42501",
                "P0001"
            ].includes(error.code);

            throw error;

        }

        window.location.replace(
            "gerenciar-acervo.html?editado=" +
            encodeURIComponent(idLivroEdicao)
        );


    } catch (error) {

        console.error("Erro ao editar livro:", error);

        if (
            novaCapa
            && !edicaoConfirmada
            && erroBancoConfirmado
        ) {

            try {

                await removerCapaLivro(novaCapa);

            } catch (erroCapa) {

                console.error(
                    "Erro ao remover capa não utilizada:",
                    erroCapa
                );

            }

        }

        if (
            error.code === "P0001"
            && error.message === "CONFLITO_EDICAO"
        ) {

            exibirMensagemCadastro(
                "Este livro foi alterado por outro funcionário. "
                + "Anote suas alterações e recarregue a página "
                + "para consultar a versão atualizada.",
                false
            );

        } else if (error.code === "23505") {

            exibirMensagemCadastro(
                "Já existe outra edição cadastrada com esse ISBN.",
                false
            );

        } else if (error.code === "23503") {

            exibirMensagemCadastro(
                "Uma das informações selecionadas não está mais disponível.",
                false
            );

        } else if (error.code === "P0001") {

            exibirMensagemCadastro(
                error.message,
                false
            );

        } else if (
            error instanceof Error
            && !error.code
        ) {

            exibirMensagemCadastro(
                error.message,
                false
            );

        } else {

            exibirMensagemCadastro(
                "Não foi possível confirmar a edição. "
                + "Consulte o gerenciamento antes de tentar novamente.",
                false
            );

        }

    } finally {

        cadastroEmAndamento = false;

        bloquearCadastroLivro(false);

    }
};