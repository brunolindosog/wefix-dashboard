-- SQL para verificar e corrigir permissões da tabela users no Supabase

-- 1. REMOVER políticas antigas (se existirem)
DROP POLICY IF EXISTS "users_insert_policy" ON users;
DROP POLICY IF EXISTS "users_select_policy" ON users;
DROP POLICY IF EXISTS "users_update_policy" ON users;
DROP POLICY IF EXISTS "users_service_role_all" ON users;

-- 2. HABILITAR RLS (Row Level Security)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 3. PERMITIR INSERT para usuários autenticados (criar seu próprio registro)
CREATE POLICY "users_insert_policy" 
ON users 
FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid()::text = id::text);

-- 4. PERMITIR SELECT para usuários autenticados (ver todos os registros)
CREATE POLICY "users_select_policy" 
ON users 
FOR SELECT 
TO authenticated 
USING (true);

-- 5. PERMITIR UPDATE para o próprio usuário
CREATE POLICY "users_update_policy" 
ON users 
FOR UPDATE 
TO authenticated 
USING (auth.uid()::text = id::text)
WITH CHECK (auth.uid()::text = id::text);

-- 6. PERMITIR SERVICE ROLE fazer tudo (para o backend)
CREATE POLICY "users_service_role_all" 
ON users 
FOR ALL 
TO service_role 
USING (true)
WITH CHECK (true);

-- 7. Verificar se funcionou
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  permissive, 
  roles, 
  cmd 
FROM pg_policies 
WHERE tablename = 'users';
