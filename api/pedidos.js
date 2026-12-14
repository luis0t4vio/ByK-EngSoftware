const { registrarPedido, ErroPedido } = require('../lib/pedidos');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ erro: 'Método não permitido' });
  }
  try {
    const pedido = await registrarPedido(req.body || {});
    res.status(201).json(pedido);
  } catch (err) {
    if (err instanceof ErroPedido) return res.status(err.status).json({ erro: err.message });
    console.error(err);
    res.status(500).json({ erro: 'Erro ao registrar o pedido' });
  }
};
