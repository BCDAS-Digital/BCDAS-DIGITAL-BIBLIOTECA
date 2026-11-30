BEGIN;

DROP POLICY IF EXISTS consultar_livros
ON public.livros;

CREATE POLICY consultar_livros_publicos
ON public.livros
FOR SELECT
TO anon, authenticated
USING (
    quantidade_exemplares > 0
);

CREATE POLICY consultar_livros_administracao
ON public.livros
FOR SELECT
TO authenticated
USING (
    (SELECT public.eh_administrador())
);

DROP FUNCTION public.consultar_acervo(
    TEXT,
    BIGINT,
    TEXT,
    INTEGER
);


CREATE FUNCTION public.consultar_acervo(
    p_pesquisa TEXT,
    p_categoria BIGINT,
    p_ordenacao TEXT,
    p_pagina INTEGER,
    p_incluir_zerados BOOLEAN DEFAULT FALSE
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
            l.quantidade_exemplares,
            c.nome AS categoria,

            COALESCE(
                (
                    SELECT STRING_AGG(
                        a.nome,
                        ', ' ORDER BY a.nome
                    )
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

        AND (
            p_incluir_zerados IS TRUE
            OR l.quantidade_exemplares > 0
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
            (GREATEST(
                COALESCE(p_pagina, 1),
                1
            )::BIGINT - 1) * 12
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
    INTEGER,
    BOOLEAN
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.consultar_acervo(
    TEXT,
    BIGINT,
    TEXT,
    INTEGER,
    BOOLEAN
)
TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

BEGIN;

ALTER TABLE public.movimentacoes_exemplares
ADD COLUMN operacao_id UUID UNIQUE;


DROP FUNCTION public.movimentar_exemplares(
    BIGINT,
    TEXT,
    INTEGER,
    TEXT
);


CREATE FUNCTION public.movimentar_exemplares(
    p_livro_id BIGINT,
    p_tipo TEXT,
    p_quantidade INTEGER,
    p_motivo TEXT,
    p_operacao_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    quantidade_atual INTEGER;

    nova_quantidade BIGINT;

    movimentacao public.movimentacoes_exemplares%ROWTYPE;

BEGIN

    IF NOT public.eh_administrador() THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;

    IF p_operacao_id IS NULL THEN
        RAISE EXCEPTION 'Identificador da operação inválido';
    END IF;

    IF p_tipo IS NULL
        OR p_tipo NOT IN ('ENTRADA', 'SAIDA') THEN

        RAISE EXCEPTION 'Tipo de movimentação inválido';

    END IF;

    IF p_quantidade IS NULL
        OR p_quantidade <= 0 THEN

        RAISE EXCEPTION 'Quantidade inválida';

    END IF;

    IF p_motivo IS NULL
        OR LENGTH(TRIM(p_motivo)) = 0
        OR LENGTH(TRIM(p_motivo)) > 500 THEN

        RAISE EXCEPTION 'Informe um motivo válido';

    END IF;

    SELECT quantidade_exemplares
    INTO quantidade_atual
    FROM public.livros
    WHERE id = p_livro_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Livro não encontrado';
    END IF;

    SELECT *
    INTO movimentacao
    FROM public.movimentacoes_exemplares
    WHERE operacao_id = p_operacao_id;

    IF FOUND THEN

        IF movimentacao.livro_id <> p_livro_id
            OR movimentacao.tipo <> p_tipo
            OR movimentacao.quantidade <> p_quantidade
            OR movimentacao.motivo <> TRIM(p_motivo)
            OR movimentacao.registrado_por <> auth.uid() THEN

            RAISE EXCEPTION 'Identificador de operação já utilizado';

        END IF;

        RETURN movimentacao.quantidade_posterior;

    END IF;

    IF p_tipo = 'ENTRADA' THEN

        nova_quantidade :=
            quantidade_atual::BIGINT + p_quantidade;

    ELSE

        nova_quantidade :=
            quantidade_atual::BIGINT - p_quantidade;

    END IF;


    IF nova_quantidade < 0 THEN

        RAISE EXCEPTION
            'Quantidade insuficiente de exemplares';

    END IF;

    IF nova_quantidade > 2147483647 THEN

        RAISE EXCEPTION
            'Quantidade superior ao limite permitido';

    END IF;

    UPDATE public.livros
    SET quantidade_exemplares = nova_quantidade::INTEGER
    WHERE id = p_livro_id;


    INSERT INTO public.movimentacoes_exemplares (
        livro_id,
        tipo,
        quantidade,
        quantidade_anterior,
        quantidade_posterior,
        motivo,
        registrado_por,
        operacao_id
    )
    VALUES (
        p_livro_id,
        p_tipo,
        p_quantidade,
        quantidade_atual,
        nova_quantidade::INTEGER,
        TRIM(p_motivo),
        auth.uid(),
        p_operacao_id
    );

    RETURN nova_quantidade::INTEGER;

END;
$$;


REVOKE ALL ON FUNCTION public.movimentar_exemplares(
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    UUID
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.movimentar_exemplares(
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    UUID
)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

BEGIN;

CREATE OR REPLACE FUNCTION public.consultar_movimentacoes_acervo(
    p_pesquisa TEXT,
    p_pagina INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF NOT public.eh_administrador() THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;

    RETURN (
        WITH filtradas AS (
            SELECT
                m.id,
                l.titulo,
                l.isbn,
                m.tipo,
                m.quantidade,
                m.quantidade_anterior,
                m.quantidade_posterior,
                m.motivo,
                m.data_movimentacao,
                a.nome AS administrador

            FROM public.movimentacoes_exemplares m

            JOIN public.livros l
                ON l.id = m.livro_id

            JOIN public.administradores a
                ON a.usuario_id = m.registrado_por

            WHERE STRPOS(
                TRANSLATE(
                    LOWER(
                        CONCAT_WS(' ', l.titulo, l.isbn)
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

        pagina AS (
            SELECT *
            FROM filtradas

            ORDER BY id DESC

            LIMIT 20

            OFFSET (
                (GREATEST(
                    COALESCE(p_pagina, 1),
                    1
                )::BIGINT - 1) * 20
            )
        )

        SELECT JSONB_BUILD_OBJECT(
            'movimentacoes',
            COALESCE(
                (
                    SELECT JSONB_AGG(
                        TO_JSONB(pagina)
                        ORDER BY id DESC
                    )
                    FROM pagina
                ),
                '[]'::JSONB
            ),
            'total',
            (SELECT COUNT(*) FROM filtradas)
        )
    );

END;
$$;


REVOKE ALL ON FUNCTION
public.consultar_movimentacoes_acervo(TEXT, INTEGER)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.consultar_movimentacoes_acervo(TEXT, INTEGER)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';