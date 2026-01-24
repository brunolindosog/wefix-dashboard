import { CheckCircle, XCircle } from 'lucide-react';

interface ConversionRateCardProps {
  conversionRate: number;
  wonLeads: number;
  lostLeads: number;
}

export function ConversionRateCard({ conversionRate, wonLeads, lostLeads }: ConversionRateCardProps) {
  const totalLeads = wonLeads + lostLeads;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Taxa de Conversão
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Leads ganhos vs perdidos
        </p>
      </div>

      <div className="flex flex-col items-center justify-center">
        {/* Gauge visual */}
        <div className="relative w-48 h-48 mb-6">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background circle */}
            <circle
              cx="96"
              cy="96"
              r="80"
              stroke="#e5e7eb"
              strokeWidth="16"
              fill="none"
            />
            {/* Progress circle */}
            <circle
              cx="96"
              cy="96"
              r="80"
              stroke={conversionRate >= 70 ? '#10b981' : conversionRate >= 40 ? '#faba33' : '#ef4444'}
              strokeWidth="16"
              fill="none"
              strokeDasharray={`${(conversionRate / 100) * 502.4} 502.4`}
              strokeLinecap="round"
              className="transition-all duration-1000"
            />
          </svg>
          
          {/* Percentage in center */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="text-4xl font-bold text-gray-900 dark:text-white">
                {conversionRate.toFixed(1)}%
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Conversão
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mr-2" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Ganhos
              </span>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-green-600 dark:text-green-400">
                {wonLeads}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 mr-2" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Perdidos
              </span>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-red-600 dark:text-red-400">
                {lostLeads}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {totalLeads > 0 ? ((lostLeads / totalLeads) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
