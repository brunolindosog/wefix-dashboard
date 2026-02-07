import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  LabelList,
} from 'recharts';
import { formatCurrency } from '@/app/_utils/format';

interface SalesFunnelChartProps {
  data: Array<{
    status_id: number;
    status_name: string;
    status_color: string;
    count: number;
    total_value: number;
  }>;
}

// Cores padrão caso o status não tenha cor definida
const DEFAULT_COLORS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
];

export function SalesFunnelChart({ data }: SalesFunnelChartProps) {
  // Ordenar por count (do maior para o menor) para criar efeito de funil
  const sortedData = [...data].sort((a, b) => b.count - a.count);

  // Garantir que cada item tenha uma cor válida
  const dataWithColors = sortedData.map((item, index) => ({
    ...item,
    displayColor: item.status_color && item.status_color !== '#000000' 
      ? item.status_color 
      : DEFAULT_COLORS[index % DEFAULT_COLORS.length],
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <p className="font-semibold text-gray-900 dark:text-white mb-2">
            {data.status_name}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Quantidade: <span className="font-medium text-gray-900 dark:text-white">{data.count}</span>
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Valor Total: <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(data.total_value)}</span>
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Ticket Médio: <span className="font-medium text-gray-900 dark:text-white">
              {formatCurrency(data.count > 0 ? data.total_value / data.count : 0)}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Funil de Vendas Real
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Distribuição de leads por etapa do pipeline
        </p>
      </div>

      <ResponsiveContainer width="100%" height={Math.max(600, dataWithColors.length * 50)}>
        <BarChart
          data={dataWithColors}
          layout="vertical"
          margin={{ top: 30, right: 40, left: 20, bottom: 30 }}
          barCategoryGap="40%"
          barGap={12}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" stroke="#6b7280" />
          <YAxis 
            type="category" 
            dataKey="status_name" 
            stroke="#6b7280"
            width={200}
            tick={{ 
              fill: '#f9fafb',
              fontWeight: '700',
              fontSize: '14px'
            }}
            axisLine={{ stroke: '#6b7280' }}
            tickMargin={10}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Bar 
            dataKey="count" 
            name="Quantidade de Leads"
            radius={[0, 8, 8, 0]}
            barSize={35}
          >
            {dataWithColors.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.displayColor} />
            ))}
            <LabelList 
              dataKey="count" 
              position="right" 
              style={{ fill: '#ffffff', fontSize: '14px', fontWeight: 'bold' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Resumo */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total de Etapas</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{data.length}</p>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total de Leads</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {data.reduce((sum, item) => sum + item.count, 0)}
          </p>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400">Valor Total</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(data.reduce((sum, item) => sum + item.total_value, 0))}
          </p>
        </div>
      </div>
    </div>
  );
}
