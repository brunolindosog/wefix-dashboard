import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const dynamic = 'force-dynamic';

/**
 * Endpoint para criar usuário na tabela users usando SERVICE ROLE
 * POST /api/create-user-in-db
 */
export async function POST(request: Request) {
  try {
    const { userId, email, name, role } = await request.json();

    if (!userId || !email) {
      return NextResponse.json(
        { error: "userId e email são obrigatórios" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Configuração do Supabase não encontrada" },
        { status: 500 }
      );
    }

    // Usar SERVICE ROLE para ter permissão total
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verificar se já existe
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("id", userId)
      .single();

    if (existing) {
      return NextResponse.json({
        success: true,
        message: "Usuário já existe na tabela",
        user: existing,
      });
    }

    // Inserir usuário
    const { data, error } = await supabase
      .from("users")
      .insert({
        id: userId,
        email: email,
        name: name || email.split("@")[0],
        role: role || "user",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Erro ao inserir usuário:", error);
      return NextResponse.json(
        { error: "Erro ao inserir usuário", details: error },
        { status: 500 }
      );
    }

    console.log("✅ Usuário criado com sucesso:", data);

    return NextResponse.json({
      success: true,
      message: "Usuário criado com sucesso",
      user: data,
    });
  } catch (error) {
    console.error("Erro ao criar usuário:", error);
    return NextResponse.json(
      { error: "Erro ao criar usuário", details: error },
      { status: 500 }
    );
  }
}
