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



      {/* Totais */}

    </div>
  );
}
