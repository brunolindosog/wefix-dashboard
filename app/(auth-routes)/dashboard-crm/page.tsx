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
  const [selectedPipelineIds, setSelectedPipelineIds] = useState<number[]>([]);
  const [selectedPipelines, setSelectedPipelines] = useState<Pipeline[]>([]);
  const [stagesData, setStagesData] = useState<any[]>([]);
  const [loadingStages, setLoadingStages] = useState(false);
  const [additionalFilters, setAdditionalFilters] = useState<KommoLeadFilters>({});
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [filteredData, setFilteredData] = useState<any>(null); // Dados filtrados
  const [loadingFiltered, setLoadingFiltered] = useState(false); // Loading dos dados filtrados
  
  const { data, loading, error, refresh } = useKommoDashboard(false);

  const handlePipelineChange = (pipelineIds: number[], pipelines: Pipeline[]) => {
    setSelectedPipelineIds(pipelineIds);
    setSelectedPipelines(pipelines);
    setFiltersApplied(false); // Reset quando mudar funil
    setFilteredData(null);
  };

  // Buscar contagem de leads por etapa quando o pipeline ou filtros mudarem
  useEffect(() => {
    if (selectedPipelineIds.length === 0) return;

    async function fetchStagesData() {
      setLoadingStages(true);
      try {
        // Construir query params para múltiplos funis
        const params = new URLSearchParams();
        
        selectedPipelineIds.forEach(id => {
          params.append('pipeline_id', String(id));
        });

        if (additionalFilters.responsible_user_id) {
          params.append('responsible_user_id', additionalFilters.responsible_user_id.toString());
        }

        if (additionalFilters.custom_fields?.dispositivo) {
          params.append('dispositivo', additionalFilters.custom_fields.dispositivo);
        }

        if (additionalFilters.custom_fields?.servico) {
          params.append('servico', additionalFilters.custom_fields.servico);
        }

        if (additionalFilters.created_at?.from) {
          params.append('created_from', additionalFilters.created_at.from.toString());
        }

        if (additionalFilters.created_at?.to) {
          params.append('created_to', additionalFilters.created_at.to.toString());
        }

        const response = await fetch(`/api/kommo/leads?${params.toString()}`);
        
        if (!response.ok) {
          let errorData;
          const contentType = response.headers.get('content-type');
          
          if (contentType && contentType.includes('application/json')) {
            errorData = await response.json();
          } else {
            const textError = await response.text();
            console.error('❌ [ERROR] Resposta não-JSON da API leads:', textError);
            throw new Error(`Erro ${response.status}: ${textError || 'Resposta vazia'}`);
          }
          
          console.error('❌ [ERROR] Erro ao buscar leads:', errorData);
          throw new Error(errorData.error || 'Erro ao buscar leads');
        }
        
        const responseText = await response.text();
        
        if (!responseText || responseText.trim() === '') {
          console.error('❌ [ERROR] Resposta vazia da API leads');
          throw new Error('API de leads retornou resposta vazia');
        }
        
        const data = JSON.parse(responseText);
        const leads = data._embedded?.leads || [];

        // Agrupar leads por status_id
        const stagesMap = new Map<number, { count: number; totalValue: number }>();
        
        leads.forEach((lead: any) => {
          const existing = stagesMap.get(lead.status_id) || { count: 0, totalValue: 0 };
          stagesMap.set(lead.status_id, {
            count: existing.count + 1,
            totalValue: existing.totalValue + (lead.price || 0)
          });
        });

        // Combinar com informações das etapas de todos os pipelines selecionados
        const allStages: any[] = [];
        selectedPipelines.forEach(pipeline => {
          if (pipeline && pipeline._embedded && pipeline._embedded.statuses) {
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
      } catch (error) {
        console.error('Erro ao buscar dados das etapas:', error);
      } finally {
        setLoadingStages(false);
      }
    }

    fetchStagesData();
  }, [selectedPipelineIds, selectedPipelines, additionalFilters]);

  const handleFiltersChange = async (filters: KommoLeadFilters) => {
    setAdditionalFilters(filters);
    setFiltersApplied(true);
    setLoadingFiltered(true);

    try {
      // Construir query params dos filtros
      const params = new URLSearchParams();
      
      // Adicionar múltiplos pipeline_ids
      selectedPipelineIds.forEach(id => {
        params.append('pipeline_id', String(id));
      });
      
      if (filters.responsible_user_id) {
        params.append('responsible_user_id', String(filters.responsible_user_id));
      }
      
      if (filters.tags && filters.tags.length > 0) {
        filters.tags.forEach(tagId => {
          params.append('tags', String(tagId));
        });
      }
      
      if (filters.custom_fields?.dispositivo) {
        params.append('dispositivo', filters.custom_fields.dispositivo);
      }
      
      if (filters.custom_fields?.servico) {
        params.append('servico', filters.custom_fields.servico);
      }
      
      if (filters.created_at?.from) {
        params.append('created_from', String(filters.created_at.from));
      }
      
      if (filters.created_at?.to) {
        params.append('created_to', String(filters.created_at.to));
      }

      // Buscar métricas filtradas
      const response = await fetch(`/api/kommo/filtered-metrics?${params.toString()}`);
      
      if (!response.ok) {
        let errorData;
        const contentType = response.headers.get('content-type');
        
        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json();
        } else {
          const textError = await response.text();
          console.error('❌ [ERROR] Resposta não-JSON da API:', textError);
          throw new Error(`Erro ${response.status}: ${textError || 'Resposta vazia'}`);
        }
        
        console.error('❌ [ERROR] Resposta da API:', errorData);
        throw new Error(errorData.error || 'Erro ao buscar métricas filtradas');
      }
      
      const responseText = await response.text();
      
      if (!responseText || responseText.trim() === '') {
        console.error('❌ [ERROR] Resposta vazia da API');
        throw new Error('API retornou resposta vazia');
      }
      
      const filteredMetrics = JSON.parse(responseText);
      
      console.log('📊 [DEBUG] Resposta da API:', filteredMetrics);
      console.log('📊 [DEBUG] Estrutura:', {
        has_total_leads: 'total_leads' in filteredMetrics,
        has_leads: 'leads' in filteredMetrics,
        total_leads_value: filteredMetrics.total_leads,
        leads_count: filteredMetrics.leads?.length,
      });
      
      // A API retorna os dados diretamente, vamos estruturar para facilitar o uso
      setFilteredData({
        metrics: filteredMetrics,
        leads: filteredMetrics.leads || [],
      });
      
      console.log('✅ Métricas filtradas carregadas!');
    } catch (err) {
      console.error('❌ [ERROR HANDLER] Erro ao buscar métricas filtradas:', err);
      console.error('❌ [ERROR HANDLER] Stack:', err instanceof Error ? err.stack : 'No stack');
      // Em caso de erro, limpar dados filtrados
      setFilteredData(null);
      alert(`Erro ao aplicar filtros: ${err instanceof Error ? err.message : 'Erro desconhecido'}`);
    } finally {
      setLoadingFiltered(false);
    }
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
