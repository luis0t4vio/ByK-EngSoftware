ALTER TABLE produtos ADD COLUMN IF NOT EXISTS preco_variavel BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS pedidos (
    id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    local_entrega  VARCHAR(200) NOT NULL,
    observacoes    VARCHAR(500),
    status         VARCHAR(20)  NOT NULL DEFAULT 'registrado' CHECK (status IN ('registrado', 'cancelado')),
    criado_em      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_itens (
    pedido_id       INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    produto_id      INTEGER NOT NULL REFERENCES produtos(id),
    quantidade      INTEGER NOT NULL CHECK (quantidade > 0),
    preco_unitario  NUMERIC(10,2),
    baixou_estoque  BOOLEAN NOT NULL,
    PRIMARY KEY (pedido_id, produto_id)
);
