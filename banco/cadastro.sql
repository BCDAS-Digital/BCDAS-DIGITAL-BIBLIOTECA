BEGIN;

CREATE OR REPLACE FUNCTION public.cadastrar_livro_completo(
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
    autor_id BIGINT;
    livro_id BIGINT;
BEGIN
    IF NOT public.eh_administrador() THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;

    autores_ids := COALESCE(
        p_autores,
        ARRAY[]::BIGINT[]
    );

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
            RETURNING id INTO autor_id;

            autores_ids := ARRAY_APPEND(
                autores_ids,
                autor_id
            );

        END LOOP;

    END IF;

    IF p_capa IS NOT NULL AND p_capa <> '' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM storage.objects
            WHERE bucket_id = 'capas-livros'
            AND name = p_capa
        ) THEN
            RAISE EXCEPTION 'Capa não localizada';
        END IF;

    END IF;

    livro_id := public.cadastrar_livro(
        p_titulo,
        autores_ids,
        p_categoria_id,
        p_editora,
        p_ano_publicacao,
        p_isbn,
        p_sinopse,
        p_capa
    );

    RETURN livro_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cadastrar_livro_completo(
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

GRANT EXECUTE ON FUNCTION public.cadastrar_livro_completo(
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

REVOKE EXECUTE ON FUNCTION public.cadastrar_livro(
    TEXT,
    BIGINT[],
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    TEXT,
    TEXT
)
FROM PUBLIC, anon, authenticated;

REVOKE INSERT ON public.autores
FROM authenticated;

COMMIT;