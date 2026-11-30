BEGIN;

CREATE OR REPLACE FUNCTION
public.capa_possui_referencia(
    p_capa TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION
            'Acesso não autorizado';

    END IF;

    RETURN (

        EXISTS (

            SELECT 1
            FROM public.livros
            WHERE capa = p_capa

        )

        OR EXISTS (

            SELECT 1
            FROM public.historico_edicoes_livros
            WHERE dados_anteriores ->> 'capa' = p_capa
            OR dados_posteriores ->> 'capa' = p_capa

        )

    );

END;
$$;


REVOKE ALL ON FUNCTION
public.capa_possui_referencia(TEXT)

FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.capa_possui_referencia(TEXT)

TO authenticated;

COMMIT;

BEGIN;

DROP POLICY IF EXISTS
remover_capas_nao_utilizadas
ON storage.objects;


CREATE POLICY remover_capas_nao_utilizadas

ON storage.objects

FOR DELETE

TO authenticated

USING (

    bucket_id = 'capas-livros'

    AND (
        SELECT public.eh_administrador()
    ) IS TRUE

    AND owner_id = (
        SELECT auth.uid()::TEXT
    )

    AND CASE

        WHEN (
            SELECT public.eh_administrador()
        ) IS TRUE

        THEN public.capa_possui_referencia(name)
            IS FALSE

        ELSE FALSE

    END

);

COMMIT;

BEGIN;

DROP POLICY IF EXISTS
proteger_exclusao_capas
ON storage.objects;


CREATE POLICY proteger_exclusao_capas

ON storage.objects

AS RESTRICTIVE

FOR DELETE

TO PUBLIC

USING (

    CASE

        WHEN bucket_id <> 'capas-livros' THEN

            TRUE

        WHEN (
            SELECT public.eh_administrador()
        ) IS TRUE THEN

            owner_id = (
                SELECT auth.uid()::TEXT
            )

            AND public.capa_possui_referencia(name)
                IS FALSE

        ELSE

            FALSE

    END

);

COMMIT;

BEGIN;

DROP POLICY IF EXISTS
proteger_atualizacao_capas
ON storage.objects;


CREATE POLICY proteger_atualizacao_capas

ON storage.objects

AS RESTRICTIVE

FOR UPDATE

TO PUBLIC

USING (

    bucket_id <> 'capas-livros'

)

WITH CHECK (

    bucket_id <> 'capas-livros'

);

COMMIT;

BEGIN;

CREATE OR REPLACE VIEW
public.vw_situacao_capas

WITH (security_invoker = true)

AS

SELECT

    o.id,

    o.name AS arquivo,

    o.owner_id AS proprietario,

    o.created_at AS data_envio,

    o.metadata ->> 'size'
        AS tamanho_bytes,

    o.metadata ->> 'mimetype'
        AS formato,

    CASE

        WHEN EXISTS (

            SELECT 1

            FROM public.livros l

            WHERE l.capa = o.name

        ) THEN

            'EM_UTILIZACAO'


        WHEN EXISTS (

            SELECT 1

            FROM public.historico_edicoes_livros h

            WHERE h.dados_anteriores ->> 'capa' = o.name

            OR h.dados_posteriores ->> 'capa' = o.name

        ) THEN

            'HISTORICA'


        WHEN o.created_at IS NULL

        OR o.created_at >= NOW() - INTERVAL '7 days'

        THEN

            'RECENTE'


        ELSE

            'ORFA'

    END AS situacao

FROM storage.objects o

WHERE o.bucket_id = 'capas-livros';


REVOKE ALL ON TABLE
public.vw_situacao_capas

FROM PUBLIC, anon, authenticated;

COMMIT;