BEGIN;

CREATE OR REPLACE FUNCTION public.consultar_acervo(
    p_pesquisa TEXT,
    p_categoria BIGINT,
    p_ordenacao TEXT,
    p_pagina INTEGER
)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    WITH obras AS (
        SELECT
            l.id,
            l.titulo,
            l.editora,
            l.ano_publicacao,
            l.isbn,
            l.sinopse,
            l.capa,
            l.data_cadastro,
            c.nome AS categoria,

            COALESCE(
                (
                    SELECT STRING_AGG(a.nome, ', ' ORDER BY a.nome)
                    FROM public.livros_autores la
                    JOIN public.autores a
                        ON a.id = la.autor_id
                    WHERE la.livro_id = l.id
                ),
                'Autor não informado'
            ) AS autores

        FROM public.livros l

        JOIN public.categorias c
            ON c.id = l.categoria_id

        WHERE (
            p_categoria IS NULL
            OR l.categoria_id = p_categoria
        )
    ),

    filtradas AS (
        SELECT *
        FROM obras

        WHERE STRPOS(
            TRANSLATE(
                LOWER(
                    CONCAT_WS(
                        ' ',
                        titulo,
                        autores,
                        isbn
                    )
                ),
                'àáâãäèéêëìíîïòóôõöùúûüç',
                'aaaaaeeeeiiiiooooouuuuc'
            ),
            TRANSLATE(
                LOWER(TRIM(COALESCE(p_pesquisa, ''))),
                'àáâãäèéêëìíîïòóôõöùúûüç',
                'aaaaaeeeeiiiiooooouuuuc'
            )
        ) > 0
    ),

    ordenadas AS (
        SELECT *,
            ROW_NUMBER() OVER (
                ORDER BY
                    CASE
                        WHEN p_ordenacao = 'titulo-za'
                        THEN titulo
                    END DESC,

                    CASE
                        WHEN p_ordenacao = 'autor'
                        THEN autores
                    END ASC,

                    CASE
                        WHEN p_ordenacao = 'recentes'
                        THEN data_cadastro
                    END DESC,

                    titulo ASC,
                    id ASC
            ) AS posicao

        FROM filtradas
    ),

    pagina AS (
        SELECT *
        FROM ordenadas
        ORDER BY posicao
        LIMIT 12
        OFFSET (
            (GREATEST(COALESCE(p_pagina, 1), 1)::BIGINT - 1)
            * 12
        )
    )

    SELECT JSONB_BUILD_OBJECT(
        'livros',
        COALESCE(
            (
                SELECT JSONB_AGG(
                    TO_JSONB(pagina) - 'posicao'
                    ORDER BY posicao
                )
                FROM pagina
            ),
            '[]'::JSONB
        ),
        'total',
        (SELECT COUNT(*) FROM filtradas)
    );
$$;

REVOKE ALL ON FUNCTION public.consultar_acervo(
    TEXT,
    BIGINT,
    TEXT,
    INTEGER
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consultar_acervo(
    TEXT,
    BIGINT,
    TEXT,
    INTEGER
)
TO anon, authenticated;

COMMIT;