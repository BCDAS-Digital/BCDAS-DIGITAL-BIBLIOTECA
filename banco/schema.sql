BEGIN;

CREATE TABLE categorias (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    CHECK (LENGTH(TRIM(nome)) > 0)
);

CREATE TABLE autores (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(200) NOT NULL,
    CHECK (LENGTH(TRIM(nome)) > 0)
);

CREATE TABLE administradores (
    usuario_id UUID PRIMARY KEY
        REFERENCES auth.users(id),
    nome VARCHAR(150) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE livros (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    editora VARCHAR(150),
    ano_publicacao INTEGER,
    isbn VARCHAR(13) UNIQUE,
    sinopse TEXT,
    capa TEXT,

    categoria_id BIGINT NOT NULL,
    cadastrado_por UUID NOT NULL DEFAULT auth.uid(),

    data_cadastro TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (categoria_id)
        REFERENCES categorias(id),

    FOREIGN KEY (cadastrado_por)
        REFERENCES administradores(usuario_id),

    CHECK (LENGTH(TRIM(titulo)) > 0),

    CHECK (
        ano_publicacao IS NULL
        OR ano_publicacao > 0
    ),

    CHECK (
        isbn IS NULL
        OR isbn ~ '^([0-9]{9}[0-9X]|[0-9]{13})$'
    ),

    CHECK (
        sinopse IS NULL
        OR LENGTH(sinopse) <= 5000
    )
);

CREATE TABLE livros_autores (
    livro_id BIGINT NOT NULL,
    autor_id BIGINT NOT NULL,

    PRIMARY KEY (livro_id, autor_id),

    FOREIGN KEY (livro_id)
        REFERENCES livros(id)
        ON DELETE CASCADE,

    FOREIGN KEY (autor_id)
        REFERENCES autores(id)
);

CREATE INDEX idx_livros_titulo
    ON livros(titulo);

CREATE INDEX idx_livros_categoria
    ON livros(categoria_id);

CREATE INDEX idx_autores_nome
    ON autores(nome);

CREATE INDEX idx_livros_autores_autor
    ON livros_autores(autor_id);

CREATE INDEX idx_livros_data
    ON livros(data_cadastro, id);

ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE autores ENABLE ROW LEVEL SECURITY;
ALTER TABLE administradores ENABLE ROW LEVEL SECURITY;
ALTER TABLE livros ENABLE ROW LEVEL SECURITY;
ALTER TABLE livros_autores ENABLE ROW LEVEL SECURITY;

COMMIT;

INSERT INTO categorias (nome)
VALUES
    ('Literatura brasileira'),
    ('Literatura estrangeira'),
    ('Literatura infantil'),
    ('Literatura juvenil'),
    ('Romance'),
    ('Fantasia'),
    ('Ficção científica'),
    ('Suspense'),
    ('Terror'),
    ('História'),
    ('Biografia'),
    ('Educação'),
    ('Filosofia'),
    ('Ciências'),
    ('Tecnologia'),
    ('Poesia'),
    ('Quadrinhos'),
    ('Outros')
ON CONFLICT (nome) DO NOTHING;