import Anthropic from '@anthropic-ai/sdk';
import { prisma } from '@/app/_lib/prisma';
import { sendWhatsAppMessage } from './whatsapp';
import { GestaoClickOrdemServico, GestaoClickCliente } from '@/app/_types/gestao-click';

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.beteltecnologia.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

// Usando Haiku para geração de mensagens curtas — troque por claude-sonnet-4-6
// ou claude-opus-4-7 se quiser qualidade mais alta
const MODEL = 'claude-haiku-4-5';

const anthropic = new Anthropic();

const SYSTEM_PROMPT = `Você é um assistente de comunicação de uma assistência técnica brasileira.
Gere mensagens de WhatsApp profissionais, amigáveis e objetivas em português brasileiro para atualizar clientes sobre o status de suas ordens de serviço.
Regras:
- Máximo de 180 palavras
- Linguagem simples e acolhedora
- Sempre mencione o número da OS e o nome do cliente
- Use no máximo 2 emojis
- Sem markdown, sem negrito, sem listas
- Finalize com uma frase de disponibilidade para dúvidas`;

function getConfiguredSituacoes(): string[] {
  const raw = process.env.OS_FEEDBACK_SITUACAO_IDS || '';
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

async function fetchOrdensServico(situacaoId: string): Promise<GestaoClickOrdemServico[]> {
  const url = `${GESTAO_CLICK_API_URL}/ordens_servicos?situacao_id=${situacaoId}&limite=200&pagina=1`;
  const response = await fetch(url, {
    headers: {
      'access-token': GESTAO_CLICK_ACCESS_TOKEN,
      'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Gestão Click API erro ${response.status} para situação ${situacaoId}`);
  }

  const data = await response.json();
  return (data.data as GestaoClickOrdemServico[]) || [];
}

async function fetchCliente(clienteId: string): Promise<GestaoClickCliente | null> {
  try {
    const response = await fetch(`${GESTAO_CLICK_API_URL}/clientes/${clienteId}`, {
      headers: {
        'access-token': GESTAO_CLICK_ACCESS_TOKEN,
        'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) return null;

    const data = await response.json();
    // A API pode retornar data como objeto único ou array
    const raw = data.data;
    return Array.isArray(raw) ? (raw[0] as GestaoClickCliente) : (raw as GestaoClickCliente);
  } catch {
    return null;
  }
}

async function alreadySentToday(osId: string): Promise<boolean> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const log = await (prisma as any).osFeedbackLog.findFirst({
    where: { osId, sentAt: { gte: today }, status: 'sent' },
  });

  return !!log;
}

async function generateMessage(os: GestaoClickOrdemServico): Promise<string> {
  const previsao = os.data_previsao
    ? new Date(os.data_previsao).toLocaleDateString('pt-BR')
    : null;

  const valorTotal = os.valor_total ? parseFloat(os.valor_total) : null;

  const userMessage = [
    `Cliente: ${os.nome_cliente}`,
    `OS: #${os.codigo}`,
    `Status: ${os.nome_situacao}`,
    os.equipamento && `Equipamento: ${os.equipamento}${os.marca ? ` ${os.marca}` : ''}${os.modelo ? ` ${os.modelo}` : ''}`,
    os.defeito_reclamado && `Defeito relatado: ${os.defeito_reclamado}`,
    os.defeito_constatado && `Defeito constatado: ${os.defeito_constatado}`,
    os.solucao && `Solução: ${os.solucao}`,
    previsao && `Previsão de entrega: ${previsao}`,
    valorTotal && `Valor total: R$ ${valorTotal.toFixed(2).replace('.', ',')}`,
    os.condicao_pagamento && `Pagamento: ${os.condicao_pagamento === 'a_vista' ? 'À vista' : 'Parcelado'}`,
  ]
    .filter(Boolean)
    .join('\n');

  // Cache control no system prompt para economizar tokens em batch
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 512,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: `Gere a mensagem de WhatsApp com base nos dados abaixo:\n\n${userMessage}\n\nRetorne apenas o texto da mensagem, sem introdução ou comentários.`,
      },
    ],
  });

  const block = response.content.find((b) => b.type === 'text');
  return block?.type === 'text' ? block.text.trim() : '';
}

async function logFeedback(data: {
  osId: string;
  osCodigo: string;
  clienteId: string;
  clienteNome: string;
  telefone: string;
  situacaoId: string;
  situacaoNome: string;
  mensagem: string;
  status: string;
  error?: string;
}) {
  await (prisma as any).osFeedbackLog.create({ data });
}

export interface OsFeedbackResult {
  total: number;
  sent: number;
  skipped: number;
  failed: number;
  details: Array<{ osId: string; osCodigo: string; clienteNome: string; status: string; error?: string }>;
}

export async function runOsFeedbackAgent(): Promise<OsFeedbackResult> {
  const situacaoIds = getConfiguredSituacoes();

  if (situacaoIds.length === 0) {
    console.log('[OS Feedback] Nenhuma situação configurada. Defina OS_FEEDBACK_SITUACAO_IDS (ex: "1,2,5")');
    return { total: 0, sent: 0, skipped: 0, failed: 0, details: [] };
  }

  const result: OsFeedbackResult = { total: 0, sent: 0, skipped: 0, failed: 0, details: [] };

  for (const situacaoId of situacaoIds) {
    console.log(`[OS Feedback] Processando situação ID: ${situacaoId}`);

    let ordens: GestaoClickOrdemServico[];
    try {
      ordens = await fetchOrdensServico(situacaoId);
    } catch (err) {
      console.error(`[OS Feedback] Erro ao buscar OS:`, err);
      continue;
    }

    console.log(`[OS Feedback] ${ordens.length} OS encontradas na situação ${situacaoId}`);
    result.total += ordens.length;

    for (const os of ordens) {
      // 1. Já enviou hoje?
      if (await alreadySentToday(os.id)) {
        result.skipped++;
        result.details.push({ osId: os.id, osCodigo: os.codigo, clienteNome: os.nome_cliente, status: 'skipped' });
        continue;
      }

      // 2. Buscar telefone do cliente
      const cliente = await fetchCliente(os.cliente_id);
      const telefone = cliente?.celular || cliente?.telefone || '';

      if (!telefone) {
        console.log(`[OS Feedback] OS #${os.codigo} — sem telefone. Pulando.`);
        await logFeedback({
          osId: os.id, osCodigo: os.codigo, clienteId: os.cliente_id,
          clienteNome: os.nome_cliente, telefone: '', situacaoId: os.situacao_id,
          situacaoNome: os.nome_situacao, mensagem: '', status: 'skipped',
          error: 'Sem telefone cadastrado',
        });
        result.skipped++;
        result.details.push({ osId: os.id, osCodigo: os.codigo, clienteNome: os.nome_cliente, status: 'skipped', error: 'Sem telefone' });
        continue;
      }

      // 3. Gerar mensagem com Claude
      let mensagem: string;
      try {
        mensagem = await generateMessage(os);
      } catch (err) {
        const error = err instanceof Error ? err.message : 'Erro desconhecido';
        console.error(`[OS Feedback] OS #${os.codigo} — erro ao gerar mensagem:`, err);
        await logFeedback({
          osId: os.id, osCodigo: os.codigo, clienteId: os.cliente_id,
          clienteNome: os.nome_cliente, telefone, situacaoId: os.situacao_id,
          situacaoNome: os.nome_situacao, mensagem: '', status: 'failed',
          error: `Geração de mensagem: ${error}`,
        });
        result.failed++;
        result.details.push({ osId: os.id, osCodigo: os.codigo, clienteNome: os.nome_cliente, status: 'failed', error });
        continue;
      }

      // 4. Enviar via WhatsApp
      const whatsapp = await sendWhatsAppMessage(telefone, mensagem);

      await logFeedback({
        osId: os.id, osCodigo: os.codigo, clienteId: os.cliente_id,
        clienteNome: os.nome_cliente, telefone, situacaoId: os.situacao_id,
        situacaoNome: os.nome_situacao, mensagem,
        status: whatsapp.success ? 'sent' : 'failed',
        error: whatsapp.error,
      });

      if (whatsapp.success) {
        console.log(`[OS Feedback] ✅ OS #${os.codigo} → ${telefone}`);
        result.sent++;
      } else {
        console.error(`[OS Feedback] ❌ OS #${os.codigo} — ${whatsapp.error}`);
        result.failed++;
      }

      result.details.push({
        osId: os.id, osCodigo: os.codigo, clienteNome: os.nome_cliente,
        status: whatsapp.success ? 'sent' : 'failed',
        error: whatsapp.error,
      });

      // Intervalo entre envios para evitar rate limit do WhatsApp
      await new Promise((r) => setTimeout(r, 600));
    }
  }

  return result;
}
