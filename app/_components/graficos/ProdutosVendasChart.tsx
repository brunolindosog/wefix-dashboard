'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Package } from 'lucide-react';

interface ProdutosVendasChartProps {
  vendas: any[];
}

const CORES = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
];

type VisualizacaoType = 'quantidade' | 'faturamento' | 'lucro';

export default function ProdutosVendasChart({ vendas }: ProdutosVendasChartProps) {
  const [visualizacao, setVisualizacao] = useState<VisualizacaoType>('faturamento');

  const dadosProdutos = useMemo(() => {
    const mapaProdutos: Record<string, { 
      quantidade: number; 
      faturamento: number; 
      custo: number;
    }> = {};

    // Processar produtos das vendas
    vendas.forEach((venda) => {
      if (!venda.produtos || !Array.isArray(venda.produtos)) return;
      
      venda.produtos.forEach((item: any) => {
        const produto = item.produto;
        if (!produto) return;
        
        const nome = produto.nome_produto || 'Sem nome';
        const quantidade = parseFloat(produto.quantidade || '0');
        const valorTotal = parseFloat(produto.valor_total || '0');
        const valorCusto = parseFloat(produto.valor_custo || '0') * quantidade;
        
        if (!mapaProdutos[nome]) {
          mapaProdutos[nome] = { quantidade: 0, faturamento: 0, custo: 0 };
        }
        
        mapaProdutos[nome].quantidade += quantidade;
        mapaProdutos[nome].faturamento += valorTotal;
        mapaProdutos[nome].custo += valorCusto;
      });
    });

    // Converter para array e ordenar pela visualização atual
    const arrayProdutos = Object.entries(mapaProdutos).map(([nome, dados]) => ({
      nome,
      quantidade: dados.quantidade,
      faturamento: dados.faturamento,
      lucro: dados.faturamento - dados.custo,
      custo: dados.custo,
    }));

    // Ordenar baseado na visualização
    arrayProdutos.sort((a, b) => b[visualizacao] - a[visualizacao]);

    return arrayProdutos;
  }, [vendas, visualizacao]);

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

  if (dadosProdutos.length === 0) {
    return null;
  }

  const valorExibido = visualizacao === 'quantidade' 
    ? 'quantidade' 
    : visualizacao;

  // Altura dinâmica: 50px por item, mínimo 300px, máximo 1200px
  const alturaGrafico = Math.min(Math.max(dadosProdutos.length * 50, 300), 1200);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-500" />
              Produtos (Vendas)
            </CardTitle>
            <CardDescription>
              Análise completa de produtos vendidos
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
          <div style={{ height: `${alturaGrafico}px` }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dadosProdutos}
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
                  {dadosProdutos.map((_, index) => (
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
                  <th className="text-left py-2 px-2 font-semibold">Produto</th>
                  <th className="text-right py-2 px-2 font-semibold">Qtd</th>
                  <th className="text-right py-2 px-2 font-semibold">Faturamento</th>
                  <th className="text-right py-2 px-2 font-semibold">Custo</th>
                  <th className="text-right py-2 px-2 font-semibold">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {dadosProdutos.map((produto, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 px-2 font-medium">{produto.nome}</td>
                    <td className="text-right py-2 px-2">{produto.quantidade.toFixed(0)}</td>
                    <td className="text-right py-2 px-2">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(produto.faturamento)}
                    </td>
                    <td className="text-right py-2 px-2">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(produto.custo)}
                    </td>
                    <td className="text-right py-2 px-2 font-semibold text-green-600 dark:text-green-400">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(produto.lucro)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 font-bold">
                  <td className="py-2 px-2">TOTAL</td>
                  <td className="text-right py-2 px-2">
                    {dadosProdutos.reduce((sum, p) => sum + p.quantidade, 0).toFixed(0)}
                  </td>
                  <td className="text-right py-2 px-2">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosProdutos.reduce((sum, p) => sum + p.faturamento, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosProdutos.reduce((sum, p) => sum + p.custo, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2 text-green-600 dark:text-green-400">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosProdutos.reduce((sum, p) => sum + p.lucro, 0)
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
