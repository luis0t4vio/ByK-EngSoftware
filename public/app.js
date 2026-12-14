const WHATS = '553332777070'; //numero oficial

function formatarTelefone(d) {
  const n = d.replace(/^55/, '');
  const ddd = n.slice(0, 2), resto = n.slice(2);
  const corte = resto.length - 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

document.querySelectorAll('[data-whats]').forEach((a) => { a.href = `https://wa.me/${WHATS}`; });
document.querySelectorAll('[data-whats-texto]').forEach((e) => {
  e.textContent = `WhatsApp ${formatarTelefone(WHATS)}`;
});

const elProdutos = document.getElementById('produtos');
const elStatus = document.getElementById('status');
const barra = document.getElementById('barra');
const dialogo = document.getElementById('pedido');
const elItens = document.getElementById('itens');
const elTotal = document.getElementById('total');
const elLocal = document.getElementById('local');
const elNome = document.getElementById('nome');
const elObs = document.getElementById('obs');
const elPagamento = document.getElementById('pagamento');
const elErro = document.getElementById('erro');
const elFinalizar = document.getElementById('finalizar');
const confirmacao = document.getElementById('confirmacao');

const produtos = new Map();
let carrinho = {};
try {
  const salvo = JSON.parse(localStorage.getItem('carrinho') || '{}');
  for (const [id, q] of Object.entries(salvo && typeof salvo === 'object' ? salvo : {})) {
    if (Number.isInteger(q) && q > 0) carrinho[id] = q;
  }
} catch { carrinho = {}; }

const moeda = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function salvar() {
  try { localStorage.setItem('carrinho', JSON.stringify(carrinho)); } catch { /* sem storage, segue */ }
}

const limite = (p) => (p.sob_encomenda ? 500 : p.estoque);

function alterar(id, delta) {
  const n = Math.min(limite(produtos.get(id)), Math.max(0, (carrinho[id] || 0) + delta));
  if (n) carrinho[id] = n; else delete carrinho[id];
  salvar();
  atualizar();
}

function resumo() {
  let n = 0, total = 0, variavel = false;
  for (const [id, q] of Object.entries(carrinho)) {
    const p = produtos.get(Number(id));
    if (!p) continue;
    n += q;
    if (p.preco_variavel) variavel = true; else total += q * Number(p.preco_final);
  }
  return { n, total, variavel };
}

function mensagem(numero) {
  const linhas = [];
  for (const [id, q] of Object.entries(carrinho)) {
    const p = produtos.get(Number(id));
    if (!p) continue;
    linhas.push(`${q}x ${p.nome} - ${p.preco_variavel ? 'valor a confirmar' : moeda(q * Number(p.preco_final))}`);
  }
  const { total, variavel } = resumo();
  let t = `Olá! Quero fazer um pedido na By K Experience (nº ${numero}):\n\n` + linhas.join('\n') +
          '\n\nTotal: ' + moeda(total) + (variavel ? ' + itens com valor a confirmar' : '') +
          '\nLocal de entrega: ' + elLocal.value.trim();
  const nome = elNome.value.trim(), obs = elObs.value.trim();
  if (nome) t += '\nNome: ' + nome;
  if (obs) t += '\nObservações: ' + obs;
  t += '\n\nForma de pagamento: ' + elPagamento.value;
  return t;
}

function stepper(p) {
  const q = carrinho[p.id] || 0;
  const box = el('div', 'qtd');
  const mais = el('button', '', '+');
  mais.type = 'button';
  mais.setAttribute('aria-label', 'Adicionar ' + p.nome);
  mais.onclick = () => alterar(p.id, 1);
  mais.disabled = q >= limite(p);
  if (q > 0) {
    const menos = el('button', '', '−');
    menos.type = 'button';
    menos.setAttribute('aria-label', 'Remover ' + p.nome);
    menos.onclick = () => alterar(p.id, -1);
    box.append(menos, el('span', '', String(q)), mais);
  } else if (limite(p) === 0) {
    box.append(el('span', 'esgotado', 'Esgotado'));
  } else {
    box.append(mais);
  }
  return box;
}

function atualizar() {
  document.querySelectorAll('[data-id]').forEach((cel) => {
    cel.replaceChildren(stepper(produtos.get(Number(cel.dataset.id))));
  });

  const { n, total, variavel } = resumo();
  barra.hidden = n === 0;
  barra.textContent = `Ver pedido · ${n} ${n === 1 ? 'item' : 'itens'} · ${moeda(total)}${variavel ? ' + a confirmar' : ''}`;

  if (dialogo.open) {
    if (n === 0) { dialogo.close(); return; }
    elItens.replaceChildren(
      ...Object.entries(carrinho).filter(([id]) => produtos.has(Number(id))).map(([id, q]) => {
        const p = produtos.get(Number(id));
        const li = el('li');
        li.append(
          el('span', 'nome', p.nome),
          stepper(p),
          el('span', 'sub', p.preco_variavel ? 'a confirmar' : moeda(q * Number(p.preco_final)))
        );
        return li;
      })
    );
    elTotal.textContent = 'Total: ' + moeda(total) + (variavel ? ' + a confirmar' : '');
  }
}

function linha(p) {
  const li = el('li', 'linha');
  const pontos = el('span', 'pontos');
  pontos.setAttribute('aria-hidden', 'true');
  const cel = el('div', 'qtd');
  cel.dataset.id = p.id;
  const nome = el('span', 'nome', p.nome);
  nome.append(el('small', 'estoque', p.sob_encomenda ? 'sob encomenda' : p.estoque ? `restam ${p.estoque}` : 'esgotado'));
  li.append(
    nome,
    pontos,
    el('span', 'valor', p.preco_variavel ? 'Variável' : moeda(p.preco_final)),
    cel
  );
  return li;
}

async function carregar() {
  try {
    const resp = await fetch('/api/produtos', { cache: 'no-store' });
    if (!resp.ok) throw new Error();
    const lista = await resp.json();

    produtos.clear();
    lista.forEach((p) => produtos.set(p.id, p));
    for (const id of Object.keys(carrinho)) {
      const p = produtos.get(Number(id));
      const q = p ? Math.min(carrinho[id], limite(p)) : 0;
      if (q > 0) carrinho[id] = q; else delete carrinho[id];
    }
    salvar();

    const grupos = new Map();
    for (const p of lista) {
      if (!grupos.has(p.categoria)) grupos.set(p.categoria, []);
      grupos.get(p.categoria).push(p);
    }
    elProdutos.replaceChildren(
      ...[...grupos].map(([categoria, itens]) => {
        const grupo = el('section', 'grupo');
        const ul = el('ul', 'lista');
        ul.append(...itens.map(linha));
        grupo.append(el('h3', '', categoria), ul);
        return grupo;
      })
    );
    elStatus.textContent = lista.length ? '' : 'Cardápio em atualização.';
    atualizar();
  } catch {
    elStatus.textContent = 'Não foi possível carregar o cardápio.';
  }
}

async function finalizar() {
  elErro.textContent = '';
  if (!elLocal.value.trim()) {
    elErro.textContent = 'Informe o local de entrega.';
    elLocal.focus();
    return;
  }
  if (!elPagamento.value) {
    elErro.textContent = 'Escolha a forma de pagamento.';
    elPagamento.focus();
    return;
  }
  elFinalizar.disabled = true;
  try {
    const resp = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itens: Object.entries(carrinho).map(([id, quantidade]) => ({ id: Number(id), quantidade })),
        local: elLocal.value,
        nome: elNome.value,
        pagamento: elPagamento.value,
        observacoes: elObs.value,
      }),
    });
    const dados = await resp.json();
    if (!resp.ok) {
      await carregar();
      elErro.textContent = dados.erro;
      return;
    }
    document.getElementById('enviar').href =
      `https://wa.me/${WHATS}?text=${encodeURIComponent(mensagem(dados.id))}`;
    document.getElementById('confirmacao-texto').textContent =
      `Pedido nº ${dados.id}. Envie a mensagem pelo WhatsApp para concluir.`;
    carrinho = {};
    elObs.value = '';
    salvar();
    dialogo.close();
    confirmacao.showModal();
    await carregar();
  } catch {
    elErro.textContent = 'Não foi possível registrar o pedido. Tente novamente.';
  } finally {
    elFinalizar.disabled = false;
  }
}

barra.onclick = () => { elErro.textContent = ''; dialogo.showModal(); atualizar(); };
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
document.getElementById('limpar').onclick = () => { carrinho = {}; salvar(); atualizar(); };
elFinalizar.onclick = finalizar;

carregar();

function ajustarMarca() {
  const hero = document.querySelector('.hero');
  const marcas = [...document.querySelectorAll('.hero-marca')];
  const marca = marcas[0];
  if (!hero || !marca) return;
  const vertical = getComputedStyle(marca).writingMode.startsWith('vertical');
  const cs = getComputedStyle(hero);
  marca.style.fontSize = '100px';
  const medida = marca.firstElementChild.getBoundingClientRect();
  const alvo = vertical
    ? marca.clientHeight
    : hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const fs = (100 * alvo) / (vertical ? medida.height : medida.width);
  marcas.forEach((m) => { m.style.fontSize = fs + 'px'; });
  document.documentElement.style.setProperty('--fs', fs + 'px');
}
document.fonts.load('800 100px Unbounded').then(ajustarMarca);
document.fonts.addEventListener('loadingdone', ajustarMarca);
document.fonts.ready.then(ajustarMarca);
window.addEventListener('load', ajustarMarca);
window.addEventListener('resize', ajustarMarca);

const rodape = document.querySelector('.rodape');
let aguardando = false;
function posicionarMarca() {
  if (!rodape) return;
  const sobe = Math.max(0, window.innerHeight - rodape.getBoundingClientRect().top);
  document.documentElement.style.setProperty('--sobe', sobe + 'px');
}
window.addEventListener('scroll', () => {
  if (aguardando) return;
  aguardando = true;
  requestAnimationFrame(() => { aguardando = false; posicionarMarca(); });
}, { passive: true });
window.addEventListener('resize', posicionarMarca);
posicionarMarca();

const menuBtn = document.getElementById('menu-btn');
const menu = document.getElementById('menu');
const menuFundo = document.getElementById('menu-fundo');
function abrirMenu(abrir) {
  menu.classList.toggle('aberto', abrir);
  menuFundo.hidden = !abrir;
  document.body.classList.toggle('menu-aberto', abrir);
  menuBtn.setAttribute('aria-expanded', String(abrir));
  menuBtn.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
  if (abrir) menu.querySelector('a').focus(); else if (document.activeElement && menu.contains(document.activeElement)) menuBtn.focus();
}
menuBtn.addEventListener('click', () => abrirMenu(!menu.classList.contains('aberto')));
document.getElementById('menu-fechar').addEventListener('click', () => abrirMenu(false));
menuFundo.addEventListener('click', () => abrirMenu(false));
menu.querySelectorAll('a').forEach((l) => l.addEventListener('click', () => abrirMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aberto')) abrirMenu(false); });
window.matchMedia('(min-width: 801px)').addEventListener('change', (e) => { if (e.matches) abrirMenu(false); });

(function () {
  const quadro = document.querySelector('.foto');
  const cookie = document.getElementById('cookie');
  if (!quadro || !cookie) return;
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, tam = 0;
  let x = 0, y = 0, alvoX = 0, alvoY = 0, giro = 0, rodando = false;

  function medir() {
    const r = quadro.getBoundingClientRect();
    w = r.width; h = r.height; tam = cookie.offsetWidth;
    if (!rodando) { x = alvoX = w / 2; y = alvoY = h / 2; desenhar(); }
  }
  function desenhar() {
    cookie.style.transform = `translate(${x - tam / 2}px, ${y - tam / 2}px) rotate(${giro}deg)`;
  }
  function passo() {
    const dx = alvoX - x, dy = alvoY - y;
    x += dx * 0.14; y += dy * 0.14;
    giro += (Math.max(-35, Math.min(35, dx * 0.35)) - giro) * 0.12;
    desenhar();
    if (Math.abs(dx) + Math.abs(dy) > 0.3 || Math.abs(giro) > 0.3) requestAnimationFrame(passo);
    else rodando = false;
  }
  function ir(ax, ay) {
    alvoX = ax; alvoY = ay;
    if (reduzir) { x = ax; y = ay; giro = 0; desenhar(); return; }
    if (!rodando) { rodando = true; requestAnimationFrame(passo); }
  }

  quadro.addEventListener('pointermove', (e) => {
    const r = quadro.getBoundingClientRect();
    ir(e.clientX - r.left, e.clientY - r.top);
  });
  quadro.addEventListener('pointerleave', () => ir(w / 2, h / 2));

  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);
  medir();
})();
