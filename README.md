# Doceria

Stack: HTML + CSS (front), Node.js (back), PostgreSQL (banco), Vercel (deploy).

## Estrutura

```
doceria-site/
├── api/                 # funções serverless (Node.js) -> /api/...
│   ├── categorias.js
│   └── produtos.js
├── lib/db.js            # conexão com o PostgreSQL
├── db/schema.sql        # tabelas + dados de exemplo
├── public/              # front-end estático (HTML, CSS, JS)
│   ├── index.html
│   ├── style.css
│   └── app.js
├── package.json
└── .env.example
```

## Rodando localmente

1. Crie o banco e as tabelas:
   ```bash
   psql -U postgres -c "CREATE DATABASE doceria ENCODING 'UTF8';"
   psql -U postgres -d doceria -f db/schema.sql
   ```
2. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL`.
3. Instale e rode:
   ```bash
   npm install
   npx vercel dev
   ```
   O site abre em http://localhost:3000

## Endpoints

| Rota | Descrição |
|---|---|
| `GET /api/categorias` | Lista categorias ativas |
| `GET /api/produtos` | Lista produtos. Filtros: `?categoria=bolos`, `?destaque=true`, `?busca=choc` |
