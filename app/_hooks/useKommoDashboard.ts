import { useState, useEffect, useCallback } from 'react';
import { KommoDashboardMetrics } from '@/app/_types/kommo';

interface UseKommoDashboardReturn {
  data: KommoDashboardMetrics | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Hook para gerenciar dados do Dashboard do Kommo CRM
 * 
 * @param autoRefresh - Se true, atualiza automaticamente a cada 5 minutos
 * @returns Dados, loading state, error e função de refresh
 */
export function useKommoDashboard(autoRefresh = false): UseKommoDashboardReturn {
  const [data, setData] = useState<KommoDashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/kommo/dashboard', {
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Erro ao buscar dados do Kommo');
      }

      setData(result.data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      console.error('Erro no useKommoDashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Buscar dados na montagem
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh a cada 5 minutos
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      console.log('♻️ Auto-refresh do Kommo Dashboard');
      fetchData();
    }, 5 * 60 * 1000); // 5 minutos

    return () => clearInterval(interval);
  }, [autoRefresh, fetchData]);

  return {
    data,
    loading,
    error,
    refresh: fetchData,
  };
}
