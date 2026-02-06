import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pipelineIds = searchParams.getAll('pipeline_id'); // Múltiplos pipelines
    const consultorId = searchParams.get('responsible_user_id'); // Renomeando logicamente - é o ID do consultor (enum)
    const tagsParam = searchParams.getAll('tags'); // Múltiplas tags
    const dispositivo = searchParams.get('dispositivo');
    const servico = searchParams.get('servico');
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    
    console.log('📞 [KOMMO LEADS] Buscando leads...', { 
      pipelineIds, 
      consultorId, // Campo customizado "Consultor"
      tags: tagsParam,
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

    // Se houver apenas um pipeline, adicionar ao filtro da API
    // Se múltiplos, buscar de todos e filtrar localmente
    if (pipelineIds.length === 1) {
      params.append('filter[pipeline_id]', pipelineIds[0]);
    }

    // NÃO filtrar por responsible_user_id na API, pois sempre é "We Fix"
    // Vamos filtrar pelo campo customizado "Consultor" localmente

    // Filtro de data de criação
    if (createdFrom) {
      params.append('filter[created_at][from]', createdFrom);
    }
    if (createdTo) {
      params.append('filter[created_at][to]', createdTo);
    }

    let allLeads: any[] = [];
    let page = 1;
    let hasMore = true;

    // Buscar todas as páginas
    while (hasMore && page <= 10) { // limitar a 10 páginas = 2500 leads max
      params.set('page', page.toString());

      const kommoUrl = `${KOMMO_API_URL}/leads?${params.toString()}`;
      console.log(`📞 [KOMMO LEADS] Buscando página ${page}:`, kommoUrl);

      const response = await fetch(kommoUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[KOMMO LEADS] Erro na resposta:', errorText);
        console.error('[KOMMO LEADS] Status:', response.status);
        console.error('[KOMMO LEADS] Headers:', Object.fromEntries(response.headers.entries()));
        throw new Error(`API Error: ${response.status} - ${errorText}`);
      }

      const responseText = await response.text();
      
      if (!responseText || responseText.trim() === '') {
        console.error('[KOMMO LEADS] Resposta vazia da API Kommo');
        throw new Error('API Kommo retornou resposta vazia');
      }

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('[KOMMO LEADS] Erro ao fazer parse do JSON:', parseError);
        console.error('[KOMMO LEADS] Resposta recebida:', responseText.substring(0, 500));
        throw new Error('Resposta da API Kommo não é um JSON válido');
      }

      const leads = data._embedded?.leads || [];
      
      allLeads = allLeads.concat(leads);
      
      console.log(`✅ [KOMMO LEADS] Página ${page}: ${leads.length} leads`);

      // Verificar se há próxima página
      if (data._links?.next) {
        page++;
      } else {
        hasMore = false;
      }
    }

    // Filtrar por múltiplos pipelines se necessário
    if (pipelineIds.length > 1) {
      const pipelineIdNumbers = pipelineIds.map(id => parseInt(id));
      allLeads = allLeads.filter(lead => pipelineIdNumbers.includes(lead.pipeline_id));
      console.log(`📊 [KOMMO LEADS] Após filtro de múltiplos pipelines: ${allLeads.length} leads`);
    }

    // Filtrar por tags se especificado
    if (tagsParam && tagsParam.length > 0) {
      const tagIds = tagsParam.map(id => parseInt(id));
      allLeads = allLeads.filter(lead => {
        const leadTags = lead._embedded?.tags || [];
        return leadTags.some((tag: any) => tagIds.includes(tag.id));
      });
      console.log(`🏷️  [KOMMO LEADS] Após filtro de tags: ${allLeads.length} leads`);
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
      console.log(`👤 [KOMMO LEADS] Após filtro de consultor (${consultorId}): ${allLeads.length} leads`);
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
    }

    console.log(`✅ [KOMMO LEADS] Total de leads após filtros: ${allLeads.length}`);

    return NextResponse.json({
      _embedded: {
        leads: allLeads
      },
      _page: page,
      total: allLeads.length
    });
  } catch (error: any) {
    console.error('❌ [KOMMO LEADS] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar leads' },
      { status: 500 }
    );
  }
}
