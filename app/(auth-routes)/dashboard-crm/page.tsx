"use client";

import { useKommoDashboard } from '@/app/_hooks/useKommoDashboard';
import { KPIGrid } from '@/app/_components/kommo/KPICards';
import { SalesFunnelChart } from '@/app/_components/kommo/SalesFunnelChart';
import { ConversionRateCard } from '@/app/_components/kommo/ConversionRateCard';
import { StagnantLeadsTable } from '@/app/_components/kommo/StagnantLeadsTable';
import { LossReasonsChart } from '@/app/_components/kommo/LossReasonsChart';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/app/_components/ui/button';

export default function KommoDashboardPage() {
  const { data, loading, error, refresh } = useKommoDashboard(false);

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

      {/* KPIs */}
      <KPIGrid metrics={data} />

      {/* Gráficos - Linha 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2">
          <SalesFunnelChart data={data.leads_by_status} />
        </div>
        <div>
          <ConversionRateCard
            conversionRate={data.conversion_rate}
            wonLeads={data.won_leads}
            lostLeads={data.lost_leads}
          />
        </div>
      </div>

      {/* Gráficos - Linha 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <LossReasonsChart data={data.loss_reasons} />
        
        {/* Card de Performance por Usuário */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Performance por Vendedor
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Top performers do time
            </p>
          </div>
          
          <div className="space-y-3">
            {data.leads_by_user
              .sort((a, b) => b.total_value - a.total_value)
              .slice(0, 5)
              .map((user, index) => (
                <div key={user.user_id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="flex items-center flex-1">
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center mr-3 font-bold text-white
                      ${index === 0 ? 'bg-[#faba33]' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-gray-300'}
                    `}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {user.user_name}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {user.count} leads ativos
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      {user.conversion_rate.toFixed(1)}%
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-400">
                      {user.won_count} ganhos
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Tabela de Leads Estagnados */}
      <div className="mt-8">
        <StagnantLeadsTable leads={data.stagnant_leads} />
      </div>
    </div>
  );
}
