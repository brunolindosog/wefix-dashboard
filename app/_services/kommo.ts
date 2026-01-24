/**
 * Serviço de integração com Kommo CRM API v4
 * 
 * Este serviço gerencia todas as chamadas à API do Kommo,
 * incluindo tratamento de paginação, rate limiting e erros.
 */

import {
  KommoLead,
  KommoPipeline,
  KommoUser,
  KommoApiResponse,
  KommoPipelinesResponse,
  KommoApiError,
  ProcessedLead,
  KommoDashboardMetrics,
} from '@/app/_types/kommo';

// ============================================
// CONFIGURAÇÃO
// ============================================

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://api-c.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

const STAGNANT_DAYS_THRESHOLD = 10;
const WON_STATUS_TYPE = 1; // Status type para "Ganho"
const LOST_STATUS_TYPE = 2; // Status type para "Perdido"

// ============================================
// CLASSE DE SERVIÇO
// ============================================

export class KommoService {
  private static headers = {
    'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
    'Content-Type': 'application/json',
  };

  /**
   * Trata erros da API do Kommo
   */
  private static async handleApiError(response: Response): Promise<never> {
    const errorData: KommoApiError = await response.json().catch(() => ({
      status: response.status,
      title: 'Erro desconhecido',
      type: 'unknown_error',
      detail: `Erro ${response.status}`,
    }));

    // Tratamento específico por código de status
    switch (response.status) {
      case 401:
        throw new Error('Token do Kommo expirado ou inválido. Verifique suas credenciais.');
      case 429:
        throw new Error('Limite de requisições excedido. Aguarde alguns momentos e tente novamente.');
      case 404:
        throw new Error('Recurso não encontrado no Kommo.');
      default:
        throw new Error(`Erro ao comunicar com Kommo: ${errorData.detail || errorData.title}`);
    }
  }

  /**
   * Implementa backoff exponencial para rate limiting
   */
  private static async retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    initialDelay = 1000
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        
        // Se for erro 429, aplicar backoff
        if (lastError.message.includes('Limite de requisições')) {
          const delay = initialDelay * Math.pow(2, attempt);
          console.warn(`Aguardando ${delay}ms antes de tentar novamente (tentativa ${attempt + 1}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          // Para outros erros, não tentar novamente
          throw lastError;
        }
      }
    }

    throw lastError!;
  }

  /**
   * Busca todos os pipelines e seus status
   */
  static async getPipelines(): Promise<KommoPipeline[]> {
    return this.retryWithBackoff(async () => {
      console.log('🔍 Kommo: Buscando pipelines...');
      console.log('🔑 URL:', `${KOMMO_API_URL}/leads/pipelines`);
      console.log('🔑 Token presente:', !!KOMMO_ACCESS_TOKEN);
      console.log('🔑 Token (primeiros 20 chars):', KOMMO_ACCESS_TOKEN.substring(0, 20) + '...');
      
      const response = await fetch(`${KOMMO_API_URL}/leads/pipelines`, {
        headers: this.headers,
        next: { revalidate: 3600 }, // Cache de 1 hora
      });

      console.log('📡 Status da resposta:', response.status);
      console.log('📡 Headers da resposta:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Erro na resposta:', errorText);
        await this.handleApiError(response);
      }

      const data: KommoPipelinesResponse = await response.json();
      console.log('✅ Pipelines carregados:', data._embedded.pipelines.length);
      return data._embedded.pipelines;
    });
  }

  /**
   * Busca todos os usuários
   */
  static async getUsers(): Promise<KommoUser[]> {
    return this.retryWithBackoff(async () => {
      const response = await fetch(`${KOMMO_API_URL}/users`, {
        headers: this.headers,
        next: { revalidate: 3600 }, // Cache de 1 hora
      });

      if (!response.ok) {
        await this.handleApiError(response);
      }

      const data: KommoApiResponse<KommoUser> = await response.json();
      return data._embedded.users || [];
    });
  }

  /**
   * Busca todos os leads com paginação automática
   * Importante: A API do Kommo limita a 250 itens por página
   */
  static async getLeads(params?: {
    status_id?: number[];
    responsible_user_id?: number[];
    created_at_from?: number;
    created_at_to?: number;
  }): Promise<KommoLead[]> {
    const allLeads: KommoLead[] = [];
    let page = 1;
    let hasMorePages = true;

    while (hasMorePages) {
      const leads = await this.retryWithBackoff(async () => {
        // Construir query params
        const queryParams = new URLSearchParams({
          page: page.toString(),
          limit: '250',
          with: 'loss_reason,contacts',
        });

        // Adicionar filtros opcionais
        if (params?.status_id) {
          params.status_id.forEach(id => queryParams.append('filter[statuses][0][status_id][]', id.toString()));
        }
        if (params?.responsible_user_id) {
          params.responsible_user_id.forEach(id => queryParams.append('filter[responsible_user_id][]', id.toString()));
        }

        const url = `${KOMMO_API_URL}/leads?${queryParams.toString()}`;
        
        const response = await fetch(url, {
          headers: this.headers,
          cache: 'no-store', // Dados sempre atualizados
        });

        if (!response.ok) {
          await this.handleApiError(response);
        }

        const data: KommoApiResponse<KommoLead> = await response.json();
        const leads = data._embedded.leads || [];
        
        // Verificar se há mais páginas
        hasMorePages = !!data._links.next && leads.length === 250;
        
        return leads;
      });

      allLeads.push(...leads);
      page++;

      // Segurança: limitar a 100 páginas (25.000 leads)
      if (page > 100) {
        console.warn('Limite de 100 páginas atingido. Alguns leads podem não ter sido carregados.');
        break;
      }
    }

    console.log(`✅ Total de ${allLeads.length} leads carregados do Kommo (${page - 1} páginas)`);
    return allLeads;
  }

  /**
   * Processa leads brutos e adiciona informações contextuais
   */
  static async processLeads(leads: KommoLead[]): Promise<ProcessedLead[]> {
    // Buscar pipelines e usuários
    const [pipelines, users] = await Promise.all([
      this.getPipelines(),
      this.getUsers(),
    ]);

    // Criar mapas para lookup rápido
    const pipelineMap = new Map<number, KommoPipeline>();
    const statusMap = new Map<number, { name: string; color: string; type: number; pipeline_id: number }>();
    const userMap = new Map<number, string>();

    pipelines.forEach(pipeline => {
      pipelineMap.set(pipeline.id, pipeline);
      pipeline._embedded.statuses.forEach(status => {
        statusMap.set(status.id, {
          name: status.name,
          color: status.color,
          type: status.type,
          pipeline_id: pipeline.id,
        });
      });
    });

    users.forEach(user => {
      userMap.set(user.id, user.name);
    });

    // Processar cada lead
    const now = Date.now();
    
    return leads.map(lead => {
      const status = statusMap.get(lead.status_id);
      const pipeline = status ? pipelineMap.get(status.pipeline_id) : null;
      const createdAt = new Date(lead.created_at * 1000);
      const updatedAt = new Date(lead.updated_at * 1000);
      const closedAt = lead.closed_at ? new Date(lead.closed_at * 1000) : null;

      // Calcular dias no pipeline
      const endDate = closedAt || new Date(now);
      const daysInPipeline = Math.floor((endDate.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

      // Calcular dias estagnado
      const daysStagnant = Math.floor((now - updatedAt.getTime()) / (1000 * 60 * 60 * 24));

      // Extrair motivo de perda
      const lossReason = lead._embedded?.loss_reason?.[0]?.name;

      // Extrair tags
      const tags = lead._embedded?.tags?.map(tag => tag.name) || [];

      return {
        id: lead.id,
        name: lead.name,
        price: lead.price,
        status_id: lead.status_id,
        status_name: status?.name || 'Desconhecido',
        status_color: status?.color || '#cccccc',
        status_type: status?.type === WON_STATUS_TYPE ? 'won' : status?.type === LOST_STATUS_TYPE ? 'lost' : 'regular',
        pipeline_id: lead.pipeline_id,
        pipeline_name: pipeline?.name || 'Desconhecido',
        responsible_user_id: lead.responsible_user_id,
        responsible_user_name: userMap.get(lead.responsible_user_id) || 'Desconhecido',
        created_at: createdAt,
        updated_at: updatedAt,
        closed_at: closedAt,
        days_in_pipeline: daysInPipeline,
        days_stagnant: daysStagnant,
        loss_reason: lossReason,
        tags,
      };
    });
  }

  /**
   * Calcula métricas do dashboard
   */
  static calculateDashboardMetrics(processedLeads: ProcessedLead[]): KommoDashboardMetrics {
    // Filtrar apenas leads ativos (não ganhos nem perdidos) para pipeline
    const activeLeads = processedLeads.filter(lead => lead.status_type === 'regular');
    const wonLeads = processedLeads.filter(lead => lead.status_type === 'won');
    const lostLeads = processedLeads.filter(lead => lead.status_type === 'lost');

    // KPIs básicos
    const totalLeads = activeLeads.length;
    const totalPipelineValue = activeLeads.reduce((sum, lead) => sum + lead.price, 0);
    const averageTicket = totalLeads > 0 ? totalPipelineValue / totalLeads : 0;

    // Tempo médio de ciclo (apenas para leads ganhos)
    const avgCycleTime = wonLeads.length > 0
      ? wonLeads.reduce((sum, lead) => sum + lead.days_in_pipeline, 0) / wonLeads.length
      : 0;

    // Taxa de conversão
    const totalClosedLeads = wonLeads.length + lostLeads.length;
    const conversionRate = totalClosedLeads > 0 ? (wonLeads.length / totalClosedLeads) * 100 : 0;

    // Agrupar por status
    const leadsByStatus = new Map<number, { status_name: string; status_color: string; count: number; total_value: number }>();
    
    activeLeads.forEach(lead => {
      if (!leadsByStatus.has(lead.status_id)) {
        leadsByStatus.set(lead.status_id, {
          status_name: lead.status_name,
          status_color: lead.status_color,
          count: 0,
          total_value: 0,
        });
      }
      const status = leadsByStatus.get(lead.status_id)!;
      status.count++;
      status.total_value += lead.price;
    });

    // Agrupar por usuário
    const leadsByUser = new Map<number, {
      user_name: string;
      count: number;
      total_value: number;
      won_count: number;
      lost_count: number;
    }>();

    processedLeads.forEach(lead => {
      if (!leadsByUser.has(lead.responsible_user_id)) {
        leadsByUser.set(lead.responsible_user_id, {
          user_name: lead.responsible_user_name,
          count: 0,
          total_value: 0,
          won_count: 0,
          lost_count: 0,
        });
      }
      const user = leadsByUser.get(lead.responsible_user_id)!;
      
      if (lead.status_type === 'regular') {
        user.count++;
        user.total_value += lead.price;
      }
      if (lead.status_type === 'won') user.won_count++;
      if (lead.status_type === 'lost') user.lost_count++;
    });

    // Leads estagnados
    const stagnantLeads = activeLeads
      .filter(lead => lead.days_stagnant >= STAGNANT_DAYS_THRESHOLD)
      .sort((a, b) => b.days_stagnant - a.days_stagnant)
      .slice(0, 20) // Top 20
      .map(lead => ({
        id: lead.id,
        name: lead.name,
        price: lead.price,
        responsible_user_name: lead.responsible_user_name,
        status_name: lead.status_name,
        days_stagnant: lead.days_stagnant,
      }));

    // Motivos de perda
    const lossReasonsMap = new Map<string, number>();
    lostLeads.forEach(lead => {
      const reason = lead.loss_reason || 'Não informado';
      lossReasonsMap.set(reason, (lossReasonsMap.get(reason) || 0) + 1);
    });

    const lossReasons = Array.from(lossReasonsMap.entries())
      .map(([reason, count]) => ({
        reason,
        count,
        percentage: (count / lostLeads.length) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      total_leads: totalLeads,
      total_pipeline_value: totalPipelineValue,
      average_ticket: averageTicket,
      average_cycle_time: avgCycleTime,
      won_leads: wonLeads.length,
      lost_leads: lostLeads.length,
      conversion_rate: conversionRate,
      leads_by_status: Array.from(leadsByStatus.entries()).map(([status_id, data]) => ({
        status_id,
        ...data,
      })),
      leads_by_user: Array.from(leadsByUser.entries()).map(([user_id, data]) => {
        const totalUserClosedLeads = data.won_count + data.lost_count;
        return {
          user_id,
          ...data,
          conversion_rate: totalUserClosedLeads > 0 ? (data.won_count / totalUserClosedLeads) * 100 : 0,
        };
      }),
      stagnant_leads: stagnantLeads,
      loss_reasons: lossReasons,
    };
  }

  /**
   * Método principal: busca todos os dados e retorna métricas processadas
   */
  static async getDashboardData(): Promise<KommoDashboardMetrics> {
    try {
      console.log('🔄 Buscando dados do Kommo CRM...');
      
      // 1. Buscar todos os leads
      const leads = await this.getLeads();
      
      // 2. Processar leads
      const processedLeads = await this.processLeads(leads);
      
      // 3. Calcular métricas
      const metrics = this.calculateDashboardMetrics(processedLeads);
      
      console.log('✅ Dados do Kommo processados com sucesso');
      return metrics;
      
    } catch (error) {
      console.error('❌ Erro ao buscar dados do Kommo:', error);
      throw error;
    }
  }
}
