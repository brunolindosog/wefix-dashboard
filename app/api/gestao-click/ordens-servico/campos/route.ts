import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.gestaoclick.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

/**
 * GET /api/gestao-click/ordens-servico/campos
 * Retorna a lista de campos normais e extras de uma OS
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const osId = searchParams.get('os_id'); // ID opcional de uma OS específica para exemplo

    const headers = {
      'Content-Type': 'application/json',
      'access-token': GESTAO_CLICK_ACCESS_TOKEN,
      'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
    };

    // 1. Buscar atributos disponíveis para OS
    console.log('[Campos OS] Buscando atributos de OS...');
    const atributosResponse = await fetch(`${GESTAO_CLICK_API_URL}/atributos_ordens_servicos`, {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!atributosResponse.ok) {
      throw new Error(`Erro ao buscar atributos: ${atributosResponse.status}`);
    }

    const atributosData = await atributosResponse.json();
    console.log('[Campos OS] Atributos recebidos:', atributosData);

    // 2. Buscar uma OS de exemplo para ver os campos normais
    let osExemplo = null;
    let camposNormais: string[] = [];

    if (osId) {
      // Buscar OS específica
      console.log('[Campos OS] Buscando OS específica:', osId);
      const osResponse = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos/${osId}`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      });

      if (osResponse.ok) {
        const osData = await osResponse.json();
        osExemplo = osData.data || osData;
        camposNormais = Object.keys(osExemplo).filter(key => 
          !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
        );
      }
    } else {
      // Buscar primeira OS da lista
      console.log('[Campos OS] Buscando primeira OS da lista...');
      const osListResponse = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos?limite=1`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      });

      if (osListResponse.ok) {
        const osListData = await osListResponse.json();
        const osList = osListData.data || osListData;
        
        if (Array.isArray(osList) && osList.length > 0) {
          osExemplo = osList[0];
          camposNormais = Object.keys(osExemplo).filter(key => 
            !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
          );
        } else if (osList && typeof osList === 'object') {
          // Pode vir como objeto único
          osExemplo = osList;
          camposNormais = Object.keys(osExemplo).filter(key => 
            !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
          );
        }
      }
    }

    // 3. Processar atributos extras
    const atributosExtras = Array.isArray(atributosData.data) 
      ? atributosData.data 
      : Array.isArray(atributosData) 
        ? atributosData 
        : [];

    // 4. Organizar resposta
    const resposta = {
      sucesso: true,
      campos_normais: camposNormais.map(campo => ({
        nome: campo,
        tipo: typeof osExemplo?.[campo],
        exemplo: osExemplo?.[campo] !== undefined ? String(osExemplo[campo]).substring(0, 100) : null
      })),
      atributos_extras: atributosExtras.map((attr: any) => ({
        id: attr.id,
        descricao: attr.descricao || attr.nome || attr.atributo?.descricao,
        tipo: attr.tipo || attr.tipo_dado || attr.atributo?.tipo,
        obrigatorio: attr.obrigatorio || attr.obrigatorio === true,
        valores_possiveis: attr.valores || attr.opcoes || attr.valores_possiveis,
        estrutura_completa: attr
      })),
      os_exemplo: osExemplo ? {
        id: osExemplo.id,
        codigo: osExemplo.codigo,
        campos_disponiveis: Object.keys(osExemplo),
        estrutura_completa: osExemplo
      } : null,
      resumo: {
        total_campos_normais: camposNormais.length,
        total_atributos_extras: atributosExtras.length,
        tem_os_exemplo: !!osExemplo
      }
    };

    console.log('[Campos OS] Resumo:', resposta.resumo);

    return NextResponse.json(resposta);

  } catch (error) {
    console.error('[Campos OS] Erro:', error);
    return NextResponse.json(
      { 
        sucesso: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        detalhes: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

