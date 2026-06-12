import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

const GC_BASE = 'https://api.gestaoclick.com';
const ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN!;
const SECRET_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN!;
const LOJA_ID = 204472;

async function gcFetch(endpoint: string, params: Record<string, string | number>) {
  const qs = new URLSearchParams(
    Object.entries(params).reduce<Record<string, string>>((acc, [k, v]) => {
      acc[k] = String(v);
      return acc;
    }, {})
  ).toString();
  const url = `${GC_BASE}/${endpoint}${qs ? '?' + qs : ''}`;
  const res = await fetch(url, {
    headers: {
      'access-token': ACCESS_TOKEN,
      'secret-access-token': SECRET_TOKEN,
      'Content-Type': 'application/json',
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`GC ${res.status}`);
  return res.json();
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const pagina = parseInt(searchParams.get('pagina') || '1');
  const limite = parseInt(searchParams.get('limite') || '50');
  const situacao = searchParams.get('situacao') || '';
  const busca = searchParams.get('busca') || '';
  const dataInicio = searchParams.get('data_inicio') || '';
  const dataFim = searchParams.get('data_fim') || '';
  const codigo = searchParams.get('codigo') || '';

  // Busca individual por código
  if (codigo) {
    try {
      const data = await gcFetch('ordens_servicos', { loja_id: LOJA_ID, codigo });
      return NextResponse.json({ data: data.data || [] });
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 500 });
    }
  }

  // Listagem paginada
  const params: Record<string, string | number> = {
    loja_id: LOJA_ID,
    limite,
    pagina,
    data_inicio: dataInicio || '2020-01-01',
  };
  if (dataFim) params.data_fim = dataFim;

  try {
    const data = await gcFetch('ordens_servicos', params);
    let items: any[] = data.data || [];

    if (busca) {
      const q = busca.toLowerCase();
      items = items.filter(
        (os) =>
          os.cliente?.toLowerCase().includes(q) ||
          os.codigo?.toString().includes(q) ||
          os.equipamento?.toLowerCase().includes(q) ||
          os.problema?.toLowerCase().includes(q)
      );
    }

    if (situacao) {
      items = items.filter((os) =>
        os.nome_situacao?.toLowerCase().includes(situacao.toLowerCase())
      );
    }

    return NextResponse.json({
      data: items,
      meta: data.info || { total: items.length },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
