import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    // Pegar TODOS os pipeline_ids (pode vir múltiplos)
    const pipelineIds = searchParams.getAll('pipeline_id');
    const responsibleUserId = searchParams.get('responsible_user_id');
    const tags = searchParams.getAll('tags'); // Pegar todas as tags
    const dispositivo = searchParams.get('dispositivo');
    const servico = searchParams.get('servico');
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    
    console.log('📞 [KOMMO LEADS] Buscando leads...', { 
      pipelineIds, 
      responsibleUserId,
      tags,
      dispositivo,
      servico,
      createdFrom,
      createdTo
    });

    // Construir URL com filtros
    const params = new URLSearchParams({
      limit: '250', // máximo permitido pela API
      with: 'contacts,custom_fields_values', // incluir campos customizados
    });

    // Kommo API aceita múltiplos valores com []
    // Ex: filter[pipeline_id][]=1&filter[pipeline_id][]=2
    if (pipelineIds.length > 0) {
      pipelineIds.forEach(id => {
        params.append('filter[pipeline_id][]', id);
      });
    }

    // Adicionar múltiplas tags
    if (tags.length > 0) {
      tags.forEach(tagId => {
        params.append('filter[tags][]', tagId);
      });
    }

    if (responsibleUserId) {
      params.append('filter[responsible_user_id]', responsibleUserId);
    }

    // Filtro de data de criação
    if (createdFrom) {
      params.append('filter[created_at][from]', createdFrom);
    }
    if (createdTo) {
      params.append('filter[created_at][to]', createdTo);
    }

    let allLeads: any[] = [];
    let page = 1;
    const seenIds = new Set<number>(); // Para evitar duplicatas
    const MAX_PAGES = 50; // Aumentar limite para garantir que pegamos todos os leads

    // Buscar todas as páginas - continuar enquanto receber leads
    while (page <= MAX_PAGES) {
      params.set('page', page.toString());

      console.log(`📄 [KOMMO LEADS] Buscando página ${page}...`);

      const response = await fetch(`${KOMMO_API_URL}/leads?${params.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[KOMMO LEADS] Erro na resposta:', errorText);
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const leads = data._embedded?.leads || [];
      
      // Se não recebeu nenhum lead, parar
      if (leads.length === 0) {
        console.log(`🏁 [KOMMO LEADS] Última página (nenhum lead retornado)`);
        break;
      }
      
      // Filtrar duplicatas pelo ID
      let newLeads = 0;
      let duplicates = 0;
      
      leads.forEach((lead: any) => {
        if (!seenIds.has(lead.id)) {
          seenIds.add(lead.id);
          allLeads.push(lead);
          newLeads++;
        } else {
          duplicates++;
        }
      });
      
      console.log(`✅ [KOMMO LEADS] Página ${page}: ${leads.length} leads (${newLeads} novos, ${duplicates} duplicatas, total acumulado: ${allLeads.length})`);

      // Se recebeu menos de 250 leads, não há mais páginas
      if (leads.length < 250) {
        console.log(`🏁 [KOMMO LEADS] Última página (recebeu ${leads.length} < 250)`);
        break;
      }
      
      // Continuar para próxima página
      page++;
    }

    if (page > MAX_PAGES) {
      console.warn(`⚠️ [KOMMO LEADS] Atingiu limite de ${MAX_PAGES} páginas! Pode haver mais leads.`);
    }

    console.log(`📊 [KOMMO LEADS] Total de leads únicos: ${allLeads.length}`);

    // Filtrar leads fechados (closed_at) e deletados (is_deleted)
    const leadsBeforeClose = allLeads.length;
    
    // Verificar se há leads fechados recentemente (últimas 24 horas) que podem estar sendo contados como ativos no Kommo
    const now = Math.floor(Date.now() / 1000);
    const twentyFourHoursAgo = now - (24 * 60 * 60);
    
    const recentlyClosedLeads = allLeads.filter(lead => 
      lead.closed_at && 
      lead.closed_at > twentyFourHoursAgo && 
      !lead.is_deleted
    );
    
    if (recentlyClosedLeads.length > 0) {
      console.log(`⚠️ [KOMMO LEADS] ${recentlyClosedLeads.length} leads fechados nas últimas 24h (podem estar sendo contados como ativos no Kommo)`);
    }
    
    // Filtrar leads fechados e deletados
    allLeads = allLeads.filter(lead => !lead.closed_at && !lead.is_deleted);
    const closedCount = leadsBeforeClose - allLeads.length;
    
    console.log(`🚫 [KOMMO LEADS] Removidos ${closedCount} leads fechados/deletados`);
    console.log(`✅ [KOMMO LEADS] Leads ativos: ${allLeads.length}`);
    
    // Se a diferença for pequena (menos de 10), pode ser cache/timing do Kommo
    const expectedActive = 2923;
    const difference = expectedActive - allLeads.length;
    if (difference > 0 && difference <= 10) {
      console.log(`ℹ️ [KOMMO LEADS] Diferença de ${difference} leads pode ser devido a cache/timing do Kommo (esperado: ${expectedActive}, obtido: ${allLeads.length})`);
    }

    // Filtrar por campos customizados (dispositivo e serviço)
    let filteredLeads = allLeads;
    if (dispositivo || servico) {
      filteredLeads = allLeads.filter(lead => {
        const customFields = lead.custom_fields_values || [];
        
        if (dispositivo) {
          const dispositivoField = customFields.find((cf: any) => 
            cf.field_name?.toLowerCase().includes('dispositivo') ||
            cf.field_code?.toLowerCase().includes('dispositivo')
          );
          if (!dispositivoField || !dispositivoField.values?.some((v: any) => 
            v.value?.toLowerCase().includes(dispositivo.toLowerCase())
          )) {
            return false;
          }
        }

        if (servico) {
          const servicoField = customFields.find((cf: any) => 
            cf.field_name?.toLowerCase().includes('serviço') ||
            cf.field_name?.toLowerCase().includes('servico') ||
            cf.field_code?.toLowerCase().includes('servico')
          );
          if (!servicoField || !servicoField.values?.some((v: any) => 
            v.value?.toLowerCase().includes(servico.toLowerCase())
          )) {
            return false;
          }
        }

        return true;
      });
      console.log(`✅ [KOMMO LEADS] Após filtros customizados: ${filteredLeads.length}`);
    }

    console.log(`✅ [KOMMO LEADS] Total final: ${filteredLeads.length} leads`);

    return NextResponse.json({
      _embedded: {
        leads: filteredLeads
      },
      _page: page - 1,
      total: filteredLeads.length
    });
  } catch (error: any) {
    console.error('❌ [KOMMO LEADS] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar leads' },
      { status: 500 }
    );
  }
}
