// Número que recebe os pedidos (formato internacional, só dígitos: 55 + DDD + número).
// É a ÚNICA fonte do número: os links e o texto do site são preenchidos a partir dele.
// Para voltar ao número original da loja: '553332777070'
const WHATS = '5533999410806';

// (33) 99941-0806 / (33) 3277-7070
function formatarTelefone(d) {
  const n = d.replace(/^55/, '');
  const ddd = n.slice(0, 2), resto = n.slice(2);
  const corte = resto.length - 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

// links do site que abrem o WhatsApp (data-whats) e textos que mostram o número (data-whats-texto)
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
const elNome = document.getElementById('nome');
const elObs = document.getElementById('obs');
const elEnviar = document.getElementById('enviar');
const elPagamento = document.getElementById('pagamento');
const elAviso = document.getElementById('aviso-pagamento');

const produtos = new Map(); // id -> produto
let carrinho = {};          // id -> quantidade
try {
  const salvo = JSON.parse(localStorage.getItem('carrinho') || '{}');
  // aceita só { id: quantidade inteira positiva }; qualquer outra coisa (dado antigo/corrompido) é ignorada
  for (const [id, q] of Object.entries(salvo && typeof salvo === 'object' ? salvo : {})) {
    if (Number.isInteger(q) && q > 0) carrinho[id] = q;
  }
} catch { carrinho = {}; }

const moeda = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// textContent evita injeção de HTML
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function salvar() {
  try { localStorage.setItem('carrinho', JSON.stringify(carrinho)); } catch { /* sem storage, segue */ }
}

function alterar(id, delta) {
  const n = Math.max(0, (carrinho[id] || 0) + delta);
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

function mensagem() {
  const linhas = [];
  for (const [id, q] of Object.entries(carrinho)) {
    const p = produtos.get(Number(id));
    if (!p) continue;
    linhas.push(`${q}x ${p.nome} - ${p.preco_variavel ? 'valor a confirmar' : moeda(q * Number(p.preco_final))}`);
  }
  const { total, variavel } = resumo();
  let t = 'Olá! Quero fazer um pedido na By K Experience:\n\n' + linhas.join('\n') +
          '\n\nTotal: ' + moeda(total) + (variavel ? ' + itens com valor a confirmar' : '');
  const nome = elNome.value.trim(), obs = elObs.value.trim();
  if (nome) t += '\n\nNome: ' + nome;
  if (obs) t += '\nObservações: ' + obs;
  t += '\n\nForma de pagamento: ' + elPagamento.value;
  return t;
}

// Link "Enviar pelo WhatsApp": só funciona com a forma de pagamento escolhida
function atualizarLink() {
  const ok = elPagamento.value !== '';
  elEnviar.setAttribute('aria-disabled', String(!ok));
  elEnviar.href = ok ? `https://wa.me/${WHATS}?text=${encodeURIComponent(mensagem())}` : '#';
  if (ok) elAviso.hidden = true;
}

elEnviar.addEventListener('click', (e) => {
  if (elPagamento.value === '') {
    e.preventDefault();
    elAviso.hidden = false;
    elPagamento.focus();
  }
});

function stepper(p) {
  const q = carrinho[p.id] || 0;
  const box = el('div', 'qtd');
  const mais = el('button', '', '+');
  mais.type = 'button';
  mais.setAttribute('aria-label', 'Adicionar ' + p.nome);
  mais.onclick = () => alterar(p.id, 1);
  if (q > 0) {
    const menos = el('button', '', '−');
    menos.type = 'button';
    menos.setAttribute('aria-label', 'Remover ' + p.nome);
    menos.onclick = () => alterar(p.id, -1);
    box.append(menos, el('span', '', String(q)), mais);
  } else {
    box.append(mais);
  }
  return box;
}

function atualizar() {
  // botões + / − do cardápio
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
    atualizarLink();
  }
}

function linha(p) {
  const li = el('li', 'linha');
  const pontos = el('span', 'pontos');
  pontos.setAttribute('aria-hidden', 'true');
  const cel = el('div', 'qtd');
  cel.dataset.id = p.id;
  li.append(
    el('span', 'nome', p.nome),
    pontos,
    el('span', 'valor', p.preco_variavel ? 'Variável' : moeda(p.preco_final)),
    cel
  );
  return li;
}

async function carregar() {
  try {
    const resp = await fetch('/api/produtos');
    if (!resp.ok) throw new Error();
    const lista = await resp.json();

    lista.forEach((p) => produtos.set(p.id, p));
    // descarta do carrinho itens que não existem mais no cardápio
    for (const id of Object.keys(carrinho)) if (!produtos.has(Number(id))) delete carrinho[id];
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

barra.onclick = () => { dialogo.showModal(); atualizar(); };
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
document.getElementById('limpar').onclick = () => { carrinho = {}; salvar(); atualizar(); };
[elNome, elObs, elPagamento].forEach((c) => c.addEventListener('input', atualizarLink));

carregar();

// "BY K EXPERIENCE": na vertical (desktop) cobre a altura da tela; no celular vira uma faixa na largura do hero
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
// refaz a medida quando a fonte Unbounded termina de carregar (antes disso o texto sai com outra largura)
document.fonts.load('800 100px Unbounded').then(ajustarMarca);
document.fonts.addEventListener('loadingdone', ajustarMarca);
document.fonts.ready.then(ajustarMarca);
window.addEventListener('load', ajustarMarca);
window.addEventListener('resize', ajustarMarca);

// a faixa acompanha a rolagem, mas sobe junto com o rodapé e para acima dele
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

// menu lateral (celular)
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

// cookie que acompanha o ponteiro dentro do quadro azul do hero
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
    giro += (Math.max(-35, Math.min(35, dx * 0.35)) - giro) * 0.12; // inclina conforme a velocidade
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
  // ao sair do quadro, o cookie volta para o centro
  quadro.addEventListener('pointerleave', () => ir(w / 2, h / 2));

  window.addEventListener('resize', medir);
  window.addEventListener('load', medir);
  medir();
})();
