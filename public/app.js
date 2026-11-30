const elProdutos = document.getElementById('produtos');
const elCategorias = document.getElementById('categorias');
const elStatus = document.getElementById('status');
const elBusca = document.getElementById('busca');

let categoriaAtual = '';
let temporizador;

const moeda = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Cria um elemento de forma segura (textContent evita injeção de HTML)
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function cardProduto(p) {
  const card = el('article', 'card');

  const foto = el('div', 'foto');
  if (p.imagem) {
    const img = document.createElement('img');
    img.src = p.imagem;
    img.alt = p.nome;
    img.loading = 'lazy';
    img.onerror = () => { img.remove(); foto.textContent = '🍰'; };
    foto.appendChild(img);
  } else {
    foto.textContent = '🍰';
  }

  const corpo = el('div', 'corpo');
  corpo.appendChild(el('h3', '', p.nome));
  corpo.appendChild(el('p', 'desc', p.descricao || ''));

  const tags = el('div');
  if (p.vegano) tags.appendChild(el('span', 'tag', 'Vegano'));
  if (p.sob_encomenda) tags.appendChild(el('span', 'tag', 'Sob encomenda'));
  else if (p.estoque === 0) tags.appendChild(el('span', 'tag', 'Esgotado'));
  corpo.appendChild(tags);

  const preco = el('div', 'preco');
  if (p.preco_promocional) preco.appendChild(el('small', '', moeda(p.preco)));
  preco.appendChild(document.createTextNode(moeda(p.preco_final)));
  corpo.appendChild(preco);

  card.append(foto, corpo);
  return card;
}

async function carregarProdutos() {
  const params = new URLSearchParams();
  if (categoriaAtual) params.set('categoria', categoriaAtual);
  if (elBusca.value.trim()) params.set('busca', elBusca.value.trim());

  elStatus.textContent = 'Carregando...';
  try {
    const resp = await fetch('/api/produtos?' + params);
    if (!resp.ok) throw new Error();
    const produtos = await resp.json();

    elProdutos.replaceChildren(...produtos.map(cardProduto));
    elStatus.textContent = produtos.length ? '' : 'Nenhum produto encontrado.';
  } catch {
    elStatus.textContent = 'Não foi possível carregar os produtos.';
  }
}

function botaoCategoria(nome, slug) {
  const b = el('button', slug === categoriaAtual ? 'ativa' : '', nome);
  b.onclick = () => {
    categoriaAtual = slug;
    document.querySelectorAll('.categorias button').forEach((x) => x.classList.remove('ativa'));
    b.classList.add('ativa');
    carregarProdutos();
  };
  return b;
}

async function carregarCategorias() {
  try {
    const resp = await fetch('/api/categorias');
    const cats = await resp.json();
    elCategorias.replaceChildren(
      botaoCategoria('Todos', ''),
      ...cats.map((c) => botaoCategoria(c.nome, c.slug))
    );
  } catch { /* o site continua funcionando sem os filtros */ }
}

elBusca.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(carregarProdutos, 300); // espera o usuário parar de digitar
});

carregarCategorias();
carregarProdutos();
