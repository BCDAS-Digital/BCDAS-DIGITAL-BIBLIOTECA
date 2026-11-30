BEGIN;

ALTER TABLE public.livros

ADD COLUMN versao_bibliografica
    BIGINT NOT NULL DEFAULT 1

CHECK (
    versao_bibliografica >= 1
);

COMMIT;

BEGIN;

REVOKE ALL ON FUNCTION
public.editar_livro(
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


REVOKE ALL ON FUNCTION
public.consultar_livro_edicao(BIGINT)

FROM PUBLIC, anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';