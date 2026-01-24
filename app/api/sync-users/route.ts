import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const dynamic = 'force-dynamic';

/**
 * Endpoint para sincronizar usuários do Auth com a tabela users
 * GET /api/sync-users
 */
export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Configuração do Supabase não encontrada" },
        { status: 500 }
      );
    }

    // Criar cliente Supabase com service role (admin)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Buscar todos os usuários do Auth
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      console.error("Erro ao buscar usuários do Auth:", authError);
      return NextResponse.json(
        { error: "Erro ao buscar usuários do Auth", details: authError },
        { status: 500 }
      );
    }

    // 2. Buscar usuários existentes na tabela users
    const { data: existingUsers, error: usersError } = await supabase
      .from("users")
      .select("id");

    if (usersError) {
      console.error("Erro ao buscar usuários da tabela:", usersError);
      return NextResponse.json(
        { error: "Erro ao buscar usuários da tabela", details: usersError },
        { status: 500 }
      );
    }

    const existingUserIds = new Set(existingUsers?.map(u => u.id) || []);

    // 3. Inserir usuários que faltam
    const usersToInsert = authUsers.users
      .filter(authUser => !existingUserIds.has(authUser.id))
      .map(authUser => ({
        id: authUser.id,
        email: authUser.email!,
        name: authUser.user_metadata?.name || authUser.email?.split("@")[0] || "Usuário",
        role: "user", // Role padrão
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

    if (usersToInsert.length > 0) {
      const { error: insertError } = await supabase
        .from("users")
        .insert(usersToInsert);

      if (insertError) {
        console.error("Erro ao inserir usuários:", insertError);
        return NextResponse.json(
          { error: "Erro ao inserir usuários", details: insertError },
          { status: 500 }
        );
      }

      console.log(`✅ ${usersToInsert.length} usuários sincronizados`);
    }

    return NextResponse.json({
      success: true,
      message: "Usuários sincronizados com sucesso",
      authUsers: authUsers.users.length,
      existingUsers: existingUsers?.length || 0,
      inserted: usersToInsert.length,
      users: usersToInsert.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role })),
    });

  } catch (error) {
    console.error("Erro ao sincronizar usuários:", error);
    return NextResponse.json(
      { error: "Erro ao sincronizar usuários", details: error },
      { status: 500 }
    );
  }
}
