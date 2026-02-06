"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { TrendingUp, Users, DollarSign } from 'lucide-react';

interface PipelineStage {
  id: number;
  name: string;
  sort: number;
  color: string;
  type: number; // 0 = not completed, 1 = successfully completed, 2 = unsuccessfully completed
  leadCount: number;
  totalValue: number;
  pipeline_name?: string; // Nome do pipeline (funil)
}

interface PipelineStagesCardsProps {
  stages: PipelineStage[];
  loading?: boolean;
}

export function PipelineStagesCards({ stages, loading }: PipelineStagesCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-3">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stages || stages.length === 0) {
    return (
      <Card className="mb-8">
        <CardContent className="pt-6 text-center text-gray-500">
          Nenhuma etapa encontrada para este funil
        </CardContent>
      </Card>
    );
  }

  // Filtrar apenas etapas ativas (type = 0), excluir sucesso/perda
  const activeStages = stages.filter(s => s.type === 0).sort((a, b) => a.sort - b.sort);

  return (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-[#faba33]" />
        Etapas do Funil
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {activeStages.map((stage, index) => (
          <Card 
            key={stage.id} 
            className="hover:shadow-lg transition-shadow cursor-pointer border-t-4"
            style={{ borderTopColor: stage.color || '#faba33' }}
          >
            <CardHeader className="pb-3">
              {/* Nome do Pipeline */}
              {stage.pipeline_name && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {stage.pipeline_name}
                </div>
              )}
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center justify-between">
                <span className="truncate">{stage.name}</span>
                <span className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                  {index + 1}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Quantidade de Leads */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Users className="h-4 w-4" />
                    <span className="text-xs">Leads</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">
                    {stage.leadCount}
                  </span>
                </div>

                {/* Valor Total */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <DollarSign className="h-4 w-4" />
                    <span className="text-xs">Valor</span>
                  </div>
                  <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(stage.totalValue)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Totais */}
      <Card className="mt-4 bg-gradient-to-r from-[#faba33]/10 to-orange-500/10 border-[#faba33]">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-[#faba33] rounded-lg">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total em Andamento</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {activeStages.reduce((sum, s) => sum + s.leadCount, 0)} leads
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400">Valor Total</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                }).format(activeStages.reduce((sum, s) => sum + s.totalValue, 0))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
