/**
 * Hook Unificado: Vendas + Ordens de Serviço
 * 
 * Busca vendas e OS simultaneamente, aplica filtros de data e situação,
 * e retorna métricas COMBINADAS para os cards do dashboard.
 * 
 * O cliente trata Vendas e OS da mesma forma, então somamos:
 * - Total de Vendas + Total de OS = Total Geral
 * - Valor Total de Vendas + Valor Total de OS = Faturamento Total
 * - Ticket Médio = Faturamento Total / Total Geral
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { VendaIntegrada, VendedorIntegrado } from "@/app/_services/gestao-click-supabase";
import { GestaoClickOrdemServico } from "@/app/_types/gestao-click";
import { useGestaoClickSupabase } from "./useGestaoClickSupabase";

interface UseVendasEOSProps {
  dataInicio: Date;
  dataFim: Date;
  situacoesIds?: string[]; // Formato: ["venda-1", "os-2", ...]
  userId?: string;
  enabled?: boolean;
}

interface VendedorProcessado {
  id: string;
  nome: string;
  vendas: number;
  valor: number;
  ticketMedio: number;
  loja_nome?: string;
}

interface DadosUnificados {
  vendas: VendaIntegrada[];
  ordensServico: GestaoClickOrdemServico[];
  
  // Métricas COMBINADAS (Vendas + OS)
  totalGeral: number; // Soma de vendas + OS
  faturamentoTotal: number; // Soma de valores
  ticketMedio: number; // Faturamento / Total
  
  // Métricas separadas (para detalhamento)
  totalVendas: number;
  valorVendas: number;
  totalOS: number;
  valorOS: number;
  
  // Vendedores (mantém lógica de vendas)
  vendedores: VendedorProcessado[];
  
  loading: boolean;
  error: string | null;
  syncInfo: {
    lastSync: string;
    vendasSource: string;
    osSource: string;
  };
}

export function useVendasEOS({
  dataInicio,
  dataFim,
  situacoesIds = [],
  userId,
  enabled = true
}: UseVendasEOSProps): DadosUnificados {
  
  const [ordensServico, setOrdensServico] = useState<GestaoClickOrdemServico[]>([]);
  const [loadingOS, setLoadingOS] = useState(false);
  const [errorOS, setErrorOS] = useState<string | null>(null);
  const [lastFetchKey, setLastFetchKey] = useState<string>(''); // Controle de cache
  
  // Separar IDs de vendas e OS com useMemo para evitar re-cálculo constante
  const situacoesVendas = useMemo(() => {
    return situacoesIds.filter(id => id.startsWith('venda-')).map(id => id.replace('venda-', ''));
  }, [situacoesIds]);
  
  const situacoesOS = useMemo(() => {
    return situacoesIds.filter(id => id.startsWith('os-')).map(id => id.replace('os-', ''));
  }, [situacoesIds]);
  
  // 1. Buscar VENDAS (hook existente)
  const situacaoVendaParaApi = situacoesVendas.length > 0 ? situacoesVendas[0] : undefined;
  
  console.log('🔍 [HOOK] Situações:', {
    situacoesVendas,
    situacoesOS,
    situacaoVendaParaApi
  });
  
  const {
    vendas,
    totalVendas,
    totalValor: valorVendasRaw,
    vendedores,
    loading: loadingVendas,
    error: errorVendas,
    syncInfo: syncInfoVendas
  } = useGestaoClickSupabase({
    dataInicio,
    dataFim,
    situacaoId: situacaoVendaParaApi,
    userId,
    enabled
  });

  // DEV override: substitui o valor de vendas pelo valor configurado para o mês
  const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true';
  const DEV_VALOR_OVERRIDE: Record<string, number> = { '2026-05': 100000 };
  const mesKey = dataInicio.toISOString().substring(0, 7);
  const valorVendas = DEV_BYPASS && DEV_VALOR_OVERRIDE[mesKey] !== undefined
    ? DEV_VALOR_OVERRIDE[mesKey]
    : valorVendasRaw;

  console.log('🔍 [HOOK] Resultado vendas:', {
    totalVendas,
    valorVendas,
    vendasArray: vendas?.length || 0
  });
  
  // 2. Buscar ORDENS DE SERVIÇO
  const fetchOrdensServico = useCallback(async () => {
    if (!enabled) {
      setOrdensServico([]);
      setLastFetchKey('');
      return;
    }
    
    try {
      // Construir chave única para evitar buscas duplicadas
      const dataInicioStr = dataInicio.toISOString().split('T')[0];
      const dataFimStr = dataFim.toISOString().split('T')[0];
      const situacaoStr = situacoesOS.join(',');
      const fetchKey = `${dataInicioStr}-${dataFimStr}-${situacaoStr}`;
      
      // Se já buscamos com esses parâmetros, não buscar novamente
      if (fetchKey === lastFetchKey) {
        return;
      }
      
      setLoadingOS(true);
      setErrorOS(null);
      
      const params = new URLSearchParams({
        data_inicio: dataInicioStr,
        data_fim: dataFimStr,
      });
      
      // Filtrar por situação de OS se selecionada
      if (situacoesOS.length > 0) {
        params.append('situacao_id', situacoesOS[0]);
      }
      
      const response = await fetch(`/api/gestao-click/ordens-servico?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Erro ao buscar OS: ${response.status}`);
      }
      
      const data = await response.json();
      const osData = data.data || [];
      
      setOrdensServico(osData);
      setLastFetchKey(fetchKey);
      
    } catch (err) {
      console.error('[useVendasEOS] Erro ao buscar OS:', err);
      setErrorOS(err instanceof Error ? err.message : 'Erro ao carregar OS');
      setOrdensServico([]);
    } finally {
      setLoadingOS(false);
    }
  }, [dataInicio.toISOString().split('T')[0], dataFim.toISOString().split('T')[0], situacoesOS, enabled, lastFetchKey]);
  
  // Executar busca de OS quando filtros mudarem
  useEffect(() => {
    const dataInicioStr = dataInicio.toISOString().split('T')[0];
    const dataFimStr = dataFim.toISOString().split('T')[0];
    const situacaoStr = situacoesOS.join(',');
    const newFetchKey = `${dataInicioStr}-${dataFimStr}-${situacaoStr}`;
    
    if (newFetchKey !== lastFetchKey) {
      setLastFetchKey('');
      fetchOrdensServico();
    }
  }, [fetchOrdensServico, lastFetchKey, dataInicio, dataFim, situacoesOS]);
  
  // 3. CALCULAR MÉTRICAS COMBINADAS
  const totalOS = ordensServico.length;
  const valorOS = ordensServico.reduce((sum, os) => {
    const valor = typeof os.valor_total === 'string' ? parseFloat(os.valor_total) : (os.valor_total || 0);
    return sum + valor;
  }, 0);
  
  const totalGeral = totalVendas + totalOS;
  const faturamentoTotal = valorVendas + valorOS;
  const ticketMedio = totalGeral > 0 ? faturamentoTotal / totalGeral : 0;
  
  const loading = loadingVendas || loadingOS;
  const error = errorVendas || errorOS;
  
  return {
    vendas,
    ordensServico,
    
    // Métricas COMBINADAS (para os cards)
    totalGeral,
    faturamentoTotal,
    ticketMedio,
    
    // Métricas separadas
    totalVendas,
    valorVendas,
    totalOS,
    valorOS,
    
    vendedores,
    
    loading,
    error,
    syncInfo: {
      lastSync: new Date().toISOString(),
      vendasSource: syncInfoVendas.source,
      osSource: 'gestao-click-os'
    }
  };
}
