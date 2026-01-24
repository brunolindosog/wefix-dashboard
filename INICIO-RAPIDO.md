# 🚀 Guia Rápido - Setup Novo Cliente

## ⚡ TL;DR (Resumo Ultra Rápido)

Você precisa completar **3 informações URGENTES** no arquivo `.env`:

1. **ANON KEY completa** do Supabase (JWT que começa com `eyJ...`)
2. **Senha do PostgreSQL** (substituir `[SUA-SENHA-AQUI]` em 2 lugares)
3. **NEXTAUTH_SECRET** (gerar com: `openssl rand -base64 32`)

## 📍 Onde pegar as informações?

### No Dashboard do Supabase:
👉 https://supabase.com/dashboard/project/dhjqfyaonahrphlztlxd

| O que precisa | Onde encontrar |
|---------------|----------------|
| **ANON KEY** | Settings → API → anon public key |
| **SERVICE ROLE KEY** (opcional) | Settings → API → service_role key |
| **Senha do Banco** | Settings → Database → Connection string |

---

## 🎯 Passo a Passo Completo

### 1️⃣ Completar o arquivo `.env`

Abra o arquivo `.env` e preencha:

```bash
# 1. Cole a ANON KEY completa (JWT longo)
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...

# 2. Substitua [SUA-SENHA-AQUI] pela senha do PostgreSQL (em 2 linhas)
DATABASE_URL=postgresql://postgres:SENHA_AQUI@db...
DIRECT_URL=postgresql://postgres:SENHA_AQUI@db...

# 3. Gere e cole o NEXTAUTH_SECRET
NEXTAUTH_SECRET=resultado_do_comando_openssl
```

### 2️⃣ Gerar NEXTAUTH_SECRET

```bash
openssl rand -base64 32
```

Cole o resultado no `.env`

### 3️⃣ Executar Setup Automatizado

```bash
# Opção 1: Script automatizado (RECOMENDADO)
./scripts/setup-novo-cliente.sh

# Opção 2: Comandos manuais
npm install
npm run verify:supabase    # Verifica configuração
npx prisma generate        # Gera Prisma Client
npx prisma migrate deploy  # Cria tabelas
npm run seed:system        # Popula dados iniciais
```

### 4️⃣ Rodar o Projeto

```bash
npm run dev
```

Acesse: http://localhost:3000

---

## 🔍 Comandos Úteis

```bash
# Verificar configuração do Supabase
npm run verify:supabase

# Ver estrutura do banco
npx prisma studio

# Resetar banco (CUIDADO: apaga tudo)
npx prisma migrate reset

# Ver logs do Prisma
npx prisma db pull
```

---

## ⚠️ Problemas Comuns

### "Relation 'users' does not exist"
✅ **Solução**: Execute `npx prisma migrate deploy`

### "Invalid API key"
✅ **Solução**: Verifique se a ANON KEY está completa (deve ser JWT longo começando com `eyJ`)

### "Connection refused" ao banco
✅ **Solução**: Verifique a senha no `DATABASE_URL`

### "NEXTAUTH_SECRET missing"
✅ **Solução**: Execute `openssl rand -base64 32` e cole no `.env`

---

## 📂 Arquivos Importantes

- ✅ `.env` - **Configurações (CRIADO)**
- ✅ `SETUP-NOVO-CLIENTE.md` - **Guia detalhado (CRIADO)**
- ✅ `scripts/verify-supabase.mjs` - **Script de verificação (CRIADO)**
- ✅ `scripts/setup-novo-cliente.sh` - **Setup automatizado (CRIADO)**

---

## 🆘 Precisa de Ajuda?

1. Leia o arquivo `SETUP-NOVO-CLIENTE.md` para detalhes
2. Execute `npm run verify:supabase` para diagnóstico
3. Verifique os logs de erro completos

---

## ✅ Checklist Final

- [ ] Completei o `.env` com ANON KEY
- [ ] Completei o `.env` com senha do banco
- [ ] Gerei e colei o NEXTAUTH_SECRET
- [ ] Executei `npm install`
- [ ] Executei `npm run verify:supabase` (passou!)
- [ ] Executei `npx prisma migrate deploy`
- [ ] Executei `npm run seed:system`
- [ ] Testei `npm run dev`
- [ ] Acessei http://localhost:3000 com sucesso

---

**Data**: 23/01/2026  
**Projeto**: Dashboard Personal - Novo Cliente  
**Supabase Project**: dhjqfyaonahrphlztlxd
