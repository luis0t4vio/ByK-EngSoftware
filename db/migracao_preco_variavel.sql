-- Para bancos criados antes da coluna preco_variavel (sem ela, GET /api/produtos retorna 500).
-- Pode ser executada mais de uma vez.
ALTER TABLE produtos
    ADD COLUMN IF NOT EXISTS preco_variavel BOOLEAN NOT NULL DEFAULT FALSE;
