const elProdutos = document.getElementById('produtos');
const elStatus = document.getElementById('status');

const moeda = (v) =>
  Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// textContent evita injeção de HTML
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function linha(p) {
  const li = el('li', 'linha');
  const pontos = el('span', 'pontos');
  pontos.setAttribute('aria-hidden', 'true');
  li.append(
    el('span', 'nome', p.nome),
    pontos,
    el('span', 'valor', p.preco_variavel ? 'Variável' : moeda(p.preco_final))
  );
  return li;
}

async function carregar() {
  try {
    const resp = await fetch('/api/produtos');
    if (!resp.ok) throw new Error();
    const produtos = await resp.json();

    // agrupa por categoria, mantendo a ordem que veio da API
    const grupos = new Map();
    for (const p of produtos) {
      if (!grupos.has(p.categoria)) grupos.set(p.categoria, []);
      grupos.get(p.categoria).push(p);
    }

    elProdutos.replaceChildren(
      ...[...grupos].map(([categoria, itens]) => {
        const grupo = el('section', 'grupo');
        const lista = el('ul', 'lista');
        lista.append(...itens.map(linha));
        grupo.append(el('h3', '', categoria), lista);
        return grupo;
      })
    );
    elStatus.textContent = produtos.length ? '' : 'Cardápio em atualização.';
  } catch {
    elStatus.textContent = 'Não foi possível carregar o cardápio.';
  }
}

carregar();
