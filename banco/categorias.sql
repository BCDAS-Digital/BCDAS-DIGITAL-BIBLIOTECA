BEGIN;

CREATE TABLE IF NOT EXISTS
public.livros_categorias (

    livro_id BIGINT NOT NULL,

    categoria_id BIGINT NOT NULL,

    CONSTRAINT pk_livros_categorias

        PRIMARY KEY (
            livro_id,
            categoria_id
        ),

    CONSTRAINT fk_livros_categorias_livro

        FOREIGN KEY (livro_id)

        REFERENCES public.livros(id)

        ON DELETE CASCADE,

    CONSTRAINT fk_livros_categorias_categoria

        FOREIGN KEY (categoria_id)

        REFERENCES public.categorias(id)

        ON DELETE RESTRICT

);


CREATE INDEX IF NOT EXISTS
idx_livros_categorias_categoria

ON public.livros_categorias (
    categoria_id,
    livro_id
);


ALTER TABLE public.livros_categorias

ENABLE ROW LEVEL SECURITY;


REVOKE ALL PRIVILEGES

ON TABLE public.livros_categorias

FROM PUBLIC, anon, authenticated;


COMMIT;