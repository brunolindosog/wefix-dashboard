# 📸 Guia Visual - Dashboard do Supabase

## 🔗 Link Direto do seu Projeto
👉 https://supabase.com/dashboard/project/dhjqfyaonahrphlztlxd

---

## 🔑 1. PEGAR AS API KEYS

### Navegação:
```
Dashboard → Settings (ícone de engrenagem) → API
```

### O que você vai ver:

#### **Project URL**
```
https://dhjqfyaonahrphlztlxd.supabase.co
```
✅ Você já tem isso!

#### **anon / public key** (ANON KEY)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi...
```
🔴 **IMPORTANTE**: Este é um JWT LONGO (vários caracteres)
- Começa com `eyJ`
- Tem centenas de caracteres
- É dividido por pontos (.)

📋 **Cole no .env em**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`

#### **service_role key** (SERVICE ROLE KEY - Opcional mas recomendado)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi...
```
⚠️ **CUIDADO**: Esta chave é PRIVADA e tem acesso total ao banco!
- NUNCA exponha publicamente
- NUNCA commite no Git
- Use apenas no servidor

📋 **Cole no .env em**: `SUPABASE_SERVICE_ROLE_KEY`

---

## 🗄️ 2. PEGAR A SENHA DO BANCO

### Navegação:
```
Dashboard → Settings (ícone de engrenagem) → Database
```

Role a página até encontrar a seção **"Connection String"**

### Você vai ver opções como:

#### **Connection Pooling** (Recomendado para produção)
```
postgresql://postgres.dhjqfyaonahrphlztlxd:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres
```

#### **Direct Connection** (Recomendado para desenvolvimento)
```
postgresql://postgres:[YOUR-PASSWORD]@db.dhjqfyaonahrphlztlxd.supabase.co:5432/postgres
```

### Como usar:

1. **Clique em "Reset Database Password"** (se não souber a senha)
2. O Supabase vai gerar uma nova senha
3. **COPIE A SENHA IMEDIATAMENTE** (você só verá ela uma vez!)
4. Substitua `[YOUR-PASSWORD]` pela senha copiada

📋 **Cole no .env em**:
```bash
DATABASE_URL=postgresql://postgres:SUA_SENHA@db.dhjqfyaonahrphlztlxd.supabase.co:5432/postgres

DIRECT_URL=postgresql://postgres:SUA_SENHA@db.dhjqfyaonahrphlztlxd.supabase.co:5432/postgres
```

⚠️ **ATENÇÃO**: 
- Não deixe os colchetes `[` `]`
- Substitua EXATAMENTE onde está `[YOUR-PASSWORD]`
- A senha é sensível a maiúsculas/minúsculas

---

## 🗂️ 3. CONFIGURAR STORAGE (Para imagens)

### Navegação:
```
Dashboard → Storage
```

### Criar um novo bucket:

1. Clique em **"New bucket"**
2. Nome sugerido: `vendedores-imagens`
3. **Public bucket**: Marque como **ON** (se as imagens forem públicas)
4. Clique em **"Create bucket"**

### Configurar políticas (RLS):

Você pode criar políticas de acesso ou deixar público temporariamente.

**Exemplo de política pública para leitura:**
```sql
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'vendedores-imagens' );
```

---

## 🔐 4. CONFIGURAR AUTENTICAÇÃO (Opcional)

### Navegação:
```
Dashboard → Authentication → Providers
```

### Verificar configurações:

- **Email**: Deve estar habilitado
- **Email confirmations**: Configure conforme necessário

### Criar primeiro usuário (teste):

```
Dashboard → Authentication → Users → Add user
```

Ou use o sistema de registro da aplicação após rodar o projeto.

---

## ✅ Checklist de Coleta de Informações

- [ ] Copiei a **Project URL** (você já tem)
- [ ] Copiei a **ANON KEY** (JWT longo começando com eyJ)
- [ ] Copiei a **SERVICE ROLE KEY** (opcional)
- [ ] **Resetei** (se necessário) e copiei a **senha do banco**
- [ ] Criei o bucket **vendedores-imagens** no Storage
- [ ] Configurei as políticas de acesso do Storage

---

## 🎯 Próximo Passo

Após coletar todas as informações:

1. Abra o arquivo `.env` no projeto
2. Cole cada informação no lugar correto
3. Execute: `npm run verify:supabase`
4. Siga o guia em `INICIO-RAPIDO.md`

---

## 🆘 Problemas?

### "Não encontro a senha do banco"
- Vá em Settings → Database
- Clique em "Reset Database Password"
- Copie a nova senha imediatamente

### "A ANON KEY parece curta demais"
- Certifique-se de copiar a chave inteira
- Deve ter centenas de caracteres
- Começa com `eyJ` e tem pontos no meio

### "Não sei se preciso do SERVICE ROLE KEY"
- Para começar, a ANON KEY é suficiente
- O SERVICE ROLE KEY é para operações administrativas
- Você pode configurá-la depois se necessário

---

**Última atualização**: 23/01/2026
