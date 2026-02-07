"use client";

import { useState, useEffect } from 'react';
import { KPIGrid } from '@/app/_components/kommo/KPICards';
import { PipelineSelector } from '@/app/_components/kommo/PipelineSelector';
import { PipelineStagesCards } from '@/app/_components/kommo/PipelineStagesCards';
import { LeadFilters } from '@/app/_components/kommo/LeadFilters';
import { SalesFunnelChart } from '@/app/_components/kommo/SalesFunnelChart';
import { ConversionRateCard } from '@/app/_components/kommo/ConversionRateCard';
import { LossReasonsChart } from '@/app/_components/kommo/LossReasonsChart';
import { StagnantLeadsTable } from '@/app/_components/kommo/StagnantLeadsTable';
import { TasksCard } from '@/app/_components/kommo/TasksCard';
import { ClientSegmentationCard } from '@/app/_components/kommo/ClientSegmentationCard';
import { ActivityFeedCard } from '@/app/_components/kommo/ActivityFeedCard';
import { LeadOriginCard } from '@/app/_components/kommo/LeadOriginCard';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/app/_components/ui/button';
import { KommoLeadFilters } from '@/app/_types/kommo';

interface Pipeline {
  id: number;
  name: string;
  sort: number;
  is_main: boolean;
  is_unsorted_on?: boolean;
  is_archive?: boolean;
  account_id?: number;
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
  const [error, setError] = useState<string | null>(null);
  
  // Filtros selecionados
  const [selectedPipelineIds, setSelectedPipelineIds] = useState<number[]>([]);
  const [selectedPipelines, setSelectedPipelines] = useState<Pipeline[]>([]);
  const [additionalFilters, setAdditionalFilters] = useState<KommoLeadFilters>({});
  
  // Dados filtrados (computados no frontend)
  const [filteredLeads, setFilteredLeads] = useState<any[]>([]);
  const [stagesData, setStagesData] = useState<any[]>([]);
  const [pipelineStats, setPipelineStats] = useState<Record<number, { name: string; count: number; value: number }>>({});
  
  // Dados adicionais do dashboard
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [usersMap, setUsersMap] = useState<Map<number, string>>(new Map());

  // 1. BUSCAR TODOS OS LEADS UMA VEZ SÓ (sem filtros de pipeline/tags)
  useEffect(() => {
    async function fetchAllLeads() {
      setLoadingAllLeads(true);
      try {
        console.log('🔄 Buscando TODOS os leads...');
        
        // Verificar se há dados em cache (localStorage)
        const cachedData = localStorage.getItem('kommo_leads_cache');
        const cacheTimestamp = localStorage.getItem('kommo_leads_cache_timestamp');
        const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos
        
        if (cachedData && cacheTimestamp) {
          const age = Date.now() - parseInt(cacheTimestamp);
          if (age < CACHE_DURATION) {
            console.log('✅ Usando dados do cache (idade:', Math.round(age / 1000), 'segundos)');
            const cached = JSON.parse(cachedData);
            console.log(`📊 [CACHE] Leads no cache: ${cached.leads?.length || 0}`);
            setAllLeads(cached.leads);
            setAllPipelines(cached.pipelines);
            setPipelineStats(cached.stats);
            setLoadingAllLeads(false);
            return;
          } else {
            console.log('⏰ Cache expirado, buscando novos dados...');
          }
        }
        
        // Buscar sem filtros de pipeline para pegar tudo
        const response = await fetch('/api/kommo/leads');
        if (!response.ok) throw new Error('Erro ao buscar leads');
        
        const data = await response.json();
        let leads = data._embedded?.leads || [];
        
        console.log(`✅ Total de leads da API: ${leads.length}`);
        
        // Filtrar leads fechados (closed_at não nulo) e deletados
        const leadsBeforeFilter = leads.length;
        leads = leads.filter((lead: any) => !lead.closed_at && !lead.is_deleted);
        const closedCount = leadsBeforeFilter - leads.length;
        
        console.log(`✅ Leads após remover fechados/deletados: ${leads.length} (removidos: ${closedCount})`);
        console.log(`📊 [DASHBOARD] Definindo allLeads com ${leads.length} leads`);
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
          const pipelineIds = new Set(pipelines.map(p => p.id));
          
          pipelines.forEach((pipeline: Pipeline) => {
            const pipelineLeads = leads.filter((lead: any) => lead.pipeline_id === pipeline.id);
            stats[pipeline.id] = {
              name: pipeline.name,
              count: pipelineLeads.length,
              value: pipelineLeads.reduce((sum: number, lead: any) => sum + (lead.price || 0), 0)
            };
          });
          
          // Verificar leads que não pertencem a nenhum pipeline conhecido
          const leadsWithoutPipeline = leads.filter((lead: any) => !pipelineIds.has(lead.pipeline_id));
          if (leadsWithoutPipeline.length > 0) {
            console.warn(`⚠️ [DASHBOARD] ${leadsWithoutPipeline.length} leads não pertencem a nenhum pipeline conhecido:`, 
              leadsWithoutPipeline.map((l: any) => ({ id: l.id, pipeline_id: l.pipeline_id }))
            );
          }
          
          // Verificar total
          const totalInStats = Object.values(stats).reduce((sum, s) => sum + s.count, 0);
          console.log(`📊 Stats por pipeline:`, stats);
          console.log(`📊 Total de leads nos stats: ${totalInStats}, Total de leads: ${leads.length}, Diferença: ${leads.length - totalInStats}`);
          
          setPipelineStats(stats);
          
          // Salvar no cache
          localStorage.setItem('kommo_leads_cache', JSON.stringify({
            leads,
            pipelines,
            stats
          }));
          localStorage.setItem('kommo_leads_cache_timestamp', Date.now().toString());
          console.log('💾 Dados salvos no cache');
        }
      } catch (error) {
        console.error('❌ Erro ao buscar leads:', error);
        setError(error instanceof Error ? error.message : 'Erro ao buscar leads');
      } finally {
        setLoadingAllLeads(false);
      }
    }

    fetchAllLeads();
  }, []); // Busca uma vez só no início

  // Buscar dados adicionais do dashboard (tasks, activities, etc) e usuários
  useEffect(() => {
    async function fetchDashboardData() {
      setLoadingDashboard(true);
      try {
        const [dashboardResponse, usersResponse] = await Promise.all([
          fetch('/api/kommo/dashboard'),
          fetch('/api/kommo/users')
        ]);
        
        if (dashboardResponse.ok) {
          const result = await dashboardResponse.json();
          if (result.success) {
            setDashboardData(result.data);
          }
        }
        
        if (usersResponse.ok) {
          const usersData = await usersResponse.json();
          const users = usersData.users || usersData._embedded?.users || [];
          const usersMapData = new Map<number, string>();
          users.forEach((user: any) => {
            usersMapData.set(user.id, user.name);
          });
          setUsersMap(usersMapData);
        }
      } catch (error) {
        console.error('Erro ao buscar dados do dashboard:', error);
      } finally {
        setLoadingDashboard(false);
      }
    }
    
    fetchDashboardData();
  }, []);

  // Função para forçar atualização dos dados
  const forceRefresh = () => {
    console.log('🔄 Forçando atualização dos dados...');
    localStorage.removeItem('kommo_leads_cache');
    localStorage.removeItem('kommo_leads_cache_timestamp');
    window.location.reload();
  };

  // Monitorar mudanças no allLeads
  useEffect(() => {
    console.log(`📊 [DASHBOARD] allLeads atualizado: ${allLeads.length} leads`);
    const pipelineIds = new Set(allPipelines.map(p => p.id));
    const leadsWithoutPipeline = allLeads.filter((lead: any) => !pipelineIds.has(lead.pipeline_id));
    const totalInStats = Object.values(pipelineStats).reduce((sum, s) => sum + s.count, 0);
    console.log(`📊 [DASHBOARD] Total nos stats: ${totalInStats}, Leads sem pipeline: ${leadsWithoutPipeline.length}, Diferença: ${allLeads.length - totalInStats}`);
  }, [allLeads, allPipelines, pipelineStats]);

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

    // Filtro: Consultor (campo customizado ID 1386537)
    if (additionalFilters.responsible_user_id) {
      const filterConsultorId = Number(additionalFilters.responsible_user_id);
      const beforeCount = filtered.length;
      filtered = filtered.filter(lead => {
        // Buscar campo customizado "Consultor" (field_id: 1386537)
        const customFields = lead.custom_fields_values || [];
        const consultorField = customFields.find((cf: any) => cf.field_id === 1386537);
        
        if (!consultorField || !consultorField.values || consultorField.values.length === 0) {
          return false; // Lead sem consultor atribuído
        }
        
        // O valor pode vir como enum_id (número) ou value (string com o nome)
        const value = consultorField.values[0];
        const enumId = value?.enum_id ? Number(value.enum_id) : null;
        const valueStr = value?.value;
        
        // Comparar pelo enum_id (preferencial) ou pelo valor string
        if (enumId !== null) {
          return enumId === filterConsultorId;
        }
        
        // Se não tem enum_id, tentar comparar pelo valor string (caso o ID seja o nome)
        // Mas isso não deve acontecer, então retornar false
        return false;
      });
      console.log(`  → Após filtro de consultor (ID: ${filterConsultorId}): ${beforeCount} → ${filtered.length} leads`);
      
      // Debug: mostrar alguns exemplos
      if (filtered.length === 0 && beforeCount > 0) {
        console.log(`  ⚠️ Nenhum lead encontrado. Verificando estrutura do campo...`);
        const sampleLead = allLeads.find((l: any) => {
          const cf = l.custom_fields_values?.find((cf: any) => cf.field_id === 1386537);
          return cf && cf.values && cf.values.length > 0;
        });
        if (sampleLead) {
          const cf = sampleLead.custom_fields_values?.find((cf: any) => cf.field_id === 1386537);
          console.log(`  → Exemplo de campo consultor:`, {
            field_id: cf?.field_id,
            values: cf?.values,
            filter_id: filterConsultorId
          });
        }
      }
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
    console.log('🔧 Filtros alterados:', filters);
    setAdditionalFilters(filters);
    // Filtros serão aplicados automaticamente pelo useEffect acima
  };

  if (loadingAllLeads) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-[60vh]">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-lg">Carregando todos os leads...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-[60vh]">
          <div className="text-center max-w-md p-8 bg-red-50 dark:bg-red-900/20 rounded-lg border-2 border-red-200 dark:border-red-800">
            <AlertCircle className="h-12 w-12 text-red-600 dark:text-red-400 mx-auto mb-4" />
            <div>
              <h3 className="text-lg font-semibold text-red-900 dark:text-red-200 mb-2">
                Erro ao carregar dados
              </h3>
              <p className="text-red-700 dark:text-red-300 mb-4">
                {error}
              </p>
              <Button
                onClick={() => window.location.reload()}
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

  // Calcular métricas dos leads filtrados
  const totalLeads = filteredLeads.length;
  const totalValue = filteredLeads.reduce((sum, lead) => sum + (lead.price || 0), 0);
  const averageTicket = totalLeads > 0 ? totalValue / totalLeads : 0;

  // Preparar dados para o gráfico de funil
  const funnelData = stagesData.map(stage => ({
    status_id: stage.id,
    status_name: stage.name,
    status_color: stage.color,
    count: stage.leadCount,
    total_value: stage.totalValue
  }));

  // Calcular leads ganhos e perdidos (baseado em type: 1=em progresso, 2=ganho, 3=perdido)
  const wonLeads = filteredLeads.filter((lead: any) => {
    const stage = stagesData.find(s => s.id === lead.status_id);
    return stage?.type === 142 || stage?.type === 2; // type 2 = ganho
  }).length;

  const lostLeads = filteredLeads.filter((lead: any) => {
    const stage = stagesData.find(s => s.id === lead.status_id);
    return stage?.type === 143 || stage?.type === 3; // type 3 = perdido
  }).length;

  const conversionRate = (wonLeads + lostLeads) > 0 ? (wonLeads / (wonLeads + lostLeads)) * 100 : 0;

  // Preparar dados de motivos de perda (mock - você pode adicionar isso aos leads mais tarde)
  const lossReasons = [
    { reason: 'Preço alto', count: Math.floor(lostLeads * 0.4), percentage: 40 },
    { reason: 'Não respondeu', count: Math.floor(lostLeads * 0.3), percentage: 30 },
    { reason: 'Comprou concorrente', count: Math.floor(lostLeads * 0.2), percentage: 20 },
    { reason: 'Outros', count: Math.floor(lostLeads * 0.1), percentage: 10 },
  ].filter(r => r.count > 0);

  // Calcular origem dos leads FILTRADOS
  const calculateLeadOrigin = (leads: any[]) => {
    const sourceMap = new Map<string, { count: number; total_value: number; won: number; total: number }>();
    let totalWithTracking = 0;

    leads.forEach((lead: any) => {
      // Tentar pegar origem de tags, custom fields ou metadata
      const tags = lead._embedded?.tags || [];
      const customFields = lead.custom_fields_values || [];
      
      // Buscar campo de origem nos custom fields
      let source = 'Direto';
      const origemField = customFields.find((cf: any) => 
        cf.field_name?.toLowerCase().includes('origem') ||
        cf.field_code?.toLowerCase().includes('origem') ||
        cf.field_name?.toLowerCase().includes('source') ||
        cf.field_code?.toLowerCase().includes('source')
      );
      
      if (origemField?.values?.[0]?.value) {
        source = origemField.values[0].value;
      } else if (tags.length > 0) {
        source = tags[0].name || 'Direto';
      }

      if (!sourceMap.has(source)) {
        sourceMap.set(source, { count: 0, total_value: 0, won: 0, total: 0 });
      }
      
      const data = sourceMap.get(source)!;
      data.count++;
      data.total_value += lead.price || 0;
      data.total++;
      
      // Verificar se é lead ganho
      const stage = stagesData.find(s => s.id === lead.status_id);
      if (stage?.type === 142 || stage?.type === 2) {
        data.won++;
      }
      
      totalWithTracking++;
    });

    const bySource = Array.from(sourceMap.entries()).map(([source, data]) => ({
      source,
      medium: 'unknown',
      campaign: 'unknown',
      count: data.count,
      total_value: data.total_value,
      conversion_rate: data.total > 0 ? (data.won / data.total) * 100 : 0,
    }));

    return {
      total_with_tracking: totalWithTracking,
      by_source: bySource.sort((a, b) => b.total_value - a.total_value).slice(0, 10),
    };
  };

  const leadOriginData = calculateLeadOrigin(filteredLeads);

  // Calcular leads estagnados dos leads FILTRADOS
  const calculateStagnantLeads = (leads: any[], users: Map<number, string>, stages: any[]) => {
    const STAGNANT_DAYS_THRESHOLD = 10;
    const now = Date.now();

    return leads
      .filter((lead: any) => {
        if (!lead.updated_at) return false;
        const updatedAt = typeof lead.updated_at === 'number' 
          ? lead.updated_at * 1000 
          : new Date(lead.updated_at).getTime();
        const daysStagnant = Math.floor((now - updatedAt) / (1000 * 60 * 60 * 24));
        return daysStagnant >= STAGNANT_DAYS_THRESHOLD;
      })
      .sort((a: any, b: any) => {
        const aUpdated = typeof a.updated_at === 'number' 
          ? a.updated_at * 1000 
          : new Date(a.updated_at).getTime();
        const bUpdated = typeof b.updated_at === 'number' 
          ? b.updated_at * 1000 
          : new Date(b.updated_at).getTime();
        const aDays = Math.floor((now - aUpdated) / (1000 * 60 * 60 * 24));
        const bDays = Math.floor((now - bUpdated) / (1000 * 60 * 60 * 24));
        return bDays - aDays;
      })
      .slice(0, 20)
      .map((lead: any) => {
        const updatedAt = typeof lead.updated_at === 'number' 
          ? lead.updated_at * 1000 
          : new Date(lead.updated_at).getTime();
        const daysStagnant = Math.floor((now - updatedAt) / (1000 * 60 * 60 * 24));
        
        // Buscar nome do responsável
        const responsibleUserName = lead.responsible_user_id 
          ? (users.get(lead.responsible_user_id) || `User ${lead.responsible_user_id}`)
          : 'Não atribuído';
        
        // Buscar nome do status
        const status = stages.find(s => s.id === lead.status_id);
        const statusName = status?.name || lead.status_name || `Status ${lead.status_id}`;

        return {
          id: lead.id,
          name: lead.name || 'Sem nome',
          price: lead.price || 0,
          responsible_user_name: responsibleUserName,
          status_name: statusName,
          days_stagnant: daysStagnant,
        };
      });
  };

  const stagnantLeadsData = calculateStagnantLeads(filteredLeads, usersMap, stagesData);

  // Calcular segmentação de clientes dos leads FILTRADOS
  const calculateClientSegmentation = (leads: any[]) => {
    const now = Date.now();
    const days90 = 90 * 24 * 60 * 60 * 1000;
    const days180 = 180 * 24 * 60 * 60 * 1000;

    let active = 0;
    let warm = 0;
    let inactive = 0;

    const tagCounts = new Map<string, { color: string; count: number }>();

    leads.forEach((lead: any) => {
      // Usar updated_at do lead como última interação
      const lastInteraction = lead.updated_at 
        ? (typeof lead.updated_at === 'number' ? lead.updated_at * 1000 : new Date(lead.updated_at).getTime())
        : now;
      const daysSinceLastInteraction = (now - lastInteraction) / (24 * 60 * 60 * 1000);

      if (daysSinceLastInteraction <= 90) {
        active++;
      } else if (daysSinceLastInteraction <= 180) {
        warm++;
      } else {
        inactive++;
      }

      // Processar tags do lead
      const tags = lead._embedded?.tags || [];
      tags.forEach((tag: any) => {
        const tagName = tag.name || 'Sem tag';
        if (!tagCounts.has(tagName)) {
          tagCounts.set(tagName, { color: tag.color || 'CCCCCC', count: 0 });
        }
        tagCounts.get(tagName)!.count++;
      });
    });

    const totalContacts = leads.length || 1;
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
  };

  const clientSegmentationData = calculateClientSegmentation(filteredLeads);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Dashboard Kommo CRM
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Raio-X completo do pipeline de vendas - {allLeads.length} leads carregados
          </p>
        </div>
        
        <Button
          onClick={forceRefresh}
          variant="outline"
          className="flex items-center"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar Dados
        </Button>
      </div>

      {/* NOVO: Estatísticas por Pipeline - SEMPRE VISÍVEL */}
      <div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          📊 Leads por Pipeline (Total: {allLeads.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Object.entries(pipelineStats).map(([pipelineId, stats]) => (
            <div 
              key={pipelineId}
              className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
            >
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                {stats.name}
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.count}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(stats.value)}
              </div>
            </div>
          ))}
          {/* Card para leads sem pipeline */}
          {(() => {
            const pipelineIds = new Set(allPipelines.map(p => p.id));
            const leadsWithoutPipeline = allLeads.filter((lead: any) => !pipelineIds.has(lead.pipeline_id));
            const totalInStats = Object.values(pipelineStats).reduce((sum, s) => sum + s.count, 0);
            const missingLeads = allLeads.length - totalInStats;
            
            if (missingLeads > 0 || leadsWithoutPipeline.length > 0) {
              return (
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg shadow-sm border border-yellow-200 dark:border-yellow-800">
                  <div className="text-sm font-medium text-yellow-600 dark:text-yellow-400 mb-1">
                    ⚠️ Sem Pipeline
                  </div>
                  <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-200">
                    {leadsWithoutPipeline.length}
                  </div>
                  <div className="text-xs text-yellow-500 dark:text-yellow-400 mt-1">
                    Leads sem pipeline conhecido
                  </div>
                </div>
              );
            }
            return null;
          })()}
        </div>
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
        <PipelineStagesCards stages={stagesData} loading={false} />
      )}

      {/* KPIs e Gráficos - Sempre mostrar se houver pipeline selecionado */}
      {selectedPipelineIds.length > 0 && (
        <>
          <KPIGrid metrics={{
            total_leads: totalLeads,
            total_pipeline_value: totalValue,
            average_ticket: averageTicket,
            average_cycle_time: 0,
          }} />

          {/* Resumo dos leads filtrados */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">
                Total de Leads Filtrados
              </div>
              <div className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                {totalLeads}
              </div>
            </div>
            
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <div className="text-sm font-medium text-green-600 dark:text-green-400 mb-1">
                Valor Total
              </div>
              <div className="text-3xl font-bold text-green-900 dark:text-green-100">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(totalValue)}
              </div>
            </div>
            
            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
              <div className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-1">
                Ticket Médio
              </div>
              <div className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(averageTicket)}
              </div>
            </div>
          </div>

          {/* Distribuição por Status */}
          <div className="mt-6 p-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">
              📊 Distribuição por Etapa
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {stagesData
                .filter(stage => stage.leadCount > 0)
                .sort((a, b) => b.leadCount - a.leadCount)
                .map((stage) => (
                  <div 
                    key={stage.id}
                    className="p-4 rounded-lg border"
                    style={{ 
                      borderColor: stage.color,
                      backgroundColor: `${stage.color}10`
                    }}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {stage.name}
                    </div>
                    <div className="text-2xl font-bold" style={{ color: stage.color }}>
                      {stage.leadCount}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(stage.totalValue)}
                    </div>
                    {stage.pipeline_name && (
                      <div className="text-xs text-gray-400 mt-1 truncate">
                        {stage.pipeline_name}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>

          {/* Gráfico de Funil de Vendas */}
          {funnelData.length > 0 && (
            <div className="mt-6">
              <SalesFunnelChart data={funnelData} />
            </div>
          )}

          {/* Grid com Taxa de Conversão e Motivos de Perda */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ConversionRateCard 
              conversionRate={conversionRate}
              wonLeads={wonLeads}
              lostLeads={lostLeads}
            />
            
            {lossReasons.length > 0 && (
              <LossReasonsChart data={lossReasons} />
            )}
          </div>

          {/* Leads Estagnados - Usando leads FILTRADOS */}
          {stagnantLeadsData.length > 0 && (
            <div className="mt-6">
              <StagnantLeadsTable leads={stagnantLeadsData} />
            </div>
          )}

          {/* Tarefas - Mantém dados globais (tasks não são diretamente relacionadas aos leads filtrados) */}
          {dashboardData?.task_metrics && (
            <div className="mt-6">
              <TasksCard metrics={dashboardData.task_metrics} />
            </div>
          )}

          {/* Segmentação de Clientes e Atividades */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Segmentação de Clientes - Usando leads FILTRADOS */}
            {(clientSegmentationData.active > 0 || clientSegmentationData.warm > 0 || clientSegmentationData.inactive > 0) && (
              <ClientSegmentationCard segmentation={clientSegmentationData} />
            )}
            
            {/* Atividades - Mantém dados globais (atividades não estão diretamente nos leads) */}
            {dashboardData?.activity_feed && (
              <ActivityFeedCard feed={dashboardData.activity_feed} />
            )}
          </div>

          {/* Origem de Leads - Usando leads FILTRADOS */}
          {leadOriginData.by_source.length > 0 && (
            <div className="mt-6">
              <LeadOriginCard origin={leadOriginData} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
