import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pipelineId = searchParams.get('pipeline_id');
    const responsibleUserId = searchParams.get('responsible_user_id');
    const dispositivo = searchParams.get('dispositivo');
    const servico = searchParams.get('servico');
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    
    console.log('📞 [KOMMO LEADS] Buscando leads...', { 
      pipelineId, 
      responsibleUserId,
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

    if (pipelineId) {
      params.append('filter[pipeline_id]', pipelineId);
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
    let hasMore = true;

    // Buscar todas as páginas
    while (hasMore && page <= 10) { // limitar a 10 páginas = 2500 leads max
      params.set('page', page.toString());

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
      
      allLeads = allLeads.concat(leads);
      
      console.log(`✅ [KOMMO LEADS] Página ${page}: ${leads.length} leads`);

      // Verificar se há próxima página
      if (data._links?.next) {
        page++;
      } else {
        hasMore = false;
      }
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
