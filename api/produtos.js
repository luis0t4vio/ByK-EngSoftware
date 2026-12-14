const pool = require('../lib/db');

// GET /api/produtos
// Filtros opcionais: ?categoria=bolos  ?destaque=true  ?busca=chocolate
module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ erro: 'Método não permitido' });
  }

  // ?categoria=a&categoria=b chega como array; usamos só o primeiro valor
  const um = (v) => (Array.isArray(v) ? v[0] : v);
  const categoria = um(req.query.categoria);
  const destaque = um(req.query.destaque);
  const busca = um(req.query.busca);
  const where = ['p.ativo = TRUE', 'c.ativa = TRUE'];
  const params = [];

  if (categoria) {
    params.push(categoria);
    where.push(`c.slug = $${params.length}`);
  }
  if (destaque === 'true') {
    where.push('p.destaque = TRUE');
  }
  if (busca) {
    // escapa % _ \\ para que sejam buscados como texto comum, e limita o tamanho
    const termo = String(busca).slice(0, 80).replace(/[\\%_]/g, '\\$&');
    params.push(`%${termo}%`);
    where.push(`p.nome ILIKE $${params.length}`);
  }

  const sql = `
    SELECT p.id, p.nome, p.slug, p.descricao,
           p.preco, p.preco_promocional,
           COALESCE(p.preco_promocional, p.preco) AS preco_final,
           p.preco_variavel, p.unidade_venda, p.estoque, p.sob_encomenda, p.vegano, p.destaque,
           c.nome AS categoria, c.slug AS categoria_slug,
           i.url AS imagem
    FROM produtos p
    JOIN categorias c ON c.id = p.categoria_id
    LEFT JOIN produto_imagens i ON i.produto_id = p.id AND i.principal
    WHERE ${where.join(' AND ')}
    ORDER BY c.id, p.id`;

  try {
    const { rows } = await pool.query(sql, params);
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
    res.status(200).json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar produtos' });
  }
};
