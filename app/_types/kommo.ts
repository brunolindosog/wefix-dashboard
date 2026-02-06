/**
 * Tipos TypeScript para integração com Kommo CRM API v4
 * Documentação: https://www.amocrm.com/developers/content/crm_platform/api-reference
 */

// ============================================
// TIPOS DE PIPELINE E STATUS
// ============================================

export interface KommoPipelineStatus {
  id: number;
  name: string;
  sort: number;
  is_editable: boolean;
  pipeline_id: number;
  color: string;
  type: number; // 0 = regular, 1 = won (142), 2 = lost (143)
  account_id: number;
}

export interface KommoPipeline {
  id: number;
  name: string;
  sort: number;
  is_main: boolean;
  is_unsorted_on: boolean;
  is_archive: boolean;
  account_id: number;
  _embedded: {
    statuses: KommoPipelineStatus[];
  };
}

// ============================================
// TIPOS DE LEAD
// ============================================

export interface KommoCustomFieldValue {
  field_id: number;
  field_name: string;
  field_code: string | null;
  field_type: string;
  values: Array<{
    value: string | number | boolean;
    enum_id?: number;
    enum_code?: string;
  }>;
}

export interface KommoLead {
  id: number;
  name: string;
  price: number;
  responsible_user_id: number;
  group_id: number;
  status_id: number;
  pipeline_id: number;
  loss_reason_id: number | null;
  created_by: number;
  updated_by: number;
  created_at: number; // Unix timestamp
  updated_at: number; // Unix timestamp
  closed_at: number | null; // Unix timestamp
  closest_task_at: number | null;
  is_deleted: boolean;
  custom_fields_values?: KommoCustomFieldValue[];
  score: number | null;
  account_id: number;
  labor_cost: number | null;
  _embedded?: {
    loss_reason?: Array<{
      id: number;
      name: string;
    }>;
    contacts?: Array<{
      id: number;
      is_main: boolean;
    }>;
    companies?: Array<{
      id: number;
    }>;
    tags?: Array<{
      id: number;
      name: string;
    }>;
  };
}

// ============================================
// TIPOS DE USUÁRIO
// ============================================

export interface KommoUser {
  id: number;
  name: string;
  email: string;
  lang: string;
  rights: {
    leads: {
      view: string;
      edit: string;
      add: string;
      delete: string;
      export: string;
    };
  };
  _embedded?: {
    groups?: Array<{
      id: number;
      name: string;
    }>;
  };
}

// ============================================
// RESPOSTAS DA API
// ============================================

export interface KommoApiResponse<T> {
  _page: number;
  _links: {
    self: {
      href: string;
    };
    next?: {
      href: string;
    };
  };
  _embedded: {
    [key: string]: T[];
  };
}

export interface KommoPipelinesResponse {
  _total_items: number;
  _page: number;
  _page_count: number;
  _links: {
    self: {
      href: string;
    };
  };
  _embedded: {
    pipelines: KommoPipeline[];
  };
}

// ============================================
// TIPOS PROCESSADOS PARA O DASHBOARD
// ============================================

export interface ProcessedLead {
  id: number;
  name: string;
  price: number;
  status_id: number;
  status_name: string;
  status_color: string;
  status_type: 'regular' | 'won' | 'lost';
  pipeline_id: number;
  pipeline_name: string;
  responsible_user_id: number;
  responsible_user_name: string;
  created_at: Date;
  updated_at: Date;
  closed_at: Date | null;
  days_in_pipeline: number;
  days_stagnant: number;
  loss_reason?: string;
  tags: string[];
}

export interface KommoDashboardMetrics {
  // KPIs
  total_leads: number;
  total_pipeline_value: number;
  average_ticket: number;
  average_cycle_time: number; // em dias
  
  // Conversão
  won_leads: number;
  lost_leads: number;
  conversion_rate: number;
  
  // Por Status
  leads_by_status: Array<{
    status_id: number;
    status_name: string;
    status_color: string;
    count: number;
    total_value: number;
  }>;
  
  // Por Responsável
  leads_by_user: Array<{
    user_id: number;
    user_name: string;
    count: number;
    total_value: number;
    won_count: number;
    lost_count: number;
    conversion_rate: number;
  }>;
  
  // Leads Estagnados
  stagnant_leads: Array<{
    id: number;
    name: string;
    price: number;
    responsible_user_name: string;
    status_name: string;
    days_stagnant: number;
  }>;
  
  // Motivos de Perda
  loss_reasons: Array<{
    reason: string;
    count: number;
    percentage: number;
  }>;
  
  // Métricas Adicionais (opcionais)
  task_metrics?: KommoTaskMetrics;
  activity_feed?: KommoActivityFeed;
  client_segmentation?: KommoClientSegmentation;
  lead_origin?: KommoLeadOrigin;
}

// ============================================
// TIPOS DE ERRO
// ============================================

export interface KommoApiError {
  status: number;
  title: string;
  type: string;
  detail: string;
  validation_errors?: Record<string, string>[];
}

// ============================================
// TIPOS DE MÉTRICAS ESTENDIDAS
// ============================================

export interface KommoTaskMetrics {
  total_tasks: number;
  overdue_tasks: number;
  completed_today: number;
  pending_today: number;
  tasks_by_user: Array<{
    user_id: number;
    user_name: string;
    total: number;
    overdue: number;
    completed: number;
    completion_rate: number;
  }>;
  overdue_tasks_list: Array<{
    id: number;
    text: string;
    entity_type: string;
    entity_id: number;
    responsible_user_name: string;
    complete_till: Date;
    days_overdue: number;
  }>;
}

export interface KommoClientSegmentation {
  active: number; // 0-90 dias
  warm: number; // 90-180 dias
  inactive: number; // 180+ dias
  by_tag: Array<{
    tag_name: string;
    tag_color: string;
    count: number;
    percentage: number;
  }>;
}

export interface KommoLeadOrigin {
  total_with_tracking: number;
  by_source: Array<{
    source: string; // utm_source
    medium: string; // utm_medium
    campaign: string; // utm_campaign
    count: number;
    total_value: number;
    conversion_rate: number;
  }>;
}

export interface KommoActivityFeed {
  recent_messages: number;
  missed_calls: number;
  links_followed: number;
  activities: Array<{
    id: string;
    type: string;
    type_label: string;
    entity_type: string;
    entity_id: number;
    created_at: Date;
    created_by_name: string;
    description: string;
  }>;
}

// ============================================
// FILTROS DE LEADS
// ============================================

export interface KommoLeadFilters {
  pipeline_id?: number;
  pipeline_ids?: number[]; // Múltiplos funis
  responsible_user_id?: number;
  tags?: number[]; // Array de IDs de tags
  custom_fields?: {
    dispositivo?: string;
    servico?: string;
  };
  created_at?: {
    from?: number; // Unix timestamp
    to?: number; // Unix timestamp
  };
}

