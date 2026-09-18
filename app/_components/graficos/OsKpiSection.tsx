'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Wrench, ArrowDownCircle, ArrowUpCircle, Loader2 } from 'lucide-react';

interface KpiData {
  totalAbertas: number;
  entradasMes: number;
  historico2026: { mes: string; entradas: number; saidas: number }[];
  mesAtual: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg text-sm">
      <p className="font-semibold text-gray-900 dark:text-white mb-1">{label}/2026</p>
      {payload.map((entry: any) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: <span className="font-bold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
};

export default function OsKpiSection() {
  const [data, setData] = useState<KpiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    fetch('/api/ordens-servico/kpis')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setErro(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-gray-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        Carregando KPIs de O.S…
      </div>
    );
  }

  if (erro || !data) {
    return (
      <p className="text-red-500 text-sm py-4">Erro ao carregar KPIs: {erro}</p>
    );
  }

  // Saldo acumulado 2026 (entradas - saídas)
  const saldoAcumulado = data.historico2026.reduce(
    (acc, m) => acc + m.entradas - m.saidas,
    0
  );

  const cards = [
    {
      titulo: 'O.S. em Aberto',
      valor: data.totalAbertas,
      sub: 'aguardando resolução',
      icon: <Wrench className="w-5 h-5" />,
      cor: 'text-orange-500',
      bg: 'bg-orange-50 dark:bg-orange-900/20',
      borda: 'border-orange-200 dark:border-orange-800',
    },
    {
      titulo: `Entradas — ${data.mesAtual}`,
      valor: data.entradasMes,
      sub: 'O.S. abertas este mês',
      icon: <ArrowDownCircle className="w-5 h-5" />,
      cor: 'text-blue-500',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      borda: 'border-blue-200 dark:border-blue-800',
    },
    {
      titulo: 'Saldo 2026',
      valor: saldoAcumulado > 0 ? `+${saldoAcumulado}` : saldoAcumulado,
      sub: saldoAcumulado > 0 ? 'entradas > saídas no ano' : 'saídas > entradas no ano',
      icon: <ArrowUpCircle className="w-5 h-5" />,
      cor: saldoAcumulado > 0 ? 'text-amber-500' : 'text-green-500',
      bg: saldoAcumulado > 0 ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-green-50 dark:bg-green-900/20',
      borda: saldoAcumulado > 0 ? 'border-amber-200 dark:border-amber-800' : 'border-green-200 dark:border-green-800',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card key={c.titulo} className={`border ${c.borda} ${c.bg}`}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {c.titulo}
                </CardTitle>
                <span className={c.cor}>{c.icon}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className={`text-3xl font-bold ${c.cor}`}>{c.valor}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráfico de barras — histórico mensal 2026 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold text-gray-800 dark:text-white">
            O.S. por Mês — 2026
          </CardTitle>
          <p className="text-xs text-gray-400">
            Entradas vs. saídas mensais • *Setembro parcial (até 18/09)
          </p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={data.historico2026}
              margin={{ top: 4, right: 16, left: -8, bottom: 0 }}
              barCategoryGap="30%"
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis
                dataKey="mes"
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
                domain={[0, 'auto']}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                iconType="circle"
                iconSize={8}
              />
              <Bar
                dataKey="entradas"
                name="Entradas"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="saidas"
                name="Saídas"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
