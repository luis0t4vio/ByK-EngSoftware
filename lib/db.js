const { Pool } = require('pg');

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const local = /localhost|127\.0\.0\.1/.test(url);

// Em ambiente serverless (Vercel) mantemos o pool pequeno:
// cada função pode abrir sua própria conexão.
const pool = new Pool({
  connectionString: url,
  ssl: local ? false : { rejectUnauthorized: false },
  max: 1,
});

module.exports = pool;
