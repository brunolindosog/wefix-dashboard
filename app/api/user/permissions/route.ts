import { NextRequest, NextResponse } from 'next/server';
import { createClient as createServerClient } from '@/app/_lib/supabase-server';
import { prisma } from '@/app/_lib/prisma';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient();
    const { data: { user: authUser }, error } = await supabase.auth.getUser();

    if (error || !authUser) {
      return NextResponse.json(
        { error: 'Usuário não autenticado' },
        { status: 401 }
      );
    }

    // Buscar usuário no banco via Prisma
    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, role: true, email: true }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Usuário não encontrado no banco de dados' },
        { status: 404 }
      );
    }

    // Sistema simplificado baseado apenas no campo "role"
    const role = user.role || 'user';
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

    return NextResponse.json(permissions);
  } catch (error) {
    console.error('Erro ao buscar permissões:', error);
    
    // Em caso de erro, retornar permissões mínimas
    return NextResponse.json({
      canAccessVendas: false,
      canAccessVendedores: false,
      canAccessMetas: false,
      canAccessDashboardCEO: false,
      canAccessRBAC: false,
      canAccessAtendimentos: false,
      canAccessConsultores: false,
      canAccessConversao: false,
      canAccessPerformance: false,
      canAccessReports: false,
      canAccessCategories: false,
      canAccessAI: false,
      canAccessGoals: false,
      canAccessBudgets: false,
      canAccessCashFlow: false,
      canAccessGestaoClick: false,
      canAccessExport: false,
      canAccessIntegrations: false,
      canAccessSettings: false,
      canAccessHelp: true,
      canAccessVendasVendedores: false,
      isVendor: false,
      isAdmin: false,
      isCoordenador: false,
      isUser: true,
      allPermissions: ['basic:view'],
    }, { status: 200 }); // Retornar 200 mesmo em erro para não bloquear o sistema
  }
}
