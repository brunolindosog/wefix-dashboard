'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar } from 'lucide-react';

interface VendasPorDiaChartProps {
  vendas: any[];
  os: any[];
}

export default function VendasPorDiaChart({ vendas, os }: VendasPorDiaChartProps) {
  const dadosPorDia = useMemo(() => {
    // Agrupar vendas e OS por dia
    const mapaVendas: Record<string, { vendas: number; valorVendas: number; os: number; valorOS: number }> = {};

    // Processar vendas
    vendas.forEach((venda) => {
      const data = venda.data || venda.data_venda;
      if (!data) return;
      
      if (!mapaVendas[data]) {
        mapaVendas[data] = { vendas: 0, valorVendas: 0, os: 0, valorOS: 0 };
      }
      
      mapaVendas[data].vendas += 1;
      mapaVendas[data].valorVendas += parseFloat(venda.valor_total || '0');
    });

    // Processar OS (pela data_saida)
    os.forEach((ordem) => {
      const data = ordem.data_saida || ordem.data_entrada || ordem.data;
      if (!data) return;
      
      if (!mapaVendas[data]) {
        mapaVendas[data] = { vendas: 0, valorVendas: 0, os: 0, valorOS: 0 };
      }
      
      mapaVendas[data].os += 1;
      mapaVendas[data].valorOS += parseFloat(ordem.valor_total || '0');
    });

    // Converter para array e ordenar por data
    const dados = Object.entries(mapaVendas)
      .map(([data, valores]) => ({
        data,
        dia: new Date(data).getDate(),
        vendas: valores.vendas,
        valorVendas: valores.valorVendas,
        os: valores.os,
        valorOS: valores.valorOS,
        total: valores.valorVendas + valores.valorOS,
      }))
      .sort((a, b) => a.data.localeCompare(b.data));

    return dados;
  }, [vendas, os]);

  const totalVendas = dadosPorDia.reduce((sum, d) => sum + d.vendas, 0);
  const totalOS = dadosPorDia.reduce((sum, d) => sum + d.os, 0);
  const totalValor = dadosPorDia.reduce((sum, d) => sum + d.total, 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">Dia {label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-semibold">{entry.name}:</span> {entry.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Faturamento por Dia
        </CardTitle>
        <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
          <span>Total Vendas: {totalVendas}</span>
          <span>Total OS: {totalOS}</span>
          <span>Total: R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
        </div>
      </CardHeader>
      <CardContent>
        {dadosPorDia.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhum dado disponível para o período selecionado
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={dadosPorDia}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="dia" 
                label={{ value: 'Dia do Mês', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                label={{ value: 'Faturamento (R$)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar 
                dataKey="valorVendas" 
                fill="#3b82f6" 
                name="Vendas"
                stackId="a"
              />
              <Bar 
                dataKey="valorOS" 
                fill="#10b981" 
                name="Ordens de Serviço"
                stackId="a"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
