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

## Deploy na Vercel com Neon

1. Crie uma conta em https://neon.com e um projeto (região mais próxima possível, ex.: São Paulo, se disponível).
2. No painel do Neon, copie a **connection string** (formato `postgresql://usuario:senha@host/neondb?sslmode=require`).
3. Crie as tabelas no Neon:
   ```bash
   psql "SUA_CONNECTION_STRING" -f db/schema.sql
   ```
   Alternativa sem instalar nada: cole o conteúdo de `db/schema.sql` no **SQL Editor** do painel do Neon.
   Atenção: o script começa com `DROP TABLE`, então ele apaga os dados. Rode só na primeira vez.
4. Suba o projeto para o GitHub.
5. Na Vercel: **Add New > Project** e importe o repositório.
6. Conecte o Neon ao projeto, de um destes jeitos:
   - Painel da Vercel: aba **Storage** > Neon > Connect (as variáveis entram sozinhas), ou
   - Manualmente: **Settings > Environment Variables**, crie `DATABASE_URL` com a connection string.
7. Faça o deploy (ou **Redeploy**, se as variáveis foram criadas depois).

## Endpoints

| Rota | Descrição |
|---|---|
| `GET /api/categorias` | Lista categorias ativas |
| `GET /api/produtos` | Lista produtos. Filtros: `?categoria=bolos`, `?destaque=true`, `?busca=choc` |
