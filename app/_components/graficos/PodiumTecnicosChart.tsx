'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Trophy } from 'lucide-react';

interface PodiumTecnicosChartProps {
  funcionarios: any[];
}

export default function PodiumTecnicosChart({ funcionarios }: PodiumTecnicosChartProps) {
  // Pegar os 3 melhores técnicos por faturamento de OS
  const top3Tecnicos = useMemo(() => {
    if (!funcionarios || !Array.isArray(funcionarios)) return [];
    
    return funcionarios
      .filter((f: any) => {
        const faturamento = (f.faturamentoOS || 0);
        return faturamento > 0 && !isNaN(faturamento);
      })
      .sort((a: any, b: any) => {
        const fatA = (a.faturamentoOS || 0);
        const fatB = (b.faturamentoOS || 0);
        return fatB - fatA;
      })
      .slice(0, 3);
  }, [funcionarios]);

  console.log('🔧 [PodiumTecnicos] Funcionários recebidos:', funcionarios?.length);
  console.log('🔧 [PodiumTecnicos] Top 3:', top3Tecnicos);

  if (top3Tecnicos.length === 0) {
    return null;
  }

  const getMedalIcon = (posicao: number) => {
    switch (posicao) {
      case 0: return '🥇';
      case 1: return '🥈';
      case 2: return '🥉';
      default: return '';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-blue-500" />
          Pódio de Técnicos
        </CardTitle>
        <CardDescription>
          Top 3 técnicos por faturamento de ordens de serviço
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Segundo lugar */}
          {top3Tecnicos.length > 1 && (
            <div className="flex flex-col items-center p-4 rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 hover:shadow-lg transition-shadow order-2 md:order-1">
              <div className="text-5xl mb-2">{getMedalIcon(1)}</div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">2º Lugar</span>
              <h3 className="text-lg font-bold text-center text-slate-900 dark:text-white mb-2">
                {top3Tecnicos[1].nome}
              </h3>
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Tecnicos[1].faturamentoOS || 0)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {top3Tecnicos[1].totalOS || 0} OS(s)
              </div>
            </div>
          )}

          {/* Primeiro lugar */}
          {top3Tecnicos.length > 0 && (
            <div className="flex flex-col items-center p-6 rounded-lg bg-gradient-to-br from-blue-100 to-blue-50 dark:from-blue-900 dark:to-blue-950 border-2 border-blue-300 dark:border-blue-700 shadow-lg hover:shadow-xl transition-shadow order-1 md:order-2 md:scale-105">
              <div className="text-6xl mb-3">{getMedalIcon(0)}</div>
              <span className="text-sm font-bold text-blue-800 dark:text-blue-200 mb-1 uppercase tracking-wide">🏆 1º Lugar</span>
              <h3 className="text-xl font-bold text-center text-blue-900 dark:text-blue-50 mb-2">
                {top3Tecnicos[0].nome}
              </h3>
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Tecnicos[0].faturamentoOS || 0)}
              </div>
              <div className="text-xs text-blue-700 dark:text-blue-400 mt-2 font-semibold">
                {top3Tecnicos[0].totalOS || 0} OS(s)
              </div>
            </div>
          )}

          {/* Terceiro lugar */}
          {top3Tecnicos.length > 2 && (
            <div className="flex flex-col items-center p-4 rounded-lg bg-gradient-to-br from-green-100 to-green-50 dark:from-green-900 dark:to-green-950 border border-green-200 dark:border-green-700 hover:shadow-lg transition-shadow order-3 md:order-3">
              <div className="text-5xl mb-2">{getMedalIcon(2)}</div>
              <span className="text-sm font-medium text-green-700 dark:text-green-400 mb-1">3º Lugar</span>
              <h3 className="text-lg font-bold text-center text-green-900 dark:text-green-100 mb-2">
                {top3Tecnicos[2].nome}
              </h3>
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Tecnicos[2].faturamentoOS || 0)}
              </div>
              <div className="text-xs text-green-600 dark:text-green-500 mt-1">
                {top3Tecnicos[2].totalOS || 0} OS(s)
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
