#!/usr/bin/env node
/**
 * update-prices.js
 * Busca preços de telas e baterias da loja WE FIX - W3 FIX no Gestão Click
 * e atualiza public/precos-gc.json
 *
 * Uso: node scripts/update-prices.js
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Credenciais Gestão Click ──────────────────────────────────────────────────
// Renovadas automaticamente por renew-gc-tokens.js quando expiram
const GC_TOKEN  = 'e90fcb7af4194ec9feb232bf0d6843c3f61fea51';
const GC_SECRET = 'ce247b5dfe82f9318a45889cf6ff57295be0e4b0';
const LOJA_ID   = '204472'; // We Fix - W3 Fix
const BASE_URL  = 'https://api.gestaoclick.com';

// ── Mapeamento: nome do produto (normalizado) → {id, variante} ────────────────
// Variante 'Original' = Tela Original Nova / Bateria Original
// Variante 'Premium'  = Tela Similar / Bateria Similar

const TELA_ORIG_MAP = {
  'iphone 11 pro max': 'tela-11pm',
  'iphone 11 pro':     'tela-11p',
  'iphone 11':         'tela-11',
  'iphone 12 pro max': 'tela-12pm',
  'iphone 12 pro':     'tela-12p',
  'iphone 12 mini':    'tela-12m',
  'iphone 12':         'tela-12',
  'iphone 13 pro max': 'tela-13pm',
  'iphone 13 pro':     'tela-13p',
  'iphone 13 mini':    'tela-13m',
  'iphone 13':         'tela-13',
  'iphone 14 pro max': 'tela-14pm',
  'iphone 14 pro':     'tela-14p',
  'iphone 14 plus':    'tela-14pl',
  'iphone 14':         'tela-14',
  'iphone 15 pro max': 'tela-15pm',
  'iphone 15 pro':     'tela-15p',
  'iphone 15 plus':    'tela-15pl',
  'iphone 15':         'tela-15',
  'iphone 16 pro max': 'tela-16pm',
  'iphone 16 pro':     'tela-16p',
  'iphone 16 plus':    'tela-16pl',
  'iphone 16':         'tela-16',
  'iphone 17 pro max': 'tela-17pm',
  'iphone 17 pro':     'tela-17p',
  'iphone 17 air':     'tela-17air',
  'iphone 17':         'tela-17',
};

const BAT_MAP = {
  'iphone 11 pro max': 'bat-11pm',
  'iphone 11 pro':     'bat-11p',
  'iphone 11':         'bat-11',
  'iphone 12 pro max': 'bat-12pm',
  'iphone 12 pro':     'bat-12p',
  'iphone 12 mini':    'bat-12m',
  'iphone 12':         'bat-12',
  'iphone 13 pro max': 'bat-13pm',
  'iphone 13 pro':     'bat-13p',
  'iphone 13 mini':    'bat-13m',
  'iphone 13':         'bat-13',
  'iphone 14 pro max': 'bat-14pm',
  'iphone 14 pro':     'bat-14p',
  'iphone 14 plus':    'bat-14pl',
  'iphone 14':         'bat-14',
  'iphone 15 pro max': 'bat-15pm',
  'iphone 15 pro':     'bat-15p',
  'iphone 15 plus':    'bat-15pl',
  'iphone 15':         'bat-15',
  'iphone 16 pro max': 'bat-16pm',
  'iphone 16 pro':     'bat-16p',
  'iphone 16 plus':    'bat-16pl',
  'iphone 16':         'bat-16',
  'iphone 17 pro max': 'bat-17pm',
  'iphone 17 pro':     'bat-17p',
  'iphone 17 air':     'bat-17air',
  'iphone 17':         'bat-17',
};

// Tokens ativos (podem ser substituídos pelo auto-renew)
let _currentToken  = GC_TOKEN;
let _currentSecret = GC_SECRET;
let _tokenRenewed  = false;

// ── HTTP helper ───────────────────────────────────────────────────────────────
function gcGet(endpoint) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${endpoint}`;
    const options = {
      headers: {
        'access-token': _currentToken  || GC_TOKEN,
        'secret-access-token': _currentSecret || GC_SECRET,
        'Content-Type': 'application/json',
      },
    };
    https.get(url, options, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`Parse error: ${data.slice(0,200)}`)); }
      });
    }).on('error', reject);
  });
}

// ── Auto-renovação de tokens ──────────────────────────────────────────────────
async function renewTokensAndRetry(nome) {
  console.log('\n⚠️  Token inválido (401). Renovando automaticamente...');
  try {
    const renewScript = path.join(__dirname, 'renew-gc-tokens.js');
    const out = execSync(`node "${renewScript}"`, { encoding: 'utf8', timeout: 90000 });
    // A última linha do stdout é o JSON com os novos tokens
    const lines = out.trim().split('\n');
    const jsonLine = lines.find(l => l.startsWith('{'));
    if (!jsonLine) throw new Error('Tokens não extraídos do output');
    const { accessToken, secretToken } = JSON.parse(jsonLine);
    // Aplica em memória para esta execução
    _currentToken  = accessToken;
    _currentSecret = secretToken;
    console.log('✅ Tokens renovados com sucesso!\n');
    return true;
  } catch (e) {
    console.error('❌ Falha ao renovar tokens:', e.message);
    console.error('   Abra o Gestão Click, gere novos tokens e atualize GC_TOKEN/GC_SECRET em update-prices.js');
    return false;
  }
}

async function fetchAll(nome) {
  const results = [];
  let pagina = 1;
  while (true) {
    const r = await gcGet(`/produtos?loja_id=${LOJA_ID}&nome=${encodeURIComponent(nome)}&limite=100&pagina=${pagina}`);
    if (r.code === 401 && !_tokenRenewed) {
      _tokenRenewed = true;
      const ok = await renewTokensAndRetry(nome);
      if (!ok) break;
      // Reinicia o fetch com o novo token
      pagina = 1;
      results.length = 0;
      continue;
    }
    if (r.code !== 200) { console.error('API error:', r); break; }
    results.push(...r.data);
    if (!r.meta.proxima_pagina) break;
    pagina++;
  }
  return results;
}

// ── Normaliza nome do produto para extração do modelo iPhone ─────────────────
function extractModel(nome) {
  // "Tela Similar Iphone 11 Pro Max" → "iphone 11 pro max"
  // "Bateria Original Iphone 13 Mini" → "iphone 13 mini"
  // "Tela Original INova phone 13 Pro" → "iphone 13 pro" (typo no GC)
  const n = nome.toLowerCase()
    .replace(/inova\s+phone/g, 'iphone')  // corrige typo do Gestão Click
    .replace(/i\s+phone/g, 'iphone');
  const match = n.match(/iphone\s+\d+(?:\s+(?:pro\s+max|pro|plus|mini|air|e))?/);
  return match ? match[0].replace(/\s+/g, ' ').trim() : null;
}

// ── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  console.log('🔄 Buscando preços na Gestão Click...\n');

  const prices = {};
  let updated = 0;

  // 1. Telas originais novas (busca principal)
  console.log('📦 Telas originais novas...');
  const telasOrig = await fetchAll('tela original nova iphone');
  for (const p of telasOrig) {
    const model = extractModel(p.nome);
    const id = model && TELA_ORIG_MAP[model];
    if (!id) continue;
    if (!prices[id]) prices[id] = {};
    prices[id].Original = parseFloat(p.valor_venda);
    console.log(`  ✓ ${id} Original = R$${p.valor_venda}`);
    updated++;
  }

  // 1b. Fallback: busca mais ampla para pegar produtos com typo no nome (ex: "INova phone")
  //     Só preenche produtos que ainda não têm preço Original (não sobrescreve)
  console.log('\n📦 Telas originais — fallback para typos...');
  const telasOrigFallback = await fetchAll('tela original');
  for (const p of telasOrigFallback) {
    const model = extractModel(p.nome);
    const id = model && TELA_ORIG_MAP[model];
    if (!id) continue;
    if (prices[id] && prices[id].Original !== undefined) continue; // já preenchido
    if (!prices[id]) prices[id] = {};
    prices[id].Original = parseFloat(p.valor_venda);
    console.log(`  ✓ ${id} Original = R$${p.valor_venda}  (via fallback)`);
    updated++;
  }

  // 2. Telas similares
  console.log('\n📦 Telas similares...');
  const telasSim = await fetchAll('tela similar iphone');
  for (const p of telasSim) {
    const model = extractModel(p.nome);
    const id = model && TELA_ORIG_MAP[model];
    if (!id) continue;
    if (!prices[id]) prices[id] = {};
    prices[id].Premium = parseFloat(p.valor_venda);
    console.log(`  ✓ ${id} Premium = R$${p.valor_venda}`);
    updated++;
  }

  // 3. Baterias originais
  console.log('\n🔋 Baterias originais...');
  const batOrig = await fetchAll('bateria original iphone');
  for (const p of batOrig) {
    const model = extractModel(p.nome);
    const id = model && BAT_MAP[model];
    if (!id) continue;
    if (!prices[id]) prices[id] = {};
    prices[id].Original = parseFloat(p.valor_venda);
    console.log(`  ✓ ${id} Original = R$${p.valor_venda}`);
    updated++;
  }

  // 4. Baterias similares
  console.log('\n🔋 Baterias similares...');
  const batSim = await fetchAll('bateria similar iphone');
  for (const p of batSim) {
    const model = extractModel(p.nome);
    const id = model && BAT_MAP[model];
    if (!id) continue;
    if (!prices[id]) prices[id] = {};
    prices[id].Premium = parseFloat(p.valor_venda);
    console.log(`  ✓ ${id} Premium = R$${p.valor_venda}`);
    updated++;
  }

  // Salva JSON
  const output = {
    updated_at: new Date().toISOString(),
    source: 'gestaoclick',
    loja_id: LOJA_ID,
    loja_nome: 'We Fix - W3 Fix',
    prices,
  };

  const outPath = path.join(__dirname, '..', 'public', 'precos-gc.json');
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));

  console.log(`\n✅ ${updated} preços atualizados em ${outPath}`);
  console.log(`   Telas: ${Object.keys(prices).filter(k => k.startsWith('tela')).length}`);
  console.log(`   Baterias: ${Object.keys(prices).filter(k => k.startsWith('bat')).length}`);
  console.log(`   Atualizado em: ${output.updated_at}`);
})();
