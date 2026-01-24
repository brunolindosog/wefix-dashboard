-- Script para adicionar usuário na tabela users
-- Execute no SQL Editor do Supabase

-- 1. Primeiro, veja qual é o ID do usuário autenticado
-- Vá em Authentication > Users e copie o ID do usuário

-- 2. Insira o usuário na tabela users (substitua USER_ID_AQUI pelo ID real)
INSERT INTO users (id, email, name, role, created_at, updated_at)
VALUES (
  'USER_ID_AQUI', -- Substitua pelo ID do usuário do Supabase Auth
  'email@exemplo.com', -- Substitua pelo email do usuário
  'Nome do Usuário', -- Substitua pelo nome
  'admin', -- Pode ser: 'admin', 'user', 'vendedor'
  NOW(),
  NOW()
)
ON CONFLICT (id) 
DO UPDATE SET
  email = EXCLUDED.email,
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  updated_at = NOW();

-- 3. Verificar se o usuário foi criado
SELECT * FROM users WHERE email = 'email@exemplo.com';
