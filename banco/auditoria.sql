BEGIN;

CREATE TABLE public.historico_edicoes_livros (

    id BIGINT GENERATED ALWAYS AS IDENTITY
        PRIMARY KEY,

    livro_id BIGINT NOT NULL

        REFERENCES public.livros(id),

    versao_anterior BIGINT NOT NULL,

    versao_posterior BIGINT NOT NULL,

    dados_anteriores JSONB NOT NULL,

    dados_posteriores JSONB NOT NULL,

    data_edicao TIMESTAMPTZ NOT NULL
        DEFAULT NOW(),

    editado_por UUID NOT NULL

        REFERENCES public.administradores(usuario_id),

    CONSTRAINT ck_historico_versao

        CHECK (
            versao_posterior = versao_anterior + 1
        ),

    CONSTRAINT uq_historico_livro_versao

        UNIQUE (
            livro_id,
            versao_posterior
        )
);


CREATE INDEX idx_historico_edicoes_livro

ON public.historico_edicoes_livros (
    livro_id,
    id DESC
);


ALTER TABLE public.historico_edicoes_livros
ENABLE ROW LEVEL SECURITY;


REVOKE ALL ON TABLE
public.historico_edicoes_livros

FROM PUBLIC, anon, authenticated;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION
public.consultar_livro_edicao_versionada(
    p_livro_id BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    dados JSONB;
    versao BIGINT;

BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION
            'Acesso não autorizado';

    END IF;


    dados := public.consultar_livro_edicao(
        p_livro_id
    );


    SELECT versao_bibliografica

    INTO versao

    FROM public.livros

    WHERE id = p_livro_id;


    RETURN dados || JSONB_BUILD_OBJECT(
        'versao_bibliografica',
        versao::TEXT
    );

END;
$$;


REVOKE ALL ON FUNCTION
public.consultar_livro_edicao_versionada(BIGINT)

FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.consultar_livro_edicao_versionada(BIGINT)

TO authenticated;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION
public.editar_livro_versionado(

    p_livro_id BIGINT,

    p_versao BIGINT,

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
    versao_atual BIGINT;

    dados_anteriores JSONB;

    dados_posteriores JSONB;

    resultado BIGINT;

BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION
            'Acesso não autorizado';

    END IF;

    SELECT versao_bibliografica

    INTO versao_atual

    FROM public.livros

    WHERE id = p_livro_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Livro não encontrado';

    END IF;

    IF p_versao IS DISTINCT FROM versao_atual THEN

        RAISE EXCEPTION USING

            ERRCODE = 'P0001',

            MESSAGE = 'CONFLITO_EDICAO',

            DETAIL =
                'O livro foi alterado por outro funcionário.';

    END IF;

    dados_anteriores :=
        public.consultar_livro_edicao(p_livro_id)

        - 'quantidade_exemplares';

    resultado := public.editar_livro(

        p_livro_id,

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

    dados_posteriores :=
        public.consultar_livro_edicao(p_livro_id)

        - 'quantidade_exemplares';

    IF dados_anteriores = dados_posteriores THEN

        RETURN resultado;

    END IF;

    UPDATE public.livros

    SET versao_bibliografica =
        versao_atual + 1

    WHERE id = p_livro_id;

    INSERT INTO public.historico_edicoes_livros (

        livro_id,

        versao_anterior,

        versao_posterior,

        dados_anteriores,

        dados_posteriores,

        editado_por

    )

    VALUES (

        p_livro_id,

        versao_atual,

        versao_atual + 1,

        dados_anteriores,

        dados_posteriores,

        auth.uid()

    );


    RETURN resultado;

END;
$$;


REVOKE ALL ON FUNCTION
public.editar_livro_versionado(
    BIGINT,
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


GRANT EXECUTE ON FUNCTION
public.editar_livro_versionado(
    BIGINT,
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