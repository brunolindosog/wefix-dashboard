import { TrendingUp, DollarSign, Target, Clock } from 'lucide-react';
import { formatCurrency } from '@/app/_utils/format';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  format?: 'currency' | 'number' | 'percentage' | 'days';
}

export function KPICard({ title, value, icon, trend, format = 'number' }: KPICardProps) {
  const formatValue = (val: string | number) => {
    if (typeof val === 'string') return val;

    switch (format) {
      case 'currency':
        return formatCurrency(val);
      case 'percentage':
        return `${val.toFixed(1)}%`;
      case 'days':
        return `${Math.round(val)} dias`;
      default:
        return val.toLocaleString('pt-BR');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
            {title}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatValue(value)}
          </p>
          
          {trend && (
            <div className={`flex items-center mt-2 text-sm ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp className={`h-4 w-4 mr-1 ${!trend.isPositive && 'rotate-180'}`} />
              <span>{Math.abs(trend.value).toFixed(1)}%</span>
            </div>
          )}
        </div>
        
        <div className="ml-4">
          <div className="p-3 bg-[#faba33] bg-opacity-10 rounded-full">
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
}

interface KPIGridProps {
  metrics: {
    total_leads: number;
    total_pipeline_value: number;
    average_ticket: number;
    average_cycle_time: number;
  };
}

export function KPIGrid({ metrics }: KPIGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <KPICard
        title="Volume Total"
        value={metrics.total_leads}
        icon={<Target className="h-6 w-6 text-[#faba33]" />}
        format="number"
      />
      
      <KPICard
        title="Valor em Pipeline"
        value={metrics.total_pipeline_value}
        icon={<DollarSign className="h-6 w-6 text-[#faba33]" />}
        format="currency"
      />
      
      <KPICard
        title="Ticket Médio"
        value={metrics.average_ticket}
        icon={<TrendingUp className="h-6 w-6 text-[#faba33]" />}
        format="currency"
      />
      
      <KPICard
        title="Tempo Médio de Ciclo"
        value={metrics.average_cycle_time}
        icon={<Clock className="h-6 w-6 text-[#faba33]" />}
        format="days"
      />
    </div>
  );
}
