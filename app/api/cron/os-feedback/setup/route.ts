import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface CheckResult {
  ok: boolean;
  label: string;
  detail: string;
  data?: unknown;
}

async function checkGestaoClick(): Promise<CheckResult> {
  const url = process.env.GESTAO_CLICK_API_URL;
  const token = process.env.GESTAO_CLICK_ACCESS_TOKEN;
  const secret = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN;

  if (!url || !token || !secret || token.includes('cole-seu')) {
    return { ok: false, label: 'Gestão Click', detail: 'Variáveis não configuradas: GESTAO_CLICK_API_URL, GESTAO_CLICK_ACCESS_TOKEN, GESTAO_CLICK_SECRET_ACCESS_TOKEN' };
  }

  try {
    const res = await fetch(`${url}/situacoes_ordens_servicos`, {
      headers: { 'access-token': token, 'secret-access-token': secret },
    });

    if (!res.ok) {
      const body = await res.text();
      return { ok: false, label: 'Gestão Click', detail: `HTTP ${res.status}: ${body}` };
    }

    const json = await res.json();
    const situacoes = (json.data || []) as Array<{ id: string; nome: string; padrao: string }>;

    return {
      ok: true,
      label: 'Gestão Click',
      detail: `Conectado ✅ — ${situacoes.length} situações de OS encontradas`,
      data: situacoes.map((s) => ({ id: s.id, nome: s.nome, padrao: s.padrao === '1' ? 'padrão' : '' })),
    };
  } catch (err) {
    return { ok: false, label: 'Gestão Click', detail: `Erro de rede: ${err instanceof Error ? err.message : err}` };
  }
}

async function checkWhatsApp(): Promise<CheckResult> {
  const url = process.env.EVOLUTION_API_URL;
  const key = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_API_INSTANCE;

  if (!url || !key || !instance || url.includes('sua-evolution')) {
    return { ok: false, label: 'WhatsApp (Evolution API)', detail: 'Variáveis não configuradas: EVOLUTION_API_URL, EVOLUTION_API_KEY, EVOLUTION_API_INSTANCE' };
  }

  try {
    const res = await fetch(`${url}/instance/fetchInstances`, {
      headers: { apikey: key },
    });

    if (!res.ok) {
      // Tenta endpoint alternativo
      const res2 = await fetch(`${url}/instance/connectionState/${instance}`, {
        headers: { apikey: key },
      });
      if (!res2.ok) {
        return { ok: false, label: 'WhatsApp (Evolution API)', detail: `HTTP ${res.status} — verifique a URL e API Key` };
      }
      const json2 = await res2.json();
      const state = json2?.instance?.state || json2?.state || 'desconhecido';
      return {
        ok: state === 'open',
        label: 'WhatsApp (Evolution API)',
        detail: state === 'open' ? `Instância "${instance}" conectada ✅` : `Instância "${instance}" — estado: ${state} (escaneie o QR Code)`,
        data: json2,
      };
    }

    const json = await res.json();
    const instances = Array.isArray(json) ? json : [json];
    const found = instances.find((i: any) => i.name === instance || i.instanceName === instance);

    if (!found) {
      return { ok: false, label: 'WhatsApp (Evolution API)', detail: `Instância "${instance}" não encontrada. Instâncias disponíveis: ${instances.map((i: any) => i.name || i.instanceName).join(', ')}` };
    }

    const state = found?.connectionStatus || found?.state || 'desconhecido';
    return {
      ok: state === 'open',
      label: 'WhatsApp (Evolution API)',
      detail: state === 'open' ? `Instância "${instance}" conectada ✅` : `Instância "${instance}" — estado: ${state} (escaneie o QR Code no painel Evolution)`,
      data: found,
    };
  } catch (err) {
    return { ok: false, label: 'WhatsApp (Evolution API)', detail: `Erro de rede: ${err instanceof Error ? err.message : err}` };
  }
}

async function checkAnthropic(): Promise<CheckResult> {
  const key = process.env.ANTHROPIC_API_KEY;

  if (!key || key.includes('sk-ant-api03-...') || key.length < 20) {
    return { ok: false, label: 'Anthropic (Claude AI)', detail: 'ANTHROPIC_API_KEY não configurada. Pegue em: console.anthropic.com → API Keys' };
  }

  try {
    const res = await fetch('https://api.anthropic.com/v1/models', {
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    });

    if (!res.ok) {
      return { ok: false, label: 'Anthropic (Claude AI)', detail: `API Key inválida (HTTP ${res.status})` };
    }

    return { ok: true, label: 'Anthropic (Claude AI)', detail: 'API Key válida ✅' };
  } catch (err) {
    return { ok: false, label: 'Anthropic (Claude AI)', detail: `Erro: ${err instanceof Error ? err.message : err}` };
  }
}

function checkOsFeedbackConfig(): CheckResult {
  const ids = process.env.OS_FEEDBACK_SITUACAO_IDS || '';
  const parsed = ids.split(',').map((s) => s.trim()).filter(Boolean);

  if (parsed.length === 0 || ids === '1,2,3') {
    return {
      ok: false,
      label: 'OS_FEEDBACK_SITUACAO_IDS',
      detail: 'Não configurado. Veja as situações retornadas pelo teste do Gestão Click acima e defina os IDs desejados.',
    };
  }

  return {
    ok: true,
    label: 'OS_FEEDBACK_SITUACAO_IDS',
    detail: `Configurado com ${parsed.length} situação(ões): ${parsed.join(', ')} ✅`,
  };
}

/**
 * GET /api/cron/os-feedback/setup
 * Testa todas as conexões e lista as situações de OS do Gestão Click.
 * Use este endpoint para configurar o agente.
 */
export async function GET(request: NextRequest) {
  // Só disponível em dev ou com a chave de cron
  const isDevOrLocal =
    process.env.NODE_ENV !== 'production' ||
    request.headers.get('authorization')?.replace('Bearer ', '') === process.env.CRON_API_KEY;

  if (!isDevOrLocal) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const [gestaoClick, whatsapp, anthropic] = await Promise.all([
    checkGestaoClick(),
    checkWhatsApp(),
    checkAnthropic(),
  ]);

  const osFeedback = checkOsFeedbackConfig();

  const checks = [gestaoClick, whatsapp, anthropic, osFeedback];
  const allOk = checks.every((c) => c.ok);

  return NextResponse.json({
    status: allOk ? '✅ Tudo configurado! O agente está pronto.' : '⚠️ Há itens pendentes de configuração.',
    checks,
    proximoPassoSePendente: !allOk
      ? 'Edite .env.local com os valores corretos e reinicie o servidor (npm run dev). Depois acesse este endpoint novamente.'
      : undefined,
    cronSchedule: 'Disparo diário às 19h (Brasília) — já configurado em vercel.json',
    testarManualmente: 'GET /api/cron/os-feedback (com header Authorization: Bearer <CRON_API_KEY>)',
  });
}
