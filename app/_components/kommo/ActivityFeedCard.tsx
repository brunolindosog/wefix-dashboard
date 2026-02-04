"use client";

import { KommoActivityFeed } from '@/app/_types/kommo';
import { Activity, MessageCircle, Phone, Link2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ActivityFeedCardProps {
  feed: KommoActivityFeed;
}

export function ActivityFeedCard({ feed }: ActivityFeedCardProps) {
  const getIcon = (type: string) => {
    if (type.includes('message')) return MessageCircle;
    if (type.includes('call') || type.includes('talk')) return Phone;
    if (type.includes('link')) return Link2;
    return Activity;
  };

  const getIconColor = (type: string) => {
    if (type.includes('message')) return 'text-blue-600';
    if (type.includes('missed')) return 'text-red-600';
    if (type.includes('link')) return 'text-purple-600';
    return 'text-gray-600';
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
          <Activity className="h-5 w-5 mr-2 text-[#faba33]" />
          Atividades Recentes
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Timeline de interações com clientes
        </p>
      </div>

      {/* Resumo de Atividades */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <MessageCircle className="h-5 w-5 text-blue-600 mb-2" />
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {feed.recent_messages}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Mensagens
          </p>
        </div>

        <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <Phone className="h-5 w-5 text-red-600 mb-2" />
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {feed.missed_calls}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Chamadas Perdidas
          </p>
        </div>

        <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
          <Link2 className="h-5 w-5 text-purple-600 mb-2" />
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {feed.links_followed}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Links Clicados
          </p>
        </div>
      </div>

      {/* Feed de Atividades */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {feed.activities.map((activity) => {
          const Icon = getIcon(activity.type);
          const iconColor = getIconColor(activity.type);
          
          return (
            <div
              key={activity.id}
              className="flex items-start p-3 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <div className={`p-2 rounded-lg bg-white dark:bg-gray-800 ${iconColor} mr-3 flex-shrink-0`}>
                <Icon className="h-4 w-4" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {activity.type_label}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {activity.created_by_name} • {activity.entity_type} #{activity.entity_id}
                    </p>
                  </div>
                  
                  <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 flex-shrink-0">
                    {formatDistanceToNow(activity.created_at, {
                      addSuffix: true,
                      locale: ptBR,
                    })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alerta de Chamadas Perdidas */}
      {feed.missed_calls > 0 && (
        <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start">
            <Phone className="h-5 w-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900 dark:text-red-200">
                {feed.missed_calls} chamadas perdidas
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                Retorne essas chamadas o mais rápido possível!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
