BEGIN;

CREATE OR REPLACE FUNCTION public.validar_isbn(
    p_isbn TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
    isbn TEXT;
    soma INTEGER := 0;
    numero INTEGER;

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
        RETURN TRUE;
    END IF;

    IF isbn ~ '^[0-9]{9}[0-9X]$' THEN

        FOR i IN 1..10 LOOP

            IF SUBSTRING(isbn FROM i FOR 1) = 'X' THEN

                numero := 10;

            ELSE

                numero :=
                    SUBSTRING(isbn FROM i FOR 1)::INTEGER;

            END IF;


            soma := soma + numero * (11 - i);

        END LOOP;

        RETURN soma % 11 = 0;

    END IF;

    IF isbn ~ '^97[89][0-9]{10}$' THEN

        FOR i IN 1..13 LOOP

            numero :=
                SUBSTRING(isbn FROM i FOR 1)::INTEGER;

            soma := soma + numero *
                CASE
                    WHEN i % 2 = 0 THEN 3
                    ELSE 1
                END;

        END LOOP;

        RETURN soma % 10 = 0;

    END IF;


    RETURN FALSE;

END;
$$;

COMMIT;

BEGIN;

ALTER TABLE public.livros

ADD CONSTRAINT ck_livros_isbn_valido

CHECK (
    public.validar_isbn(isbn)
);


ALTER TABLE public.livros

ADD CONSTRAINT ck_livros_titulo_valido

CHECK (
    titulo IS NOT NULL

    AND LENGTH(TRIM(titulo))
        BETWEEN 1 AND 255
);


ALTER TABLE public.livros

ADD CONSTRAINT ck_livros_editora_valida

CHECK (
    editora IS NULL

    OR LENGTH(editora) <= 150
);


ALTER TABLE public.livros

ADD CONSTRAINT ck_livros_sinopse_valida

CHECK (
    sinopse IS NULL

    OR LENGTH(sinopse) <= 5000
);


ALTER TABLE public.livros

ADD CONSTRAINT ck_livros_ano_positivo

CHECK (
    ano_publicacao IS NULL

    OR ano_publicacao >= 1
);

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION
public.validar_dados_bibliograficos()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    NEW.titulo := TRIM(NEW.titulo);

    NEW.editora := NULLIF(
        TRIM(NEW.editora),
        ''
    );

    NEW.sinopse := NULLIF(
        TRIM(NEW.sinopse),
        ''
    );

    NEW.isbn := NULLIF(
        REGEXP_REPLACE(
            UPPER(TRIM(NEW.isbn)),
            '[[:space:]-]',
            '',
            'g'
        ),
        ''
    );

    IF NEW.ano_publicacao IS NOT NULL
        AND (
            NEW.ano_publicacao < 1

            OR NEW.ano_publicacao >
                EXTRACT(YEAR FROM CURRENT_DATE)
        ) THEN

        RAISE EXCEPTION
            'Ano de publicação inválido';

    END IF;

    IF public.validar_isbn(NEW.isbn) IS NOT TRUE THEN

        RAISE EXCEPTION
            'O ISBN informado é inválido';

    END IF;


    RETURN NEW;

END;
$$;


DROP TRIGGER IF EXISTS
trg_validar_dados_bibliograficos
ON public.livros;


CREATE TRIGGER trg_validar_dados_bibliograficos

BEFORE INSERT OR UPDATE OF
    titulo,
    editora,
    sinopse,
    isbn,
    ano_publicacao

ON public.livros

FOR EACH ROW

EXECUTE FUNCTION
public.validar_dados_bibliograficos();

COMMIT;