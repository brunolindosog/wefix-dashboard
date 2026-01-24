/**
 * Serviço de gerenciamento de permissões simplificado
 * Usa apenas o campo 'role' da tabela users (admin, vendedor, user)
 */

import { createClient as createServerClient } from '@/app/_lib/supabase-server';

// Cache em memória para roles (TTL de 5 minutos)
interface CacheEntry {
  data: string;
  timestamp: number;
}

const CACHE_TTL = 5 * 60 * 1000; // 5 minutos
const userRoleCache = new Map<string, CacheEntry>();

/**
 * Limpa o cache de um usuário
 */
function clearUserCache(userId: string): void {
  userRoleCache.delete(`role:${userId}`);
}

/**
 * Obtém dados do cache se ainda válidos
 */
function getCachedData(key: string): string | null {
  const entry = userRoleCache.get(key);
  if (!entry) return null;
  
  const age = Date.now() - entry.timestamp;
  if (age > CACHE_TTL) {
    userRoleCache.delete(key);
    return null;
  }
  
  return entry.data;
}

/**
 * Salva dados no cache
 */
function setCachedData(key: string, data: string): void {
  const entry: CacheEntry = {
    data,
    timestamp: Date.now(),
  };
  userRoleCache.set(key, entry);
}

/**
 * Obtém a role de um usuário diretamente da tabela users
 */
export async function getUserRole(userId: string): Promise<string> {
  const cacheKey = `role:${userId}`;
  
  // Verificar cache
  const cached = getCachedData(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    const supabase = createServerClient();
    
    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('[getUserRole] Erro ao buscar role do usuário:', error);
      return 'user';
    }
    
    const role = ((data as any)?.role || 'user') as string;
    
    // Salvar no cache
    setCachedData(cacheKey, role);
    
    return role;
  } catch (error) {
    console.error('[getUserRole] Erro ao buscar role:', error);
    return 'user';
  }
}

/**
 * Verifica se um usuário tem uma role específica
 */
export async function hasRole(userId: string, roleName: string): Promise<boolean> {
  const role = await getUserRole(userId);
  return role.toLowerCase() === roleName.toLowerCase();
}

/**
 * Verifica se um usuário é admin
 */
export async function isAdmin(userId: string): Promise<boolean> {
  return hasRole(userId, 'admin');
}

/**
 * Verifica se um usuário é vendedor
 */
export async function isVendedor(userId: string): Promise<boolean> {
  return hasRole(userId, 'vendedor');
}

/**
 * Obtém informações completas de RBAC de um usuário
 * Simplificado para usar apenas o campo role
 */
export async function getUserRBACInfo(userId: string) {
  const role = await getUserRole(userId);
  const normalizedRole = role.toLowerCase().trim();
  
  const isAdmin = normalizedRole === 'admin';
  const isVendedor = normalizedRole === 'vendedor';
  
  return {
    role,
    isAdmin,
    isVendedor,
    // Permissões baseadas na role
    canAccessVendedores: isAdmin || isVendedor,
    canAccessMetas: isAdmin || isVendedor,
    canAccessCEO: isAdmin,
    canAccessAdmin: isAdmin,
    canManageUsers: isAdmin,
    canManageVendedores: isAdmin,
    canViewReports: isAdmin || isVendedor,
  };
}

/**
 * Limpa o cache de um usuário (útil após atualizações de role)
 */
export function invalidateUserCache(userId: string): void {
  clearUserCache(userId);
}

/**
 * Limpa todo o cache de permissões
 */
export function clearAllCache(): void {
  userRoleCache.clear();
}
