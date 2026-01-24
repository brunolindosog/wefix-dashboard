-- SCRIPT PARA SINCRONIZAR USUÁRIOS DO AUTH PARA TABELA USERS
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- 1. Inserir todos os usuários do auth.users que não existem na tabela public.users
INSERT INTO public.users (id, email, name, role)
SELECT 
    au.id,
    au.email,
    COALESCE(
        au.raw_user_meta_data->>'full_name',
        au.raw_user_meta_data->>'name',
        split_part(au.email, '@', 1)
    ) as name,
    'admin' as role  -- Definindo todos como admin por padrão
FROM auth.users au
WHERE NOT EXISTS (
    SELECT 1 FROM public.users pu WHERE pu.id = au.id
)
ON CONFLICT (id) DO UPDATE SET 
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    role = 'admin';

-- 2. Atualizar role para admin de todos os usuários existentes (opcional - remova se não quiser)
UPDATE public.users SET role = 'admin' WHERE role IS NULL OR role = 'user';

-- 3. Ver todos os usuários do auth.users
SELECT 
    id,
    email,
    raw_user_meta_data->>'full_name' as full_name,
    raw_user_meta_data->>'name' as name,
    created_at,
    last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;

-- 4. Ver todos os usuários da tabela public.users
SELECT * FROM public.users ORDER BY email;

-- 5. Comparar auth.users com public.users (mostra quem está faltando)
SELECT 
    au.id,
    au.email,
    CASE WHEN pu.id IS NULL THEN '❌ FALTANDO' ELSE '✅ OK' END as status
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
ORDER BY status DESC, au.email;
