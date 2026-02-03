"use client";

/**
 * Dashboard Clean - Página limpa para integração com Gestão Click
 * 
 * Esta é uma página completamente limpa, sem gambiarras,
 * pronta para começar a integração com o Gestão Click do zero.
 */

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Página limpa para integração com Gestão Click
            </p>
          </div>

          {/* Content Area - Pronto para integração */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                Área pronta para integração com Gestão Click
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
