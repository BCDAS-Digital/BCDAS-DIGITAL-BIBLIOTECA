BEGIN;

CREATE OR REPLACE FUNCTION public.consultar_livro_edicao(
    p_livro_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    resultado JSONB;
BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;

    SELECT JSONB_BUILD_OBJECT(
        'id', l.id,
        'titulo', l.titulo,
        'editora', l.editora,
        'ano_publicacao', l.ano_publicacao,
        'isbn', l.isbn,
        'sinopse', l.sinopse,
        'capa', l.capa,
        'categoria_id', l.categoria_id,
        'quantidade_exemplares', l.quantidade_exemplares,

        'autores', COALESCE(
            (
                SELECT JSONB_AGG(
                    JSONB_BUILD_OBJECT(
                        'id', a.id,
                        'nome', a.nome
                    )
                    ORDER BY a.nome
                )

                FROM public.livros_autores la

                JOIN public.autores a
                    ON a.id = la.autor_id

                WHERE la.livro_id = l.id
            ),
            '[]'::JSONB
        )
    )

    INTO resultado

    FROM public.livros l

    WHERE l.id = p_livro_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Livro não encontrado';
    END IF;


    RETURN resultado;

END;
$$;

REVOKE ALL ON FUNCTION
public.consultar_livro_edicao(BIGINT)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.consultar_livro_edicao(BIGINT)
TO authenticated;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION public.editar_livro(
    p_livro_id BIGINT,
    p_titulo TEXT,
    p_autores BIGINT[],
    p_novos_autores TEXT[],
    p_categoria_id BIGINT,
    p_editora TEXT,
    p_ano_publicacao INTEGER,
    p_isbn TEXT,
    p_sinopse TEXT,
    p_capa TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    autores_ids BIGINT[];

    novo_autor TEXT;

    novo_autor_id BIGINT;

    capa_atual TEXT;

    isbn_normalizado TEXT;

BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;


    SELECT capa
    INTO capa_atual

    FROM public.livros

    WHERE id = p_livro_id

    FOR UPDATE;


    IF NOT FOUND THEN
        RAISE EXCEPTION 'Livro não encontrado';
    END IF;

    IF p_titulo IS NULL
        OR LENGTH(TRIM(p_titulo)) = 0
        OR LENGTH(TRIM(p_titulo)) > 255 THEN

        RAISE EXCEPTION 'Informe um título válido';

    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.categorias
        WHERE id = p_categoria_id
    ) THEN

        RAISE EXCEPTION 'Categoria inválida';

    END IF;

    IF LENGTH(TRIM(p_editora)) > 150 THEN

        RAISE EXCEPTION 'Nome da editora muito extenso';

    END IF;

    IF LENGTH(TRIM(p_sinopse)) > 5000 THEN

        RAISE EXCEPTION 'Sinopse muito extensa';

    END IF;

    IF p_ano_publicacao IS NOT NULL
        AND (
            p_ano_publicacao < 1
            OR p_ano_publicacao >
                EXTRACT(YEAR FROM CURRENT_DATE)
        ) THEN

        RAISE EXCEPTION 'Ano de publicação inválido';

    END IF;

    isbn_normalizado := NULLIF(
        REGEXP_REPLACE(
            UPPER(TRIM(p_isbn)),
            '[[:space:]-]',
            '',
            'g'
        ),
        ''
    );

    IF isbn_normalizado IS NOT NULL
        AND isbn_normalizado !~
            '^([0-9]{9}[0-9X]|97[89][0-9]{10})$' THEN

        RAISE EXCEPTION 'Formato de ISBN inválido';

    END IF;

    autores_ids := COALESCE(
        p_autores,
        ARRAY[]::BIGINT[]
    );

    IF EXISTS (
        SELECT 1
        FROM UNNEST(autores_ids) AS selecionado(autor_id)

        WHERE selecionado.autor_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM public.autores a
            WHERE a.id = selecionado.autor_id
        )
    ) THEN

        RAISE EXCEPTION 'Autor inválido';

    END IF;

    IF p_novos_autores IS NOT NULL THEN

        FOREACH novo_autor IN ARRAY p_novos_autores
        LOOP

            novo_autor := TRIM(novo_autor);

            IF novo_autor IS NULL
                OR LENGTH(novo_autor) = 0
                OR LENGTH(novo_autor) > 200 THEN

                RAISE EXCEPTION 'Nome de autor inválido';

            END IF;


            INSERT INTO public.autores (nome)

            VALUES (novo_autor)

            RETURNING id INTO novo_autor_id;


            autores_ids := ARRAY_APPEND(
                autores_ids,
                novo_autor_id
            );

        END LOOP;

    END IF;

    IF CARDINALITY(autores_ids) = 0 THEN

        RAISE EXCEPTION
            'Informe pelo menos um autor';

    END IF;

    IF p_capa IS NOT NULL
        AND p_capa IS DISTINCT FROM capa_atual THEN

        IF NOT EXISTS (
            SELECT 1

            FROM storage.objects

            WHERE bucket_id = 'capas-livros'
            AND name = p_capa
            AND owner_id = auth.uid()::TEXT
        ) THEN

            RAISE EXCEPTION 'Nova capa não localizada';

        END IF;

    END IF;

    UPDATE public.livros

    SET
        titulo = TRIM(p_titulo),

        categoria_id = p_categoria_id,

        editora = NULLIF(TRIM(p_editora), ''),

        ano_publicacao = p_ano_publicacao,

        isbn = isbn_normalizado,

        sinopse = NULLIF(TRIM(p_sinopse), ''),

        capa = p_capa

    WHERE id = p_livro_id;

    DELETE FROM public.livros_autores

    WHERE livro_id = p_livro_id;

    INSERT INTO public.livros_autores (
        livro_id,
        autor_id
    )

    SELECT DISTINCT
        p_livro_id,
        selecionado.autor_id

    FROM UNNEST(autores_ids) AS selecionado(autor_id);


    RETURN p_livro_id;

END;
$$;

REVOKE ALL ON FUNCTION public.editar_livro(
    BIGINT,
    TEXT,
    BIGINT[],
    TEXT[],
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    TEXT,
    TEXT
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.editar_livro(
    BIGINT,
    TEXT,
    BIGINT[],
    TEXT[],
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    TEXT,
    TEXT
)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';