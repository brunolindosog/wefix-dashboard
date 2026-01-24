# 🔧 SOLUÇÃO PARA O PROBLEMA DE AUTENTICAÇÃO

## ❌ O PROBLEMA

O sistema estava travando em "Verificando autenticação..." porque:
1. O código antigo usava um sistema RBAC complexo com tabelas especiais
2. Essas tabelas não existem no banco novo
3. A API de permissões estava falhando e travando o sistema

## ✅ A SOLUÇÃO

Substituímos o sistema RBAC complexo por um **sistema simplificado** baseado apenas no campo `role` da tabela `User`:

- **admin** → Acesso total ao sistema
- **coordenador** → Acesso intermediário
- **vendedor** → Acesso limitado a vendas
- **user** → Acesso básico

## 🚀 COMO CRIAR SEU USUÁRIO ADMIN

Execute o comando:

```bash
npm run create:admin
```

O script vai pedir:
1. Email
2. Senha (mínimo 6 caracteres)
3. Nome completo

E vai criar automaticamente:
- Usuário no Supabase Auth
- Registro na tabela `users` com `role = 'admin'`

## 📋 PASSO A PASSO COMPLETO

### 1. Parar o servidor (se estiver rodando)
```bash
Ctrl+C no terminal onde está rodando npm run dev
```

### 2. Criar usuário admin
```bash
npm run create:admin
```

Exemplo:
```
Email do administrador: admin@empresa.com
Senha (mínimo 6 caracteres): Senha123!
Nome completo: João Silva
```

### 3. Iniciar o servidor
```bash
npm run dev
```

### 4. Fazer login
- Acesse: http://localhost:3001
- Use o email e senha que você criou
- Pronto! Deve funcionar agora!

## 🎯 ALTERNATIVA: Criar Usuário Manualmente

Se preferir criar no Supabase Dashboard:

### 1. Criar no Supabase Auth
- Vá em: Authentication → Users → Add user
- Preencha email e senha
- ✅ Marque "Auto Confirm User"
- Copie o ID do usuário criado

### 2. Adicionar na tabela users
Execute no SQL Editor do Supabase:

```sql
-- Substituir 'user-id-aqui' pelo ID copiado
-- Substituir 'admin@empresa.com' pelo email
INSERT INTO public.users (id, email, name, role, "createdAt", "updatedAt")
VALUES (
  'user-id-aqui',
  'admin@empresa.com',
  'Admin',
  'admin',
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

## 👥 ROLES DISPONÍVEIS

| Role | Descrição | Acesso |
|------|-----------|--------|
| `admin` | Administrador | ✅ Acesso total (tudo) |
| `coordenador` | Coordenador | ✅ Vendas, metas, relatórios |
| `vendedor` | Vendedor | ✅ Apenas vendas e performance |
| `user` | Usuário comum | ✅ Dashboard básico |

## 🔄 MUDAR ROLE DE UM USUÁRIO

### Via Prisma Studio:
```bash
npx prisma studio
```
- Abra tabela "User"
- Edite campo "role"
- Salve

### Via SQL:
```sql
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'usuario@email.com';
```

## ✅ VERIFICAR SE FUNCIONOU

1. Acesse http://localhost:3001
2. Faça login com as credenciais
3. Se aparecer o dashboard → FUNCIONOU! 🎉
4. Se travar de novo → Veja seção de troubleshooting

## 🐛 TROUBLESHOOTING

### Ainda trava em "Verificando autenticação"?

**Verifique o console do navegador (F12):**
- Pode ter erro de API
- Anote o erro e me avise

**Verifique se o usuário tem role:**
```bash
npx prisma studio
```
- Abra tabela "User"
- Encontre seu usuário
- Campo "role" deve ter um valor ('admin', 'user', etc)
- Se estiver vazio/null, edite para 'admin'

**Verifique os logs do servidor:**
No terminal onde está rodando `npm run dev`, deve aparecer logs.
Se tiver erro, me avise!

### Erro "User not found in database"

Execute:
```sql
INSERT INTO public.users (id, email, name, role, "createdAt", "updatedAt")
SELECT 
  id, email,
  split_part(email, '@', 1) as name,
  'admin' as role,
  created_at, updated_at
FROM auth.users
WHERE email = 'seu@email.com'
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

## 📝 O QUE FOI ALTERADO

1. **Arquivo modificado**: `app/api/user/permissions/route.ts`
   - Substituído por versão simplificada
   - Backup salvo em: `route-old-rbac.ts.bak`

2. **Script criado**: `scripts/create-admin-user.mjs`
   - Cria usuário admin automaticamente
   - Comando: `npm run create:admin`

3. **Sistema de permissões**:
   - Agora usa apenas o campo `role` da tabela User
   - Sem dependência de tabelas RBAC complexas
   - Mais simples e direto

## 🎉 RESUMO

1. ✅ Execute: `npm run create:admin`
2. ✅ Preencha os dados solicitados
3. ✅ Execute: `npm run dev`
4. ✅ Faça login em: http://localhost:3001
5. ✅ Aproveite!

---

**Se continuar com problemas, me avise que ajudo!** 🚀
