-- Atualizar role do usuário tomate@gmail.com para 'admin'
-- Execute este SQL no Supabase Dashboard > SQL Editor

UPDATE users
SET role = 'admin'
WHERE email = 'tomate@gmail.com';

-- Verificar se foi atualizado
SELECT id, email, name, role, created_at
FROM users
WHERE email = 'tomate@gmail.com';
