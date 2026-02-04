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
   * Busca todas as tasks (tarefas)
   */
  static async getTasks(): Promise<any[]> {
    return this.retryWithBackoff(async () => {
      const response = await fetch(`${KOMMO_API_URL}/tasks?limit=250`, {
        headers: this.headers,
        cache: 'no-store',
      });

      if (!response.ok) {
        await this.handleApiError(response);
      }

      const data: any = await response.json();
      return data._embedded?.tasks || [];
    });
  }

  /**
   * Busca events recentes (últimas 100 atividades)
   */
  static async getEvents(): Promise<any[]> {
    return this.retryWithBackoff(async () => {
      const response = await fetch(`${KOMMO_API_URL}/events?limit=100`, {
        headers: this.headers,
        cache: 'no-store',
      });

      if (!response.ok) {
        await this.handleApiError(response);
      }

      const data: any = await response.json();
      return data._embedded?.events || [];
    });
  }

  /**
   * Busca todos os contatos
   */
  static async getContacts(): Promise<any[]> {
    return this.retryWithBackoff(async () => {
      const response = await fetch(`${KOMMO_API_URL}/contacts?limit=250&with=leads`, {
        headers: this.headers,
        cache: 'no-store',
      });

      if (!response.ok) {
        await this.handleApiError(response);
      }

      const data: any = await response.json();
      return data._embedded?.contacts || [];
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
   * Processa tasks e retorna métricas
   */
  static async calculateTaskMetrics(tasks: any[], users: KommoUser[]) {
    const userMap = new Map(users.map(u => [u.id, u.name]));
    const now = Date.now() / 1000; // Unix timestamp em segundos
    const todayStart = new Date().setHours(0, 0, 0, 0) / 1000;
    const todayEnd = new Date().setHours(23, 59, 59, 999) / 1000;

    const tasksByUser = new Map<number, { total: number; overdue: number; completed: number }>();
    const overdueTasksList: any[] = [];

    let totalTasks = 0;
    let overdueTasksCount = 0;
    let completedToday = 0;
    let pendingToday = 0;

    tasks.forEach((task: any) => {
      totalTasks++;
      
      const isCompleted = task.is_completed;
      const isOverdue = !isCompleted && task.complete_till && task.complete_till < now;
      const isDueToday = task.complete_till >= todayStart && task.complete_till <= todayEnd;
      const wasCompletedToday = isCompleted && task.updated_at >= todayStart && task.updated_at <= todayEnd;

      if (isOverdue) {
        overdueTasksCount++;
        const daysOverdue = Math.floor((now - task.complete_till) / 86400);
        overdueTasksList.push({
          id: task.id,
          text: task.text || 'Sem descrição',
          entity_type: task.entity_type || 'lead',
          entity_id: task.entity_id,
          responsible_user_name: userMap.get(task.responsible_user_id) || 'Desconhecido',
          complete_till: new Date(task.complete_till * 1000),
          days_overdue: daysOverdue,
        });
      }

      if (wasCompletedToday) completedToday++;
      if (!isCompleted && isDueToday) pendingToday++;

      // Agrupar por usuário
      if (!tasksByUser.has(task.responsible_user_id)) {
        tasksByUser.set(task.responsible_user_id, { total: 0, overdue: 0, completed: 0 });
      }
      const userStats = tasksByUser.get(task.responsible_user_id)!;
      userStats.total++;
      if (isOverdue) userStats.overdue++;
      if (isCompleted) userStats.completed++;
    });

    return {
      total_tasks: totalTasks,
      overdue_tasks: overdueTasksCount,
      completed_today: completedToday,
      pending_today: pendingToday,
      tasks_by_user: Array.from(tasksByUser.entries()).map(([user_id, stats]) => ({
        user_id,
        user_name: userMap.get(user_id) || 'Desconhecido',
        total: stats.total,
        overdue: stats.overdue,
        completed: stats.completed,
        completion_rate: stats.total > 0 ? (stats.completed / stats.total) * 100 : 0,
      })),
      overdue_tasks_list: overdueTasksList.sort((a, b) => b.days_overdue - a.days_overdue).slice(0, 10),
    };
  }

  /**
   * Processa events e retorna feed de atividades
   */
  static async calculateActivityFeed(events: any[], users: KommoUser[]) {
    const userMap = new Map(users.map(u => [u.id, u.name]));
    
    let recentMessages = 0;
    let missedCalls = 0;
    let linksFollowed = 0;

    const activities = events.slice(0, 20).map((event: any) => {
      const type = event.type || '';
      
      if (type.includes('message')) recentMessages++;
      if (type.includes('missed') || type.includes('talk_missed')) missedCalls++;
      if (type.includes('link')) linksFollowed++;

      return {
        id: event.id || `${event.created_at}-${event.type}`,
        type: event.type,
        type_label: this.getEventLabel(event.type),
        entity_type: event.entity_type || 'lead',
        entity_id: event.entity_id || 0,
        created_at: new Date(event.created_at * 1000),
        created_by_name: userMap.get(event.created_by) || 'Sistema',
        description: '',
      };
    });

    return {
      recent_messages: recentMessages,
      missed_calls: missedCalls,
      links_followed: linksFollowed,
      activities,
    };
  }

  /**
   * Processa contatos e retorna segmentação
   */
  static async calculateClientSegmentation(contacts: any[], processedLeads: ProcessedLead[]) {
    const now = Date.now();
    const days90 = 90 * 24 * 60 * 60 * 1000;
    const days180 = 180 * 24 * 60 * 60 * 1000;

    let active = 0;
    let warm = 0;
    let inactive = 0;

    const tagCounts = new Map<string, { color: string; count: number }>();

    contacts.forEach((contact: any) => {
      const lastInteraction = contact.updated_at * 1000;
      const daysSinceLastInteraction = (now - lastInteraction) / (24 * 60 * 60 * 1000);

      if (daysSinceLastInteraction <= 90) {
        active++;
      } else if (daysSinceLastInteraction <= 180) {
        warm++;
      } else {
        inactive++;
      }

      // Processar tags
      contact._embedded?.tags?.forEach((tag: any) => {
        if (!tagCounts.has(tag.name)) {
          tagCounts.set(tag.name, { color: tag.color || 'CCCCCC', count: 0 });
        }
        tagCounts.get(tag.name)!.count++;
      });
    });

    const totalContacts = contacts.length || 1;
    const byTag = Array.from(tagCounts.entries())
      .map(([tag_name, data]) => ({
        tag_name,
        tag_color: data.color,
        count: data.count,
        percentage: (data.count / totalContacts) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      active,
      warm,
      inactive,
      by_tag: byTag,
    };
  }

  /**
   * Calcula origem dos leads (UTM tracking)
   */
  static calculateLeadOrigin(processedLeads: ProcessedLead[]) {
    // Por enquanto retorna dados mock pois precisaríamos de custom fields para UTM
    // Em implementação futura, buscar campos personalizados utm_source, utm_medium, utm_campaign
    
    const bySource: any[] = [];
    let totalWithTracking = 0;

    // Agrupar leads por tags como proxy temporário
    const sourceMap = new Map<string, { count: number; total_value: number; won: number; total: number }>();
    
    processedLeads.forEach(lead => {
      const source = lead.tags[0] || 'Direto';
      if (!sourceMap.has(source)) {
        sourceMap.set(source, { count: 0, total_value: 0, won: 0, total: 0 });
      }
      const data = sourceMap.get(source)!;
      data.count++;
      data.total_value += lead.price;
      data.total++;
      if (lead.status_type === 'won') data.won++;
      totalWithTracking++;
    });

    Array.from(sourceMap.entries()).forEach(([source, data]) => {
      bySource.push({
        source,
        medium: 'unknown',
        campaign: 'unknown',
        count: data.count,
        total_value: data.total_value,
        conversion_rate: data.total > 0 ? (data.won / data.total) * 100 : 0,
      });
    });

    return {
      total_with_tracking: totalWithTracking,
      by_source: bySource.sort((a, b) => b.total_value - a.total_value).slice(0, 10),
    };
  }

  /**
   * Retorna label legível para tipo de evento
   */
  private static getEventLabel(type: string): string {
    const labels: Record<string, string> = {
      'incoming_chat_message': 'Mensagem Recebida',
      'outgoing_chat_message': 'Mensagem Enviada',
      'talk_missed_event': 'Chamada Perdida',
      'link_followed': 'Link Clicado',
      'lead_added': 'Lead Criado',
      'lead_status_changed': 'Status Alterado',
      'note_added': 'Nota Adicionada',
    };
    return labels[type] || type;
  }

  /**
   * Método principal: busca todos os dados e retorna métricas processadas
   */
  static async getDashboardData(): Promise<KommoDashboardMetrics> {
    try {
      console.log('🔄 Buscando dados do Kommo CRM...');
      
      // 1. Buscar todos os dados em paralelo
      const [leads, tasks, events, contacts, users] = await Promise.all([
        this.getLeads(),
        this.getTasks().catch(() => []),
        this.getEvents().catch(() => []),
        this.getContacts().catch(() => []),
        this.getUsers(),
      ]);
      
      console.log(`📊 Dados obtidos: ${leads.length} leads, ${tasks.length} tasks, ${events.length} events, ${contacts.length} contacts`);
      
      // 2. Processar leads
      const processedLeads = await this.processLeads(leads);
      
      // 3. Calcular métricas básicas
      const metrics = this.calculateDashboardMetrics(processedLeads);
      
      // 4. Calcular métricas estendidas
      const taskMetrics = tasks.length > 0 
        ? await this.calculateTaskMetrics(tasks, users)
        : undefined;
      
      const activityFeed = events.length > 0
        ? await this.calculateActivityFeed(events, users)
        : undefined;
      
      const clientSegmentation = contacts.length > 0
        ? await this.calculateClientSegmentation(contacts, processedLeads)
        : undefined;
      
      const leadOrigin = this.calculateLeadOrigin(processedLeads);
      
      const extendedMetrics: KommoDashboardMetrics = {
        ...metrics,
        task_metrics: taskMetrics,
        activity_feed: activityFeed,
        client_segmentation: clientSegmentation,
        lead_origin: leadOrigin,
      };
      
      console.log('✅ Dados do Kommo processados com sucesso');
      return extendedMetrics;
      
    } catch (error) {
      console.error('❌ Erro ao buscar dados do Kommo:', error);
      throw error;
    }
  }
}
