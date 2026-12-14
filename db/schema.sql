-- Doceria: catálogo de produtos (PostgreSQL 12+)
-- Atenção: apaga as tabelas existentes. Para bancos já criados, use db/migracao_preco_variavel.sql

DROP TABLE IF EXISTS produto_imagens CASCADE;
DROP TABLE IF EXISTS produtos CASCADE;
DROP TABLE IF EXISTS categorias CASCADE;

-- categorias
CREATE TABLE categorias (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome        VARCHAR(80)  NOT NULL UNIQUE,
    slug        VARCHAR(100) NOT NULL UNIQUE,
    descricao   TEXT,
    ativa       BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- produtos
CREATE TABLE produtos (
    id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    categoria_id      INTEGER       NOT NULL REFERENCES categorias(id),
    nome              VARCHAR(120)  NOT NULL,
    slug              VARCHAR(140)  NOT NULL UNIQUE,
    descricao         TEXT,
    ingredientes      TEXT,
    preco             NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
    preco_promocional NUMERIC(10,2) CHECK (preco_promocional >= 0),
    preco_variavel    BOOLEAN       NOT NULL DEFAULT FALSE,    -- valor a confirmar com a loja (ex.: encomendas)
    unidade_venda     VARCHAR(20)   NOT NULL DEFAULT 'unidade',  -- unidade, kg, caixa, fatia
    peso_gramas       INTEGER CHECK (peso_gramas > 0),
    estoque           INTEGER       NOT NULL DEFAULT 0 CHECK (estoque >= 0),
    sob_encomenda     BOOLEAN       NOT NULL DEFAULT FALSE,    -- bolos personalizados, por exemplo
    contem_gluten     BOOLEAN       NOT NULL DEFAULT TRUE,
    contem_lactose    BOOLEAN       NOT NULL DEFAULT TRUE,
    vegano            BOOLEAN       NOT NULL DEFAULT FALSE,
    destaque          BOOLEAN       NOT NULL DEFAULT FALSE,    -- aparece na home
    ativo             BOOLEAN       NOT NULL DEFAULT TRUE,
    criado_em         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    atualizado_em     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT ck_promocao CHECK (
        preco_promocional IS NULL OR preco_promocional < preco
    )
);

-- imagens dos produtos
CREATE TABLE produto_imagens (
    id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    produto_id  INTEGER      NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    texto_alt   VARCHAR(200),
    principal   BOOLEAN      NOT NULL DEFAULT FALSE,
    ordem       SMALLINT     NOT NULL DEFAULT 0
);

-- no máximo uma imagem principal por produto
CREATE UNIQUE INDEX uq_imagem_principal
    ON produto_imagens (produto_id) WHERE principal;

-- índices
CREATE INDEX idx_produtos_categoria ON produtos (categoria_id);
CREATE INDEX idx_produtos_ativo     ON produtos (ativo) WHERE ativo;
CREATE INDEX idx_produtos_destaque  ON produtos (destaque) WHERE destaque AND ativo;
CREATE INDEX idx_imagens_produto    ON produto_imagens (produto_id);

-- atualiza atualizado_em a cada UPDATE
CREATE OR REPLACE FUNCTION fn_atualiza_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_produtos_atualizado
    BEFORE UPDATE ON produtos
    FOR EACH ROW EXECUTE FUNCTION fn_atualiza_timestamp();

-- dados de exemplo
INSERT INTO categorias (nome, slug, descricao) VALUES
    ('Bolos',           'bolos',           'Bolos caseiros e para festas'),
    ('Doces Finos',     'doces-finos',     'Brigadeiros, beijinhos e trufas'),
    ('Tortas',          'tortas',          'Tortas doces inteiras e em fatias'),
    ('Cookies e Biscoitos', 'cookies-e-biscoitos', 'Feitos na hora');

INSERT INTO produtos
    (categoria_id, nome, slug, descricao, preco, preco_promocional, unidade_venda, peso_gramas, estoque, sob_encomenda, destaque, vegano, contem_lactose)
VALUES
    (1, 'Bolo de Cenoura com Chocolate', 'bolo-de-cenoura-com-chocolate',
        'Massa fofinha de cenoura com cobertura cremosa de chocolate.', 45.00, NULL, 'unidade', 900, 8, FALSE, TRUE, FALSE, TRUE),
    (1, 'Bolo Personalizado', 'bolo-personalizado',
        'Bolo sob medida para aniversários e eventos. Consulte sabores.', 120.00, NULL, 'unidade', 1500, 0, TRUE, FALSE, FALSE, TRUE),
    (2, 'Brigadeiro Gourmet', 'brigadeiro-gourmet',
        'Brigadeiro de chocolate belga.', 3.50, 3.00, 'unidade', 25, 200, FALSE, TRUE, FALSE, TRUE),
    (2, 'Beijinho de Coco', 'beijinho-de-coco',
        'Clássico beijinho com coco ralado.', 3.00, NULL, 'unidade', 25, 150, FALSE, FALSE, FALSE, TRUE),
    (3, 'Torta de Limão', 'torta-de-limao',
        'Base crocante, recheio cremoso de limão e merengue maçaricado.', 65.00, NULL, 'unidade', 1000, 5, FALSE, TRUE, FALSE, TRUE),
    (4, 'Cookie de Chocolate', 'cookie-de-chocolate',
        'Cookie macio com gotas de chocolate.', 8.00, NULL, 'unidade', 80, 40, FALSE, FALSE, FALSE, TRUE);

INSERT INTO produto_imagens (produto_id, url, texto_alt, principal, ordem) VALUES
    (1, '/img/bolo-cenoura-1.jpg', 'Bolo de cenoura com cobertura de chocolate', TRUE, 0),
    (1, '/img/bolo-cenoura-2.jpg', 'Fatia do bolo de cenoura', FALSE, 1),
    (3, '/img/brigadeiro-1.jpg',   'Brigadeiros gourmet', TRUE, 0),
    (5, '/img/torta-limao-1.jpg',  'Torta de limão', TRUE, 0);
