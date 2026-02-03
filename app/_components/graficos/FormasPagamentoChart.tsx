'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { CreditCard } from 'lucide-react';

interface FormasPagamentoChartProps {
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
  '#14b8a6', // teal
  '#6366f1', // indigo
];

export default function FormasPagamentoChart({ vendas, os }: FormasPagamentoChartProps) {
  const dadosFormasPagamento = useMemo(() => {
    const mapaFormas: Record<string, { valor: number; quantidade: number }> = {};

    // Processar vendas
    vendas.forEach((venda) => {
      if (!venda.pagamentos || !Array.isArray(venda.pagamentos)) return;
      
      venda.pagamentos.forEach((pag: any) => {
        const pagamento = pag.pagamento;
        if (!pagamento) return;
        
        let nomeFormaPagamento = pagamento.nome_forma_pagamento || 'Outros';
        const valor = parseFloat(pagamento.valor || '0');
        
        // Se for crédito, separar por parcelas
        if (nomeFormaPagamento.toLowerCase().includes('crédito') || 
            nomeFormaPagamento.toLowerCase().includes('credito')) {
          // Tentar extrair número de parcelas do nome
          const match = nomeFormaPagamento.match(/(\d+)x/i);
          if (match) {
            nomeFormaPagamento = `Crédito ${match[1]}x`;
          } else {
            // Se não encontrou no nome, tentar do campo numero_parcelas
            const parcelas = venda.numero_parcelas || '1';
            if (parseInt(parcelas) > 1) {
              nomeFormaPagamento = `Crédito ${parcelas}x`;
            } else {
              nomeFormaPagamento = 'Crédito à Vista';
            }
          }
        }
        
        if (!mapaFormas[nomeFormaPagamento]) {
          mapaFormas[nomeFormaPagamento] = { valor: 0, quantidade: 0 };
        }
        
        mapaFormas[nomeFormaPagamento].valor += valor;
        mapaFormas[nomeFormaPagamento].quantidade += 1;
      });
    });

    // Processar OS
    os.forEach((ordem) => {
      if (!ordem.pagamentos || !Array.isArray(ordem.pagamentos)) return;
      
      ordem.pagamentos.forEach((pag: any) => {
        const pagamento = pag.pagamento;
        if (!pagamento) return;
        
        let nomeFormaPagamento = pagamento.nome_forma_pagamento || 'Outros';
        const valor = parseFloat(pagamento.valor || '0');
        
        // Se for crédito, separar por parcelas
        if (nomeFormaPagamento.toLowerCase().includes('crédito') || 
            nomeFormaPagamento.toLowerCase().includes('credito')) {
          const match = nomeFormaPagamento.match(/(\d+)x/i);
          if (match) {
            nomeFormaPagamento = `Crédito ${match[1]}x`;
          } else {
            const parcelas = ordem.numero_parcelas || '1';
            if (parseInt(parcelas) > 1) {
              nomeFormaPagamento = `Crédito ${parcelas}x`;
            } else {
              nomeFormaPagamento = 'Crédito à Vista';
            }
          }
        }
        
        if (!mapaFormas[nomeFormaPagamento]) {
          mapaFormas[nomeFormaPagamento] = { valor: 0, quantidade: 0 };
        }
        
        mapaFormas[nomeFormaPagamento].valor += valor;
        mapaFormas[nomeFormaPagamento].quantidade += 1;
      });
    });

    // Converter para array e calcular porcentagem
    const valorTotal = Object.values(mapaFormas).reduce((sum, f) => sum + f.valor, 0);
    
    const dados = Object.entries(mapaFormas)
      .map(([nome, dados]) => ({
        nome,
        valor: dados.valor,
        quantidade: dados.quantidade,
        porcentagem: valorTotal > 0 ? (dados.valor / valorTotal) * 100 : 0,
      }))
      .sort((a, b) => b.valor - a.valor);

    return dados;
  }, [vendas, os]);

  const valorTotal = dadosFormasPagamento.reduce((sum, d) => sum + d.valor, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-bold text-gray-900 dark:text-white mb-2">{data.name}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Valor: <span className="font-semibold">{data.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
          </p>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Porcentagem: <span className="font-semibold">{data.payload.porcentagem.toFixed(1)}%</span>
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
          <CreditCard className="h-5 w-5" />
          Formas de Pagamento
        </CardTitle>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Total: R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </div>
      </CardHeader>
      <CardContent>
        {dadosFormasPagamento.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhum dado de pagamento disponível
          </div>
        ) : (
          <div className="space-y-6">
            {/* Gráfico de Pizza */}
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosFormasPagamento}
                  dataKey="valor"
                  nameKey="nome"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ nome, porcentagem }) => `${nome}: ${porcentagem.toFixed(1)}%`}
                >
                  {dadosFormasPagamento.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Tabela Detalhada */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-2 text-left">Forma de Pagamento</th>
                    <th className="px-4 py-2 text-right">Quantidade</th>
                    <th className="px-4 py-2 text-right">Valor</th>
                    <th className="px-4 py-2 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {dadosFormasPagamento.map((forma, index) => (
                    <tr key={index} className="border-t dark:border-gray-700">
                      <td className="px-4 py-2 flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded" 
                          style={{ backgroundColor: CORES[index % CORES.length] }}
                        />
                        {forma.nome}
                      </td>
                      <td className="px-4 py-2 text-right">{forma.quantidade}</td>
                      <td className="px-4 py-2 text-right">
                        R$ {forma.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {forma.porcentagem.toFixed(1)}%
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
