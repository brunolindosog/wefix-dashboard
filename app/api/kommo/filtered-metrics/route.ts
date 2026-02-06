import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pipelineIds = searchParams.getAll('pipeline_id'); // Pegar todos os pipeline_ids
    const consultorId = searchParams.get('responsible_user_id'); // Campo customizado Consultor
    const tagsParam = searchParams.getAll('tags'); // Pegar todas as tags
    const dispositivo = searchParams.get('dispositivo');
    const servico = searchParams.get('servico');
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    
    console.log('📊 [KOMMO FILTERED METRICS] Buscando métricas filtradas...', { 
      pipelineIds, 
      consultorId, // Campo customizado "Consultor"
      tags: tagsParam,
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

    // Adicionar múltiplos pipeline_ids se existirem
    if (pipelineIds.length > 0) {
      // Se houver múltiplos pipelines, buscar de todos (sem filtro específico)
      // e filtrar localmente depois, pois a API Kommo não suporta múltiplos pipeline_ids
      // Alternativamente, podemos buscar de cada pipeline separadamente
      if (pipelineIds.length === 1) {
        leadsParams.append('filter[pipeline_id]', pipelineIds[0]);
      }
      // Se múltiplos pipelines, não adicionar filtro de pipeline (buscar todos)
    }

    // NÃO filtrar por responsible_user_id na API, pois sempre é "We Fix"
    // Vamos filtrar pelo campo customizado "Consultor" localmente

    if (createdFrom) {
      leadsParams.append('filter[created_at][from]', createdFrom);
    }
    if (createdTo) {
      leadsParams.append('filter[created_at][to]', createdTo);
    }

    let allLeads: any[] = [];
    let page = 1;
    let hasMore = true;

    // Buscar todas as páginas de leads
    while (hasMore && page <= 10) {
      leadsParams.set('page', page.toString());

      const kommoUrl = `${KOMMO_API_URL}/leads?${leadsParams.toString()}`;
      console.log(`📞 [KOMMO FILTERED METRICS] Buscando página ${page}:`, kommoUrl);

      const response = await fetch(kommoUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[KOMMO FILTERED METRICS] Erro na resposta:', errorText);
        console.error('[KOMMO FILTERED METRICS] Status:', response.status);
        console.error('[KOMMO FILTERED METRICS] Headers:', Object.fromEntries(response.headers.entries()));
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const responseText = await response.text();
      
      if (!responseText || responseText.trim() === '') {
        console.error('[KOMMO FILTERED METRICS] Resposta vazia da API Kommo');
        throw new Error('API Kommo retornou resposta vazia');
      }

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('[KOMMO FILTERED METRICS] Erro ao fazer parse do JSON:', parseError);
        console.error('[KOMMO FILTERED METRICS] Resposta recebida:', responseText.substring(0, 500));
        throw new Error('Resposta da API Kommo não é um JSON válido');
      }

      const leads = data._embedded?.leads || [];
      
      allLeads = allLeads.concat(leads);
      
      if (data._links?.next) {
        page++;
      } else {
        hasMore = false;
      }
    }

    // Filtrar por tags se especificado
    if (tagsParam && tagsParam.length > 0) {
      const tagIds = tagsParam.map(id => parseInt(id));
      allLeads = allLeads.filter(lead => {
        const leadTags = lead._embedded?.tags || [];
        // Verificar se o lead tem pelo menos uma das tags selecionadas
        return leadTags.some((tag: any) => tagIds.includes(tag.id));
      });
      console.log(`🏷️  [KOMMO FILTERED METRICS] Após filtro de tags: ${allLeads.length} leads`);
    }

    // Filtrar por Consultor (campo customizado) se especificado
    if (consultorId) {
      allLeads = allLeads.filter(lead => {
        const customFields = lead.custom_fields_values || [];
        const consultorField = customFields.find((cf: any) => 
          cf.field_name?.toLowerCase().includes('consultor') ||
          cf.field_code?.toLowerCase().includes('consultor') ||
          cf.field_id === 1386537 // ID específico do campo Consultor
        );
        
        if (!consultorField) return false;
        
        // Verificar se o enum_id do consultor bate
        const hasConsultor = consultorField.values?.some((v: any) => 
          String(v.enum_id) === String(consultorId) || 
          String(v.value).includes(consultorId)
        );
        
        return hasConsultor;
      });
      console.log(`👤 [KOMMO FILTERED METRICS] Após filtro de consultor (${consultorId}): ${allLeads.length} leads`);
    }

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

    // Se temos múltiplos pipelines selecionados, filtrar leads localmente
    if (pipelineIds.length > 1) {
      const pipelineIdNumbers = pipelineIds.map(id => parseInt(id));
      allLeads = allLeads.filter(lead => pipelineIdNumbers.includes(lead.pipeline_id));
      console.log(`📊 [KOMMO FILTERED METRICS] Após filtro de múltiplos pipelines: ${allLeads.length} leads`);
    }

    // Buscar informações dos pipelines para pegar nomes e cores dos status
    let pipelineStatuses: any = {};
    if (pipelineIds.length > 0) {
      try {
        // Buscar informações de cada pipeline selecionado
        for (const pipelineId of pipelineIds) {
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
            // Adicionar status de todos os pipelines
            statuses.forEach((status: any) => {
              pipelineStatuses[status.id] = {
                name: status.name,
                color: status.color,
                pipeline_id: pipelineId,
              };
            });
            console.log(`📋 [KOMMO FILTERED METRICS] ${statuses.length} status do pipeline ${pipelineId} carregados`);
          }
        }
      } catch (err) {
        console.error('⚠️ [KOMMO FILTERED METRICS] Erro ao buscar pipeline:', err);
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
        pipeline_ids: pipelineIds, // Array de IDs dos pipelines
        consultor_id: consultorId, // Campo customizado Consultor
        tags: tagsParam,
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
