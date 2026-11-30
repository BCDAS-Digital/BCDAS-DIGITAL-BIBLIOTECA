BEGIN;

DROP POLICY IF EXISTS cadastrar_capas
ON storage.objects;

DROP POLICY IF EXISTS consultar_proprias_capas
ON storage.objects;

DROP POLICY IF EXISTS remover_capas_nao_utilizadas
ON storage.objects;

CREATE POLICY cadastrar_capas
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'capas-livros'
    AND (SELECT public.eh_administrador())
);

CREATE POLICY consultar_proprias_capas
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'capas-livros'
    AND (SELECT public.eh_administrador())
);

CREATE POLICY remover_capas_nao_utilizadas
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'capas-livros'
    AND (SELECT public.eh_administrador())
    AND owner_id = (SELECT auth.uid())::TEXT
    AND NOT EXISTS (
        SELECT 1
        FROM public.livros
        WHERE capa = storage.objects.name
    )
);

COMMIT;