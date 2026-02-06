'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Trophy, Medal } from 'lucide-react';

interface PodiumVendedoresChartProps {
  funcionarios: any[];
}

export default function PodiumVendedoresChart({ funcionarios }: PodiumVendedoresChartProps) {
  // Pegar os 3 melhores vendedores por faturamento TOTAL (vendas + OS)
  const top3Vendedores = useMemo(() => {
    if (!funcionarios || !Array.isArray(funcionarios)) return [];
    
    return funcionarios
      .filter((f: any) => {
        const total = (f.faturamentoTotal || 0);
        return total > 0 && !isNaN(total);
      })
      .sort((a: any, b: any) => {
        const totalA = (a.faturamentoTotal || 0);
        const totalB = (b.faturamentoTotal || 0);
        return totalB - totalA;
      })
      .slice(0, 3);
  }, [funcionarios]);

  console.log('🏆 [PodiumVendedores] Funcionários recebidos:', funcionarios?.length);
  console.log('🏆 [PodiumVendedores] Top 3:', top3Vendedores);

  if (top3Vendedores.length === 0) {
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
          <Trophy className="h-5 w-5 text-yellow-500" />
          Pódio de Vendedores
        </CardTitle>
        <CardDescription>
          Top 3 vendedores por faturamento total (Vendas Normais + Vendas de OS + OS Executadas)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Segundo lugar */}
          {top3Vendedores.length > 1 && (
            <div className="flex flex-col items-center p-4 rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-900 border border-slate-200 dark:border-slate-700 hover:shadow-lg transition-shadow order-2 md:order-1">
              <div className="text-5xl mb-2">{getMedalIcon(1)}</div>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">2º Lugar</span>
              <h3 className="text-lg font-bold text-center text-slate-900 dark:text-white mb-2">
                {top3Vendedores[1].nome}
              </h3>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Vendedores[1].faturamentoTotal || 0)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {top3Vendedores[1].totalVendasNormais || 0} venda(s) + {top3Vendedores[1].totalVendasOS || 0} venda(s) OS + {top3Vendedores[1].totalOSExecutadas || 0} OS exec
              </div>
            </div>
          )}

          {/* Primeiro lugar */}
          {top3Vendedores.length > 0 && (
            <div className="flex flex-col items-center p-6 rounded-lg bg-gradient-to-br from-yellow-100 to-amber-50 dark:from-yellow-900 dark:to-amber-900 border-2 border-yellow-300 dark:border-yellow-700 shadow-lg hover:shadow-xl transition-shadow order-1 md:order-2 md:scale-105">
              <div className="text-6xl mb-3">{getMedalIcon(0)}</div>
              <span className="text-sm font-bold text-yellow-800 dark:text-yellow-200 mb-1 uppercase tracking-wide">🏆 1º Lugar</span>
              <h3 className="text-xl font-bold text-center text-yellow-900 dark:text-yellow-50 mb-2">
                {top3Vendedores[0].nome}
              </h3>
              <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Vendedores[0].faturamentoTotal || 0)}
              </div>
              <div className="text-xs text-yellow-700 dark:text-yellow-400 mt-2 font-semibold">
                {top3Vendedores[0].totalVendasNormais || 0} venda(s) + {top3Vendedores[0].totalVendasOS || 0} venda(s) OS + {top3Vendedores[0].totalOSExecutadas || 0} OS exec
              </div>
            </div>
          )}

          {/* Terceiro lugar */}
          {top3Vendedores.length > 2 && (
            <div className="flex flex-col items-center p-4 rounded-lg bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-900 dark:to-orange-950 border border-orange-200 dark:border-orange-700 hover:shadow-lg transition-shadow order-3 md:order-3">
              <div className="text-5xl mb-2">{getMedalIcon(2)}</div>
              <span className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-1">3º Lugar</span>
              <h3 className="text-lg font-bold text-center text-orange-900 dark:text-orange-100 mb-2">
                {top3Vendedores[2].nome}
              </h3>
              <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(top3Vendedores[2].faturamentoTotal || 0)}
              </div>
              <div className="text-xs text-orange-600 dark:text-orange-500 mt-1">
                {top3Vendedores[2].totalVendasNormais || 0} venda(s) + {top3Vendedores[2].totalVendasOS || 0} venda(s) OS + {top3Vendedores[2].totalOSExecutadas || 0} OS exec
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
