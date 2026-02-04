"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Dashboard - Redireciona para /graficos por padrão
 */

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/graficos");
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Redirecionando...</p>
      </div>
    </div>
  );
}
