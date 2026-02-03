import { NextRequest, NextResponse } from 'next/server';
import { getAuthSession } from '@/app/_lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/graficos/metricas
 * Retorna métricas agregadas (Faturamento, Lucro, Quantidade, Ticket) baseadas nos filtros
 * Usa as rotas internas /api/gestao-click/sales e /api/gestao-click/ordens-servico
 */
export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const bypassAuth = searchParams.get('bypass') === 'true' && process.env.NODE_ENV === 'development';
    
    // Verificar autenticação
    if (!bypassAuth) {
      const session = await getAuthSession();
      if (!session?.user?.id) {
        return NextResponse.json(
          { 
            error: 'Não autorizado',
            message: 'Sessão de usuário não encontrada ou inválida.'
          },
          { status: 401 }
        );
      }
    }
    
    // Parâmetros de filtro
    const dataInicio = searchParams.get('data_inicio');
    const dataFim = searchParams.get('data_fim');
    const situacoesVendas = searchParams.get('situacoes_vendas')?.split(',').filter(Boolean) || [];
    const situacoesOS = searchParams.get('situacoes_os')?.split(',').filter(Boolean) || [];

    if (!dataInicio || !dataFim) {
      return NextResponse.json(
        { error: 'data_inicio e data_fim são obrigatórios' },
        { status: 400 }
      );
    }

    console.log('[Graficos/Metricas] Buscando métricas...', { dataInicio, dataFim, situacoesVendas, situacoesOS });

    // Usar origin da requisição para chamadas internas (localhost em dev, produção em prod)
    const baseUrl = req.nextUrl.origin;

    // Função auxiliar para buscar dados (sem paginação por enquanto)
    const buscarDados = async (endpoint: string, paramsBase: URLSearchParams): Promise<any[]> => {
      const params = new URLSearchParams(paramsBase);
      
      // Sempre adicionar bypass se estiver em desenvolvimento ou se foi solicitado
      if (bypassAuth || process.env.NODE_ENV === 'development') {
        params.set('bypass', 'true');
      }

      console.log(`[Graficos/Metricas] Buscando ${endpoint}:`, `${baseUrl}${endpoint}?${params.toString()}`);
      const response = await fetch(`${baseUrl}${endpoint}?${params.toString()}`);
      
      if (!response.ok) {
        console.error(`[Graficos/Metricas] Erro ao buscar ${endpoint}:`, response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      console.log(`[Graficos/Metricas] Resposta de ${endpoint}:`, {
        status: data.status,
        code: data.code,
        dataLength: data.data?.length || 0,
        meta: data.meta
      });
      
      return data.data || [];
    };

    // Buscar vendas usando a rota interna
    const vendasMap = new Map<string, any>();
    
    // SEMPRE buscar todas as vendas primeiro, independente do filtro de situação
    const vendasParamsBase = new URLSearchParams({
      data_inicio: dataInicio,
      data_fim: dataFim,
    });
    
    // Sempre adicionar bypass se estiver em desenvolvimento ou se foi solicitado
    if (bypassAuth || process.env.NODE_ENV === 'development') {
      vendasParamsBase.append('bypass', 'true');
    }

    console.log('[Graficos/Metricas] Buscando TODAS as vendas do período (sem filtro de situação)...');
    const vendasRetornadas = await buscarDados('/api/gestao-click/sales', vendasParamsBase);
    console.log('[Graficos/Metricas] Total de vendas retornadas pela API:', vendasRetornadas.length);
    
    // Se há filtro de situação, aplicar no frontend
    if (situacoesVendas.length > 0) {
      console.log('[Graficos/Metricas] Aplicando filtro de situações no frontend:', situacoesVendas);
      vendasRetornadas.forEach((venda: any) => {
        if (situacoesVendas.includes(String(venda.situacao_id))) {
          vendasMap.set(venda.id, venda);
        }
      });
      console.log('[Graficos/Metricas] Vendas após filtro de situação:', vendasMap.size);
    } else {
      // Sem filtro, incluir todas
      vendasRetornadas.forEach((venda: any) => {
        vendasMap.set(venda.id, venda);
      });
    }
    
    console.log('[Graficos/Metricas] Total de vendas encontradas:', vendasMap.size);

    const vendas = Array.from(vendasMap.values());

    // Buscar ordens de serviço usando a rota interna
    const osMap = new Map<string, any>();
    
    // SEMPRE buscar todas as OS primeiro, independente do filtro de situação
    const osParamsBase = new URLSearchParams({
      data_inicio: dataInicio,
      data_fim: dataFim,
    });
    
    // Sempre adicionar bypass se estiver em desenvolvimento ou se foi solicitado
    if (bypassAuth || process.env.NODE_ENV === 'development') {
      osParamsBase.append('bypass', 'true');
    }

    console.log('[Graficos/Metricas] Buscando TODAS as OS do período (sem filtro de situação)...');
    const osRetornadas = await buscarDados('/api/gestao-click/ordens-servico', osParamsBase);
    console.log('[Graficos/Metricas] Total de OS retornadas pela API:', osRetornadas.length);
    
    // Se há filtro de situação, aplicar no frontend
    if (situacoesOS.length > 0) {
      console.log('[Graficos/Metricas] Aplicando filtro de situações de OS no frontend:', situacoesOS);
      osRetornadas.forEach((os: any) => {
        if (situacoesOS.includes(String(os.situacao_id))) {
          osMap.set(os.id, os);
        }
      });
      console.log('[Graficos/Metricas] OS após filtro de situação:', osMap.size);
    } else {
      // Sem filtro, incluir todas
      osRetornadas.forEach((os: any) => {
        osMap.set(os.id, os);
      });
    }

    const ordensServico = Array.from(osMap.values());

    // Calcular métricas
    const todasVendas = [...vendas, ...ordensServico];
    
    // Faturamento: soma de todos os valor_total
    const faturamento = todasVendas.reduce((acc, item) => {
      const valor = parseFloat(item.valor_total || '0');
      return acc + valor;
    }, 0);

    // Lucro: soma de (valor_total - valor_custo)
    const lucro = todasVendas.reduce((acc, item) => {
      const valorTotal = parseFloat(item.valor_total || '0');
      const valorCusto = parseFloat(item.valor_custo || '0');
      return acc + (valorTotal - valorCusto);
    }, 0);

    // Quantidade: total de vendas + OS
    const quantidade = todasVendas.length;

    // Ticket médio: faturamento / quantidade (ou 0 se não houver vendas)
    const ticketMedio = quantidade > 0 ? faturamento / quantidade : 0;

    return NextResponse.json({
      faturamento: parseFloat(faturamento.toFixed(2)),
      lucro: parseFloat(lucro.toFixed(2)),
      quantidade,
      ticketMedio: parseFloat(ticketMedio.toFixed(2)),
      detalhes: {
        totalVendas: vendas.length,
        totalOS: ordensServico.length,
      }
    });

  } catch (error) {
    console.error('[Graficos/Metricas] Erro:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao buscar métricas',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

