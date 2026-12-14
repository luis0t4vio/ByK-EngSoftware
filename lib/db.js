const { Pool } = require('pg');

// O vercel dev nem sempre repassa o .env.local; na Vercel as variáveis já existem
function lerEnvLocal() {
  try {
    const fs = require('fs');
    const path = require('path');
    for (const nome of ['.env.local', '.env']) {
      const arq = path.join(__dirname, '..', nome);
      if (!fs.existsSync(arq)) continue;
      for (const linha of fs.readFileSync(arq, 'utf8').split(/\r?\n/)) {
        const m = linha.match(/^\s*(?:export\s+)?(DATABASE_URL|POSTGRES_URL)\s*=\s*(.*?)\s*$/);
        if (m && m[2] && !process.env[m[1]]) {
          process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
        }
      }
    }
  } catch { /* arquivo ausente ou ilegível */ }
}
if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) lerEnvLocal();

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const local = /localhost|127\.0\.0\.1/.test(url);

if (!url) {
  console.error('DATABASE_URL não definida: copie .env.example para .env.local e preencha.');
}

// pool mínimo: cada função serverless abre a própria conexão
const pool = new Pool({
  connectionString: url,
  ssl: local ? false : { rejectUnauthorized: false },
  max: 1,
});

// erro em conexão ociosa do pool não pode derrubar a função
pool.on('error', (err) => console.error('Erro no pool do PostgreSQL:', err.message));

module.exports = pool;
