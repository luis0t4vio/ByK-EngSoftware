ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS nome_cliente VARCHAR(100);
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS forma_pagamento VARCHAR(10) CHECK (forma_pagamento IN ('Pix', 'Cartão'));
