require('./env');
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Defina DATABASE_URL no arquivo .env.local');
  const alvo = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(alvo.hostname) && !process.argv.includes('--apagar-remoto')) {
    throw new Error('O banco não é local. Este script apaga os dados; use --apagar-remoto se for isso mesmo.');
  }

  const nome = decodeURIComponent(alvo.pathname.slice(1));
  if (['localhost', '127.0.0.1'].includes(alvo.hostname)) {
    const adm = new URL(url);
    adm.pathname = '/postgres';
    const c = new Client({ connectionString: adm.href });
    await c.connect();
    const { rowCount } = await c.query('SELECT 1 FROM pg_database WHERE datname = $1', [nome]);
    if (!rowCount) await c.query(`CREATE DATABASE "${nome.replace(/"/g, '""')}" ENCODING 'UTF8' TEMPLATE template0`);
    await c.end();
  }

  const db = path.join(__dirname, '..', 'db');
  const migracoes = fs.readdirSync(path.join(db, 'migracoes')).sort().map((f) => path.join('migracoes', f));
  const extras = ['producao_exemplo.sql'].filter((f) => fs.existsSync(path.join(db, f)));

  const cliente = new Client({ connectionString: url, ssl: ['localhost', '127.0.0.1'].includes(alvo.hostname) ? false : { rejectUnauthorized: false } });
  await cliente.connect();
  for (const arquivo of ['schema.sql', ...migracoes, ...extras]) {
    await cliente.query(fs.readFileSync(path.join(db, arquivo), 'utf8'));
    console.log('ok', arquivo);
  }
  await cliente.end();
}

main().catch((err) => { console.error(err.message); process.exit(1); });
