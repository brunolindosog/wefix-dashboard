import { NextRequest, NextResponse } from 'next/server';
import { runOsFeedbackAgent } from '@/app/_lib/os-feedback-agent';

export const dynamic = 'force-dynamic';

const CRON_API_KEY = process.env.CRON_API_KEY;

/**
 * GET /api/cron/os-feedback
 * Dispara o agente de feedback diário de ordens de serviço via WhatsApp.
 * Chamado por cron (Vercel Cron Jobs ou serviço externo).
 *
 * Variáveis de ambiente necessárias:
 *   OS_FEEDBACK_SITUACAO_IDS  — IDs de situação separados por vírgula (ex: "1,3,7")
 *   EVOLUTION_API_URL         — URL base da Evolution API (ex: https://api.evolution.com)
 *   EVOLUTION_API_KEY         — API Key da Evolution API
 *   EVOLUTION_API_INSTANCE    — Nome da instância WhatsApp
 *   ANTHROPIC_API_KEY         — Chave da API da Anthropic
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const apiKey = authHeader?.replace('Bearer ', '');

  if (process.env.NODE_ENV === 'production' && apiKey !== CRON_API_KEY) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  console.log('[OS Feedback Cron] Iniciando agente de feedback...');
  const start = Date.now();

  try {
    const result = await runOsFeedbackAgent();
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);

    return NextResponse.json({
      success: true,
      message: `Concluído em ${elapsed}s — ${result.sent} enviadas, ${result.skipped} puladas, ${result.failed} falhas de ${result.total} OS processadas`,
      result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[OS Feedback Cron] Erro fatal:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
