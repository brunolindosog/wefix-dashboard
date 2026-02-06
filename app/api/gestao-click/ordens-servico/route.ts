import { NextRequest, NextResponse } from 'next/server';
import { GestaoClickOrdemServico, GestaoClickResponse } from '@/app/_types/gestao-click';

export const dynamic = 'force-dynamic';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.gestaoclick.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

/**
 * GET /api/gestao-click/ordens-servico
 * Lista ordens de serviço do Gestão Click
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    
    // Parâmetros de filtro
    const dataInicio = searchParams.get('data_inicio');
    const dataFim = searchParams.get('data_fim');
    const clienteId = searchParams.get('cliente_id');
    const situacaoId = searchParams.get('situacao_id');
    const centroCustoId = searchParams.get('centro_custo_id');
    const lojaId = searchParams.get('loja_id');
    const codigo = searchParams.get('codigo');
    const nome = searchParams.get('nome');
    const pagina = searchParams.get('pagina') || '1'; // CORRIGIDO: era 'page', agora 'pagina'
    const limite = searchParams.get('limite') || '100'; // CORRIGIDO: era 'limit', agora 'limite'

    // Construir query string
    const params = new URLSearchParams({
      pagina: pagina,
      limite: limite,
    });

    if (dataInicio) params.append('data_inicio', dataInicio);
    if (dataFim) params.append('data_fim', dataFim);
    if (clienteId) params.append('cliente_id', clienteId);
    if (situacaoId) params.append('situacao_id', situacaoId);
    if (centroCustoId) params.append('centro_custo_id', centroCustoId);
    if (lojaId) params.append('loja_id', lojaId);
    if (codigo) params.append('codigo', codigo);
    if (nome) params.append('nome', nome);

    console.log('[Ordens Serviço] Buscando:', `${GESTAO_CLICK_API_URL}/ordens_servicos?${params.toString()}`);

    const response = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Ordens Serviço] Erro da API:', response.status, errorText);
      throw new Error(`Erro ao buscar ordens de serviço: ${response.status} - ${errorText}`);
    }

    const data: GestaoClickResponse<GestaoClickOrdemServico> = await response.json();

    console.log('[Ordens Serviço] Retornadas:', data.data?.length || 0, 'ordens');

    return NextResponse.json(data);
  } catch (error) {
    console.error('[Ordens Serviço] Erro:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao buscar ordens de serviço',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/gestao-click/ordens-servico/[id]
 * Busca uma ordem de serviço específica
 */
export async function GET_BY_ID(id: string) {
  try {
    const response = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      },
    });

    if (!response.ok) {
      throw new Error(`Erro ao buscar ordem de serviço: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[Ordem Serviço] Erro:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar ordem de serviço' },
      { status: 500 }
    );
  }
}
