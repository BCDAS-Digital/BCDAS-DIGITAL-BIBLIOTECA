let verificacaoIsbnEmAndamento = false;



const exibirMensagemVerificacao = (texto, tipo) => {
    const mensagem = document.getElementById(
        "mensagem-verificacao-isbn"
    );

    mensagem.className = "alert alert-" + tipo + " mt-3";

    mensagem.textContent = texto;

    mensagem.hidden = false;
};



const limparVerificacaoIsbn = () => {
    document.getElementById(
        "resultado-verificacao-isbn"
    ).hidden = true;

    document.getElementById(
        "mensagem-verificacao-isbn"
    ).hidden = true;

    const imagem = document.getElementById(
        "verificacao-capa"
    );

    imagem.removeAttribute("src");

    imagem.hidden = true;
};



const apresentarLivroExistente = (livro) => {
    document.getElementById(
        "verificacao-titulo"
    ).textContent = livro.titulo;

    document.getElementById(
        "verificacao-autores"
    ).textContent = livro.autores;

    document.getElementById(
        "verificacao-editora"
    ).textContent =
        "Editora: " + (livro.editora || "Não informada");

    document.getElementById(
        "verificacao-codigo"
    ).textContent =
        "ISBN: " + (livro.isbn || "Não informado");

    document.getElementById(
        "verificacao-quantidade"
    ).textContent = livro.quantidade_exemplares;



    const imagem = document.getElementById(
        "verificacao-capa"
    );

    if (livro.capa) {

        imagem.src = obterCapaLivro(livro.capa);

        imagem.hidden = false;

    } else {

        imagem.removeAttribute("src");

        imagem.hidden = true;

    }



    document.getElementById(
        "verificacao-adicionar"
    ).href =
        "gerenciar-acervo.html?adicionar="
        + encodeURIComponent(livro.id);


    document.getElementById(
        "resultado-verificacao-isbn"
    ).hidden = false;

    exibirMensagemVerificacao(
        "Esta edição já está cadastrada no acervo.",
        "warning"
    );
};



const verificarLivroExistente = async (e) => {
    e.preventDefault();

    if (verificacaoIsbnEmAndamento) {
        return;
    }

    limparVerificacaoIsbn();

    const campo = document.getElementById(
        "pesquisa-isbn"
    );

    const botao = document.getElementById(
        "verificar-isbn"
    );

    verificacaoIsbnEmAndamento = true;

    campo.disabled = true;

    botao.disabled = true;

    botao.textContent = "Verificando...";

    try {

        const isbn = validarIsbnCadastro(
            campo.value.trim()
        );

        if (!isbn) {

            throw new Error("Informe um ISBN válido.");

        }

        const livro = await consultarLivroIsbn(isbn);

        if (livro) {

            apresentarLivroExistente(livro);

            return;

        }



        document.getElementById(
            "isbn-livro"
        ).value = isbn;


        exibirMensagemVerificacao(
            "Nenhuma edição correspondente foi encontrada. "
            + "Continue com o cadastro do livro.",
            "success"
        );

        document.getElementById(
            "titulo-livro"
        ).focus();

    } catch (error) {

        console.error(
            "Erro ao verificar ISBN:",
            error
        );

        exibirMensagemVerificacao(
            error instanceof Error && !error.code
                ? error.message
                : "Não foi possível consultar o ISBN. "
                    + "Tente novamente.",
            "danger"
        );

    } finally {

        verificacaoIsbnEmAndamento = false;

        campo.disabled = false;

        botao.disabled = false;

        botao.textContent = "Verificar";

    }
};



const iniciarVerificacaoIsbn = () => {
    if (modoEdicaoLivro) {
        return;
    }

    document.getElementById(
        "verificacao-livro-existente"
    ).hidden = false;

    document.getElementById(
        "form-verificacao-isbn"
    ).addEventListener(
        "submit",
        verificarLivroExistente
    );

    document.getElementById(
        "pesquisa-isbn"
    ).addEventListener(
        "input",
        limparVerificacaoIsbn
    );
};