# 🚀 Setup do Projeto para Novo Cliente

## ✅ Status Atual
- ✅ Arquivo `.env` criado com configurações básicas do Supabase
- ⚠️ **ATENÇÃO**: Algumas informações precisam ser completadas

---

## 📋 Checklist de Configuração

### 1️⃣ **URGENTE - Completar Configurações do Supabase**

Você precisa acessar o **Dashboard do Supabase** em:
👉 https://supabase.com/dashboard/project/dhjqfyaonahrphlztlxd

#### A) Pegar a ANON KEY completa:
1. Vá em: **Settings** → **API**
2. Copie a **anon / public key** (JWT completo que começa com `eyJ...`)
3. Cole no `.env` na variável `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**NOTA**: A chave que você me passou (`sb_publishable_taItxo2Xl7yhg_5LfDb7cg_rqNXP-16`) parece estar incompleta ou em formato diferente. A chave anon correta é um JWT longo.

#### B) Pegar a SERVICE ROLE KEY:
1. Ainda em: **Settings** → **API**
2. Copie a **service_role key** (JWT secreto)
3. Cole no `.env` na variável `SUPABASE_SERVICE_ROLE_KEY`
4. ⚠️ **IMPORTANTE**: Esta chave é PRIVADA, nunca exponha publicamente!

#### C) Pegar a Senha do Banco de Dados:
1. Vá em: **Settings** → **Database**
2. Role até "Connection string"
3. Copie a senha do PostgreSQL
4. Atualize no `.env` as variáveis:
   - `DATABASE_URL` (substitua `[SUA-SENHA-AQUI]`)
   - `DIRECT_URL` (substitua `[SUA-SENHA-AQUI]`)

---

### 2️⃣ **Gerar NEXTAUTH_SECRET**

Execute no terminal:
```bash
openssl rand -base64 32
```

Cole o resultado no `.env` na variável `NEXTAUTH_SECRET`

---

### 3️⃣ **Configurar o Banco de Dados (Prisma)**

Depois de completar o `.env`, execute:

```bash
# Instalar dependências (se ainda não instalou)
npm install

# Gerar o Prisma Client
npx prisma generate

# Criar as tabelas no banco (rodará as migrations)
npx prisma migrate deploy

# OU se preferir resetar o banco e criar tudo do zero:
npx prisma migrate reset

# Fazer seed inicial (usuários, categorias padrão, etc)
npm run seed:system
```

---

### 4️⃣ **Verificar Estrutura do Supabase**

O projeto usa:
- ✅ **Supabase Auth** - Para autenticação de usuários
- ✅ **Supabase Storage** - Para armazenar imagens (vendedores, etc)
- ✅ **PostgreSQL** - Banco de dados principal (via Prisma)

#### Configurar Storage (se necessário):

1. No Dashboard do Supabase → **Storage**
2. Criar um bucket chamado: **vendedores-imagens** (ou conforme usado no projeto)
3. Configurar as políticas de acesso (RLS)

---

### 5️⃣ **Testar a Aplicação**

```bash
# Rodar em modo de desenvolvimento
npm run dev

# Acessar em:
# http://localhost:3000
```

---

## 🔍 Informações que Você Me Passou

```
Project URL: https://dhjqfyaonahrphlztlxd.supabase.co
API Key: sb_publishable_taItxo2Xl7yhg_5LfDb7cg_rqNXP-16
```

⚠️ **ATENÇÃO**: A API Key parece estar em formato diferente. Verifique se:
- É a chave correta (anon key completa - JWT)
- Não está truncada
- Foi copiada corretamente do dashboard

---

## 📁 Arquivos Importantes

- `.env` - Configurações do projeto (CRIADO ✅)
- `prisma/schema.prisma` - Schema do banco de dados
- `app/_lib/supabase.ts` - Cliente Supabase (browser)
- `app/_lib/supabase-server.ts` - Cliente Supabase (servidor)
- `lib/auth.ts` - Autenticação

---

## 🆘 Próximos Passos

1. **Complete as informações faltantes no `.env`** (URGENTE)
2. Execute `npx prisma generate`
3. Execute `npx prisma migrate deploy`
4. Execute `npm run seed:system`
5. Teste a aplicação com `npm run dev`

---

## 🐛 Possíveis Problemas

### Erro de Conexão com Banco:
- Verifique se a senha está correta no `DATABASE_URL`
- Confirme que o projeto Supabase está ativo
- Teste a conexão direta com o PostgreSQL

### Erro de Autenticação:
- Verifique se as chaves do Supabase estão corretas
- Confirme que o `NEXTAUTH_SECRET` foi gerado

### Erro nas Migrations:
- Se o banco já tem tabelas, pode precisar de `prisma migrate reset`
- Verifique logs de erro do Prisma

---

## 📞 Dúvidas?

Se tiver problemas, me envie:
1. O erro completo que está aparecendo
2. Qual comando você executou
3. Printscreen do dashboard do Supabase (Settings → API)

---

**Última atualização**: 23/01/2026
**Responsável**: Equipe de Desenvolvimento
