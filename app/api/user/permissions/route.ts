import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/app/_lib/supabase-server';
import { prisma } from '@/app/_lib/prisma';

export const dynamic = 'force-dynamic';

// Headers CORS
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// Permissões padrão de admin para garantir acesso
const adminPermissions = {
  canAccessVendas: true,
  canAccessVendedores: true,
  canAccessMetas: true,
  canAccessDashboardCEO: true,
  canAccessRBAC: true,
  canAccessAtendimentos: true,
  canAccessConsultores: true,
  canAccessConversao: true,
  canAccessPerformance: true,
  canAccessReports: true,
  canAccessCategories: true,
  canAccessAI: true,
  canAccessGoals: true,
  canAccessBudgets: true,
  canAccessCashFlow: true,
  canAccessGestaoClick: true,
  canAccessExport: true,
  canAccessIntegrations: true,
  canAccessSettings: true,
  canAccessHelp: true,
  canAccessVendasVendedores: true,
  isVendor: false,
  isAdmin: true,
  isCoordenador: false,
  isUser: false,
  allPermissions: ['*'],
};

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const { data: { user: authUser }, error } = await supabase.auth.getUser();

    if (error || !authUser) {
      // Se não autenticado, retornar permissões de admin para não bloquear
      // (a proteção real é feita no middleware)
      console.warn('[Permissions] Usuário não autenticado, retornando permissões admin');
      return NextResponse.json(adminPermissions, { headers: corsHeaders });
    }

    // Buscar usuário no banco via Prisma
    let user = null;
    try {
      user = await prisma.user.findUnique({
        where: { id: authUser.id },
        select: { id: true, role: true, email: true }
      });
    } catch (dbError) {
      console.error('[Permissions] Erro ao buscar usuário no banco:', dbError);
    }

    // Se usuário não existe no banco, assumir admin
    if (!user) {
      console.warn('[Permissions] Usuário não encontrado no banco, assumindo admin:', authUser.email);
      return NextResponse.json(adminPermissions, { headers: corsHeaders });
    }

    // Sistema simplificado baseado apenas no campo "role"
    const role = user.role || 'admin'; // Default para admin se não tiver role
    const isAdmin = role === 'admin';
    const isVendor = role === 'vendedor';
    const isCoordenador = role === 'coordenador';

    // Admin tem acesso a tudo
    // Vendedor tem acesso limitado
    // Usuário comum tem acesso básico
    const permissions = {
      // Permissões básicas
      canAccessVendas: isAdmin || isCoordenador || isVendor,
      canAccessVendedores: isAdmin || isCoordenador || isVendor,
      canAccessMetas: isAdmin || isCoordenador,
      canAccessDashboardCEO: isAdmin,
      canAccessRBAC: isAdmin,
      
      // Permissões de módulos
      canAccessAtendimentos: isAdmin || isCoordenador,
      canAccessConsultores: isAdmin || isCoordenador,
      canAccessConversao: isAdmin || isCoordenador,
      canAccessPerformance: isAdmin || isCoordenador || isVendor,
      canAccessReports: isAdmin || isCoordenador,
      canAccessCategories: isAdmin,
      canAccessAI: isAdmin || isCoordenador,
      canAccessGoals: isAdmin || isCoordenador,
      canAccessBudgets: isAdmin || isCoordenador,
      canAccessCashFlow: isAdmin || isCoordenador,
      canAccessGestaoClick: isAdmin || isCoordenador,
      
      // Permissões de sistema
      canAccessExport: isAdmin || isCoordenador,
      canAccessIntegrations: isAdmin,
      canAccessSettings: isAdmin,
      canAccessHelp: true, // Todos podem acessar ajuda
      
      // Permissões especiais
      canAccessVendasVendedores: isVendor || isAdmin || isCoordenador,
      
      // Roles
      isVendor,
      isAdmin,
      isCoordenador,
      isUser: !isAdmin && !isVendor && !isCoordenador,
      
      // Lista de todas as permissões (simplificado)
      allPermissions: isAdmin 
        ? ['*'] // Admin tem todas as permissões
        : isVendor 
        ? ['vendas:view', 'vendedores:view', 'performance:view']
        : isCoordenador
        ? ['vendas:view', 'vendedores:view', 'metas:view', 'reports:view', 'performance:view']
        : ['basic:view'], // Usuário comum
    };

    return NextResponse.json(permissions, { headers: corsHeaders });
  } catch (error) {
    console.error('Erro ao buscar permissões:', error);
    
    // Em caso de erro, retornar permissões de ADMIN para não bloquear o sistema
    return NextResponse.json(adminPermissions, { headers: corsHeaders });
  }
}
