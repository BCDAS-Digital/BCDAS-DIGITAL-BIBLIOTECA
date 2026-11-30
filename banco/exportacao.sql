BEGIN;

CREATE OR REPLACE FUNCTION public.exportar_acervo(
    p_ultimo_id BIGINT DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION 'Acesso não autorizado';

    END IF;


    RETURN (
        WITH registros AS (
            SELECT
                l.id::TEXT AS id,
                l.titulo,
                l.editora,
                l.ano_publicacao,
                l.isbn,
                l.sinopse,
                l.capa,
                l.quantidade_exemplares,
                l.data_cadastro,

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

            WHERE l.id > COALESCE(p_ultimo_id, 0)

            ORDER BY l.id

            LIMIT 500
        )

        SELECT COALESCE(
            JSONB_AGG(
                TO_JSONB(registros)
                ORDER BY registros.id::BIGINT
            ),
            '[]'::JSONB
        )

        FROM registros
    );

END;
$$;


REVOKE ALL ON FUNCTION
public.exportar_acervo(BIGINT)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.exportar_acervo(BIGINT)
TO authenticated;

COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION public.exportar_movimentacoes_acervo(
    p_ultimo_id BIGINT DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN

    IF public.eh_administrador() IS NOT TRUE THEN

        RAISE EXCEPTION 'Acesso não autorizado';

    END IF;


    RETURN (
        WITH registros AS (
            SELECT
                m.id::TEXT AS id,
                l.id::TEXT AS livro_id,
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

            WHERE m.id > COALESCE(p_ultimo_id, 0)

            ORDER BY m.id

            LIMIT 500
        )

        SELECT COALESCE(
            JSONB_AGG(
                TO_JSONB(registros)
                ORDER BY registros.id::BIGINT
            ),
            '[]'::JSONB
        )

        FROM registros
    );

END;
$$;


REVOKE ALL ON FUNCTION
public.exportar_movimentacoes_acervo(BIGINT)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION
public.exportar_movimentacoes_acervo(BIGINT)
TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';