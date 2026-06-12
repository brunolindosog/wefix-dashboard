# We Fix — Dashboard de Gestão

Sistema de gestão para assistência técnica de celulares. Integra com Gestão Click, WhatsApp (Evolution API) e Claude AI.

---

## Pré-requisitos

- VPS Hostinger com Ubuntu 22.04
- Docker + Docker Compose instalados
- Domínio apontando para o IP do VPS
- Acesso SSH ao servidor

---

## Deploy no VPS Hostinger (EasyPanel)

### 1. Instalar EasyPanel no VPS

Conecte via SSH e rode:

```bash
curl -sSL https://get.easypanel.io | sh
```

Acesse `http://IP_DO_SEU_VPS:3000` para configurar o EasyPanel.

---

### 2. Configurar o banco de dados PostgreSQL

No EasyPanel, crie um serviço **PostgreSQL 16**:
- **Database**: `wefix`
- **User**: `wefix`
- **Password**: gere uma senha forte

Copie a **Connection String** gerada — será usada no próximo passo.

---

### 3. Criar o projeto no EasyPanel

1. Clique em **Create Project** → nome: `wefix`
2. Clique em **Create Service** → tipo: **App**
3. Conecte seu repositório GitHub
4. Em **Build Settings**:
   - Build command: *(deixe em branco — usa o Dockerfile)*
   - Dockerfile path: `Dockerfile`
5. Em **Environment Variables**, adicione todas as variáveis do `.env.example` com os valores reais:

```
DATABASE_URL=postgresql://wefix:SENHA@postgres:5432/wefix
DIRECT_URL=postgresql://wefix:SENHA@postgres:5432/wefix
NEXTAUTH_URL=https://seudominio.com.br
NEXTAUTH_SECRET=<gerado com openssl rand -base64 32>
NEXT_PUBLIC_APP_URL=https://seudominio.com.br
GESTAO_CLICK_ACCESS_TOKEN=<seu token>
GESTAO_CLICK_SECRET_ACCESS_TOKEN=<seu secret>
EVOLUTION_API_URL=<url da sua evolution api>
EVOLUTION_API_KEY=<sua chave>
EVOLUTION_API_INSTANCE=<nome da instancia>
ANTHROPIC_API_KEY=<sua chave>
CRON_API_KEY=<gerado com openssl rand -hex 32>
OS_FEEDBACK_SITUACAO_IDS=2847327,2847328,2954326,3249128,3281545,2954327,4789576,8201547,3272480,3272442
NODE_ENV=production
```

6. Em **Domains**, adicione seu domínio e ative HTTPS (Let's Encrypt automático)
7. Clique em **Deploy**

---

### 4. Rodar as migrations do banco

Após o primeiro deploy, acesse o terminal do container no EasyPanel e rode:

```bash
npx prisma migrate deploy
```

Ou, se precisar criar o schema do zero:

```bash
npx prisma db push
```

Para criar o primeiro usuário admin:

```bash
node scripts/create-admin-user.mjs
```

---

### 5. Verificar funcionamento

- Acesse `https://seudominio.com.br`
- Login com o usuário admin criado
- Dashboard → verifique dados do Gestão Click

---

## Deploy com Docker Compose (sem EasyPanel)

Se preferir subir manualmente no VPS:

```bash
# 1. Clonar o repositório
git clone https://github.com/seu-usuario/wefix.git
cd wefix

# 2. Criar o arquivo de variáveis
cp .env.example .env
nano .env  # preencha todos os valores

# 3. Subir os containers
docker compose up -d

# 4. Rodar as migrations
docker compose exec app npx prisma migrate deploy

# 5. Criar admin
docker compose exec app node scripts/create-admin-user.mjs
```

---

## Desenvolvimento local

```bash
# Instalar dependências
npm install

# Configurar variáveis
cp .env.example .env.local
# Edite .env.local com suas credenciais locais

# Subir banco local (opcional — pode usar Supabase)
docker run -d \
  --name wefix-postgres \
  -e POSTGRES_DB=wefix \
  -e POSTGRES_USER=wefix \
  -e POSTGRES_PASSWORD=local123 \
  -p 5432:5432 \
  postgres:16-alpine

# Rodar migrations
npx prisma migrate dev

# Iniciar servidor de desenvolvimento
npm run dev
```

Acesse em `http://localhost:3000`

---

## Variáveis de ambiente obrigatórias

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | URL de conexão PostgreSQL |
| `NEXTAUTH_SECRET` | Secret para JWT (mínimo 32 chars) |
| `NEXTAUTH_URL` | URL base da aplicação |
| `GESTAO_CLICK_ACCESS_TOKEN` | Token da API Gestão Click |
| `GESTAO_CLICK_SECRET_ACCESS_TOKEN` | Secret da API Gestão Click |
| `CRON_API_KEY` | Chave para proteger endpoints de cron |

---

## Gerar chaves de segurança

```bash
# NEXTAUTH_SECRET
openssl rand -base64 32

# CRON_API_KEY
openssl rand -hex 32
```

---

## Estrutura do projeto

```
├── app/                    # Next.js App Router (páginas e layouts)
├── pages/api/              # API Routes (REST)
│   └── gestaoclick.js      # Proxy CORS para a API Gestão Click
├── prisma/
│   └── schema.prisma       # Schema do banco de dados
├── public/
│   ├── dashboard-vendas.html   # Dashboard de vendas (standalone)
│   └── dashboard-servicos.html # Dashboard de serviços (standalone)
├── services/               # Serviços de negócio
├── components/             # Componentes React reutilizáveis
├── Dockerfile              # Build da imagem Docker
├── docker-compose.yml      # Orquestração local/VPS
└── .env.example            # Modelo de variáveis de ambiente
```

---

## Integrações

### Gestão Click
- Proxy em `/api/gestaoclick` resolve o bloqueio CORS
- Sync automático via cron em `/api/cron/gestao-click-sync`
- Autenticação: `access-token` + `secret-access-token` nos headers

### Evolution API (WhatsApp)
- Agente de feedback automático para O.S.
- Cron em `/api/cron/os-feedback`
- Configurar `OS_FEEDBACK_SITUACAO_IDS` com os IDs das situações

### Claude AI
- Usado para geração de mensagens e análises
- Configurar `ANTHROPIC_API_KEY`

---

## Suporte

Sistema desenvolvido para We Fix — assistência técnica de celulares.
