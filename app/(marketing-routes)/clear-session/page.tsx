"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/app/_lib/supabase";
import { useRouter } from "next/navigation";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/_components/ui/card";

export default function ClearSessionPage() {
  const router = useRouter();
  const [status, setStatus] = useState("Limpando sessão...");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const clearSession = async () => {
      try {
        const supabase = createClient();
        
        // Fazer logout
        await supabase.auth.signOut();
        
        // Limpar localStorage
        if (typeof window !== 'undefined') {
          localStorage.clear();
          sessionStorage.clear();
        }
        
        setStatus("✅ Sessão limpa com sucesso!");
        setDone(true);
        
        setTimeout(() => {
          router.push("/login-test");
        }, 2000);
        
      } catch (error) {
        console.error("Erro ao limpar sessão:", error);
        setStatus("❌ Erro ao limpar sessão");
        setDone(true);
      }
    };

    clearSession();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>🧹 Limpar Sessão</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-lg">{status}</p>
          
          {done && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 text-center">
                Você será redirecionado para a página de login em 2 segundos...
              </p>
              <Button 
                onClick={() => router.push("/login-test")}
                className="w-full"
              >
                Ir para Login Agora
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
