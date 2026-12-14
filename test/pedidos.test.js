require('../scripts/env');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const url = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname), 'Os testes só rodam com banco local');
url.pathname += '_teste';
process.env.DATABASE_URL = url.href;
process.env.DONO_SENHA = 'senha-de-teste';

const pool = require('../lib/db');
const { registrarPedido, cancelarPedido } = require('../lib/pedidos');
const { renovarEstoque } = require('../lib/estoque');
const dono = require('../api/dono');

const TORTA = 5;
const SOB_ENCOMENDA = 2;
const estoque = async (id) => (await pool.query('SELECT estoque FROM produtos WHERE id = $1', [id])).rows[0].estoque;
const repor = (n) => pool.query('UPDATE produtos SET estoque = $1 WHERE id = $2', [n, TORTA]);
const pedir = (quantidade, id = TORTA, local = 'Rua Fictícia, 1') =>
  registrarPedido({ itens: [{ id, quantidade }], local, pagamento: 'Pix' });

before(() => execFileSync('node', [path.join(__dirname, '..', 'scripts', 'criar-banco.js')], { env: process.env }));
after(() => pool.end());

test('UC01: pedido baixa o estoque', async () => {
  await repor(5);
  assert.ok((await pedir(2)).id);
  assert.equal(await estoque(TORTA), 3);
});

test('UC01: recusa sem local de entrega e sem itens', async () => {
  await assert.rejects(pedir(1, TORTA, '   '), /local de entrega/);
  await assert.rejects(registrarPedido({ itens: [], local: 'x', pagamento: 'Pix' }), /ao menos um item/);
});

test('UC01: recusa sem forma de pagamento', async () => {
  await assert.rejects(registrarPedido({ itens: [{ id: TORTA, quantidade: 1 }], local: 'x' }), /forma de pagamento/);
});

test('UC01: estoque insuficiente não grava nada', async () => {
  await repor(5);
  const antes = (await pool.query('SELECT count(*) FROM pedidos')).rows[0].count;
  await assert.rejects(
    registrarPedido({ itens: [{ id: 3, quantidade: 1 }, { id: TORTA, quantidade: 6 }], local: 'x', pagamento: 'Pix' }),
    /Estoque insuficiente/
  );
  assert.equal(await estoque(TORTA), 5);
  assert.equal((await pool.query('SELECT count(*) FROM pedidos')).rows[0].count, antes);
});

test('UC01: dois pedidos ao mesmo tempo não vendem além do estoque', async () => {
  await repor(5);
  const r = await Promise.allSettled([pedir(3), pedir(3)]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  assert.equal(await estoque(TORTA), 2);
});

test('UC01: item sob encomenda não depende de estoque', async () => {
  await pedir(1, SOB_ENCOMENDA);
  assert.equal(await estoque(SOB_ENCOMENDA), 0);
});

test('UC02: cancelar devolve o estoque uma única vez', async () => {
  await repor(5);
  const { id } = await pedir(2);
  await cancelarPedido(id);
  assert.equal(await estoque(TORTA), 5);
  await assert.rejects(cancelarPedido(id), /já cancelado/);
  assert.equal(await estoque(TORTA), 5);
});

test('UC02: renovação soma a produção uma vez por dia', async () => {
  await repor(3);
  await pool.query('UPDATE produtos SET estoque_data = estoque_data - 2 WHERE id = $1', [TORTA]);
  await Promise.all([renovarEstoque(), renovarEstoque()]);
  await renovarEstoque();
  assert.equal(await estoque(TORTA), 5);
});

test('UC02: painel exige a senha', async () => {
  const chamar = async (senha) => {
    const res = { setHeader() {}, status(c) { this.codigo = c; return this; }, json(d) { this.dados = d; } };
    await dono({ method: 'GET', headers: { 'x-senha': senha } }, res);
    return res;
  };
  assert.equal((await chamar('errada')).codigo, 401);
  const ok = await chamar('senha-de-teste');
  assert.equal(ok.codigo, 200);
  assert.ok(ok.dados.pedidos.length > 0);
});
