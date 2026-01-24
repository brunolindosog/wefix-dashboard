import { NextRequest, NextResponse } from 'next/server';
import { GestaoClickSituacaoOrdemServico, GestaoClickResponse } from '@/app/_types/gestao-click';

export const dynamic = 'force-dynamic';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.beteltecnologia.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

/**
 * GET /api/gestao-click/situacoes-ordens-servico
 * Lista situações de ordens de serviço do Gestão Click
 */
export async function GET(req: NextRequest) {
  try {
    console.log('[Situações OS] Buscando situações de ordens de serviço...');

    const response = await fetch(`${GESTAO_CLICK_API_URL}/situacoes_ordens_servicos`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Situações OS] Erro da API:', response.status, errorText);
      throw new Error(`Erro ao buscar situações: ${response.status} - ${errorText}`);
    }

    const data: GestaoClickResponse<GestaoClickSituacaoOrdemServico> = await response.json();

    console.log('[Situações OS] Retornadas:', data.data?.length || 0, 'situações');

    return NextResponse.json(data);
  } catch (error) {
    console.error('[Situações OS] Erro:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao buscar situações de ordens de serviço',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}
