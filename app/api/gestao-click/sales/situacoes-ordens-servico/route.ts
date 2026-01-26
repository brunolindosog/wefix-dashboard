import { NextResponse } from "next/server";
import { GestaoClickClientService } from "@/app/_services/gestao-click-client-service";

export const dynamic = "force-dynamic";

/**
 * GET /api/gestao-click/sales/situacoes-ordens-servico
 * 
 * Retorna TODAS as situações de Ordens de Serviço do Gestão Click (com paginação automática)
 * 
 * Exemplo: GET /api/gestao-click/sales/situacoes-ordens-servico
 * 
 * Response:
 * {
 *   success: true,
 *   data: [
 *     { id: "1", nome: "Aberta", ... },
 *     { id: "2", nome: "Em Andamento", ... },
 *     ...
 *   ],
 *   meta: { total_registros: 50, ... }
 * }
 */
export async function GET(request: Request) {
  try {
    console.log("[DEBUG] Iniciando busca de situações de Ordens de Serviço...");

    const gestaoClickService = new GestaoClickClientService();

    // 1. Buscar primeira página
    let result = await gestaoClickService.getSituacoesOrdensServicos();

    if (!result?.data) {
      console.error("[ERROR] Resposta inválida da API:", result);
      return NextResponse.json(
        { 
          success: false, 
          error: "Resposta inválida da API",
          data: []
        },
        { status: 500 }
      );
    }

    console.log("[DEBUG] Primeira página carregada:", {
      situacoes: result.data.length,
      meta: result.meta
    });

    // 2. Verificar se há paginação
    const totalRegistros = result?.meta?.total_registros || result?.meta?.total || 0;
    const limitePorPagina = result?.meta?.registros_por_pagina || result?.meta?.per_page || 20;
    const paginaAtual = result?.meta?.current_page || 1;

    console.log("[DEBUG] Informações de paginação:", {
      totalRegistros,
      limitePorPagina,
      paginaAtual
    });

    // 3. Se houver mais páginas, buscar todas
    let allSituacoes = [...(result?.data || [])];

    if (totalRegistros > limitePorPagina) {
      const totalPaginas = Math.ceil(totalRegistros / limitePorPagina);
      
      console.log(`[DEBUG] Total de situações no sistema: ${totalRegistros}`);
      console.log(`[DEBUG] Limite por página: ${limitePorPagina}`);
      console.log(`[DEBUG] Total de páginas a buscar: ${totalPaginas}`);

      // Loop para buscar páginas 2 até N
      for (let pagina = 2; pagina <= totalPaginas; pagina++) {
        try {
          console.log(`[DEBUG] Buscando página ${pagina}/${totalPaginas}...`);
          
          const paginaResult = await gestaoClickService.getSituacoesOrdensServicosPagina(pagina);
          
          if (paginaResult?.data && Array.isArray(paginaResult.data)) {
            allSituacoes = [...allSituacoes, ...paginaResult.data];
            console.log(`[DEBUG] Página ${pagina} carregada: ${paginaResult.data.length} situações. Total acumulado: ${allSituacoes.length}`);
          } else {
            console.warn(`[WARN] Página ${pagina} retornou dados inválidos`);
          }
        } catch (error) {
          console.error(`[ERROR] Falha ao buscar página ${pagina}:`, error);
          // Continua mesmo se uma página falhar
        }
      }

      console.log(`[DEBUG] Paginação completa! Total de situações carregadas: ${allSituacoes.length}`);
      
      // Atualizar o result com todas as situações
      result.data = allSituacoes;
      
      // Atualizar meta para refletir o total real
      if (result.meta) {
        result.meta.total_registros = allSituacoes.length;
        result.meta.current_page = 1;
        result.meta.registros_por_pagina = allSituacoes.length;
      }
    }

    // 4. Log das situações carregadas
    console.log(`[DEBUG] Situações de OS disponíveis (${allSituacoes.length}):`, 
      allSituacoes.map(s => `${s.id} - ${s.nome}`).join(", ")
    );

    return NextResponse.json({
      success: true,
      data: allSituacoes,
      meta: result.meta || { total_registros: allSituacoes.length }
    });

  } catch (error) {
    console.error("[ERROR] Erro ao buscar situações de OS:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : "Erro desconhecido",
        data: []
      },
      { status: 500 }
    );
  }
}
