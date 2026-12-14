-- Para bancos JÁ criados com a versão antiga do schema.sql (sem a coluna preco_variavel).
-- Sem essa coluna, GET /api/produtos retorna erro 500 e o cardápio não carrega.
-- Seguro rodar mais de uma vez:
--   psql "$DATABASE_URL" -f db/migracao_preco_variavel.sql
ALTER TABLE produtos
    ADD COLUMN IF NOT EXISTS preco_variavel BOOLEAN NOT NULL DEFAULT FALSE;
