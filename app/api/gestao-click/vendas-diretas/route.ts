import { NextRequest, NextResponse } from "next/server";
import { BetelTecnologiaService } from "@/app/_services/betelTecnologia";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const dataInicio = searchParams.get('data_inicio');
    const dataFim = searchParams.get('data_fim');
    const situacaoId = searchParams.get('situacao_id');

    console.log('🔍 [API VENDAS DIRETAS] Request:', {
      dataInicio,
      dataFim,
      situacaoId
    });

    if (!dataInicio || !dataFim) {
      return NextResponse.json(
        { error: "data_inicio e data_fim são obrigatórios" },
        { status: 400 }
      );
    }

    // Buscar vendas direto do Betel Tecnologia
    console.log('📞 [API VENDAS DIRETAS] Chamando BetelTecnologiaService.buscarVendas...');
    
    const resultado = await BetelTecnologiaService.buscarVendas({
      dataInicio: new Date(dataInicio),
      dataFim: new Date(dataFim),
      situacao_id: situacaoId || undefined
    });

    console.log('✅ [API VENDAS DIRETAS] Resposta:', {
      totalVendas: resultado.totalVendas,
      totalValor: resultado.totalValor,
      vendasLength: resultado.vendas.length
    });

    if (resultado.erro) {
      console.error('❌ [API VENDAS DIRETAS] Erro:', resultado.erro);
      return NextResponse.json(
        { error: resultado.erro },
        { status: 500 }
      );
    }

    return NextResponse.json({
      vendas: resultado.vendas,
      totalVendas: resultado.totalVendas,
      totalValor: resultado.totalValor
    });

  } catch (error: any) {
    console.error('❌ [API VENDAS DIRETAS] Exceção:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar vendas' },
      { status: 500 }
    );
  }
}
