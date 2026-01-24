import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/_lib/prisma';
import { createClient as createServerClient } from '@/app/_lib/supabase-server';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
    const supabase = createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    // Buscar todas as metas via Prisma
    const metas = await prisma.meta.findMany({
      orderBy: {
        mesReferencia: 'desc'
      }
    });

    return NextResponse.json(metas);
  } catch (error) {
    console.error('Erro ao buscar metas:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar metas' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const supabase = createServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Criar nova meta
    const meta = await prisma.meta.create({
      data: {
        mesReferencia: new Date(body.mesReferencia),
        metaMensal: body.metaMensal,
        metaSalvio: body.metaSalvio,
        metaCoordenador: body.metaCoordenador,
        metasVendedores: body.metasVendedores || null,
        criadoPor: user.id,
        atualizadoPor: user.id
      }
    });

    return NextResponse.json(meta);
  } catch (error) {
    console.error('Erro ao criar meta:', error);
    return NextResponse.json(
      { error: 'Erro ao criar meta' },
      { status: 500 }
    );
  }
}
