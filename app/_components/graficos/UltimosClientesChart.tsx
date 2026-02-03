'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/_components/ui/card';
import { Clock, User, ShoppingCart, Wrench } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface UltimosClientesChartProps {
  vendas: any[];
  os: any[];
}

export default function UltimosClientesChart({ vendas, os }: UltimosClientesChartProps) {
  const ultimasTransacoes = useMemo(() => {
    const transacoes: any[] = [];

    // Adicionar vendas
    vendas.forEach((venda) => {
      // cliente_id e nome_cliente vêm direto na venda
      const clienteId = venda.cliente_id;
      const nomeCliente = venda.nome_cliente;
      
      if (!clienteId || !nomeCliente) return;
      
      transacoes.push({
        tipo: 'venda',
        data: new Date(venda.data || venda.data_venda),
        clienteNome: nomeCliente,
        clienteEmail: undefined, // API não retorna email na listagem
        clienteTelefone: undefined, // API não retorna telefone na listagem
        valor: parseFloat(venda.valor_total || '0'),
        id: venda.id || venda.venda_id,
      });
    });

    // Adicionar OS
    os.forEach((ordem) => {
      // cliente_id e nome_cliente vêm direto na OS
      const clienteId = ordem.cliente_id;
      const nomeCliente = ordem.nome_cliente;
      
      if (!clienteId || !nomeCliente) return;
      
      transacoes.push({
        tipo: 'os',
        data: new Date(ordem.data_saida || ordem.data_entrada || ordem.data),
        clienteNome: nomeCliente,
        clienteEmail: undefined, // API não retorna email na listagem
        clienteTelefone: undefined, // API não retorna telefone na listagem
        valor: parseFloat(ordem.valor_total || '0'),
        id: ordem.id || ordem.os_id,
      });
    });

    // Ordenar por data (mais recente primeiro)
    transacoes.sort((a, b) => b.data.getTime() - a.data.getTime());

    // Limitar aos 15 mais recentes
    return transacoes.slice(0, 15);
  }, [vendas, os]);

  if (ultimasTransacoes.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-purple-500" />
          Últimos Clientes
        </CardTitle>
        <CardDescription>
          Últimas 15 transações realizadas (vendas e ordens de serviço)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {ultimasTransacoes.map((transacao, index) => (
            <div 
              key={`${transacao.tipo}-${transacao.id}-${index}`}
              className="flex items-start gap-4 p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {/* Ícone e Tipo */}
              <div className="flex-shrink-0">
                {transacao.tipo === 'venda' ? (
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                    <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                    <Wrench className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                )}
              </div>

              {/* Informações do Cliente */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <p className="font-semibold text-gray-900 dark:text-white truncate">
                        {transacao.clienteNome}
                      </p>
                    </div>
                    
                    {transacao.clienteEmail && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 truncate mt-1">
                        📧 {transacao.clienteEmail}
                      </p>
                    )}
                    
                    {transacao.clienteTelefone && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        📱 {transacao.clienteTelefone}
                      </p>
                    )}
                  </div>

                  {/* Valor e Data */}
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-lg text-gray-900 dark:text-white">
                      {new Intl.NumberFormat('pt-BR', { 
                        style: 'currency', 
                        currency: 'BRL' 
                      }).format(transacao.valor)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {format(transacao.data, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                    <div className="mt-1">
                      {transacao.tipo === 'venda' ? (
                        <span className="inline-block px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 rounded">
                          Venda
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded">
                          OS
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {ultimasTransacoes.length === 15 && (
          <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
            Mostrando as 15 transações mais recentes
          </div>
        )}
      </CardContent>
    </Card>
  );
}
