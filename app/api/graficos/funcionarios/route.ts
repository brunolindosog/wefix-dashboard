import { NextRequest, NextResponse } from 'next/server';
import { getAuthSession } from '@/app/_lib/auth';

export const dynamic = 'force-dynamic';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.beteltecnologia.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

/**
 * GET /api/graficos/funcionarios
 * Retorna funcionários (vendedores e técnicos) com faturamento calculado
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

    console.log('[Graficos/Funcionarios] Buscando funcionários...', { dataInicio, dataFim });

    // Usar origin da requisição para chamadas internas (localhost em dev, produção em prod)
    const baseUrl = req.nextUrl.origin;

    // Buscar funcionários diretamente da API do Gestão Click
    const funcionariosResponse = await fetch(`${GESTAO_CLICK_API_URL}/funcionarios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      },
    });

    if (!funcionariosResponse.ok) {
      const errorText = await funcionariosResponse.text();
      console.error('[Graficos/Funcionarios] Erro ao buscar funcionários:', funcionariosResponse.status, errorText);
      throw new Error(`Erro ao buscar funcionários: ${funcionariosResponse.status}`);
    }

    const funcionariosData = await funcionariosResponse.json();
    const funcionarios = funcionariosData.data || [];
    
    console.log('[Graficos/Funcionarios] Funcionários encontrados:', funcionarios.length);

    // Buscar vendas usando rota interna (SEMPRE SEM FILTRO DE SITUAÇÃO)
    const vendasParams = new URLSearchParams({
      data_inicio: dataInicio,
      data_fim: dataFim,
    });
    
    // Sempre adicionar bypass se estiver em desenvolvimento ou se foi solicitado
    if (bypassAuth || process.env.NODE_ENV === 'development') {
      vendasParams.append('bypass', 'true');
    }

    console.log('[Graficos/Funcionarios] Buscando TODAS as vendas (sem filtro de situação):', `${baseUrl}/api/gestao-click/sales?${vendasParams.toString()}`);
    const vendasResponse = await fetch(`${baseUrl}/api/gestao-click/sales?${vendasParams.toString()}`);
    
    if (!vendasResponse.ok) {
      const errorText = await vendasResponse.text();
      console.error('[Graficos/Funcionarios] Erro ao buscar vendas:', vendasResponse.status, errorText);
    }
    
    const vendasData = vendasResponse.ok ? await vendasResponse.json() : { data: [] };
    let vendas = vendasData.data || [];
    console.log('[Graficos/Funcionarios] Total de vendas retornadas pela API:', vendas.length);
    
    // Se há filtro de situação, aplicar no frontend
    if (situacoesVendas.length > 0) {
      console.log('[Graficos/Funcionarios] Aplicando filtro de situações no frontend:', situacoesVendas);
      vendas = vendas.filter((v: any) => situacoesVendas.includes(String(v.situacao_id)));
      console.log('[Graficos/Funcionarios] Vendas após filtro:', vendas.length);
    }

    // Buscar OS usando rota interna (SEMPRE SEM FILTRO DE SITUAÇÃO)
    const osParams = new URLSearchParams({
      data_inicio: dataInicio,
      data_fim: dataFim,
    });
    
    // Sempre adicionar bypass se estiver em desenvolvimento ou se foi solicitado
    if (bypassAuth || process.env.NODE_ENV === 'development') {
      osParams.append('bypass', 'true');
    }

    console.log('[Graficos/Funcionarios] Buscando TODAS as OS (sem filtro de situação):', `${baseUrl}/api/gestao-click/ordens-servico?${osParams.toString()}`);
    const osResponse = await fetch(`${baseUrl}/api/gestao-click/ordens-servico?${osParams.toString()}`);
    
    if (!osResponse.ok) {
      const errorText = await osResponse.text();
      console.error('[Graficos/Funcionarios] Erro ao buscar OS:', osResponse.status, errorText);
    }
    
    const osData = osResponse.ok ? await osResponse.json() : { data: [] };
    let ordensServico = osData.data || [];
    console.log('[Graficos/Funcionarios] Total de OS retornadas pela API:', ordensServico.length);
    
    // Se há filtro de situação, aplicar no frontend
    if (situacoesOS.length > 0) {
      console.log('[Graficos/Funcionarios] Aplicando filtro de situações de OS no frontend:', situacoesOS);
      ordensServico = ordensServico.filter((os: any) => situacoesOS.includes(String(os.situacao_id)));
      console.log('[Graficos/Funcionarios] OS após filtro:', ordensServico.length);
    }

    // Calcular faturamento por funcionário
    const funcionariosComFaturamento = funcionarios.map((func: any) => {
      const funcionarioId = String(func.id);
      
      // Vendas do vendedor - tentar múltiplos campos
      const vendasFuncionario = vendas.filter((v: any) => {
        const vendedorId = String(v.vendedor_id || v.vendedorId || '');
        const nomeVendedor = String(v.nome_vendedor || v.nomeVendedor || '').toLowerCase().trim();
        const funcionarioNome = String(func.nome || '').toLowerCase().trim();
        
        return vendedorId === funcionarioId || 
               nomeVendedor === funcionarioNome ||
               nomeVendedor.includes(funcionarioNome);
      });
      
      const faturamentoVendas = vendasFuncionario.reduce((sum: number, v: any) => {
        return sum + parseFloat(v.valor_total || v.valorTotal || '0');
      }, 0);

      // OS do técnico - tentar múltiplos campos
      const osFuncionario = ordensServico.filter((os: any) => {
        const tecnicoId = String(os.tecnico_id || os.tecnicoId || '');
        const nomeTecnico = String(os.nome_tecnico || os.nomeTecnico || '').toLowerCase().trim();
        const funcionarioNome = String(func.nome || '').toLowerCase().trim();
        
        return tecnicoId === funcionarioId || 
               nomeTecnico === funcionarioNome ||
               nomeTecnico.includes(funcionarioNome);
      });
      
      const faturamentoOS = osFuncionario.reduce((sum: number, os: any) => {
        return sum + parseFloat(os.valor_total || os.valorTotal || '0');
      }, 0);

      const faturamentoTotal = faturamentoVendas + faturamentoOS;

      return {
        id: funcionarioId,
        nome: func.nome,
        faturamento: faturamentoTotal,
        faturamentoVendas,
        faturamentoOS,
        totalVendas: vendasFuncionario.length,
        totalOS: osFuncionario.length,
        isVendedor: vendasFuncionario.length > 0,
        isTecnico: osFuncionario.length > 0,
      };
    });

    console.log('[Graficos/Funcionarios] Funcionários com faturamento:', funcionariosComFaturamento.filter((f: any) => f.faturamento > 0).length);

    // Separar vendedores e técnicos
    const vendedores = funcionariosComFaturamento
      .filter((f: any) => f.isVendedor)
      .sort((a: any, b: any) => b.faturamento - a.faturamento);
    
    const tecnicos = funcionariosComFaturamento
      .filter((f: any) => f.isTecnico)
      .sort((a: any, b: any) => b.faturamento - a.faturamento);

    return NextResponse.json({
      vendedores,
      tecnicos,
      totalFuncionarios: funcionariosComFaturamento.length,
    });

  } catch (error) {
    console.error('[Graficos/Funcionarios] Erro:', error);
    return NextResponse.json(
      { 
        error: 'Erro ao buscar funcionários',
        details: error instanceof Error ? error.message : 'Erro desconhecido'
      },
      { status: 500 }
    );
  }
}

