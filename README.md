# By K Experience

Site de cardápio e pedidos da **By K Experience**, doceria especializada em K’ookies. O cliente consulta o cardápio, monta o pedido, escolhe a forma de pagamento e envia tudo pronto pelo WhatsApp.

## Equipe

| Nome | Matrícula |
|---|---|
| Luís Otávio Correa Sabino | 25.1.8116 |
| Gustavo Scholz Paiva Pinto | 24.2.8072 |

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Pré-requisitos](#pré-requisitos)
- [Instalação e execução](#instalação-e-execução)
- [Banco de dados](#banco-de-dados)
- [API](#api)
- [Configurações](#configurações)
- [Deploy](#deploy)
- [Problemas comuns](#problemas-comuns)

## Funcionalidades

- Cardápio carregado do banco de dados, agrupado por categoria.
- Carrinho de compras com ajuste de quantidades, salvo no navegador (`localStorage`).
- Produtos de preço variável, exibidos como "valor a confirmar" no pedido.
- Seleção obrigatória da forma de pagamento (**Pix** ou **Cartão**) ao fechar o pedido.
- Pedido registrado no banco, com local de entrega e baixa no estoque.
- Renovação diária do estoque com a produção de cada produto.
- Painel do dono em `/dono.html`: pedidos, cancelamento e estoque.
- Envio do pedido pelo WhatsApp, com itens, total, nome, observações e forma de pagamento já escritos na mensagem.
- Seções de pontos de venda e de apresentação da marca.
- Layout responsivo, com menu lateral no celular.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Front-end | HTML, CSS e JavaScript (sem frameworks) |
| Back-end | Node.js, em funções serverless |
| Banco de dados | PostgreSQL (hospedado no [Neon](https://neon.tech)) |
| Driver | [`pg`](https://node-postgres.com) 8.x |
| Hospedagem | [Vercel](https://vercel.com) |

## Estrutura do projeto

```
ByK-EngSoftware/
├── api/                        # funções serverless, expostas em /api/...
│   ├── categorias.js           # GET /api/categorias
│   ├── produtos.js             # GET /api/produtos
│   ├── pedidos.js              # POST /api/pedidos
│   └── dono.js                 # GET e POST /api/dono
├── db/
│   ├── schema.sql              # criação das tabelas + dados de exemplo
│   ├── migracoes/
│   └── migracao_preco_variavel.sql
├── lib/
│   └── db.js                   # conexão com o PostgreSQL
├── public/                     # front-end estático
│   ├── index.html
│   ├── style.css
│   ├── app.js                  # cardápio, carrinho e envio pelo WhatsApp
│   └── img/
├── .env.example                # modelo das variáveis de ambiente
├── package.json
└── README.md
```

## Pré-requisitos

- [Git](https://git-scm.com)
- [Node.js](https://nodejs.org) 18 ou superior (inclui `npm` e `npx`)
- Um banco PostgreSQL. Recomendado: projeto gratuito no [Neon](https://neon.tech), sem instalar nada. Também funciona com PostgreSQL 12+ local.
- Conta na [Vercel](https://vercel.com) (somente para o deploy)

## Instalação e execução

1. Clone o repositório e instale as dependências:

   ```bash
   git clone https://github.com/luis0t4vio/ByK-EngSoftware.git
   cd ByK-EngSoftware
   npm install
   ```

2. Crie o arquivo `.env.local` a partir do modelo e preencha a `DATABASE_URL`:

   ```bash
   cp .env.example .env.local        # Windows (PowerShell): copy .env.example .env.local
   ```

   Exemplo de conteúdo (uma única linha):

   ```
   DATABASE_URL=postgresql://usuario:senha@host/banco?sslmode=require
   ```

3. Prepare o banco de dados (veja a seção [Banco de dados](#banco-de-dados)).

4. Inicie o servidor de desenvolvimento:

   ```bash
   npm start
   ```

   O site abre em http://localhost:3000. Para testar, `npm run db:criar` monta um banco local com dados fictícios (apaga os existentes) e `npm test` roda os testes.

## Banco de dados

O modelo tem três tabelas:

| Tabela | Descrição |
|---|---|
| `categorias` | Categorias do cardápio (nome, slug, ativa) |
| `produtos` | Produtos, preços, preço promocional, preço variável, estoque, destaque |
| `produto_imagens` | Imagens de cada produto (uma principal por produto) |

**Banco novo:**

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

> **Atenção:** o `schema.sql` começa com `DROP TABLE`, então **apaga os dados existentes**. Nunca o rode em um banco que já tenha dados reais.

**Banco com dados reais:** execute, em ordem, os arquivos de `db/migracoes/`.

**Banco já existente** criado com uma versão antiga do schema (sem a coluna `preco_variavel`; nesse caso `GET /api/produtos` retorna erro 500):

```bash
psql "$DATABASE_URL" -f db/migracao_preco_variavel.sql
```

A migração só acrescenta a coluna se ela não existir e pode ser executada mais de uma vez. No Neon, o conteúdo do arquivo também pode ser colado no SQL Editor.

## API

Além das rotas abaixo, há `POST /api/pedidos` (registra o pedido e baixa o estoque) e `GET/POST /api/dono` (cabeçalho `x-senha`).

### `GET /api/categorias`

Lista as categorias ativas, ordenadas por nome.

### `GET /api/produtos`

Lista os produtos ativos de categorias ativas.

| Parâmetro | Exemplo | Descrição |
|---|---|---|
| `categoria` | `?categoria=kookies` | Filtra pelo slug da categoria |
| `destaque` | `?destaque=true` | Somente produtos em destaque |
| `busca` | `?busca=nutella` | Busca por nome, sem diferenciar maiúsculas de minúsculas |

Exemplo de item da resposta:

```json
{
  "id": 1,
  "nome": "Nutella",
  "slug": "kookie-nutella",
  "preco": "10.00",
  "preco_promocional": null,
  "preco_final": "10.00",
  "preco_variavel": false,
  "unidade_venda": "unidade",
  "estoque": 0,
  "sob_encomenda": false,
  "vegano": false,
  "destaque": false,
  "categoria": "K’ookies - 90g",
  "categoria_slug": "kookies",
  "imagem": null
}
```

Em caso de falha no banco, a resposta é `500` com `{ "erro": "..." }`, e o detalhe é registrado no log do servidor.

## Configurações

| Item | Onde alterar |
|---|---|
| Número do WhatsApp que recebe os pedidos | Constante `WHATS` no topo de `public/app.js` (formato `55` + DDD + número, só dígitos). Os links e o texto do site são preenchidos a partir dela. |
| Formas de pagamento | Elemento `<select id="pagamento">` em `public/index.html` |
| Conexão com o banco | Variável de ambiente `DATABASE_URL` |

## Deploy

O projeto está pronto para a Vercel:

1. Importe o repositório do GitHub na Vercel.
2. Em **Settings → Environment Variables**, cadastre `DATABASE_URL` (string de conexão do Neon) e `DONO_SENHA`.
3. A cada `git push` na branch principal, a Vercel publica automaticamente.

O arquivo `.env.local` não é enviado ao GitHub (está no `.gitignore`). Nunca publique a string de conexão, pois ela contém a senha do banco.

## Problemas comuns

| Sintoma | Causa provável e solução |
|---|---|
| `npm.ps1 não pode ser carregado` (PowerShell) | Rode `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` ou use `npm.cmd` / `npx.cmd`. |
| "Não foi possível carregar o cardápio" | Abra `/api/produtos` e veja o erro no terminal. Se aparecer `DATABASE_URL não definida`, confira o nome e o conteúdo do `.env.local` e reinicie o servidor. |
| `column "preco_variavel" does not exist` | Rode a migração `db/migracao_preco_variavel.sql`. |
| Mudanças no site não aparecem | Atualize com Ctrl+Shift+R para ignorar o cache do navegador. |
