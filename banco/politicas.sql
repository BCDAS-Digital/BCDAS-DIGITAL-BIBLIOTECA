BEGIN;

REVOKE ALL ON
    categorias,
    autores,
    administradores,
    livros,
    livros_autores
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON
    categorias,
    autores,
    livros_autores
TO anon, authenticated;

GRANT SELECT (
    id,
    titulo,
    editora,
    ano_publicacao,
    isbn,
    sinopse,
    capa,
    categoria_id,
    data_cadastro
)
ON livros TO anon, authenticated;

GRANT SELECT ON administradores
TO authenticated;

CREATE FUNCTION public.eh_administrador()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.administradores
        WHERE usuario_id = auth.uid()
        AND ativo = TRUE
    );
$$;

REVOKE ALL ON FUNCTION public.eh_administrador()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.eh_administrador()
TO authenticated;

CREATE POLICY consultar_categorias
ON categorias
FOR SELECT
TO anon, authenticated
USING (TRUE);

CREATE POLICY consultar_autores
ON autores
FOR SELECT
TO anon, authenticated
USING (TRUE);

CREATE POLICY consultar_livros
ON livros
FOR SELECT
TO anon, authenticated
USING (TRUE);

CREATE POLICY consultar_livros_autores
ON livros_autores
FOR SELECT
TO anon, authenticated
USING (TRUE);

CREATE POLICY consultar_administrador
ON administradores
FOR SELECT
TO authenticated
USING (usuario_id = auth.uid());

COMMIT;

CREATE FUNCTION public.cadastrar_livro(
    p_titulo TEXT,
    p_autores BIGINT[],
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
    novo_livro_id BIGINT;
BEGIN
    IF NOT public.eh_administrador() THEN
        RAISE EXCEPTION 'Acesso não autorizado';
    END IF;

    IF p_titulo IS NULL
        OR LENGTH(TRIM(p_titulo)) = 0 THEN

        RAISE EXCEPTION 'Informe o título';
    END IF;

    IF p_autores IS NULL
        OR CARDINALITY(p_autores) = 0 THEN

        RAISE EXCEPTION 'Informe pelo menos um autor';
    END IF;

    IF p_ano_publicacao IS NOT NULL
        AND p_ano_publicacao >
        EXTRACT(YEAR FROM CURRENT_DATE) THEN

        RAISE EXCEPTION 'Ano de publicação inválido';
    END IF;

    INSERT INTO public.livros (
        titulo,
        categoria_id,
        editora,
        ano_publicacao,
        isbn,
        sinopse,
        capa,
        cadastrado_por
    )
    VALUES (
        TRIM(p_titulo),
        p_categoria_id,
        NULLIF(TRIM(p_editora), ''),
        p_ano_publicacao,
        NULLIF(
            REGEXP_REPLACE(
                UPPER(TRIM(p_isbn)),
                '[^0-9X]',
                '',
                'g'
            ),
            ''
        ),
        NULLIF(TRIM(p_sinopse), ''),
        NULLIF(TRIM(p_capa), ''),
        auth.uid()
    )
    RETURNING id INTO novo_livro_id;

    INSERT INTO public.livros_autores (
        livro_id,
        autor_id
    )
    SELECT DISTINCT
        novo_livro_id,
        autor
    FROM UNNEST(p_autores) AS autor;

    RETURN novo_livro_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cadastrar_livro(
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

GRANT EXECUTE ON FUNCTION public.cadastrar_livro(
    TEXT,
    BIGINT[],
    BIGINT,
    TEXT,
    INTEGER,
    TEXT,
    TEXT,
    TEXT
)
TO authenticated;

GRANT INSERT ON autores TO authenticated;

CREATE POLICY cadastrar_autores
ON autores
FOR INSERT
TO authenticated
WITH CHECK (
    public.eh_administrador()
);