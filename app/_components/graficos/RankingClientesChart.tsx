'use client';

import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { Users, Trophy } from 'lucide-react';

interface RankingClientesChartProps {
  vendas: any[];
  os: any[];
}

const CORES = [
  '#FFD700', // Ouro - 1º lugar
  '#C0C0C0', // Prata - 2º lugar
  '#CD7F32', // Bronze - 3º lugar
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#14b8a6', '#6366f1',
];

type VisualizacaoType = 'quantidade' | 'faturamento' | 'lucro';

export default function RankingClientesChart({ vendas, os }: RankingClientesChartProps) {
  const [visualizacao, setVisualizacao] = useState<VisualizacaoType>('faturamento');

  const dadosClientes = useMemo(() => {
    const mapaClientes: Record<string, { 
      quantidade: number; 
      faturamento: number; 
      custo: number;
      clienteId: string;
      email?: string;
      telefone?: string;
    }> = {};

    // Processar vendas
    vendas.forEach((venda) => {
      // cliente_id e nome_cliente vêm direto na venda, não em objeto aninhado
      const clienteId = venda.cliente_id;
      const nomeCliente = venda.nome_cliente || 'Cliente sem nome';
      
      if (!clienteId || !nomeCliente) return;
      
      const valorTotal = parseFloat(venda.valor_total || '0');
      const valorCusto = parseFloat(venda.valor_custo || '0');
      
      if (!mapaClientes[nomeCliente]) {
        mapaClientes[nomeCliente] = { 
          quantidade: 0, 
          faturamento: 0, 
          custo: 0,
          clienteId: clienteId,
          email: undefined,
          telefone: undefined,
        };
      }
      
      mapaClientes[nomeCliente].quantidade += 1;
      mapaClientes[nomeCliente].faturamento += valorTotal;
      mapaClientes[nomeCliente].custo += valorCusto;
    });

    // Processar OS
    os.forEach((ordem) => {
      // cliente_id e nome_cliente vêm direto na OS, não em objeto aninhado
      const clienteId = ordem.cliente_id;
      const nomeCliente = ordem.nome_cliente || 'Cliente sem nome';
      
      if (!clienteId || !nomeCliente) return;
      
      const valorTotal = parseFloat(ordem.valor_total || '0');
      const valorCusto = parseFloat(ordem.valor_custo || '0');
      
      if (!mapaClientes[nomeCliente]) {
        mapaClientes[nomeCliente] = { 
          quantidade: 0, 
          faturamento: 0, 
          custo: 0,
          clienteId: clienteId,
          email: undefined,
          telefone: undefined,
        };
      }
      
      mapaClientes[nomeCliente].quantidade += 1;
      mapaClientes[nomeCliente].faturamento += valorTotal;
      mapaClientes[nomeCliente].custo += valorCusto;
    });

    // Converter para array e ordenar pela visualização atual
    const arrayClientes = Object.entries(mapaClientes).map(([nome, dados]) => ({
      nome,
      quantidade: dados.quantidade,
      faturamento: dados.faturamento,
      lucro: dados.faturamento - dados.custo,
      custo: dados.custo,
      clienteId: dados.clienteId,
      email: dados.email,
      telefone: dados.telefone,
      ticketMedio: dados.faturamento / dados.quantidade,
    }));

    // Ordenar baseado na visualização
    arrayClientes.sort((a, b) => b[visualizacao] - a[visualizacao]);

    return arrayClientes;
  }, [vendas, os, visualizacao]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">{data.nome}</p>
          {data.email && (
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">📧 {data.email}</p>
          )}
          {data.telefone && (
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">📱 {data.telefone}</p>
          )}
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Compras: <span className="font-semibold">{data.quantidade}</span>
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Faturamento: <span className="font-semibold">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.faturamento)}</span>
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Ticket Médio: <span className="font-semibold">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.ticketMedio)}</span>
          </p>
          <p className="text-sm font-bold text-green-600 dark:text-green-400">
            Lucro: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.lucro)}
          </p>
        </div>
      );
    }
    return null;
  };

  if (dadosClientes.length === 0) {
    return null;
  }

  const valorExibido = visualizacao === 'quantidade' 
    ? 'quantidade' 
    : visualizacao;

  // Altura dinâmica: 50px por item, mínimo 300px, máximo 1200px
  const alturaGrafico = Math.min(Math.max(dadosClientes.length * 50, 300), 1200);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Ranking de Clientes
            </CardTitle>
            <CardDescription>
              Top clientes que mais contribuem para o faturamento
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
                data={dadosClientes}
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
                  name={visualizacao === 'quantidade' ? 'Compras' : visualizacao === 'faturamento' ? 'Faturamento (R$)' : 'Lucro (R$)'}
                  radius={[0, 4, 4, 0]}
                >
                  {dadosClientes.map((_, index) => (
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
                  <th className="text-left py-2 px-2 font-semibold">Pos</th>
                  <th className="text-left py-2 px-2 font-semibold">Cliente</th>
                  <th className="text-right py-2 px-2 font-semibold">Compras</th>
                  <th className="text-right py-2 px-2 font-semibold">Faturamento</th>
                  <th className="text-right py-2 px-2 font-semibold">Ticket Médio</th>
                  <th className="text-right py-2 px-2 font-semibold">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {dadosClientes.map((cliente, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 px-2">
                      <span className={`font-bold ${index < 3 ? 'text-lg' : ''}`}>
                        {index === 0 && '🥇'}
                        {index === 1 && '🥈'}
                        {index === 2 && '🥉'}
                        {index >= 3 && `${index + 1}º`}
                      </span>
                    </td>
                    <td className="py-2 px-2">
                      <div className="font-medium">{cliente.nome}</div>
                      {cliente.email && (
                        <div className="text-xs text-gray-500">{cliente.email}</div>
                      )}
                    </td>
                    <td className="text-right py-2 px-2">{cliente.quantidade}</td>
                    <td className="text-right py-2 px-2">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cliente.faturamento)}
                    </td>
                    <td className="text-right py-2 px-2 text-blue-600 dark:text-blue-400">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cliente.ticketMedio)}
                    </td>
                    <td className="text-right py-2 px-2 font-semibold text-green-600 dark:text-green-400">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cliente.lucro)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 font-bold">
                  <td className="py-2 px-2" colSpan={2}>TOTAL ({dadosClientes.length} clientes)</td>
                  <td className="text-right py-2 px-2">
                    {dadosClientes.reduce((sum, c) => sum + c.quantidade, 0)}
                  </td>
                  <td className="text-right py-2 px-2">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosClientes.reduce((sum, c) => sum + c.faturamento, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2 text-blue-600 dark:text-blue-400">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosClientes.reduce((sum, c) => sum + c.faturamento, 0) / dadosClientes.reduce((sum, c) => sum + c.quantidade, 0)
                    )}
                  </td>
                  <td className="text-right py-2 px-2 text-green-600 dark:text-green-400">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      dadosClientes.reduce((sum, c) => sum + c.lucro, 0)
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
