const $ = (id) => document.getElementById(id);
let senha = '';

function el(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto !== undefined) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}

async function chamar(corpo) {
  const resp = await fetch('/api/dono', {
    method: corpo ? 'POST' : 'GET',
    headers: { 'x-senha': senha, 'Content-Type': 'application/json' },
    body: corpo && JSON.stringify(corpo),
  });
  const dados = await resp.json();
  if (!resp.ok) throw new Error(dados.erro);
  return dados;
}

function botao(texto, acao) {
  const b = el('button', texto, 'pilula');
  b.type = 'button';
  b.onclick = acao;
  return b;
}

async function enviar(corpo) {
  try {
    await chamar(corpo);
    await carregar();
    if (corpo.acao === 'estoque') $('aviso').textContent = 'Estoque salvo.';
  } catch (e) {
    $('aviso').textContent = e.message;
  }
}

function pedido(p) {
  const li = el('li', undefined, p.status === 'cancelado' ? 'cancelado' : '');
  li.append(
    el('strong', `Pedido nº ${p.id} · ${new Date(p.criado_em).toLocaleString('pt-BR')}`),
    el('p', p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(', ')),
    el('p', `Entrega: ${p.local_entrega}`)
  );
  if (p.nome_cliente) li.append(el('p', `Cliente: ${p.nome_cliente}`));
  if (p.forma_pagamento) li.append(el('p', `Pagamento: ${p.forma_pagamento}`));
  if (p.observacoes) li.append(el('p', `Obs.: ${p.observacoes}`));
  li.append(p.status === 'cancelado'
    ? el('em', 'Cancelado')
    : botao('Cancelar pedido', () => {
      if (confirm(`Cancelar o pedido nº ${p.id} e devolver ao estoque?`)) enviar({ acao: 'cancelar', id: p.id });
    }));
  return li;
}

function produto(p) {
  const li = el('li');
  const campo = (rotulo, valor) => {
    const label = el('label', rotulo);
    const input = el('input');
    input.type = 'number';
    input.min = 0;
    input.value = valor;
    label.append(input);
    return [label, input];
  };
  const [l1, estoque] = campo('Em estoque', p.estoque);
  const [l2, producao] = campo('Produção por dia', p.producao_diaria);
  li.append(el('strong', p.nome), l1, l2, botao('Salvar', () => {
    if (estoque.value === '' || producao.value === '') return;
    enviar({ acao: 'estoque', id: p.id, estoque: Number(estoque.value), producao_diaria: Number(producao.value) });
  }));
  return li;
}

async function carregar() {
  const dados = await chamar();
  $('aviso').textContent = '';
  $('pedidos').replaceChildren(...(dados.pedidos.length ? dados.pedidos.map(pedido) : [el('li', 'Nenhum pedido ainda.')]));
  $('estoque').replaceChildren(...dados.produtos.map(produto));
  $('conteudo').hidden = false;
  $('entrar').hidden = true;
}

const tentar = () => carregar().catch((e) => { $('aviso').textContent = e.message; });
$('entrar').onsubmit = (e) => { e.preventDefault(); senha = $('senha').value; tentar(); };
$('atualizar').onclick = tentar;
