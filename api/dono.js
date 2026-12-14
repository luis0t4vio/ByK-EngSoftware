const crypto = require('crypto');
const pool = require('../lib/db');
const { renovarEstoque } = require('../lib/estoque');
const { cancelarPedido, ErroPedido } = require('../lib/pedidos');

const hash = (t) => crypto.createHash('sha256').update(String(t)).digest();
const inteiro = (n) => Number.isInteger(n) && n >= 0 && n <= 100000;

module.exports = async (req, res) => {
  const senha = process.env.DONO_SENHA;
  res.setHeader('Cache-Control', 'no-store');
  if (!senha || !crypto.timingSafeEqual(hash(req.headers['x-senha'] || ''), hash(senha))) {
    return res.status(401).json({ erro: 'Senha incorreta' });
  }
  try {
    await renovarEstoque();
    if (req.method === 'GET') {
      const pedidos = await pool.query(`
        SELECT p.id, p.local_entrega, p.observacoes, p.nome_cliente, p.forma_pagamento, p.status, p.criado_em,
               json_agg(json_build_object('nome', pr.nome, 'quantidade', i.quantidade) ORDER BY pr.nome) AS itens
          FROM pedidos p
          JOIN pedido_itens i ON i.pedido_id = p.id
          JOIN produtos pr ON pr.id = i.produto_id
         GROUP BY p.id
         ORDER BY p.id DESC
         LIMIT 50`);
      const produtos = await pool.query(
        'SELECT id, nome, estoque, producao_diaria FROM produtos WHERE ativo AND NOT sob_encomenda ORDER BY nome'
      );
      return res.status(200).json({ pedidos: pedidos.rows, produtos: produtos.rows });
    }
    if (req.method === 'POST') {
      const { acao, id, estoque, producao_diaria } = req.body || {};
      if (acao === 'cancelar') {
        await cancelarPedido(id);
      } else if (acao === 'estoque' && inteiro(id) && inteiro(estoque) && inteiro(producao_diaria)) {
        await pool.query('UPDATE produtos SET estoque = $2, producao_diaria = $3 WHERE id = $1',
          [id, estoque, producao_diaria]);
      } else {
        return res.status(400).json({ erro: 'Dados inválidos' });
      }
      return res.status(200).json({ ok: true });
    }
    res.status(405).json({ erro: 'Método não permitido' });
  } catch (err) {
    if (err instanceof ErroPedido) return res.status(err.status).json({ erro: err.message });
    console.error(err);
    res.status(500).json({ erro: 'Erro no painel' });
  }
};
