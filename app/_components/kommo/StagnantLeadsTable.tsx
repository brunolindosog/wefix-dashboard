import { AlertTriangle, ExternalLink } from 'lucide-react';
import { formatCurrency } from '@/app/_utils/format';

interface StagnantLeadsTableProps {
  leads: Array<{
    id: number;
    name: string;
    price: number;
    responsible_user_name: string;
    status_name: string;
    days_stagnant: number;
  }>;
}

export function StagnantLeadsTable({ leads }: StagnantLeadsTableProps) {
  if (leads.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Leads Estagnados
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Sem atualizações há mais de 10 dias
          </p>
        </div>
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">
            🎉 Nenhum lead estagnado encontrado!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            <AlertTriangle className="h-5 w-5 text-orange-500 mr-2" />
            Leads Estagnados
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            {leads.length} leads sem atualizações há mais de 10 dias
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Lead
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Valor
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Responsável
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Status
              </th>
              <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Dias Parado
              </th>
              <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Ação
              </th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead, index) => (
              <tr
                key={lead.id}
                className={`border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                  index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-700/30'
                }`}
              >
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {lead.name}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(lead.price)}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {lead.responsible_user_name}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300">
                    {lead.status_name}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      lead.days_stagnant >= 30
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                        : lead.days_stagnant >= 20
                        ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300'
                        : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                    }`}
                  >
                    {lead.days_stagnant} dias
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <a
                    href={`${process.env.NEXT_PUBLIC_KOMMO_BASE_URL}/leads/detail/${lead.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-[#faba33] hover:text-[#e5a82e] transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
