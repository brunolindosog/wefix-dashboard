'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Settings } from 'lucide-react';

interface ServicosOSChartProps {
  os: any[];
}

const CORES = [
  '#10b981', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1',
  '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444', '#f97316',
];

type VisualizacaoType = 'quantidade' | 'faturamento' | 'lucro';

export default function ServicosOSChart({ os }: ServicosOSChartProps) {
  const [visualizacao, setVisualizacao] = useState<VisualizacaoType>('faturamento');

  const dadosServicos = useMemo(() => {
    const mapaServicos: Record<string, { 
      quantidade: number; 
      faturamento: number; 
      custo: number;
    }> = {};

    // Processar serviços das OS
    os.forEach((ordem) => {
      if (!ordem.servicos || !Array.isArray(ordem.servicos)) return;
      
      ordem.servicos.forEach((item: any) => {
        const servico = item.servico;
        if (!servico) return;
        
        const nome = servico.nome_servico || 'Sem nome';
        const quantidade = parseFloat(servico.quantidade || '0');
        const valorTotal = parseFloat(servico.valor_total || '0');
        const valorCusto = parseFloat(servico.valor_custo || '0') * quantidade;
        
        if (!mapaServicos[nome]) {
          mapaServicos[nome] = { quantidade: 0, faturamento: 0, custo: 0 };
        }
        
        mapaServicos[nome].quantidade += quantidade;
        mapaServicos[nome].faturamento += valorTotal;
        mapaServicos[nome].custo += valorCusto;
      });
    });

    // Converter para array e ordenar pela visualização atual
    const arrayServicos = Object.entries(mapaServicos).map(([nome, dados]) => ({
      nome,
      quantidade: dados.quantidade,
      faturamento: dados.faturamento,
      lucro: dados.faturamento - dados.custo,
      custo: dados.custo,
    }));

    // Ordenar baseado na visualização
    arrayServicos.sort((a, b) => b[visualizacao] - a[visualizacao]);

    return arrayServicos;
  }, [os, visualizacao]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">{data.nome}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Quantidade: <span className="font-semibold">{data.quantidade.toFixed(0)}</span>
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Faturamento: <span className="font-semibold">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.faturamento)}</span>
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Custo: <span className="font-semibold">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.custo)}</span>
          </p>
          <p className="text-sm font-bold text-green-600 dark:text-green-400">
            Lucro: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.lucro)}
          </p>
        </div>
      );
    }
    return null;
  };

  if (dadosServicos.length === 0) {
    return null;
  }

  const valorExibido = visualizacao === 'quantidade' 
    ? 'quantidade' 
    : visualizacao;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-green-500" />
              Serviços/Mão de Obra (Ordens de Serviço)
            </CardTitle>
            <CardDescription>
              Serviços prestados nas ordens de serviço
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant={visualizacao === 'quantidade' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setVisualizacao('quantidade')}
            >
              Quantidade
            </Button>
            <Button
              variant={visualizacao === 'faturamento' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setVisualizacao('faturamento')}
            >
              Faturamento
            </Button>
            <Button
              variant={visualizacao === 'lucro' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setVisualizacao('lucro')}
            >
              Lucro
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Gráfico */}
          <div className="h-[600px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dadosServicos}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 150, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  type="number"
                  tickFormatter={(value) => {
                    if (visualizacao === 'quantidade') {
                      return value.toFixed(0);
                    }
                    return new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }).format(value);
                  }}
                />
                <YAxis 
                  dataKey="nome" 
                  type="category"
                  width={140}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey={valorExibido}
                  name={visualizacao === 'quantidade' ? 'Quantidade' : visualizacao === 'faturamento' ? 'Faturamento (R$)' : 'Lucro (R$)'}
                  radius={[0, 4, 4, 0]}
                >
                  {dadosServicos.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tabela */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2 font-semibold">Serviço</th>
                  <th className="text-right py-2 px-2 font-semibold">Qtd</th>
                  <th className="text-right py-2 px-2 font-semibold">Faturamento</th>
                  <th className="text-right py-2 px-2 font-semibold">Custo</th>
                  <th className="text-right py-2 px-2 font-semibold">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {dadosServicos.map((servico, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 px-2 font-medium">{servico.nome}</td>
                    <td className="text-right py-2 px-2">{servico.quantidade.toFixed(0)}</td>
                    <td className="text-right py-2 px-2">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(servico.faturamento)}
                    </td>
                    <td className="text-right py-2 px-2">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(servico.custo)}
                    </td>
                    <td className="text-right py-2 px-2 font-semibold text-green-600 dark:text-green-400">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(servico.lucro)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 font-bold">
                  <td className="py-2 px-2">TOTAL</td>
                  <td className="text-right py-2 px-2">
                    {dadosServicos.reduce((sum, s) => sum + s.quantidade, 0).toFixed(0)}
                  </td>
                  <td className="text-right py-2 px-2">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosServicos.reduce((sum, s) => sum + s.faturamento, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosServicos.reduce((sum, s) => sum + s.custo, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2 text-green-600 dark:text-green-400">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosServicos.reduce((sum, s) => sum + s.lucro, 0)
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
