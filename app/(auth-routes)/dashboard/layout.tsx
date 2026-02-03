"use client";

/**
 * Layout Clean - Sem componentes que possam interferir
 * 
 * Layout completamente limpo para a página /dashboard
 * sem headers, proteções ou redirecionamentos.
 */

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <main className="w-full min-h-screen">
        {children}
      </main>
    </div>
  );
} 
