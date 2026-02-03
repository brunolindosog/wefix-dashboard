'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Wrench } from 'lucide-react';

interface ServicosChartProps {
  vendas: any[];
  os: any[];
}

const CORES = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
];

type VisualizacaoType = 'quantidade' | 'faturamento' | 'lucro';

export default function ServicosChart({ vendas, os }: ServicosChartProps) {
  const [visualizacao, setVisualizacao] = useState<VisualizacaoType>('faturamento');

  const dadosServicos = useMemo(() => {
    const mapaServicos: Record<string, { 
      quantidade: number; 
      faturamento: number; 
      custo: number;
    }> = {};

    // Processar serviços das vendas
    vendas.forEach((venda) => {
      if (!venda.servicos || !Array.isArray(venda.servicos)) return;
      
      venda.servicos.forEach((item: any) => {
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

    // Converter para array e calcular lucro
    const dados = Object.entries(mapaServicos)
      .map(([nome, valores]) => ({
        nome: nome.length > 25 ? nome.substring(0, 25) + '...' : nome,
        nomeCompleto: nome,
        quantidade: valores.quantidade,
        faturamento: valores.faturamento,
        lucro: valores.faturamento - valores.custo,
      }))
      .sort((a, b) => {
        if (visualizacao === 'quantidade') return b.quantidade - a.quantidade;
        if (visualizacao === 'faturamento') return b.faturamento - a.faturamento;
        return b.lucro - a.lucro;
      })
      .slice(0, 10); // Top 10

    return dados;
  }, [vendas, os, visualizacao]);

  const getLabel = () => {
    if (visualizacao === 'quantidade') return 'Quantidade';
    if (visualizacao === 'faturamento') return 'Faturamento (R$)';
    return 'Lucro (R$)';
  };

  const formatarValor = (valor: number) => {
    if (visualizacao === 'quantidade') {
      return valor.toFixed(0);
    }
    return `R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5" />
            Top 10 Serviços (Mão de Obra)
          </CardTitle>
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
        {dadosServicos.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhum serviço prestado no período
          </div>
        ) : (
          <div className="space-y-6">
            {/* Gráfico */}
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={dadosServicos} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis type="category" dataKey="nome" width={150} />
                <Tooltip
                  formatter={(value: number) => formatarValor(value)}
                  labelFormatter={(label, payload) => {
                    if (payload && payload[0]) {
                      return payload[0].payload.nomeCompleto;
                    }
                    return label;
                  }}
                />
                <Legend />
                <Bar dataKey={visualizacao} name={getLabel()}>
                  {dadosServicos.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Tabela */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-2 text-left">Serviço</th>
                    <th className="px-4 py-2 text-right">Qtd</th>
                    <th className="px-4 py-2 text-right">Faturamento</th>
                    <th className="px-4 py-2 text-right">Lucro</th>
                  </tr>
                </thead>
                <tbody>
                  {dadosServicos.map((servico, index) => (
                    <tr key={index} className="border-t dark:border-gray-700">
                      <td className="px-4 py-2 flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded" 
                          style={{ backgroundColor: CORES[index % CORES.length] }}
                        />
                        <span title={servico.nomeCompleto}>{servico.nome}</span>
                      </td>
                      <td className="px-4 py-2 text-right">{servico.quantidade.toFixed(0)}</td>
                      <td className="px-4 py-2 text-right">
                        R$ {servico.faturamento.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className={`px-4 py-2 text-right font-semibold ${
                        servico.lucro >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        R$ {servico.lucro.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
