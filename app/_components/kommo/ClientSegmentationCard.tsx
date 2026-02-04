"use client";

import { KommoClientSegmentation } from '@/app/_types/kommo';
import { Users, Flame, Snowflake, AlertCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface ClientSegmentationCardProps {
  segmentation: KommoClientSegmentation;
}

export function ClientSegmentationCard({ segmentation }: ClientSegmentationCardProps) {
  const total = segmentation.active + segmentation.warm + segmentation.inactive;
  
  const segmentData = [
    {
      name: 'Ativos (0-90 dias)',
      value: segmentation.active,
      color: '#10B981', // green
      icon: Flame,
      percentage: total > 0 ? (segmentation.active / total) * 100 : 0,
    },
    {
      name: 'Mornos (90-180 dias)',
      value: segmentation.warm,
      color: '#FBBF24', // yellow
      icon: AlertCircle,
      percentage: total > 0 ? (segmentation.warm / total) * 100 : 0,
    },
    {
      name: 'Inativos (180+ dias)',
      value: segmentation.inactive,
      color: '#EF4444', // red
      icon: Snowflake,
      percentage: total > 0 ? (segmentation.inactive / total) * 100 : 0,
    },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
          <Users className="h-5 w-5 mr-2 text-[#faba33]" />
          Segmentação de Clientes
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Status dos clientes por última interação
        </p>
      </div>

      {/* Gráfico de Pizza */}
      <div className="h-64 mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segmentData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ percentage }) => `${percentage.toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {segmentData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number) => [`${value} clientes`, '']}
              contentStyle={{
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
              }}
            />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {segmentData.map((segment) => {
          const Icon = segment.icon;
          return (
            <div
              key={segment.name}
              className="p-4 rounded-lg"
              style={{ backgroundColor: `${segment.color}20` }}
            >
              <Icon className="h-5 w-5 mb-2" style={{ color: segment.color }} />
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {segment.value}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                {segment.percentage.toFixed(1)}%
              </p>
            </div>
          );
        })}
      </div>

      {/* Tags Mais Populares */}
      {segmentation.by_tag.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Tags Mais Usadas
          </h4>
          <div className="space-y-2">
            {segmentation.by_tag.slice(0, 5).map((tag) => (
              <div
                key={tag.tag_name}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
              >
                <div className="flex items-center flex-1">
                  <div
                    className="w-3 h-3 rounded-full mr-3"
                    style={{ backgroundColor: `#${tag.tag_color}` }}
                  />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {tag.tag_name}
                  </span>
                </div>
                <div className="text-right ml-3">
                  <span className="text-sm font-bold text-gray-900 dark:text-white">
                    {tag.count}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-400 ml-2">
                    ({tag.percentage.toFixed(0)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alertas */}
      {segmentation.inactive > 0 && (
        <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900 dark:text-red-200">
                {segmentation.inactive} clientes inativos
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                Clientes sem contato há mais de 180 dias precisam de atenção!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
