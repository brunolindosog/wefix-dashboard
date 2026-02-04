"use client";

import { KommoLeadOrigin } from '@/app/_types/kommo';
import { TrendingUp, DollarSign, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface LeadOriginCardProps {
  origin: KommoLeadOrigin;
}

export function LeadOriginCard({ origin }: LeadOriginCardProps) {
  const chartData = origin.by_source.map(item => ({
    name: item.source !== 'unknown' ? item.source : 'Direto',
    valor: item.total_value,
    leads: item.count,
    conversao: item.conversion_rate,
  }));

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
          <Target className="h-5 w-5 mr-2 text-[#faba33]" />
          Origem de Leads
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Performance por canal de aquisição (UTM Tracking)
        </p>
      </div>

      {/* Estatísticas Gerais */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Leads com Tracking
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {origin.total_with_tracking}
            </p>
          </div>
          <TrendingUp className="h-8 w-8 text-blue-600" />
        </div>
      </div>

      {/* Gráfico de Barras */}
      {chartData.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Valor por Canal
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: '#9CA3AF', fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    if (name === 'valor') return [formatCurrency(value), 'Valor'];
                    if (name === 'leads') return [value, 'Leads'];
                    if (name === 'conversao') return [`${value.toFixed(1)}%`, 'Taxa de Conversão'];
                    return [value, name];
                  }}
                  contentStyle={{
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Legend />
                <Bar dataKey="valor" fill="#faba33" name="Valor" />
                <Bar dataKey="leads" fill="#3B82F6" name="Leads" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabela Detalhada */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
          Top Canais de Aquisição
        </h4>
        <div className="space-y-2">
          {origin.by_source.slice(0, 5).map((source, index) => (
            <div
              key={index}
              className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center">
                    <span className={`
                      w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white mr-3
                      ${index === 0 ? 'bg-[#faba33]' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-gray-300'}
                    `}>
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {source.source !== 'unknown' ? source.source : 'Direto'}
                      </p>
                      {source.medium !== 'unknown' && (
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {source.medium}
                          {source.campaign !== 'unknown' && ` • ${source.campaign}`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="text-right ml-4">
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {formatCurrency(source.total_value)}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {source.count} leads
                  </p>
                </div>
              </div>

              {/* Barra de Conversão */}
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  Taxa de Conversão
                </span>
                <span className="text-xs font-semibold text-gray-900 dark:text-white">
                  {source.conversion_rate.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${Math.min(source.conversion_rate, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      {origin.by_source.length > 0 && (
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start">
            <DollarSign className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-900 dark:text-yellow-200">
                Melhor Canal
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                {origin.by_source[0].source !== 'unknown' ? origin.by_source[0].source : 'Direto'} gerou {formatCurrency(origin.by_source[0].total_value)} com {origin.by_source[0].conversion_rate.toFixed(1)}% de conversão!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
