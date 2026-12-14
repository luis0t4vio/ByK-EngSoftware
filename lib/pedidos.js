const pool = require('./db');
const { renovarEstoque } = require('./estoque');

class ErroPedido extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

function validar({ itens, local, observacoes, nome, pagamento } = {}) {
  if (!Array.isArray(itens) || itens.length === 0 || itens.length > 50) {
    throw new ErroPedido('Escolha ao menos um item.');
  }
  const quantidades = new Map();
  for (const item of itens) {
    const { id, quantidade } = item || {};
    if (!Number.isInteger(id) || id < 1 || id > 2147483647 ||
        !Number.isInteger(quantidade) || quantidade < 1 || quantidade > 500) {
      throw new ErroPedido('Item inválido no pedido.');
    }
    quantidades.set(id, (quantidades.get(id) || 0) + quantidade);
  }
  const destino = typeof local === 'string' ? local.trim() : '';
  if (!destino) throw new ErroPedido('Informe o local de entrega.');
  if (destino.length > 200) throw new ErroPedido('Local de entrega muito longo.');
  const obs = typeof observacoes === 'string' ? observacoes.trim().slice(0, 500) : '';
  if (!['Pix', 'Cartão'].includes(pagamento)) throw new ErroPedido('Escolha a forma de pagamento.');
  const cliente = typeof nome === 'string' ? nome.trim().slice(0, 100) : '';
  return { quantidades, destino, obs, nome: cliente, pagamento };
}

async function registrarPedido(dados) {
  const { quantidades, destino, obs, nome, pagamento } = validar(dados);
  await renovarEstoque();
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const { rows: [pedido] } = await cliente.query(
      'INSERT INTO pedidos (local_entrega, observacoes, nome_cliente, forma_pagamento) VALUES ($1, $2, $3, $4) RETURNING id',
      [destino, obs || null, nome || null, pagamento]
    );
    for (const [id, quantidade] of [...quantidades].sort((a, b) => a[0] - b[0])) {
      const { rows: [p] } = await cliente.query(
        `SELECT nome, estoque, sob_encomenda, preco_variavel,
                COALESCE(preco_promocional, preco) AS preco
           FROM produtos WHERE id = $1 AND ativo FOR UPDATE`,
        [id]
      );
      if (!p) throw new ErroPedido('Um item saiu do cardápio.', 409);
      if (!p.sob_encomenda) {
        if (quantidade > p.estoque) {
          throw new ErroPedido(`Estoque insuficiente de ${p.nome}: restam ${p.estoque}.`, 409);
        }
        await cliente.query('UPDATE produtos SET estoque = estoque - $2 WHERE id = $1', [id, quantidade]);
      }
      await cliente.query(
        `INSERT INTO pedido_itens (pedido_id, produto_id, quantidade, preco_unitario, baixou_estoque)
         VALUES ($1, $2, $3, $4, $5)`,
        [pedido.id, id, quantidade, p.preco_variavel ? null : p.preco, !p.sob_encomenda]
      );
    }
    await cliente.query('COMMIT');
    return pedido;
  } catch (err) {
    await cliente.query('ROLLBACK');
    throw err;
  } finally {
    cliente.release();
  }
}

async function cancelarPedido(id) {
  if (!Number.isInteger(id)) throw new ErroPedido('Pedido inválido.');
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const { rowCount } = await cliente.query(
      "UPDATE pedidos SET status = 'cancelado' WHERE id = $1 AND status = 'registrado'", [id]
    );
    if (!rowCount) throw new ErroPedido('Pedido não encontrado ou já cancelado.', 409);
    await cliente.query(
      `UPDATE produtos p SET estoque = p.estoque + i.quantidade
         FROM pedido_itens i
        WHERE i.pedido_id = $1 AND i.produto_id = p.id AND i.baixou_estoque`, [id]
    );
    await cliente.query('COMMIT');
  } catch (err) {
    await cliente.query('ROLLBACK');
    throw err;
  } finally {
    cliente.release();
  }
}

module.exports = { registrarPedido, cancelarPedido, ErroPedido };
