"use client";

import { useState, useEffect } from 'react';
import { useKommoDashboard } from '@/app/_hooks/useKommoDashboard';
import { KPIGrid } from '@/app/_components/kommo/KPICards';
import { SalesFunnelChart } from '@/app/_components/kommo/SalesFunnelChart';
import { StagnantLeadsTable } from '@/app/_components/kommo/StagnantLeadsTable';
import { TasksCard } from '@/app/_components/kommo/TasksCard';
import { ClientSegmentationCard } from '@/app/_components/kommo/ClientSegmentationCard';
import { ActivityFeedCard } from '@/app/_components/kommo/ActivityFeedCard';
import { LeadOriginCard } from '@/app/_components/kommo/LeadOriginCard';
import { PipelineSelector } from '@/app/_components/kommo/PipelineSelector';
import { PipelineStagesCards } from '@/app/_components/kommo/PipelineStagesCards';
import { LeadFilters } from '@/app/_components/kommo/LeadFilters';
import { RefreshCw, AlertCircle, Filter } from 'lucide-react';
import { Button } from '@/app/_components/ui/button';
import { KommoLeadFilters } from '@/app/_types/kommo';

interface Pipeline {
  id: number;
  name: string;
  sort: number;
  is_main: boolean;
  _embedded: {
    statuses: Array<{
      id: number;
      name: string;
      sort: number;
      color: string;
      type: number;
    }>;
  };
}

export default function KommoDashboardPage() {
  // Estado para armazenar TODOS os leads (busca única)
  const [allLeads, setAllLeads] = useState<any[]>([]);
  const [allPipelines, setAllPipelines] = useState<Pipeline[]>([]);
  const [loadingAllLeads, setLoadingAllLeads] = useState(true);
  
  // Filtros selecionados
  const [selectedPipelineIds, setSelectedPipelineIds] = useState<number[]>([]);
  const [selectedPipelines, setSelectedPipelines] = useState<Pipeline[]>([]);
  const [additionalFilters, setAdditionalFilters] = useState<KommoLeadFilters>({});
  
  // Dados filtrados (computados no frontend)
  const [filteredLeads, setFilteredLeads] = useState<any[]>([]);
  const [stagesData, setStagesData] = useState<any[]>([]);
  const [pipelineStats, setPipelineStats] = useState<Record<number, { name: string; count: number; value: number }>>({});
  
  const { data, loading, error, refresh } = useKommoDashboard(false);

  // 1. BUSCAR TODOS OS LEADS UMA VEZ SÓ (sem filtros de pipeline/tags)
  useEffect(() => {
    async function fetchAllLeads() {
      setLoadingAllLeads(true);
      try {
        console.log('🔄 Buscando TODOS os leads...');
        
        // Buscar sem filtros de pipeline para pegar tudo
        const response = await fetch('/api/kommo/leads');
        if (!response.ok) throw new Error('Erro ao buscar leads');
        
        const data = await response.json();
        const leads = data._embedded?.leads || [];
        
        console.log(`✅ Total de leads carregados: ${leads.length}`);
        setAllLeads(leads);
        
        // Buscar todos os pipelines
        const pipelinesResponse = await fetch('/api/kommo/pipelines');
        if (pipelinesResponse.ok) {
          const pipelinesData = await pipelinesResponse.json();
          const pipelines = pipelinesData._embedded?.pipelines || [];
          setAllPipelines(pipelines);
          console.log(`✅ Total de pipelines: ${pipelines.length}`);
          
          // Calcular estatísticas por pipeline
          const stats: Record<number, { name: string; count: number; value: number }> = {};
          pipelines.forEach((pipeline: Pipeline) => {
            const pipelineLeads = leads.filter((lead: any) => lead.pipeline_id === pipeline.id);
            stats[pipeline.id] = {
              name: pipeline.name,
              count: pipelineLeads.length,
              value: pipelineLeads.reduce((sum: number, lead: any) => sum + (lead.price || 0), 0)
            };
          });
          setPipelineStats(stats);
          console.log('📊 Stats por pipeline:', stats);
        }
      } catch (error) {
        console.error('❌ Erro ao buscar leads:', error);
      } finally {
        setLoadingAllLeads(false);
      }
    }

    fetchAllLeads();
  }, []); // Busca uma vez só no início

  // 2. APLICAR FILTROS NO FRONTEND sempre que os filtros mudarem
  useEffect(() => {
    console.log('🔄 Aplicando filtros no frontend...', {
      selectedPipelineIds,
      additionalFilters,
      totalLeads: allLeads.length
    });

    let filtered = [...allLeads];

    // Filtro: Pipelines selecionados
    if (selectedPipelineIds.length > 0) {
      filtered = filtered.filter(lead => selectedPipelineIds.includes(lead.pipeline_id));
      console.log(`  → Após filtro de pipeline: ${filtered.length} leads`);
    }

    // Filtro: Usuário responsável
    if (additionalFilters.responsible_user_id) {
      filtered = filtered.filter(lead => lead.responsible_user_id === additionalFilters.responsible_user_id);
      console.log(`  → Após filtro de usuário: ${filtered.length} leads`);
    }

    // Filtro: Tags
    if (additionalFilters.tags && additionalFilters.tags.length > 0) {
      filtered = filtered.filter(lead => {
        const leadTags = lead._embedded?.tags || [];
        return additionalFilters.tags!.some(tagId => 
          leadTags.some((tag: any) => tag.id === tagId)
        );
      });
      console.log(`  → Após filtro de tags: ${filtered.length} leads`);
    }

    // Filtro: Data de criação
    if (additionalFilters.created_at?.from) {
      const fromTimestamp = additionalFilters.created_at.from;
      filtered = filtered.filter(lead => lead.created_at >= fromTimestamp);
      console.log(`  → Após filtro de data inicial: ${filtered.length} leads`);
    }

    if (additionalFilters.created_at?.to) {
      const toTimestamp = additionalFilters.created_at.to;
      filtered = filtered.filter(lead => lead.created_at <= toTimestamp);
      console.log(`  → Após filtro de data final: ${filtered.length} leads`);
    }

    // Filtro: Campos customizados (dispositivo, serviço)
    if (additionalFilters.custom_fields?.dispositivo) {
      const dispositivoValue = additionalFilters.custom_fields.dispositivo.toLowerCase();
      filtered = filtered.filter(lead => {
        const customFields = lead.custom_fields_values || [];
        const dispositivoField = customFields.find((cf: any) => 
          cf.field_name?.toLowerCase().includes('dispositivo') ||
          cf.field_code?.toLowerCase().includes('dispositivo')
        );
        return dispositivoField?.values?.some((v: any) => 
          v.value?.toLowerCase().includes(dispositivoValue)
        );
      });
      console.log(`  → Após filtro de dispositivo: ${filtered.length} leads`);
    }

    if (additionalFilters.custom_fields?.servico) {
      const servicoValue = additionalFilters.custom_fields.servico.toLowerCase();
      filtered = filtered.filter(lead => {
        const customFields = lead.custom_fields_values || [];
        const servicoField = customFields.find((cf: any) => 
          cf.field_name?.toLowerCase().includes('serviço') ||
          cf.field_name?.toLowerCase().includes('servico') ||
          cf.field_code?.toLowerCase().includes('servico')
        );
        return servicoField?.values?.some((v: any) => 
          v.value?.toLowerCase().includes(servicoValue)
        );
      });
      console.log(`  → Após filtro de serviço: ${filtered.length} leads`);
    }

    console.log(`✅ Total após todos os filtros: ${filtered.length} leads`);
    setFilteredLeads(filtered);

    // 3. CALCULAR ESTATÍSTICAS DAS ETAPAS baseado nos leads filtrados
    if (selectedPipelineIds.length > 0 && selectedPipelines.length > 0) {
      const stagesMap = new Map<number, { count: number; totalValue: number }>();
      
      filtered.forEach((lead: any) => {
        const existing = stagesMap.get(lead.status_id) || { count: 0, totalValue: 0 };
        stagesMap.set(lead.status_id, {
          count: existing.count + 1,
          totalValue: existing.totalValue + (lead.price || 0)
        });
      });

      const allStages: any[] = [];
      selectedPipelines.forEach(pipeline => {
        if (pipeline?._embedded?.statuses) {
          pipeline._embedded.statuses.forEach(status => {
            const stageData = stagesMap.get(status.id);
            allStages.push({
              id: status.id,
              name: status.name,
              sort: status.sort,
              color: status.color,
              type: status.type,
              leadCount: stageData?.count || 0,
              totalValue: stageData?.totalValue || 0,
              pipeline_name: pipeline.name
            });
          });
        }
      });

      setStagesData(allStages);
    }
  }, [allLeads, selectedPipelineIds, selectedPipelines, additionalFilters]);

  const handlePipelineChange = (pipelineIds: number[], pipelines: Pipeline[]) => {
    setSelectedPipelineIds(pipelineIds);
    setSelectedPipelines(pipelines);
  };

  const handleFiltersChange = (filters: KommoLeadFilters) => {
    console.log('� Filtros alterados:', filters);
    setAdditionalFilters(filters);
    // Filtros serão aplicados automaticamente pelo useEffect acima
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center">
            <RefreshCw className="h-12 w-12 text-[#faba33] animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              Carregando dados do Kommo CRM...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
          <div className="flex items-start">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-red-900 dark:text-red-200 mb-2">
                Erro ao carregar dados
              </h3>
              <p className="text-red-700 dark:text-red-300 mb-4">
                {error}
              </p>
              <Button
                onClick={refresh}
                variant="outline"
                className="border-red-300 dark:border-red-700 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Dashboard Kommo CRM
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Raio-X completo do pipeline de vendas
          </p>
        </div>
        
        <Button
          onClick={refresh}
          variant="outline"
          className="flex items-center"
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Filtro de Pipeline */}
      <PipelineSelector 
        selectedPipelineIds={selectedPipelineIds}
        onPipelineChange={handlePipelineChange}
      />

      {/* Filtros Avançados */}
      {selectedPipelineIds.length > 0 && (
        <LeadFilters 
          onFiltersChange={handleFiltersChange}
        />
      )}

      {/* Cards de Etapas do Funil */}
      {selectedPipelineIds.length > 0 && (
        <PipelineStagesCards stages={stagesData} loading={loadingStages} />
      )}

      {/* Mensagem antes de aplicar filtros */}
      {selectedPipelineIds.length > 0 && !filtersApplied && (
        <div className="mt-8 p-8 border-2 border-dashed border-gray-300 rounded-lg text-center bg-gray-50/50">
          <Filter className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            Configure os filtros acima
          </h3>
          <p className="text-gray-500">
            Selecione os filtros desejados e clique em "Aplicar Filtros" para visualizar os dados detalhados.
          </p>
        </div>
      )}

      {/* Conteúdo só aparece APÓS aplicar filtros */}
      {selectedPipelineIds.length > 0 && filtersApplied && (
        <>
          {loadingFiltered ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-3 text-lg">Carregando dados filtrados...</span>
            </div>
          ) : filteredData && filteredData.metrics ? (
            <>
              {/* KPIs com dados filtrados */}
              <KPIGrid metrics={{
                total_leads: filteredData.metrics.total_leads || 0,
                total_pipeline_value: filteredData.metrics.total_value || 0,
                average_ticket: filteredData.metrics.total_leads > 0 
                  ? (filteredData.metrics.total_value || 0) / filteredData.metrics.total_leads 
                  : 0,
                average_cycle_time: 0, // TODO: calcular tempo médio do ciclo
              }} />

              {/* Gráfico de Funil com dados filtrados */}
              <div className="mt-8">
                <SalesFunnelChart data={filteredData.metrics.leads_by_status} />
              </div>

              {/* CARDS - Linha 1 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                {/* Tasks - Calcular a partir dos leads filtrados */}
                <TasksCard metrics={{
                  total_tasks: filteredData.leads.filter((l: any) => l.closest_task_at).length,
                  overdue_tasks: filteredData.leads.filter((l: any) => 
                    l.closest_task_at && new Date(l.closest_task_at * 1000) < new Date()
                  ).length,
                  completed_today: 0,
                  pending_today: filteredData.leads.filter((l: any) => {
                    if (!l.closest_task_at) return false;
                    const taskDate = new Date(l.closest_task_at * 1000);
                    const today = new Date();
                    return taskDate.toDateString() === today.toDateString();
                  }).length,
                  tasks_by_user: [],
                  overdue_tasks_list: [],
                }} />
                
                {/* Segmentação de Clientes - Calcular a partir dos leads filtrados */}
                <ClientSegmentationCard segmentation={{
                  active: filteredData.leads.filter((l: any) => {
                    const daysSinceUpdate = Math.floor((Date.now() - l.updated_at * 1000) / (1000 * 60 * 60 * 24));
                    return daysSinceUpdate <= 90;
                  }).length,
                  warm: filteredData.leads.filter((l: any) => {
                    const daysSinceUpdate = Math.floor((Date.now() - l.updated_at * 1000) / (1000 * 60 * 60 * 24));
                    return daysSinceUpdate > 90 && daysSinceUpdate <= 180;
                  }).length,
                  inactive: filteredData.leads.filter((l: any) => {
                    const daysSinceUpdate = Math.floor((Date.now() - l.updated_at * 1000) / (1000 * 60 * 60 * 24));
                    return daysSinceUpdate > 180;
                  }).length,
                  by_tag: [],
                }} />
              </div>

              {/* NOVOS CARDS - Linha 4 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                {/* Atividades Recentes */}
                <ActivityFeedCard feed={{
                  recent_messages: 0,
                  missed_calls: 0,
                  links_followed: 0,
                  activities: filteredData.leads.slice(0, 10).map((lead: any) => ({
                    id: String(lead.id),
                    type: 'lead_updated',
                    type_label: 'Lead Atualizado',
                    entity_type: 'leads',
                    entity_id: lead.id,
                    created_at: new Date(lead.updated_at * 1000),
                    created_by_name: lead.responsible_user_id ? `User ${lead.responsible_user_id}` : 'N/A',
                    description: `Lead "${lead.name}" foi atualizado`,
                  })),
                }} />
                
                {/* Origem de Leads - Mock baseado nos leads filtrados */}
                <LeadOriginCard origin={{
                  total_with_tracking: filteredData.leads.length,
                  by_source: [
                    {
                      source: 'Site',
                      medium: 'organic',
                      campaign: 'Direct',
                      count: Math.floor(filteredData.leads.length * 0.4),
                      total_value: filteredData.metrics.total_value * 0.4,
                      conversion_rate: filteredData.metrics.conversion_rate * 0.9,
                    },
                    {
                      source: 'Indicação',
                      medium: 'referral',
                      campaign: 'Partners',
                      count: Math.floor(filteredData.leads.length * 0.3),
                      total_value: filteredData.metrics.total_value * 0.3,
                      conversion_rate: filteredData.metrics.conversion_rate * 1.2,
                    },
                    {
                      source: 'Redes Sociais',
                      medium: 'social',
                      campaign: 'Facebook Ads',
                      count: Math.floor(filteredData.leads.length * 0.2),
                      total_value: filteredData.metrics.total_value * 0.2,
                      conversion_rate: filteredData.metrics.conversion_rate * 0.8,
                    },
                    {
                      source: 'Outros',
                      medium: 'other',
                      campaign: 'Various',
                      count: Math.floor(filteredData.leads.length * 0.1),
                      total_value: filteredData.metrics.total_value * 0.1,
                      conversion_rate: filteredData.metrics.conversion_rate * 0.7,
                    },
                  ],
                }} />
              </div>

              {/* Tabela de Leads Estagnados - Filtrar leads sem atividade recente */}
              <div className="mt-8">
                <StagnantLeadsTable leads={filteredData.leads
                  .filter((lead: any) => {
                    if (!lead.updated_at) return false;
                    const daysSinceUpdate = Math.floor((Date.now() - lead.updated_at * 1000) / (1000 * 60 * 60 * 24));
                    return daysSinceUpdate > 7;
                  })
                  .slice(0, 20)
                  .map((lead: any) => {
                    const daysSinceUpdate = Math.floor((Date.now() - lead.updated_at * 1000) / (1000 * 60 * 60 * 24));
                    return {
                      id: lead.id,
                      name: lead.name,
                      price: lead.price,
                      responsible_user_name: `User ${lead.responsible_user_id}`,
                      status_name: `Status ${lead.status_id}`,
                      days_stagnant: daysSinceUpdate,
                    };
                  })
                } />
              </div>
            </>
          ) : (
            <div className="mt-8 p-8 border-2 border-dashed border-red-300 rounded-lg text-center bg-red-50/50">
              <p className="text-red-600">Erro ao carregar dados filtrados. Tente novamente.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
