
const consultarCategoriasAcervo = async () => {
    const { data, error } = await supabaseClient
        .from("categorias")
        .select("id, nome")
        .order("nome", { ascending: true });

    if (error) {
        throw error;
    }

    return data;
};

const consultarLivrosAcervo = async (
    pesquisa,
    categoria,
    ordenacao,
    pagina,
    incluirZerados = false
) => {
    const { data, error } = await supabaseClient
        .rpc("consultar_acervo", {
            p_pesquisa: pesquisa,
            p_categoria: categoria ? Number(categoria) : null,
            p_ordenacao: ordenacao,
            p_pagina: pagina,
            p_incluir_zerados: incluirZerados
        });

    if (error) {
        throw error;
    }

    if (!data || !Array.isArray(data.livros)) {
        throw new Error("Resposta inválida do acervo");
    }

    return data;
};

const obterCapaLivro = (capa) => {
    if (!capa) {
        return null;
    }

    const { data } = supabaseClient.storage
        .from("capas-livros")
        .getPublicUrl(capa);

    return data.publicUrl;
};

const consultarAutoresAcervo = async (pesquisa) => {
    const termo = pesquisa.trim()
        .replace(/[\\%_]/g, caractere => "\\" + caractere);

    const { data, error } = await supabaseClient
        .from("autores")
        .select("id, nome")
        .ilike("nome", "%" + termo + "%")
        .order("nome", { ascending: true })
        .limit(20);

    if (error) {
        throw error;
    }

    return data;
};

const enviarCapaLivro = async (arquivo) => {
    if (!arquivo) {
        return null;
    }

    const extensoes = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
    };

    const extensao = extensoes[arquivo.type];

    if (!extensao) {
        throw new Error("Formato de imagem inválido.");
    }

    if (arquivo.size > 2 * 1024 * 1024) {
        throw new Error("A imagem deve possuir no máximo 2 MB.");
    }

    const nomeArquivo =
        crypto.randomUUID() + "." + extensao;

    const { data, error } = await supabaseClient.storage
        .from("capas-livros")
        .upload(nomeArquivo, arquivo, {
            contentType: arquivo.type,
            upsert: false
        });

    if (error) {
        throw error;
    }

    return data.path;
};

const removerCapaLivro = async (capa) => {
    if (!capa) {
        return;
    }

    const { error } = await supabaseClient.storage
        .from("capas-livros")
        .remove([capa]);

    if (error) {
        throw error;
    }
};

const cadastrarLivroAcervo = async (livro) => {
    const { data, error } = await supabaseClient
        .rpc("cadastrar_livro_completo", {
            p_titulo: livro.titulo,
            p_autores: livro.autores,
            p_novos_autores: livro.novosAutores,
            p_categoria_id: livro.categoria,
            p_editora: livro.editora,
            p_ano_publicacao: livro.ano,
            p_isbn: livro.isbn,
            p_sinopse: livro.sinopse,
            p_capa: livro.capa,
            p_quantidade: livro.quantidade
        });

    if (error) {
        throw error;
    }

    return data;
};

const movimentarExemplaresAcervo = async (
    livroId,
    tipo,
    quantidade,
    motivo,
    operacaoId
) => {
    const { data, error } = await supabaseClient
        .rpc("movimentar_exemplares", {
            p_livro_id: livroId,
            p_tipo: tipo,
            p_quantidade: quantidade,
            p_motivo: motivo,
            p_operacao_id: operacaoId
        });

    if (error) {
        throw error;
    }

    return data;
};

const consultarMovimentacoesAcervo = async (
    pesquisa,
    pagina
) => {
    const { data, error } = await supabaseClient
        .rpc("consultar_movimentacoes_acervo", {
            p_pesquisa: pesquisa,
            p_pagina: pagina
        });

    if (error) {
        throw error;
    }

    if (!data || !Array.isArray(data.movimentacoes)) {
        throw new Error("Resposta inválida do histórico");
    }

    return data;
};

const consultarLivroEdicao = async (livroId) => {
    const { data, error } = await supabaseClient

        .rpc("consultar_livro_edicao_versionada", {

            p_livro_id: livroId

        });

    if (error) {
        throw error;
    }

    return data;
};

const editarLivroAcervo = async (
    livroId,
    livro,
    versao
) => {
    const { data, error } = await supabaseClient

        .rpc("editar_livro_versionado", {

            p_livro_id: livroId,
            p_versao: versao,
            p_titulo: livro.titulo,
            p_autores: livro.autores,
            p_novos_autores: livro.novosAutores,
            p_categoria_id: livro.categoria,
            p_editora: livro.editora,
            p_ano_publicacao: livro.ano,
            p_isbn: livro.isbn,
            p_sinopse: livro.sinopse,
            p_capa: livro.capa

        });

    if (error) {
        throw error;
    }

    return data;
};

const consultarLivroIsbn = async (isbn) => {
    const { data, error } = await supabaseClient
        .rpc("consultar_livro_isbn", {
            p_isbn: isbn
        });

    if (error) {
        throw error;
    }

    return data;
};

const exportarLivrosAcervo = async (ultimoId = "0") => {
    const { data, error } = await supabaseClient
        .rpc("exportar_acervo", {
            p_ultimo_id: ultimoId
        });

    if (error) {
        throw error;
    }

    if (!Array.isArray(data)) {
        throw new Error(
            "Resposta inválida da exportação do acervo."
        );
    }

    return data;
};

const exportarMovimentacoesAcervo = async (ultimoId = "0") => {
    const { data, error } = await supabaseClient
        .rpc("exportar_movimentacoes_acervo", {
            p_ultimo_id: ultimoId
        });

    if (error) {
        throw error;
    }

    if (!Array.isArray(data)) {
        throw new Error(
            "Resposta inválida da exportação das movimentações."
        );
    }

    return data;
};