BEGIN;

ALTER TABLE public.livros
ADD COLUMN quantidade_exemplares INTEGER
NOT NULL DEFAULT 1;

ALTER TABLE public.livros
ADD CONSTRAINT chk_quantidade_exemplares
CHECK (quantidade_exemplares >= 0);

COMMIT;

BEGIN;

CREATE TABLE public.movimentacoes_exemplares (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    livro_id BIGINT NOT NULL,

    tipo VARCHAR(10) NOT NULL,

    quantidade INTEGER NOT NULL,

    quantidade_anterior INTEGER NOT NULL,

    quantidade_posterior INTEGER NOT NULL,

    motivo VARCHAR(500) NOT NULL,

    data_movimentacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    registrado_por UUID NOT NULL DEFAULT auth.uid(),

    FOREIGN KEY (livro_id)
        REFERENCES public.livros(id),

    FOREIGN KEY (registrado_por)
        REFERENCES public.administradores(usuario_id),

    CHECK (tipo IN ('ENTRADA', 'SAIDA')),

    CHECK (quantidade > 0),

    CHECK (quantidade_anterior >= 0),

    CHECK (quantidade_posterior >= 0),

    CHECK (LENGTH(TRIM(motivo)) > 0),

    CHECK (
        (
            tipo = 'ENTRADA'
            AND quantidade_posterior =
                quantidade_anterior::BIGINT + quantidade
        )
        OR
        (
            tipo = 'SAIDA'
            AND quantidade_posterior =
                quantidade_anterior::BIGINT - quantidade
        )
    )
);

CREATE INDEX idx_movimentacoes_livro
    ON public.movimentacoes_exemplares(livro_id);

CREATE INDEX idx_movimentacoes_data
    ON public.movimentacoes_exemplares(data_movimentacao DESC);

ALTER TABLE public.movimentacoes_exemplares
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.movimentacoes_exemplares
FROM PUBLIC, anon, authenticated;

INSERT INTO public.movimentacoes_exemplares (
    livro_id,
    tipo,
    quantidade,
    quantidade_anterior,
    quantidade_posterior,
    motivo,
    registrado_por
)
SELECT
    id,
    'ENTRADA',
    quantidade_exemplares,
    0,
    quantidade_exemplares,
    'Saldo inicial migrado',
    cadastrado_por
FROM public.livros
WHERE quantidade_exemplares > 0;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION public.movimentar_exemplares(
    p_livro_id BIGINT,
    p_tipo TEXT,
    p_quantidade INTEGER,
    p_motivo TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    quantidade_atual INTEGER;

    nova_quantidade BIGINT;
BEGIN

    IF NOT public.eh_administrador() THEN

        RAISE EXCEPTION 'Acesso não autorizado';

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
        registrado_por
    )
    VALUES (
        p_livro_id,
        p_tipo,
        p_quantidade,
        quantidade_atual,
        nova_quantidade::INTEGER,
        TRIM(p_motivo),
        auth.uid()
    );

    RETURN nova_quantidade::INTEGER;

END;
$$;

REVOKE ALL ON FUNCTION public.movimentar_exemplares(
    BIGINT,
    TEXT,
    INTEGER,
    TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.movimentar_exemplares(
    BIGINT,
    TEXT,
    INTEGER,
    TEXT
)
TO authenticated;

COMMIT;

BEGIN;

GRANT SELECT (quantidade_exemplares)
ON public.livros
TO anon, authenticated;

GRANT SELECT
ON public.movimentacoes_exemplares
TO authenticated;


CREATE POLICY consultar_movimentacoes
ON public.movimentacoes_exemplares
FOR SELECT
TO authenticated
USING (
    (SELECT public.eh_administrador())
);

COMMIT;

BEGIN;

ALTER FUNCTION public.cadastrar_livro_completo(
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
RENAME TO cadastrar_livro_base_exemplares;

REVOKE ALL ON FUNCTION public.cadastrar_livro_base_exemplares(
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

CREATE FUNCTION public.cadastrar_livro_completo(
    p_titulo TEXT,
    p_autores BIGINT[],
    p_novos_autores TEXT[],
    p_categoria_id BIGINT,
    p_editora TEXT,
    p_ano_publicacao INTEGER,
    p_isbn TEXT,
    p_sinopse TEXT,
    p_capa TEXT,
    p_quantidade INTEGER DEFAULT 1
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    livro_id BIGINT;
BEGIN

    IF NOT public.eh_administrador() THEN

        RAISE EXCEPTION 'Acesso não autorizado';

    END IF;

    IF p_quantidade IS NULL
        OR p_quantidade <= 0 THEN

        RAISE EXCEPTION
            'Informe uma quantidade inicial válida';

    END IF;

    livro_id := public.cadastrar_livro_base_exemplares(
        p_titulo,
        p_autores,
        p_novos_autores,
        p_categoria_id,
        p_editora,
        p_ano_publicacao,
        p_isbn,
        p_sinopse,
        p_capa
    );

    UPDATE public.livros
    SET quantidade_exemplares = p_quantidade
    WHERE id = livro_id;

    INSERT INTO public.movimentacoes_exemplares (
        livro_id,
        tipo,
        quantidade,
        quantidade_anterior,
        quantidade_posterior,
        motivo,
        registrado_por
    )
    VALUES (
        livro_id,
        'ENTRADA',
        p_quantidade,
        0,
        p_quantidade,
        'Cadastro inicial',
        auth.uid()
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
    TEXT,
    INTEGER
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
    TEXT,
    INTEGER
)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';