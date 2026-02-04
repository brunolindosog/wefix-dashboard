import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const KOMMO_API_URL = process.env.KOMMO_API_URL || 'https://wethreeslz.kommo.com/api/v4';
const KOMMO_ACCESS_TOKEN = process.env.KOMMO_ACCESS_TOKEN || '';

export async function GET(request: NextRequest) {
  try {
    console.log('📞 [KOMMO CUSTOM FIELDS] Buscando campos customizados...');

    const response = await fetch(`${KOMMO_API_URL}/leads/custom_fields`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${KOMMO_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[KOMMO CUSTOM FIELDS] Erro na resposta:', errorText);
      throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const customFields = data._embedded?.custom_fields || [];

    // Filtrar apenas os campos que nos interessam (dispositivo e serviço)
    const dispositivoField = customFields.find((field: any) => 
      field.name?.toLowerCase().includes('dispositivo') ||
      field.code?.toLowerCase().includes('dispositivo')
    );

    const servicoField = customFields.find((field: any) => 
      field.name?.toLowerCase().includes('serviço') ||
      field.name?.toLowerCase().includes('servico') ||
      field.code?.toLowerCase().includes('servico')
    );

    // Extrair enums (valores predefinidos)
    const dispositivos = dispositivoField?.enums?.map((e: any) => ({
      id: e.id,
      value: e.value,
      sort: e.sort
    })) || [];

    const servicos = servicoField?.enums?.map((e: any) => ({
      id: e.id,
      value: e.value,
      sort: e.sort
    })) || [];

    console.log(`✅ [KOMMO CUSTOM FIELDS] Dispositivos: ${dispositivos.length}, Serviços: ${servicos.length}`);

    return NextResponse.json({
      dispositivos: dispositivos.sort((a: any, b: any) => a.sort - b.sort),
      servicos: servicos.sort((a: any, b: any) => a.sort - b.sort),
      dispositivoFieldId: dispositivoField?.id,
      servicoFieldId: servicoField?.id,
    });
  } catch (error: any) {
    console.error('❌ [KOMMO CUSTOM FIELDS] Erro:', error);
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar campos customizados' },
      { status: 500 }
    );
  }
}
