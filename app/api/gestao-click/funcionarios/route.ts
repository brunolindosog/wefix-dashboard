import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.beteltecnologia.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

/**
 * GET /api/gestao-click/funcionarios
 * Lista funcionários do Gestão Click
 */
export async function GET(req: NextRequest) {
  try {
    console.log('[Funcionarios] Buscando funcionários...');

    const response = await fetch(`${GESTAO_CLICK_API_URL}/funcionarios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Funcionarios] Erro da API:', response.status, errorText);
      throw new Error(`Erro ao buscar funcionários: ${response.status}`);
    }

    const data = await response.json();
    console.log('[Funcionarios] Funcionários encontrados:', data.data?.length || 0);

    return NextResponse.json(data);
  } catch (error) {
    console.error('[Funcionarios] Erro:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao buscar funcionários',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

