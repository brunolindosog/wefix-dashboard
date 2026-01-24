"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/app/_lib/supabase";
import { toast } from "sonner";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { Label } from "@/app/_components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/_components/ui/card";

export default function LoginTestPage() {
  const router = useRouter();
  const [email, setEmail] = useState("tomate@gmail.com");
  const [password, setPassword] = useState("12345678");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      
      console.log("🔐 Tentando login...");
      
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        console.error("❌ Erro no login:", signInError);
        setError(signInError.message);
        toast.error("Erro: " + signInError.message);
        return;
      }

      console.log("✅ Login bem-sucedido!", data);
      toast.success("Login bem-sucedido!");
      
      // Redirecionar manualmente
      console.log("📍 Redirecionando para dashboard...");
      window.location.href = "/dashboard/vendas";
      
    } catch (err: any) {
      console.error("❌ Erro inesperado:", err);
      setError(err.message);
      toast.error("Erro inesperado: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>🧪 Login de Teste</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
              />
            </div>

            <div>
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading}
            >
              {loading ? "Entrando..." : "Entrar"}
            </Button>

            <div className="text-sm text-gray-600 space-y-1">
              <p>✅ Credenciais padrão pré-preenchidas</p>
              <p>📧 Email: tomate@gmail.com</p>
              <p>🔑 Senha: 12345678</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
