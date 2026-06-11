/**
 * Proxy para a API do Gestão Click — resolve o bloqueio de CORS.
 *
 * CORREÇÃO DE FUSO HORÁRIO:
 * A API retorna timestamps em UTC. O Brasil está em UTC-3 (America/Sao_Paulo).
 * Vendas feitas após 21h local aparecem na API com data do dia seguinte.
 * Solução: buscar sempre com janela de data_inicio = 13 meses atrás (no servidor,
 * em BRT), sem passar data_fim, e filtrar as datas no cliente.
 *
 * CORREÇÃO DE DUPLICATAS:
 * Em paginação com instabilidade de API, registros podem aparecer duplicados
 * entre páginas. A deduplicação é feita por `codigo` no cliente (startRefresh).
 */

const BASE_URL = 'https://api.gestaoclick.com';
const ACCESS_TOKEN = 'e90fcb7af4194ec9feb232bf0d6843c3f61fea51';
const SECRET_TOKEN = 'ce247b5dfe82f9318a45889cf6ff57295be0e4b0';

/** Retorna data no fuso BRT (UTC-3) no formato YYYY-MM-DD */
function brDate(d = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(d);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.status(200).end(); return; }

  const { endpoint, ...params } = req.query;

  if (!endpoint) {
    res.status(400).json({ error: 'Parâmetro "endpoint" é obrigatório.' });
    return;
  }

  // Para vendas/OS: se não vier data_inicio, injetar data bem antiga para pegar todo histórico
  // Para busca individual (com codigo): não injetar data
  if ((endpoint === 'vendas' || endpoint === 'ordens_servicos') && !params.data_inicio && !params.codigo) {
    params.data_inicio = '2020-01-01'; // pega todo histórico da loja
  }

  const qs = new URLSearchParams(params).toString();
  const url = `${BASE_URL}/${endpoint}${qs ? '?' + qs : ''}`;

  try {
    const apiRes = await fetch(url, {
      method: 'GET',
      headers: {
        'access-token': ACCESS_TOKEN,
        'secret-access-token': SECRET_TOKEN,
        'Content-Type': 'application/json',
      },
    });

    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Falha ao conectar à API do Gestão Click', detail: err.message });
  }
}
