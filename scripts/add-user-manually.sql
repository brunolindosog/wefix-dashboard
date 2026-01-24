-- Verificar estrutura da tabela users
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;

-- Se a coluna role não existir, adicione:
-- ALTER TABLE users ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';

-- Inserir manualmente o usuário que já existe no Auth (substitua os valores)
INSERT INTO users (id, email, name, role, created_at, updated_at)
VALUES (
  '334c2c6d-4930-4c2f-9453-81a9e86678c8', -- ID do usuário (veja na imagem do Supabase)
  'tomate@gmail.com',
  'gustavo tomate',
  'admin', -- Pode ser: 'admin', 'user', 'vendedor'
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Verificar se foi criado
SELECT * FROM users WHERE email = 'tomate@gmail.com';
