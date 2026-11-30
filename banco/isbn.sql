BEGIN;

CREATE OR REPLACE FUNCTION public.normalizar_isbn(
    p_isbn TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
    isbn TEXT;
    base TEXT;
    soma INTEGER := 0;
    digito INTEGER;

BEGIN

    isbn := NULLIF(
        REGEXP_REPLACE(
            UPPER(TRIM(p_isbn)),
            '[[:space:]-]',
            '',
            'g'
        ),
        ''
    );

    IF isbn IS NULL THEN
        RETURN NULL;
    END IF;

    IF isbn ~ '^[0-9]{9}[0-9X]$' THEN

        base := '978' || LEFT(isbn, 9);

        FOR i IN 1..12 LOOP

            soma := soma +
                SUBSTRING(base FROM i FOR 1)::INTEGER
                * CASE
                    WHEN i % 2 = 0 THEN 3
                    ELSE 1
                  END;

        END LOOP;

        digito := (10 - soma % 10) % 10;

        RETURN base || digito::TEXT;

    END IF;


    RETURN isbn;

END;
$$;

COMMIT;

BEGIN;

CREATE UNIQUE INDEX idx_livros_isbn_normalizado

ON public.livros (
    public.normalizar_isbn(isbn)
)

WHERE public.normalizar_isbn(isbn) IS NOT NULL;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION public.consultar_livro_isbn(
    p_isbn TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    resultado JSONB;
    isbn_pesquisa TEXT;

BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION 'Acesso não autorizado';

    END IF;

    isbn_pesquisa :=
        public.normalizar_isbn(p_isbn);

    IF isbn_pesquisa IS NULL THEN

        RETURN NULL;

    END IF;

    SELECT JSONB_BUILD_OBJECT(
        'id', l.id,
        'titulo', l.titulo,
        'isbn', l.isbn,
        'editora', l.editora,
        'ano_publicacao', l.ano_publicacao,
        'capa', l.capa,

        'quantidade_exemplares',
        l.quantidade_exemplares,

        'autores', COALESCE(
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
        )
    )

    INTO resultado

    FROM public.livros l

    WHERE public.normalizar_isbn(l.isbn)
        = isbn_pesquisa;


    RETURN resultado;

END;
$$;


REVOKE ALL ON FUNCTION
public.consultar_livro_isbn(TEXT)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.consultar_livro_isbn(TEXT)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';