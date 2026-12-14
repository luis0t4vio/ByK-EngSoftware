require('./env');
const http = require('http');
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const publico = path.join(raiz, 'public');
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
};

async function api(nome, url, req, res) {
  res.status = (codigo) => { res.statusCode = codigo; return res; };
  res.json = (dados) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(dados));
  };
  const arquivo = path.join(raiz, 'api', `${nome}.js`);
  if (!/^[a-z]+$/.test(nome) || !fs.existsSync(arquivo)) return res.status(404).json({ erro: 'Não encontrado' });

  let corpo = '';
  for await (const parte of req) {
    corpo += parte;
    if (corpo.length > 100_000) return res.status(413).json({ erro: 'Requisição muito grande' });
  }
  try { req.body = corpo ? JSON.parse(corpo) : {}; } catch { return res.status(400).json({ erro: 'JSON inválido' }); }
  req.query = Object.fromEntries(url.searchParams);
  await require(arquivo)(req, res);
}

const servidor = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) return await api(url.pathname.slice(5), url, req, res);

    const arquivo = path.join(publico, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!arquivo.startsWith(publico + path.sep) || !fs.existsSync(arquivo) || !fs.statSync(arquivo).isFile()) {
      res.statusCode = 404;
      return res.end('Não encontrado');
    }
    res.setHeader('Content-Type', tipos[path.extname(arquivo)] || 'application/octet-stream');
    fs.createReadStream(arquivo).pipe(res);
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.end('Erro interno');
  }
});

const porta = Number(process.env.PORT) || 3000;
servidor.listen(porta, () => console.log(`By K rodando em http://localhost:${porta}`));
