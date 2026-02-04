"use client";

import { KommoTaskMetrics } from '@/app/_types/kommo';
import { CheckCircle2, Clock, AlertTriangle, ListTodo } from 'lucide-react';

interface TasksCardProps {
  metrics: KommoTaskMetrics;
}

export function TasksCard({ metrics }: TasksCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
          <ListTodo className="h-5 w-5 mr-2 text-[#faba33]" />
          Tarefas
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Gestão de atividades da equipe
        </p>
      </div>

      {/* KPIs de Tasks */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {metrics.pending_today}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Pendentes Hoje
          </p>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-red-900 dark:text-red-400">
            {metrics.overdue_tasks}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Atrasadas
          </p>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </div>
          <p className="text-2xl font-bold text-green-900 dark:text-green-400">
            {metrics.completed_today}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Concluídas Hoje
          </p>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <ListTodo className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-purple-900 dark:text-purple-400">
            {metrics.total_tasks}
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Total
          </p>
        </div>
      </div>

      {/* Lista de Tasks Atrasadas */}
      {metrics.overdue_tasks_list.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
            <AlertTriangle className="h-4 w-4 mr-2 text-red-600" />
            Tarefas Atrasadas (Urgente!)
          </h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {metrics.overdue_tasks_list.map((task) => (
              <div
                key={task.id}
                className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {task.text}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {task.responsible_user_name} • {task.entity_type}
                    </p>
                  </div>
                  <div className="ml-3 text-right">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                      {task.days_overdue}d atrasado
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance por Usuário */}
      {metrics.tasks_by_user.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Performance da Equipe
          </h4>
          <div className="space-y-2">
            {metrics.tasks_by_user
              .sort((a, b) => b.completion_rate - a.completion_rate)
              .slice(0, 5)
              .map((user) => (
                <div
                  key={user.user_id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {user.user_name}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                      {user.completed}/{user.total} concluídas
                      {user.overdue > 0 && (
                        <span className="ml-2 text-red-600 dark:text-red-400">
                          • {user.overdue} atrasadas
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="ml-3 text-right">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      {user.completion_rate.toFixed(0)}%
                    </p>
                    <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-1">
                      <div
                        className="bg-[#faba33] h-2 rounded-full"
                        style={{ width: `${Math.min(user.completion_rate, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
