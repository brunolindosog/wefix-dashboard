import { NextRequest, NextResponse } from "next/server";
import { BetelTecnologiaService } from "@/app/_services/betelTecnologia";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const dataInicio = searchParams.get('data_inicio');
    const dataFim = searchParams.get('data_fim');
    const situacoesParam = searchParams.get('situacoes'); // NOVO: aceitar múltiplas situações

    console.log('🔍 [API VENDAS DIRETAS] Request:', {
      dataInicio,
      dataFim,
      situacoesParam
    });

    if (!dataInicio || !dataFim) {
      return NextResponse.json(
        { error: "data_inicio e data_fim são obrigatórios" },
        { status: 400 }
      );
    }

    // Parsear situações: formato "venda-1,os-2,venda-3"
    const situacoesSelecionadas = situacoesParam ? situacoesParam.split(',') : [];
    const situacoesVendas = situacoesSelecionadas
      .filter(s => s.startsWith('venda-'))
      .map(s => s.replace('venda-', ''));
    const situacoesOS = situacoesSelecionadas
      .filter(s => s.startsWith('os-'))
      .map(s => s.replace('os-', ''));

    console.log('🎯 [API VENDAS DIRETAS] Filtros parseados:', {
      situacoesVendas,
      situacoesOS
    });

    const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.beteltecnologia.com';
    const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
    const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

    // 1. Buscar VENDAS (se tiver filtros de vendas ou nenhum filtro)
    let vendasList: any[] = [];
    let totalValorVendas = 0;
    let custoTotalVendas = 0;

    if (situacoesVendas.length > 0 || situacoesSelecionadas.length === 0) {
      console.log('📞 [API VENDAS DIRETAS] Buscando vendas...');
      
      // Se tiver filtros de vendas, buscar cada uma separadamente
      if (situacoesVendas.length > 0) {
        for (const sitId of situacoesVendas) {
          const resultadoVendas = await BetelTecnologiaService.buscarVendas({
            dataInicio: new Date(dataInicio),
            dataFim: new Date(dataFim),
            situacao_id: sitId
          });
          
          if (!resultadoVendas.erro) {
            vendasList.push(...resultadoVendas.vendas);
            totalValorVendas += resultadoVendas.totalValor || 0;
          }
        }
      } else {
        // Sem filtro = buscar todas
        const resultadoVendas = await BetelTecnologiaService.buscarVendas({
          dataInicio: new Date(dataInicio),
          dataFim: new Date(dataFim)
        });
        
        if (!resultadoVendas.erro) {
          vendasList = resultadoVendas.vendas;
          totalValorVendas = resultadoVendas.totalValor || 0;
        }
      }
      
      // Calcular custo das vendas
      vendasList.forEach((venda: any) => {
        if (venda.produtos && Array.isArray(venda.produtos)) {
          venda.produtos.forEach((item: any) => {
            const produto = item.produto || item;
            const custo = parseFloat(produto.valor_custo || '0') || 0;
            const quantidade = parseFloat(produto.quantidade || '1') || 1;
            custoTotalVendas += custo * quantidade;
          });
        }
      });
      
      console.log('✅ [API VENDAS DIRETAS] Vendas:', {
        total: vendasList.length,
        valor: totalValorVendas,
        custo: custoTotalVendas
      });
    }

    // 2. Buscar ORDENS DE SERVIÇO (se tiver filtros de OS ou nenhum filtro)
    // IMPORTANTE: Para OS, filtramos pela DATA DE ENTREGA (data_saida), não pela data de cadastro
    // Por isso buscamos sem filtro de data e filtramos manualmente depois
    let ordensServico: any[] = [];
    let totalValorOS = 0;
    let custoTotalOS = 0;

    if (situacoesOS.length > 0 || situacoesSelecionadas.length === 0) {
      console.log('📞 [API VENDAS DIRETAS] Buscando ordens de serviço...');
      
      // Primeiro buscar todas as lojas
      const lojasResponse = await fetch(`${GESTAO_CLICK_API_URL}/lojas`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'access-token': GESTAO_CLICK_ACCESS_TOKEN,
          'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
        },
      });
      
      const lojasData = await lojasResponse.json();
      const lojas = lojasData.data || [];
      console.log(`📍 [API VENDAS DIRETAS] Encontradas ${lojas.length} lojas`);
      
      let todasOS: any[] = [];
      
      // Buscar OS de cada loja
      for (const loja of lojas) {
        // Se tiver filtros de OS, buscar cada situação
        if (situacoesOS.length > 0) {
          for (const sitId of situacoesOS) {
            // Buscar OS SEM filtro de data - vamos filtrar pela data_saida (entrega) depois
            let pagina = 1;
            let temMaisPaginas = true;
            
            while (temMaisPaginas && pagina <= 20) {
              const paramsOS = new URLSearchParams({
                loja_id: loja.id,
                limite: '500',
                situacao_id: sitId,
                page: String(pagina)
              });

              const responseOS = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos?${paramsOS.toString()}`, {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                  'access-token': GESTAO_CLICK_ACCESS_TOKEN,
                  'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
                },
              });

              if (responseOS.ok) {
                const dataOS = await responseOS.json();
                const osData = dataOS.data || [];
                todasOS.push(...osData);
                
                // Verificar paginação
                if (dataOS.meta && dataOS.meta.proxima_pagina) {
                  pagina++;
                } else {
                  temMaisPaginas = false;
                }
              } else {
                temMaisPaginas = false;
              }
            }
          }
        } else {
          // Sem filtro de situação = buscar todas OS da loja
          let pagina = 1;
          let temMaisPaginas = true;
          
          while (temMaisPaginas && pagina <= 20) {
            const paramsOS = new URLSearchParams({
              loja_id: loja.id,
              limite: '500',
              page: String(pagina)
            });

            const responseOS = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos?${paramsOS.toString()}`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'access-token': GESTAO_CLICK_ACCESS_TOKEN,
                'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
              },
            });

            if (responseOS.ok) {
              const dataOS = await responseOS.json();
              todasOS.push(...(dataOS.data || []));
              
              if (dataOS.meta && dataOS.meta.proxima_pagina) {
                pagina++;
              } else {
                temMaisPaginas = false;
              }
            } else {
              temMaisPaginas = false;
            }
          }
        }
      }
      
      console.log(`📊 [API VENDAS DIRETAS] Total OS brutas: ${todasOS.length}`);
      
      // FILTRAR pela DATA DE ENTREGA (data_saida) dentro do período selecionado
      ordensServico = todasOS.filter((os: any) => {
        const dataSaida = os.data_saida; // formato: "2026-01-23"
        if (!dataSaida) return false;
        
        // Comparar strings no formato YYYY-MM-DD funciona corretamente
        return dataSaida >= dataInicio && dataSaida <= dataFim;
      });
      
      console.log(`✅ [API VENDAS DIRETAS] OS filtradas por data_saida (${dataInicio} a ${dataFim}): ${ordensServico.length}`);
      
      // Calcular valor e custo das OS
      ordensServico.forEach((os: any) => {
        const valor = typeof os.valor_total === 'string' ? parseFloat(os.valor_total) : (os.valor_total || 0);
        totalValorOS += valor;
        
        if (os.produtos && Array.isArray(os.produtos)) {
          os.produtos.forEach((item: any) => {
            const produto = item.produto || item;
            const custo = parseFloat(produto.valor_custo || '0') || 0;
            const quantidade = parseFloat(produto.quantidade || '1') || 1;
            custoTotalOS += custo * quantidade;
          });
        }
      });
      
      console.log('✅ [API VENDAS DIRETAS] OS:', {
        total: ordensServico.length,
        valor: totalValorOS,
        custo: custoTotalOS
      });
    }

    // 3. SOMAR TUDO
    const totalVendas = vendasList.length + ordensServico.length;
    const totalValor = totalValorVendas + totalValorOS;
    const custoTotal = custoTotalVendas + custoTotalOS;
    const lucroTotal = totalValor - custoTotal;

    console.log('💰 [API VENDAS DIRETAS] Cálculos financeiros FINAIS:', {
      vendas: {
        total: vendasList.length,
        valor: totalValorVendas,
        custo: custoTotalVendas
      },
      ordensServico: {
        total: ordensServico.length,
        valor: totalValorOS,
        custo: custoTotalOS
      },
      combinado: {
        totalVendas,
        totalValor,
        custoTotal,
        lucroTotal
      }
    });

    return NextResponse.json({
      vendas: vendasList,
      ordensServico: ordensServico,
      totalVendas,
      totalValor,
      custoTotal,
      lucroTotal
    });

  } catch (error: any) {
    console.error('❌ [API VENDAS DIRETAS] Exceção:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar vendas' },
      { status: 500 }
    );
  }
}
