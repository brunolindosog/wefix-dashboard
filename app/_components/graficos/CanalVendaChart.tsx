'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp } from 'lucide-react';

interface CanalVendaChartProps {
  vendas: any[];
  os: any[];
}

const CORES = [
  '#3b82f6', // azul
  '#10b981', // verde
  '#f59e0b', // amarelo
  '#ef4444', // vermelho
  '#8b5cf6', // roxo
  '#ec4899', // rosa
  '#06b6d4', // ciano
  '#f97316', // laranja
];

export default function CanalVendaChart({ vendas, os }: CanalVendaChartProps) {
  const dadosCanais = useMemo(() => {
    const mapaCanais: Record<string, { vendas: number; valorVendas: number; os: number; valorOS: number }> = {};

    // Processar vendas
    vendas.forEach((venda) => {
      const canal = venda.nome_canal_venda || 'Não informado';
      
      if (!mapaCanais[canal]) {
        mapaCanais[canal] = { vendas: 0, valorVendas: 0, os: 0, valorOS: 0 };
      }
      
      mapaCanais[canal].vendas += 1;
      mapaCanais[canal].valorVendas += parseFloat(venda.valor_total || '0');
    });

    // Processar OS
    os.forEach((ordem) => {
      const canal = ordem.nome_canal_venda || 'Não informado';
      
      if (!mapaCanais[canal]) {
        mapaCanais[canal] = { vendas: 0, valorVendas: 0, os: 0, valorOS: 0 };
      }
      
      mapaCanais[canal].os += 1;
      mapaCanais[canal].valorOS += parseFloat(ordem.valor_total || '0');
    });

    // Converter para array e ordenar por valor total
    const dados = Object.entries(mapaCanais)
      .map(([canal, valores]) => ({
        canal: canal.length > 20 ? canal.substring(0, 20) + '...' : canal,
        canalCompleto: canal,
        vendas: valores.vendas,
        valorVendas: valores.valorVendas,
        os: valores.os,
        valorOS: valores.valorOS,
        total: valores.valorVendas + valores.valorOS,
        quantidadeTotal: valores.vendas + valores.os,
      }))
      .sort((a, b) => b.total - a.total);

    return dados;
  }, [vendas, os]);

  const valorTotal = dadosCanais.reduce((sum, d) => sum + d.total, 0);
  const quantidadeTotal = dadosCanais.reduce((sum, d) => sum + d.quantidadeTotal, 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">{data.canalCompleto}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Vendas: <span className="font-semibold">{data.valorVendas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span> ({data.vendas})
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            OS: <span className="font-semibold">{data.valorOS.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span> ({data.os})
          </p>
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Total: {data.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Canal de Venda / Aquisição
        </CardTitle>
        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span>Total Transações: {quantidadeTotal}</span>
          <span>Faturamento: R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
        </div>
      </CardHeader>
      <CardContent>
        {dadosCanais.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhum dado de canal disponível
          </div>
        ) : (
          <div className="space-y-6">
            {/* Gráfico de Barras */}
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={dadosCanais} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  type="number"
                  label={{ value: 'Faturamento (R$)', position: 'insideBottom', offset: -5 }}
                />
                <YAxis 
                  type="category"
                  dataKey="canal"
                  width={150}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey="valorVendas" 
                  name="Vendas"
                  stackId="a"
                >
                  {dadosCanais.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                  ))}
                </Bar>
                <Bar 
                  dataKey="valorOS" 
                  name="Ordens de Serviço"
                  stackId="a"
                  fill="#10b981"
                />
              </BarChart>
            </ResponsiveContainer>

            {/* Tabela Detalhada */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-2 text-left">Canal</th>
                    <th className="px-4 py-2 text-right">Vendas</th>
                    <th className="px-4 py-2 text-right">OS</th>
                    <th className="px-4 py-2 text-right">Total</th>
                    <th className="px-4 py-2 text-right">Faturamento</th>
                    <th className="px-4 py-2 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {dadosCanais.map((canal, index) => (
                    <tr key={index} className="border-t dark:border-gray-700">
                      <td className="px-4 py-2 flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded" 
                          style={{ backgroundColor: CORES[index % CORES.length] }}
                        />
                        <span title={canal.canalCompleto}>{canal.canal}</span>
                      </td>
                      <td className="px-4 py-2 text-right">{canal.vendas}</td>
                      <td className="px-4 py-2 text-right">{canal.os}</td>
                      <td className="px-4 py-2 text-right font-semibold">{canal.quantidadeTotal}</td>
                      <td className="px-4 py-2 text-right">
                        R$ {canal.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {valorTotal > 0 ? ((canal.total / valorTotal) * 100).toFixed(1) : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
