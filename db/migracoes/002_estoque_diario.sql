ALTER TABLE produtos ADD COLUMN IF NOT EXISTS producao_diaria INTEGER NOT NULL DEFAULT 0 CHECK (producao_diaria >= 0);
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS estoque_data DATE NOT NULL
    DEFAULT ((NOW() AT TIME ZONE 'America/Sao_Paulo')::date);
