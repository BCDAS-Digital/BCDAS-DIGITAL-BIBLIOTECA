
let paginaAcervo = 1;
let totalPaginasAcervo = 1;
let requisicaoAcervo = 0;

const livrosPorPagina = 12;


// Cria um elemento HTML com classe e texto
const criarElementoAcervo = (tag, classe, texto) => {
    const elemento = document.createElement(tag);

    if (classe) {
        elemento.className = classe;
    }

    if (texto !== undefined && texto !== null) {
        elemento.textContent = texto;
    }

    return elemento;
};


// Cria a imagem de capa de uma obra
const criarCapaLivro = (livro) => {
    const capa = criarElementoAcervo("div", "livro-capa");
    const endereco = obterCapaLivro(livro.capa);

    const semCapa = () => {
        capa.replaceChildren(
            criarElementoAcervo(
                "span",
                "livro-sem-capa",
                "Capa não cadastrada"
            )
        );
    };

    if (!endereco) {
        semCapa();
        return capa;
    }

    const imagem = document.createElement("img");

    imagem.alt = "Capa de " + livro.titulo;
    imagem.loading = "lazy";

    imagem.addEventListener("error", semCapa, { once: true });

    imagem.src = endereco;

    capa.appendChild(imagem);

    return capa;
};


// Exibe as informações completas de uma obra
const exibirDetalhesLivro = (livro) => {
    document.getElementById("modal-titulo").textContent =
        livro.titulo;

    document.getElementById("modal-autor").textContent =
        livro.autores || "Não informado";

    document.getElementById("modal-categoria").textContent =
        livro.categoria || "Não informada";

    document.getElementById("modal-editora").textContent =
        livro.editora || "Não informada";

    document.getElementById("modal-ano").textContent =
        livro.ano_publicacao || "Não informado";

    document.getElementById("modal-isbn").textContent =
        livro.isbn || "Não informado";

    document.getElementById("modal-quantidade").textContent =
        livro.quantidade_exemplares;

    document.getElementById("modal-sinopse").textContent =
        livro.sinopse || "Sinopse não cadastrada.";

    const capa = document.getElementById("modal-capa");

    capa.replaceChildren(criarCapaLivro(livro));

    const modal = bootstrap.Modal.getOrCreateInstance(
        document.getElementById("modal-livro")
    );

    modal.show();
};


// Cria o cartão de uma obra
const criarCardLivro = (livro) => {
    const coluna = criarElementoAcervo(
        "div",
        "col-12 col-sm-6 col-lg-4 col-xl-3"
    );

    const card = criarElementoAcervo(
        "article",
        "livro-card"
    );

    const capa = criarCapaLivro(livro);

    const conteudo = criarElementoAcervo(
        "div",
        "livro-conteudo"
    );

    const titulo = criarElementoAcervo(
        "h3",
        "",
        livro.titulo
    );

    const autor = criarElementoAcervo(
        "p",
        "livro-autor",
        livro.autores
    );

    const categoria = criarElementoAcervo(
        "p",
        "livro-categoria",
        livro.categoria
    );

    const ano = criarElementoAcervo(
        "p",
        "livro-categoria",
        livro.ano_publicacao || "Ano não informado"
    );

    const quantidade = criarElementoAcervo(
        "p",
        "livro-quantidade",
        livro.quantidade_exemplares === 1
            ? "1 exemplar no acervo"
            : livro.quantidade_exemplares + " exemplares no acervo"
    );

    const acoes = criarElementoAcervo(
        "div",
        "livro-acoes"
    );

    const botao = criarElementoAcervo(
        "button",
        "btn acervo-botao-secundario w-100",
        "Ver detalhes"
    );

    botao.type = "button";

    botao.addEventListener("click", () => {
        exibirDetalhesLivro(livro);
    });

    acoes.appendChild(botao);

    conteudo.append(
        titulo,
        autor,
        categoria,
        ano,
        quantidade,
        acoes
    );

    card.append(
        capa,
        conteudo
    );

    coluna.appendChild(card);

    return coluna;
};


// Insere as categorias no campo de seleção
const carregarCategoriasAcervo = async () => {
    const filtro = document.getElementById("filtro-categoria");

    filtro.disabled = true;

    try {
        const categorias = await consultarCategoriasAcervo();

        filtro.replaceChildren(
            new Option("Todas as categorias", "")
        );

        categorias.forEach(categoria => {
            const opcao = document.createElement("option");

            opcao.value = categoria.id;
            opcao.textContent = categoria.nome;

            filtro.appendChild(opcao);
        });

        filtro.disabled = false;

    } catch (error) {
        console.error("Erro ao carregar categorias:", error);

        filtro.replaceChildren(
            new Option("Categorias indisponíveis", "")
        );
    }
};


// Atualiza a quantidade e os controles de paginação
const atualizarPaginacaoAcervo = (total) => {
    totalPaginasAcervo = Math.max(
        1,
        Math.ceil(total / livrosPorPagina)
    );

    document.getElementById("quantidade-livros").textContent =
        total === 1
            ? "1 obra encontrada"
            : total + " obras encontradas";

    document.getElementById("pagina-atual").textContent =
        "Página " + paginaAcervo + " de " + totalPaginasAcervo;

    document.getElementById("pagina-anterior").disabled =
        paginaAcervo <= 1;

    document.getElementById("proxima-pagina").disabled =
        paginaAcervo >= totalPaginasAcervo;

    document.getElementById("paginacao-acervo").hidden =
        totalPaginasAcervo <= 1;
};


// Busca e apresenta as obras do banco de dados
const carregarLivrosAcervo = async () => {
    const requisicaoAtual = ++requisicaoAcervo;

    const lista = document.getElementById("lista-livros");
    const mensagem = document.getElementById("mensagem-acervo");
    const quantidade = document.getElementById("quantidade-livros");
    const paginacao = document.getElementById("paginacao-acervo");
    const tentarNovamente = document.getElementById("tentar-novamente");

    const pesquisa = document.getElementById("pesquisa-acervo").value.trim();
    const categoria = document.getElementById("filtro-categoria").value;
    const ordenacao = document.getElementById("ordenacao-acervo").value;

    lista.replaceChildren();

    mensagem.hidden = false;
    mensagem.textContent = "Carregando acervo...";

    quantidade.textContent = "";
    paginacao.hidden = true;
    tentarNovamente.hidden = true;

    lista.setAttribute("aria-busy", "true");

    try {
        const resultado = await consultarLivrosAcervo(
            pesquisa,
            categoria,
            ordenacao,
            paginaAcervo
        );

        if (requisicaoAtual !== requisicaoAcervo) {
            return;
        }

        const ultimaPagina = Math.max(
            1,
            Math.ceil(resultado.total / livrosPorPagina)
        );

        if (paginaAcervo > ultimaPagina) {
            paginaAcervo = ultimaPagina;
            return carregarLivrosAcervo();
        }

        atualizarPaginacaoAcervo(resultado.total);

        if (resultado.livros.length === 0) {
            mensagem.textContent = pesquisa || categoria
                ? "Nenhuma obra corresponde à pesquisa realizada."
                : "Nenhuma obra cadastrada no acervo.";

            return;
        }

        mensagem.hidden = true;

        resultado.livros.forEach(livro => {
            lista.appendChild(criarCardLivro(livro));
        });

    } catch (error) {
        if (requisicaoAtual !== requisicaoAcervo) {
            return;
        }

        console.error("Erro ao carregar acervo:", error);

        mensagem.hidden = false;
        mensagem.textContent =
            "Não foi possível carregar o acervo. Tente novamente.";

        quantidade.textContent = "Acervo indisponível";
        tentarNovamente.hidden = false;

    } finally {
        if (requisicaoAtual === requisicaoAcervo) {
            lista.setAttribute("aria-busy", "false");
        }
    }
};


// Retorna à primeira página ao alterar os filtros
const pesquisarAcervo = () => {
    paginaAcervo = 1;
    carregarLivrosAcervo();
};


// Configura os eventos da página
const iniciarAcervo = () => {
    const formulario = document.getElementById("form-pesquisa-acervo");
    const categoria = document.getElementById("filtro-categoria");
    const ordenacao = document.getElementById("ordenacao-acervo");

    formulario.addEventListener("submit", (e) => {
        e.preventDefault();

        pesquisarAcervo();
    });

    formulario.addEventListener("reset", (e) => {
        e.preventDefault();

        document.getElementById("pesquisa-acervo").value = "";
        categoria.value = "";
        ordenacao.value = "titulo-az";

        pesquisarAcervo();
    });

    categoria.addEventListener("change", pesquisarAcervo);

    ordenacao.addEventListener("change", pesquisarAcervo);

    document.getElementById("pagina-anterior")
        .addEventListener("click", () => {
            if (paginaAcervo > 1) {
                paginaAcervo--;
                carregarLivrosAcervo();
            }
        });

    document.getElementById("proxima-pagina")
        .addEventListener("click", () => {
            if (paginaAcervo < totalPaginasAcervo) {
                paginaAcervo++;
                carregarLivrosAcervo();
            }
        });

    document.getElementById("tentar-novamente")
        .addEventListener("click", () => {
            carregarCategoriasAcervo();
            carregarLivrosAcervo();
        });

    carregarCategoriasAcervo();

    carregarLivrosAcervo();
};

document.addEventListener("DOMContentLoaded", iniciarAcervo);
