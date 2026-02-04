import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const accessToken = process.env.KOMMO_ACCESS_TOKEN;

    if (!accessToken) {
      return NextResponse.json(
        { error: 'KOMMO_ACCESS_TOKEN não configurado' },
        { status: 500 }
      );
    }

    console.log('🔍 [KOMMO USERS] Buscando usuários...');

    // Buscar usuários da API do Kommo
    const response = await fetch('https://wethreeslz.kommo.com/api/v4/users', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [KOMMO USERS] Erro na API:', response.status, errorText);
      return NextResponse.json(
        { error: 'Erro ao buscar usuários do Kommo' },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    // Extrair usuários do formato da API
    const users = data._embedded?.users || [];
    
    console.log(`🔍 [KOMMO USERS] Total usuários na API: ${users.length}`);
    
    // Filtrar apenas usuários ATIVOS (is_active !== false)
    const formattedUsers = users
      .filter((user: any) => {
        const isActive = user.rights?.is_active !== false;
        const isNotFree = user.rights?.is_free !== true;
        const hasName = user.name && user.name.trim() !== '';
        
        console.log(`   - ${user.name}: active=${isActive}, notFree=${isNotFree}, hasName=${hasName}`);
        
        return isActive && isNotFree && hasName;
      })
      .map((user: any) => ({
        id: user.id,
        name: user.name,
        email: user.email,
      }))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));

    console.log(`✅ [KOMMO USERS] ${formattedUsers.length} usuários ativos encontrados:`, formattedUsers.map((u: any) => u.name));

    return NextResponse.json({
      users: formattedUsers,
      total: formattedUsers.length,
    });

  } catch (error: any) {
    console.error('❌ [KOMMO USERS] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar usuários' },
      { status: 500 }
    );
  }
}
