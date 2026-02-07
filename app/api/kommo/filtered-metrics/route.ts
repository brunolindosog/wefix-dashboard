import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    // Aceitar múltiplos pipeline_ids e tags
    const pipelineIds = searchParams.getAll('pipeline_id');
    const tags = searchParams.getAll('tags');
    const responsibleUserId = searchParams.get('responsible_user_id');
    const dispositivo = searchParams.get('dispositivo');
    const servico = searchParams.get('servico');
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    
    console.log('📊 [KOMMO FILTERED METRICS] Buscando métricas filtradas...', { 
      pipelineIds, 
      tags,
      responsibleUserId,
      dispositivo,
      servico,
      createdFrom,
      createdTo
    });

    // Buscar leads filtrados
    const leadsParams = new URLSearchParams({
      limit: '250',
      with: 'contacts,custom_fields_values',
    });

    // Kommo API aceita múltiplos valores com []
    if (pipelineIds.length > 0) {
      pipelineIds.forEach(id => {
        leadsParams.append('filter[pipeline_id][]', id);
      });
    }

    // Adicionar múltiplas tags
    if (tags.length > 0) {
      tags.forEach(tagId => {
        leadsParams.append('filter[tags][]', tagId);
      });
    }

    if (responsibleUserId) {
      leadsParams.append('filter[responsible_user_id]', responsibleUserId);
    }

    if (createdFrom) {
      leadsParams.append('filter[created_at][from]', createdFrom);
    }
    if (createdTo) {
      leadsParams.append('filter[created_at][to]', createdTo);
    }

    let allLeads: any[] = [];
    let page = 1;
    const seenIds = new Set<number>(); // Para evitar duplicatas
    const MAX_PAGES = 50; // Aumentar limite para garantir que pegamos todos os leads

    // Buscar todas as páginas de leads - continuar enquanto receber leads
    while (page <= MAX_PAGES) {
      leadsParams.set('page', page.toString());

      console.log(`📄 [KOMMO FILTERED METRICS] Buscando página ${page}...`);

      const response = await fetch(`${KOMMO_API_URL}/leads?${leadsParams.toString()}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[KOMMO FILTERED METRICS] Erro na resposta:', errorText);
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const leads = data._embedded?.leads || [];
      
      // Se não recebeu nenhum lead, parar
      if (leads.length === 0) {
        console.log(`🏁 [KOMMO FILTERED METRICS] Última página (nenhum lead retornado)`);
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
      
      console.log(`✅ [KOMMO FILTERED METRICS] Página ${page}: ${leads.length} leads (${newLeads} novos, ${duplicates} duplicatas, total acumulado: ${allLeads.length})`);
      
      // Se recebeu menos de 250 leads, não há mais páginas
      if (leads.length < 250) {
        console.log(`🏁 [KOMMO FILTERED METRICS] Última página (recebeu ${leads.length} < 250)`);
        break;
      }
      
      // Continuar para próxima página
      page++;
    }

    if (page > MAX_PAGES) {
      console.warn(`⚠️ [KOMMO FILTERED METRICS] Atingiu limite de ${MAX_PAGES} páginas!`);
    }

    console.log(`📊 [KOMMO FILTERED METRICS] Total de leads únicos: ${allLeads.length}`);

    // Filtrar leads fechados (closed_at) e deletados (is_deleted)
    const leadsBeforeClose = allLeads.length;
    allLeads = allLeads.filter(lead => !lead.closed_at && !lead.is_deleted);
    const closedCount = leadsBeforeClose - allLeads.length;
    
    console.log(`🚫 [KOMMO FILTERED METRICS] Removidos ${closedCount} leads fechados/deletados`);
    console.log(`✅ [KOMMO FILTERED METRICS] Leads ativos: ${allLeads.length}`);

    // Filtrar por campos customizados (dispositivo e serviço)
    if (dispositivo || servico) {
      allLeads = allLeads.filter(lead => {
        const customFields = lead.custom_fields_values || [];
        
        if (dispositivo) {
          const dispositivoField = customFields.find((cf: any) => 
            cf.field_name?.toLowerCase().includes('dispositivo') ||
            cf.field_code?.toLowerCase().includes('dispositivo')
          );
          if (!dispositivoField || !dispositivoField.values?.some((v: any) => 
            v.value?.toLowerCase() === dispositivo.toLowerCase()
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
            v.value?.toLowerCase() === servico.toLowerCase()
          )) {
            return false;
          }
        }

        return true;
      });
    }

    console.log(`✅ [KOMMO FILTERED METRICS] Total de leads filtrados: ${allLeads.length}`);

    // Buscar informações dos pipelines para pegar nomes e cores dos status
    let pipelineStatuses: any = {};
    
    // Se temos pipelines selecionados, buscar informações de cada um
    if (pipelineIds.length > 0) {
      for (const pipelineId of pipelineIds) {
        try {
          const pipelineResponse = await fetch(`${KOMMO_API_URL}/leads/pipelines/${pipelineId}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
              'Content-Type': 'application/json',
            },
          });
          
          if (pipelineResponse.ok) {
            const pipelineData = await pipelineResponse.json();
            const statuses = pipelineData._embedded?.statuses || [];
            statuses.forEach((status: any) => {
              pipelineStatuses[status.id] = {
                name: status.name,
                color: status.color,
                pipeline_id: pipelineId,
              };
            });
            console.log(`📋 [KOMMO FILTERED METRICS] Pipeline ${pipelineId}: ${statuses.length} status carregados`);
          }
        } catch (err) {
          console.error(`⚠️ [KOMMO FILTERED METRICS] Erro ao buscar pipeline ${pipelineId}:`, err);
        }
      }
    }

    // Calcular métricas baseadas nos leads filtrados
    const totalLeads = allLeads.length;
    const totalValue = allLeads.reduce((sum, lead) => sum + (lead.price || 0), 0);
    
    // Leads por status (com nome e cor)
    const leadsByStatus = allLeads.reduce((acc: any, lead) => {
      const statusId = lead.status_id;
      if (!acc[statusId]) {
        const statusInfo = pipelineStatuses[statusId] || {};
        acc[statusId] = {
          status_id: statusId,
          status_name: statusInfo.name || `Status ${statusId}`,
          status_color: statusInfo.color || '#3b82f6',
          count: 0,
          total_value: 0,
        };
      }
      acc[statusId].count++;
      acc[statusId].total_value += lead.price || 0;
      return acc;
    }, {});

    // Leads por usuário
    const leadsByUser = allLeads.reduce((acc: any, lead) => {
      const userId = lead.responsible_user_id;
      if (!acc[userId]) {
        acc[userId] = {
          user_id: userId,
          count: 0,
          total_value: 0,
        };
      }
      acc[userId].count++;
      acc[userId].total_value += lead.price || 0;
      return acc;
    }, {});

    // Leads ganhos e perdidos
    const wonLeads = allLeads.filter(lead => lead.status_id === 142).length;
    const lostLeads = allLeads.filter(lead => lead.status_id === 143).length;

    // Taxa de conversão
    const conversionRate = totalLeads > 0 ? (wonLeads / totalLeads) * 100 : 0;

    const metrics = {
      total_leads: totalLeads,
      total_value: totalValue,
      leads_by_status: Object.values(leadsByStatus),
      leads_by_user: Object.values(leadsByUser),
      won_leads: wonLeads,
      lost_leads: lostLeads,
      conversion_rate: conversionRate,
      filters_applied: {
        pipeline_ids: pipelineIds,
        tags,
        responsible_user_id: responsibleUserId,
        dispositivo,
        servico,
        created_from: createdFrom,
        created_to: createdTo,
      },
      leads: allLeads, // Retornar leads para outras análises
    };

    return NextResponse.json(metrics);
  } catch (error: any) {
    console.error('❌ [KOMMO FILTERED METRICS] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar métricas filtradas' },
      { status: 500 }
    );
  }
}
