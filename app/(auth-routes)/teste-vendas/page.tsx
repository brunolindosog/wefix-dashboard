'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/_components/ui/select';

interface SituacaoVenda {
  id: string;
  nome: string;
}

interface DadosVendas {
  totalVendas: number;
  valorTotal: number;
  custoTotal: number;
  lucroTotal: number;
  vendas: any[];
}

export default function TesteVendasPage() {
  const [situacoes, setSituacoes] = useState<SituacaoVenda[]>([]);
  const [situacaoSelecionada, setSituacaoSelecionada] = useState<string>('');
  const [dados, setDados] = useState<DadosVendas | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Período fixo para teste
  const dataInicio = '2026-01-01';
  const dataFim = '2026-01-31';

  // Buscar situações disponíveis
  useEffect(() => {
    async function carregarSituacoes() {
      try {
        console.log('📋 Carregando situações...');
        const response = await fetch('/api/gestao-click/sales/situacoes');
        const data = await response.json();
        
        console.log('📋 Situações recebidas:', data);
        setSituacoes(data.data || []);
      } catch (err) {
        console.error('❌ Erro ao carregar situações:', err);
      }
    }
    carregarSituacoes();
  }, []);

  // Buscar vendas quando selecionar situação
  const buscarVendas = async () => {
    if (!situacaoSelecionada) {
      alert('Selecione uma situação');
      return;
    }

    setLoading(true);
    setError(null);
    setDados(null);

    console.log('🔍 INICIANDO BUSCA');
    console.log('📅 Período:', dataInicio, 'até', dataFim);
    console.log('🎯 Situação:', situacaoSelecionada);

    try {
      // 1. Buscar vendas da API
      const url = `/api/gestao-click/vendas-diretas?data_inicio=${dataInicio}&data_fim=${dataFim}&situacao_id=${situacaoSelecionada}`;
      console.log('🌐 URL:', url);

      const response = await fetch(url);
      const resultado = await response.json();

      console.log('✅ Resposta da API:', resultado);

      if (!response.ok) {
        throw new Error(resultado.error || 'Erro ao buscar vendas');
      }

      // 2. Calcular valores
      const vendas = resultado.vendas || [];
      const totalVendas = vendas.length;
      
      let valorTotal = 0;
      let custoTotal = 0;

      vendas.forEach((venda: any) => {
        const valor = parseFloat(venda.valor_total || '0');
        valorTotal += valor;

        // Calcular custo dos produtos
        if (venda.produtos && Array.isArray(venda.produtos)) {
          venda.produtos.forEach((produto: any) => {
            const custo = parseFloat(produto.valor_custo || '0') * produto.quantidade;
            custoTotal += custo;
          });
        }
      });

      const lucroTotal = valorTotal - custoTotal;

      console.log('💰 VALORES CALCULADOS:');
      console.log('  Total Vendas:', totalVendas);
      console.log('  Valor Total:', valorTotal.toFixed(2));
      console.log('  Custo Total:', custoTotal.toFixed(2));
      console.log('  Lucro Total:', lucroTotal.toFixed(2));

      setDados({
        totalVendas,
        valorTotal,
        custoTotal,
        lucroTotal,
        vendas
      });

    } catch (err: any) {
      console.error('❌ ERRO:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">🧪 TESTE - Vendas Reais (Fluxo Limpo)</h1>
          <p className="text-muted-foreground">
            Período: {dataInicio} até {dataFim}
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle>1️⃣ Selecione a Situação</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium mb-2 block">
              Situação da Venda
            </label>
            <Select value={situacaoSelecionada} onValueChange={setSituacaoSelecionada}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma situação" />
              </SelectTrigger>
              <SelectContent>
                {situacoes.map((situacao) => (
                  <SelectItem key={situacao.id} value={situacao.id}>
                    {situacao.nome} (ID: {situacao.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Button onClick={buscarVendas} disabled={loading || !situacaoSelecionada} size="lg">
            {loading ? '⏳ Buscando...' : '🔍 Buscar Vendas'}
          </Button>
        </CardContent>
      </Card>

      {/* Erro */}
      {error && (
        <Card className="border-red-500">
          <CardContent className="pt-6">
            <p className="text-red-500">❌ {error}</p>
          </CardContent>
        </Card>
      )}

      {/* Cards de Resultados */}
      {dados && (
        <>
          <h2 className="text-2xl font-bold">2️⃣ Resultados</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total de Vendas */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">📊 Total de Vendas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{dados.totalVendas}</div>
                <p className="text-sm text-muted-foreground mt-2">
                  Vendas encontradas
                </p>
              </CardContent>
            </Card>

            {/* Faturamento Total */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">💵 Faturamento Total</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  R$ {dados.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Valor total das vendas
                </p>
              </CardContent>
            </Card>

            {/* Custo Total */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">📦 Custo Total</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">
                  R$ {dados.custoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Custo dos produtos
                </p>
              </CardContent>
            </Card>

            {/* Lucro Total */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium">💰 Lucro Total</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  R$ {dados.lucroTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Faturamento - Custo
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Lista de Vendas (resumo) */}
      {dados && dados.vendas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>3️⃣ Vendas Encontradas ({dados.vendas.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {dados.vendas.slice(0, 10).map((venda: any, index: number) => (
                <div key={index} className="flex justify-between items-center p-3 border rounded">
                  <div>
                    <p className="font-medium">Venda #{venda.id}</p>
                    <p className="text-sm text-muted-foreground">
                      {venda.nome_situacao} - {venda.data}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">R$ {parseFloat(venda.valor_total || '0').toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">
                      {venda.produtos?.length || 0} produtos
                    </p>
                  </div>
                </div>
              ))}
              {dados.vendas.length > 10 && (
                <p className="text-center text-sm text-muted-foreground py-2">
                  ... e mais {dados.vendas.length - 10} vendas
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug Info */}
      <Card className="bg-slate-900 text-white">
        <CardHeader>
          <CardTitle className="text-sm">🔍 Debug Info (Console)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs font-mono">
            Abra o console (F12) e veja os logs com: 🔍 📋 📅 🎯 🌐 💰 ✅ ❌
          </p>
          <p className="text-xs font-mono mt-2">
            URL da API: /api/gestao-click/vendas-diretas
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
