BEGIN;

REVOKE
    INSERT,
    UPDATE,
    DELETE,
    TRUNCATE,
    REFERENCES,
    TRIGGER

ON TABLE
    public.livros,
    public.autores,
    public.categorias,
    public.livros_autores,
    public.administradores,
    public.movimentacoes_exemplares

FROM PUBLIC, anon, authenticated;

COMMIT;