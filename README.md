# Mercado do Povo

Sistema web profissional com ERP, PDV, controle de estoque por lote/validade, relatórios, financeiro e controle de usuários.

## Tecnologias

- **Frontend:** React + Vite + CSS3 responsivo
- **Backend:** Node.js + Express
- **Banco:** SQLite nativo do Node (`node:sqlite`)
- **API:** REST JSON com autenticação JWT

## Estrutura

```bash
mercado-do-povo/
├── frontend/
├── backend/
├── database/
└── README.md
```

## Funcionalidades implementadas

- Login com perfis **ADMIN**, **GERENTE** e **CAIXA**
- Permissões por tela e por ação
- Log de atividades
- Dashboard com indicadores, alertas e gráficos
- Cadastro de produtos
- Cadastro de lotes com validade obrigatória
- **Bloqueio de lote vencido** com mensagem crítica
- Notificações inteligentes de vencimento
- PDV com busca por código de barras
- Venda usando **FEFO** automaticamente
- Bloqueio de venda de produto vencido
- Cupom fiscal simulado com impressão/PDF
- Relatórios gerenciais
- Financeiro com entradas e saídas
- Estrutura pronta para deploy

## Usuários padrão

- **admin / admin123**
- **gerente / gerente123**
- **caixa / caixa123**

> Troque essas credenciais em produção.

## Como rodar localmente

### 1) Instalar dependências

Na pasta raiz:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2) Configurar variáveis de ambiente

Backend:

```bash
cp backend/.env.example backend/.env
```

Frontend:

```bash
cp frontend/.env.example frontend/.env
```

### 3) Rodar em desenvolvimento

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4000`

## Build para produção

```bash
npm run build
npm start
```

O backend está preparado para servir o frontend compilado quando existir a pasta `frontend/dist`.

## Endpoints principais

- `POST /api/auth/login`
- `GET /api/dashboard`
- `GET /api/products`
- `POST /api/products`
- `POST /api/products/:productId/lots`
- `GET /api/notifications`
- `GET /api/pdv/product-by-barcode/:barcode`
- `POST /api/sales`
- `GET /api/reports/overview`
- `GET /api/finance/summary`
- `POST /api/finance/transactions`
- `GET /api/users`
- `GET /api/logs`

## Regra crítica implementada

Ao tentar cadastrar um lote vencido, o backend retorna erro de validação:

```json
{
  "message": "Erro: este lote já está vencido e não pode ser cadastrado.",
  "code": "EXPIRED_LOT"
}
```

E o frontend exibe a mensagem em destaque vermelho, bloqueando o salvamento.

## Preparação para nuvem

### Render / Railway / VPS

- Backend separado do frontend
- Uso de `.env`
- Porta via variável `PORT`
- CORS configurável
- API HTTP pronta
- Frontend apontando para `VITE_API_URL`

### Banco

Hoje usa SQLite local, mas a arquitetura de rotas, autenticação e separação de camadas facilita a migração para MySQL/PostgreSQL depois.

## Melhorias futuras sugeridas

- Multiempresa
- NFC-e / SAT / integração fiscal real
- Leitor físico de código de barras + TEF
- Contas a pagar e receber
- Controle de fornecedores
- Auditoria avançada e exportação CSV/PDF
