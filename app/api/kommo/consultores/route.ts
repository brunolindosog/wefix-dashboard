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

    console.log('🔍 [KOMMO CONSULTORES] Buscando consultores do campo customizado (ID: 1386537)...');

    // Buscar o campo customizado "Consultor" (ID: 1386537) para pegar os enums
    const response = await fetch('https://wethreeslz.kommo.com/api/v4/leads/custom_fields/1386537', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [KOMMO CONSULTORES] Erro na API:', response.status, errorText);
      return NextResponse.json(
        { error: 'Erro ao buscar consultores do Kommo' },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    // Extrair consultores (enums) do campo customizado
    const consultores = data.enums || [];
    
    // Formatar para o formato esperado
    const formattedConsultores = consultores.map((c: any) => ({
      id: c.id, // enum_id - é isso que usamos para filtrar pelo campo customizado!
      name: c.value,
      sort: c.sort,
    })).sort((a: any, b: any) => a.sort - b.sort);

    console.log(`✅ [KOMMO CONSULTORES] ${formattedConsultores.length} consultores encontrados:`, 
      formattedConsultores.map((c: any) => `${c.name} (enum_id: ${c.id})`));

    return NextResponse.json({
      consultores: formattedConsultores,
      total: formattedConsultores.length,
      field_id: 1386537,
    });

  } catch (error: any) {
    console.error('❌ [KOMMO CONSULTORES] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar consultores' },
      { status: 500 }
    );
  }
}
