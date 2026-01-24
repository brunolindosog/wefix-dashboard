# 🔐 Como Criar Usuário e Fazer Login

## 📊 STATUS ATUAL

✅ Banco de dados configurado
✅ Tabelas criadas
✅ Dados iniciais populados
✅ Supabase Auth configurado

---

## 🎯 COMO FUNCIONA A AUTENTICAÇÃO

O projeto usa **Supabase Auth** para autenticação. Existem 2 formas de criar usuários:

### Opção 1: Através do Sistema (Recomendado)
O sistema tem uma página de registro onde você pode criar sua conta.

### Opção 2: Direto no Supabase Dashboard
Você cria manualmente no painel do Supabase.

---

## 🚀 PASSO A PASSO PARA COMEÇAR

### 1️⃣ Iniciar o Projeto

```bash
npm run dev
```

O sistema vai iniciar em: **http://localhost:3000**

### 2️⃣ Acessar a Página de Registro

Ao abrir o sistema, você verá opções de:
- **Login** (se já tem conta)
- **Registro** (para criar nova conta)

**Se o sistema te redirecionar direto para login**, procure por:
- Link "Criar conta" ou "Sign up"
- Botão "Cadastre-se" ou "Registrar"

### 3️⃣ Criar Sua Conta

Preencha:
- **Email**: seu@email.com
- **Senha**: escolha uma senha forte
- **Nome** (se solicitado)

Clique em "Criar conta" ou "Registrar"

### 4️⃣ Verificação de Email (Opcional)

⚠️ **Importante**: Por padrão, o Supabase pode exigir verificação de email.

**Para desabilitar temporariamente** (ambiente de teste):

1. Vá no Dashboard do Supabase:
   👉 https://supabase.com/dashboard/project/dhjqfyaonahrphlztlxd

2. Navegue para: **Authentication** → **Settings** → **Auth Providers**

3. Role até "Email" e encontre:
   - **Confirm email**: Desmarque temporariamente para testes

4. Salve as alterações

Agora você pode criar contas sem precisar verificar email!

---

## 🔧 CRIAR USUÁRIO MANUALMENTE NO SUPABASE

Se preferir criar direto no painel:

### Passo 1: Acessar Users

```
Dashboard → Authentication → Users → Add user
```

### Passo 2: Preencher Dados

- **Email**: exemplo@email.com
- **Password**: sua-senha-aqui
- **Auto Confirm User**: ✅ Marque isso (para não precisar verificar email)

### Passo 3: Clicar em "Create user"

Pronto! Usuário criado.

### Passo 4: Adicionar na Tabela do Sistema

O Supabase cria o usuário no **auth.users**, mas o sistema precisa do usuário em **public.users**.

Execute este código para sincronizar:

```sql
-- No Supabase: SQL Editor → New Query

-- Inserir usuário na tabela public.users
INSERT INTO public.users (id, email, name, role, "createdAt", "updatedAt")
SELECT 
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)) as name,
  'user' as role,
  created_at as "createdAt",
  updated_at as "updatedAt"
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.users)
ON CONFLICT (id) DO NOTHING;
```

---

## 🎯 FAZER LOGIN

### Via Interface do Sistema

1. Acesse: http://localhost:3000
2. Clique em "Login" ou "Entrar"
3. Digite seu email e senha
4. Clique em "Entrar"

✅ Pronto! Você estará logado.

---

## 👑 TORNAR USUÁRIO ADMINISTRADOR

Se você quiser ter acesso de admin:

### Opção 1: Pelo Prisma Studio

```bash
npx prisma studio
```

1. Abra a tabela **User**
2. Encontre seu usuário
3. Edite o campo **role** para: `admin`
4. Salve

### Opção 2: Por SQL

No Supabase SQL Editor:

```sql
-- Substituir 'seu@email.com' pelo seu email
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'seu@email.com';
```

---

## 🔐 ESTRUTURA DE ROLES (Papéis)

O sistema tem 3 níveis de acesso:

| Role | Descrição | Acesso |
|------|-----------|--------|
| **user** | Usuário comum | Dashboard básico, suas transações |
| **vendedor** | Vendedor | Dashboard de vendas, clientes |
| **admin** | Administrador | Acesso total ao sistema |

---

## 🐛 PROBLEMAS COMUNS

### "Email already registered"
✅ Use outro email ou faça login com esse

### "Invalid login credentials"
✅ Verifique se o email e senha estão corretos
✅ Se criou manualmente, certifique-se que marcou "Auto Confirm User"

### "User not found in database"
✅ Execute o SQL de sincronização acima
✅ O sistema precisa do usuário tanto em `auth.users` quanto em `public.users`

### Não consigo criar conta (nada acontece)
✅ Verifique o console do navegador (F12) para erros
✅ Desabilite "Confirm email" no Supabase Auth Settings

### Página fica em branco após login
✅ Verifique se o usuário tem role definido ('user', 'vendedor', ou 'admin')
✅ Limpe cache do navegador (Ctrl+Shift+Del)

---

## 📧 CONFIGURAR EMAIL (Opcional)

Para produção, configure envio de emails:

### 1. No Supabase Dashboard

```
Settings → Authentication → Email → SMTP Settings
```

### 2. Configure seu provedor (exemplo: Resend, SendGrid, etc)

Ou use o servidor SMTP padrão do Supabase (limitado).

---

## 🎯 RESUMO RÁPIDO

```bash
# 1. Iniciar projeto
npm run dev

# 2. Abrir no navegador
http://localhost:3000

# 3. Criar conta pela interface
# OU criar manualmente no Supabase Dashboard

# 4. Fazer login

# 5. Se necessário, tornar admin:
npx prisma studio
# Editar role do usuário para 'admin'
```

---

## ✅ CHECKLIST

- [ ] Executei `npm run dev`
- [ ] Acessei http://localhost:3000
- [ ] Criei minha conta (via sistema ou Supabase)
- [ ] Se criei manualmente, sincronizei com public.users
- [ ] Consegui fazer login
- [ ] (Opcional) Tornei meu usuário admin
- [ ] Acessei o dashboard

---

## 🆘 AINDA COM PROBLEMAS?

1. Verifique os logs do terminal onde rodou `npm run dev`
2. Abra o Console do navegador (F12) e veja erros
3. Execute: `npm run test:setup` para diagnóstico
4. Verifique no Supabase Dashboard se o usuário foi criado em Authentication

---

**Boa sorte! Qualquer dúvida, consulte este guia.** 🚀
