import { NextRequest, NextResponse } from 'next/server';
import { KommoService } from '@/app/_services/kommo';

/**
 * API Route para Dashboard do Kommo CRM
 * 
 * GET /api/kommo/dashboard
 * Retorna métricas consolidadas do pipeline de vendas
 */

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    // Buscar dados do Kommo
    const dashboardData = await KommoService.getDashboardData();

    return NextResponse.json({
      success: true,
      data: dashboardData,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Erro na API do Kommo Dashboard:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    
    // Verificar se é erro de autenticação
    const isAuthError = errorMessage.includes('Token') || errorMessage.includes('401');
    
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      },
      { status: isAuthError ? 401 : 500 }
    );
  }
}
