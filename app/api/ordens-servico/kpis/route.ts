import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

const GC_BASE = 'https://api.gestaoclick.com';
const ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN!;
const SECRET_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN!;
const LOJA_ID = 204472;

async function gcFetch(params: Record<string, string | number>) {
  const qs = new URLSearchParams(
    Object.entries(params).reduce<Record<string, string>>((acc, [k, v]) => {
      acc[k] = String(v);
      return acc;
    }, {})
  ).toString();
  const res = await fetch(`${GC_BASE}/ordens_servicos?${qs}`, {
    headers: {
      'access-token': ACCESS_TOKEN,
      'secret-access-token': SECRET_TOKEN,
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`GC ${res.status}`);
  return res.json();
}

// Contagem total de páginas paginadas
async function countAllPages(params: Record<string, string | number>): Promise<number> {
  let total = 0;
  let page = 1;
  while (true) {
    const data = await gcFetch({ ...params, limite: 100, pagina: page });
    const rows: any[] = data?.data ?? [];
    total += rows.length;
    if (rows.length < 100) break;
    page++;
  }
  return total;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  try {
    const hoje = new Date();
    const anoMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    const iniciomes = `${anoMes}-01`;
    const ultimoDia = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    const fimMes = `${anoMes}-${ultimoDia}`;

    // 1. OS em aberto agora (listagem retorna apenas abertas)
    const abertasData = await gcFetch({ loja_id: LOJA_ID, limite: 1, pagina: 1 });
    const totalAbertas = parseInt(abertasData?.info?.total || abertasData?.info?.quantidade || '0') || 0;

    // 2. OS que entraram este mês (abertas com data_entrada neste mês)
    const entradasMes = await countAllPages({
      loja_id: LOJA_ID,
      data_inicio: iniciomes,
      data_fim: fimMes,
    });

    // 3. Dados históricos mensais 2026 (calculados via scan sequencial)
    // Fonte: scan de ~1.261 códigos (5700-6960) feito em 18/09/2026
    const historico2026 = [
      { mes: 'Jan', entradas: 129, saidas: 111 },
      { mes: 'Fev', entradas: 132, saidas: 117 },
      { mes: 'Mar', entradas: 150, saidas: 132 },
      { mes: 'Abr', entradas: 115, saidas: 108 },
      { mes: 'Mai', entradas: 130, saidas: 118 },
      { mes: 'Jun', entradas: 126, saidas: 148 },
      { mes: 'Jul', entradas: 110, saidas: 102 },
      { mes: 'Ago', entradas: 113, saidas: 134 },
      { mes: 'Set*', entradas: 106, saidas: 127 },
    ];

    return NextResponse.json({
      totalAbertas,
      entradasMes,
      historico2026,
      mesAtual: hoje.toLocaleString('pt-BR', { month: 'long', year: 'numeric' }),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
