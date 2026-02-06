import { NextRequest, NextResponse } from 'next/server';

const KOMMO_BASE_URL = 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    if (!KOMMO_ACCESS_TOKEN) {
      return NextResponse.json(
        { error: 'KOMMO_ACCESS_TOKEN não configurado' },
        { status: 500 }
      );
    }

    // Buscar todas as tags
    const response = await fetch(`${KOMMO_BASE_URL}/leads/tags`, {
      headers: {
        'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Erro ao buscar tags:', response.status, errorText);
      return NextResponse.json(
        { error: 'Erro ao buscar tags', details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    return NextResponse.json({
      tags: data._embedded?.tags || [],
      total: data._embedded?.tags?.length || 0,
    });

  } catch (error: any) {
    console.error('❌ Erro ao buscar tags:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar tags', message: error.message },
      { status: 500 }
    );
  }
}
