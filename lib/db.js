const { Pool } = require('pg');

// Em desenvolvimento local o `vercel dev` às vezes não repassa o .env.local para a função.
// Se a variável não veio, lê o arquivo diretamente (na Vercel as variáveis já vêm prontas e isto não roda).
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
  } catch { /* sem arquivo, segue */ }
}
if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) lerEnvLocal();

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const local = /localhost|127\.0\.0\.1/.test(url);

if (!url) {
  console.error('DATABASE_URL não definida: copie .env.example para .env.local e preencha.');
}

// Em ambiente serverless (Vercel) mantemos o pool pequeno:
// cada função pode abrir sua própria conexão.
const pool = new Pool({
  connectionString: url,
  ssl: local ? false : { rejectUnauthorized: false },
  max: 1,
});

// erro em conexão ociosa do pool não pode derrubar a função
pool.on('error', (err) => console.error('Erro no pool do PostgreSQL:', err.message));

module.exports = pool;
