import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET() {
  try {
    console.log('📞 [KOMMO PIPELINES] Buscando pipelines...');

    const response = await fetch(`${KOMMO_API_URL}/leads/pipelines`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[KOMMO PIPELINES] Erro na resposta:', errorText);
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('✅ [KOMMO PIPELINES] Pipelines recebidos:', data._embedded?.pipelines?.length || 0);

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('❌ [KOMMO PIPELINES] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar pipelines' },
      { status: 500 }
    );
  }
}
