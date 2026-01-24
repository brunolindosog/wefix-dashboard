-- CORREÇÃO URGENTE PARA PRODUÇÃO
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- 1. Adicionar coluna updated_at na tabela system_settings se não existir
ALTER TABLE system_settings 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Criar trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Dropar trigger se existir e recriar
DROP TRIGGER IF EXISTS update_system_settings_updated_at ON system_settings;

CREATE TRIGGER update_system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Verificar se o usuário existe na tabela users e criar se não existir
INSERT INTO users (id, email, name, role, created_at, updated_at)
SELECT 
    auth.uid(),
    auth.email(),
    COALESCE(auth.raw_user_meta_data()->>'name', split_part(auth.email(), '@', 1)),
    'admin',
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = auth.email()
)
ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- 4. Se o INSERT acima não funcionar (auth não disponível), use este:
INSERT INTO users (id, email, name, role, created_at, updated_at)
VALUES (
    '334c2c6d-4930-4c2f-9453-81a9e86678c8',  -- ID do usuário do auth
    'tomate@gmail.com',
    'gustavo tomate',
    'admin',
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET role = 'admin', updated_at = NOW();

-- 5. Verificar o resultado
SELECT id, email, name, role FROM users WHERE email = 'tomate@gmail.com';
