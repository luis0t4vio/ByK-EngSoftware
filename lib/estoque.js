const pool = require('./db');

async function renovarEstoque() {
  await pool.query(`
    UPDATE produtos
       SET estoque = estoque + producao_diaria * (hoje.d - estoque_data),
           estoque_data = hoje.d
      FROM (SELECT (NOW() AT TIME ZONE 'America/Sao_Paulo')::date AS d) AS hoje
     WHERE estoque_data < hoje.d`);
}

module.exports = { renovarEstoque };
