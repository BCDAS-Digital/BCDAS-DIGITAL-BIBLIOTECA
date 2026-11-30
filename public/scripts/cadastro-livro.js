
let autoresSelecionados = [];
let enderecoPreviewCapa = null;
let requisicaoAutores = 0;
let cadastroEmAndamento = false;

const exibirMensagemCadastro = (texto, sucesso) => {
    const mensagem = document.getElementById("mensagem-cadastro");

    mensagem.className = sucesso
        ? "alert alert-success mt-4"
        : "alert alert-danger mt-4";

    mensagem.textContent = texto;

    mensagem.hidden = false;
};

const obterValorCadastro = (id) => {
    return document.getElementById(id).value.trim();
};

const carregarCategoriasCadastro = async () => {
    const categorias = await consultarCategoriasAcervo();

    const campo = document.getElementById("categoria-livro");

    campo.replaceChildren(
        new Option("Selecione uma categoria", "")
    );

    categorias.forEach(categoria => {
        const opcao = document.createElement("option");

        opcao.value = categoria.id;
        opcao.textContent = categoria.nome;

        campo.appendChild(opcao);
    });
};

const renderizarAutoresSelecionados = () => {
    const lista = document.getElementById("autores-livro");

    lista.replaceChildren();

    if (autoresSelecionados.length === 0) {
        const mensagem = document.createElement("p");

        mensagem.className = "text-muted mb-0";
        mensagem.textContent = "Nenhum autor selecionado.";

        lista.appendChild(mensagem);

        return;
    }

    autoresSelecionados.forEach((autor, indice) => {
        const item = document.createElement("div");

        item.className = "autor-selecionado";

        const nome = document.createElement("span");

        nome.textContent = autor.novo
            ? autor.nome + " (novo autor)"
            : autor.nome;

        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "autor-remover";
        botao.textContent = "Remover";

        botao.addEventListener("click", () => {
            if (cadastroEmAndamento) {
                return;
            }

            autoresSelecionados.splice(indice, 1);

            renderizarAutoresSelecionados();
        });

        item.append(nome, botao);

        lista.appendChild(item);
    });
};

const selecionarAutorCadastro = (autor) => {
    if (cadastroEmAndamento) {
        return;
    }

    const existente = autoresSelecionados.some(item => {
        return !item.novo && item.id === autor.id;
    });

    if (existente) {
        exibirMensagemCadastro(
            "Este autor já foi selecionado.",
            false
        );

        return;
    }

    autoresSelecionados.push({
        id: autor.id,
        nome: autor.nome,
        novo: false
    });

    document.getElementById("pesquisa-autor").value = "";

    document.getElementById("resultado-autores").hidden = true;

    requisicaoAutores++;

    renderizarAutoresSelecionados();
};

const pesquisarAutoresCadastro = async () => {
    if (cadastroEmAndamento) {
        return;
    }

    const pesquisa = obterValorCadastro("pesquisa-autor");

    const resultado = document.getElementById("resultado-autores");

    const requisicaoAtual = ++requisicaoAutores;

    resultado.replaceChildren();

    if (pesquisa.length < 2) {
        resultado.hidden = true;

        exibirMensagemCadastro(
            "Digite pelo menos dois caracteres para pesquisar um autor.",
            false
        );

        return;
    }

    resultado.hidden = false;

    const carregando = document.createElement("p");

    carregando.className = "p-3 mb-0";
    carregando.textContent = "Pesquisando autores...";

    resultado.appendChild(carregando);

    try {
        const autores = await consultarAutoresAcervo(pesquisa);

        if (requisicaoAtual !== requisicaoAutores) {
            return;
        }

        resultado.replaceChildren();

        if (autores.length === 0) {
            const mensagem = document.createElement("p");

            mensagem.className = "p-3 mb-0";

            mensagem.textContent =
                "Nenhum autor encontrado. Utilize a opção Novo autor.";

            resultado.appendChild(mensagem);

            return;
        }

        autores.forEach(autor => {
            const botao = document.createElement("button");

            botao.type = "button";
            botao.className = "autor-resultado";
            botao.textContent = autor.nome;

            botao.addEventListener("click", () => {
                selecionarAutorCadastro(autor);
            });

            resultado.appendChild(botao);
        });

    } catch (error) {
        if (requisicaoAtual !== requisicaoAutores) {
            return;
        }

        console.error("Erro ao pesquisar autores:", error);

        resultado.hidden = true;

        exibirMensagemCadastro(
            "Não foi possível pesquisar os autores.",
            false
        );
    }
};

const alternarNovoAutor = () => {
    const formulario = document.getElementById("form-novo-autor");

    formulario.hidden = !formulario.hidden;

    if (!formulario.hidden) {
        document.getElementById("nome-autor").focus();
    }
};

const adicionarNovoAutor = () => {
    if (cadastroEmAndamento) {
        return;
    }

    const campo = document.getElementById("nome-autor");

    const nome = campo.value.trim();

    if (!nome || nome.length > 200) {
        exibirMensagemCadastro(
            "Informe um nome de autor válido.",
            false
        );

        return;
    }

    const existente = autoresSelecionados.some(autor => {
        return autor.nome.toLowerCase() === nome.toLowerCase();
    });

    if (existente) {
        exibirMensagemCadastro(
            "Já existe um autor com esse nome na seleção.",
            false
        );

        return;
    }

    autoresSelecionados.push({
        nome: nome,
        novo: true
    });

    campo.value = "";

    document.getElementById("form-novo-autor").hidden = true;

    document.getElementById("mensagem-cadastro").hidden = true;

    renderizarAutoresSelecionados();
};

const validarCapaCadastro = (arquivo) => {
    if (!arquivo) {
        return;
    }

    const formatos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!formatos.includes(arquivo.type)) {
        throw new Error(
            "Selecione uma imagem JPG, PNG ou WEBP."
        );
    }

    if (arquivo.size > 2 * 1024 * 1024) {
        throw new Error(
            "A imagem deve possuir no máximo 2 MB."
        );
    }
};

const limparPreviewCapa = () => {
    const imagem = document.getElementById("preview-capa");

    if (enderecoPreviewCapa) {
        URL.revokeObjectURL(enderecoPreviewCapa);

        enderecoPreviewCapa = null;
    }

    imagem.removeAttribute("src");

    imagem.hidden = true;
};

const visualizarCapaCadastro = () => {
    const campo = document.getElementById("capa-livro");

    const arquivo = campo.files[0];

    limparPreviewCapa();

    if (!arquivo) {
        return;
    }

    try {
        validarCapaCadastro(arquivo);

        enderecoPreviewCapa = URL.createObjectURL(arquivo);

        const imagem = document.getElementById("preview-capa");

        imagem.src = enderecoPreviewCapa;

        imagem.hidden = false;

    } catch (error) {
        campo.value = "";

        exibirMensagemCadastro(
            error.message,
            false
        );
    }
};

const validarIsbnCadastro = (valor) => {
    const isbn = valor
        .replace(/[\s-]/g, "")
        .toUpperCase();

    if (!isbn) {
        return null;
    }

    if (/^[0-9]{9}[0-9X]$/.test(isbn)) {
        let soma = 0;

        for (let i = 0; i < 10; i++) {
            const numero = isbn[i] === "X"
                ? 10
                : Number(isbn[i]);

            soma += numero * (10 - i);
        }

        if (soma % 11 === 0) {
            return isbn;
        }
    }

    if (/^97[89][0-9]{10}$/.test(isbn)) {
        let soma = 0;

        for (let i = 0; i < 13; i++) {
            soma += Number(isbn[i]) * (i % 2 === 0 ? 1 : 3);
        }

        if (soma % 10 === 0) {
            return isbn;
        }
    }

    throw new Error("O ISBN informado é inválido.");
};


const obterDadosLivro = () => {
    const titulo = obterValorCadastro("titulo-livro");

    const categoria = obterValorCadastro("categoria-livro");

    const ano = obterValorCadastro("ano-livro");

    const quantidade = modoEdicaoLivro
        ? 1
        : Number(
            obterValorCadastro("quantidade-livro")
        );

    if (!titulo) {
        throw new Error("Informe o título do livro.");
    }

    if (autoresSelecionados.length === 0) {
        throw new Error("Selecione pelo menos um autor.");
    }

    if (!categoria) {
        throw new Error("Selecione uma categoria.");
    }

    if (
        !Number.isInteger(quantidade)
        || quantidade < 1
        || quantidade > 2147483647
    ) {
        throw new Error(
            "Informe uma quantidade válida de exemplares."
        );
    }

    if (ano && (
        !Number.isInteger(Number(ano))
        || Number(ano) < 1
        || Number(ano) > new Date().getFullYear()
    )) {
        throw new Error(
            "Informe um ano de publicação válido."
        );
    }

    return {
        titulo: titulo,

        autores: autoresSelecionados
            .filter(autor => !autor.novo)
            .map(autor => autor.id),

        novosAutores: autoresSelecionados
            .filter(autor => autor.novo)
            .map(autor => autor.nome),

        categoria: Number(categoria),

        editora: obterValorCadastro("editora-livro"),

        ano: ano ? Number(ano) : null,

        isbn: validarIsbnCadastro(
            obterValorCadastro("isbn-livro")
        ),

        sinopse: obterValorCadastro("sinopse-livro"),

        quantidade: quantidade,

        capa: null
    };
};

const limparCadastroLivro = () => {
    autoresSelecionados = [];

    requisicaoAutores++;

    renderizarAutoresSelecionados();

    limparPreviewCapa();

    document.getElementById("resultado-autores").hidden = true;

    document.getElementById("form-novo-autor").hidden = true;

    document.getElementById("mensagem-cadastro").hidden = true;
};

const bloquearCadastroLivro = (bloquear) => {
    const formulario = document.getElementById("form-cadastro-livro");

    const campos = formulario.querySelectorAll(
        "input, select, textarea, button"
    );

    campos.forEach(campo => {
        campo.disabled = bloquear;
    });

    const botao = document.getElementById(
        "cadastrar-livro"
    );

    if (modoEdicaoLivro) {

        botao.textContent = bloquear
            ? "Salvando..."
            : "Salvar alterações";

    } else {

        botao.textContent = bloquear
            ? "Cadastrando..."
            : "Cadastrar livro";

    }
};

const realizarCadastroLivro = async (e) => {
    e.preventDefault();

    if (cadastroEmAndamento) {
        return;
    }

    if (modoEdicaoLivro) {

        await realizarEdicaoLivro();

        return;

    }

    const formulario = document.getElementById("form-cadastro-livro");

    document.getElementById("mensagem-cadastro").hidden = true;

    let capaEnviada = null;
    let cadastroConfirmado = false;
    let erroBancoConfirmado = false;

    cadastroEmAndamento = true;

    bloquearCadastroLivro(true);

    try {
        const livro = obterDadosLivro();

        const arquivo = document.getElementById("capa-livro").files[0];

        validarCapaCadastro(arquivo);

        const autorizado = await verificarAdministradorAcervo();

        if (!autorizado) {
            throw new Error(
                "Sua sessão não possui autorização para cadastrar livros."
            );
        }
        if (livro.isbn) {

        const existente = await consultarLivroIsbn(
            livro.isbn
        );

            if (existente) {

                document.getElementById(
                    "pesquisa-isbn"
                ).value = livro.isbn;

                apresentarLivroExistente(existente);

                exibirMensagemCadastro(
                    "Esta edição já está cadastrada. "
                    + "Utilize a opção Adicionar exemplares.",
                    false
                );

                document.getElementById(
                    "verificacao-livro-existente"
                ).scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                return;

            }

        }

        if (arquivo) {
            capaEnviada = await enviarCapaLivro(arquivo);

            livro.capa = capaEnviada;
        }

        let id;

        try {
            id = await cadastrarLivroAcervo(livro);

            cadastroConfirmado = true;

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

        formulario.reset();

        limparCadastroLivro();

        exibirMensagemCadastro(
            "Livro cadastrado com sucesso! Código da obra: " + id,
            true
        );

        document.getElementById("mensagem-cadastro")
            .scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

    } catch (error) {
        console.error("Erro ao cadastrar livro:", error);

        if (
            capaEnviada
            && !cadastroConfirmado
            && erroBancoConfirmado
        ) {
            try {
                await removerCapaLivro(capaEnviada);

            } catch (erroCapa) {
                console.error(
                    "Erro ao remover capa não utilizada:",
                    erroCapa
                );
            }
        }

          if (error.code === "23505") {
            exibirMensagemCadastro(
                "Já existe uma edição cadastrada com esse ISBN. "
                + "Acesse Gerenciar acervo para adicionar novos exemplares.",
                false
            );

        } else if (error.code === "23503") {
            exibirMensagemCadastro(
                "Uma das informações selecionadas não está mais disponível.",
                false
            );

        } else if (error instanceof Error && !error.code) {
            exibirMensagemCadastro(
                error.message,
                false
            );

        } else {
            exibirMensagemCadastro(
                "Não foi possível confirmar o cadastro. Consulte o acervo antes de tentar novamente.",
                false
            );
        }

    } finally {
        cadastroEmAndamento = false;

        bloquearCadastroLivro(false);
    }
};

const iniciarCadastroLivro = async () => {
    const usuario = await protegerPaginaAcervo();

    if (!usuario) {
        return;
    }

    try {
        await carregarCategoriasCadastro();

        document.getElementById("ano-livro").max =
            new Date().getFullYear();

        renderizarAutoresSelecionados();

        document.getElementById("form-cadastro-livro")
            .addEventListener(
                "submit",
                realizarCadastroLivro
            );

        document.getElementById("form-cadastro-livro")
            .addEventListener("reset", limparCadastroLivro);

        document.getElementById("pesquisar-autor")
            .addEventListener(
                "click",
                pesquisarAutoresCadastro
            );

        document.getElementById("pesquisa-autor")
            .addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();

                    pesquisarAutoresCadastro();
                }
            });

        document.getElementById("pesquisa-autor")
            .addEventListener("input", () => {
                requisicaoAutores++;

                document.getElementById("resultado-autores").hidden = true;
            });

        document.getElementById("novo-autor")
            .addEventListener(
                "click",
                alternarNovoAutor
            );

        document.getElementById("adicionar-autor")
            .addEventListener(
                "click",
                adicionarNovoAutor
            );

        document.getElementById("nome-autor")
            .addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();

                    adicionarNovoAutor();
                }
            });

        document.getElementById("capa-livro")
            .addEventListener(
                "change",
                visualizarCapaCadastro
            );
        
        if (modoEdicaoLivro) {

            await carregarLivroEdicao();

        } else {

            iniciarVerificacaoIsbn();

        }

        document.getElementById("carregando-cadastro").hidden = true;

        document.getElementById("conteudo-cadastro").hidden = false;

    } catch (error) {
        console.error("Erro ao iniciar cadastro:", error);

        document.getElementById("carregando-cadastro").textContent =
            "Não foi possível carregar o formulário. Atualize a página.";
    }
};

document.addEventListener(
    "DOMContentLoaded",
    iniciarCadastroLivro
);
