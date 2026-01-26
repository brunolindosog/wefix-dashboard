#!/usr/bin/env node

/**
 * Script de Debug: Vendas Concretizadas - Janeiro 2026
 * 
 * Busca vendas concretizadas de janeiro e calcula métricas
 * para comparar com os dados esperados
 */

const https = require('https');

// Configuração
const API_URL = 'api.beteltecnologia.com';
const ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const SECRET_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

// Período: Janeiro 2025
const DATA_INICIO = '2025-01-01';
const DATA_FIM = '2025-01-31';

console.log('='.repeat(80));
console.log('🔍 DEBUG: Buscando Vendas Concretizadas - Janeiro 2025');
console.log('='.repeat(80));
console.log(`Período: ${DATA_INICIO} até ${DATA_FIM}`);
console.log('');

/**
 * Fazer requisição HTTPS
 */
function httpsRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_URL,
      path: path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'access-token': ACCESS_TOKEN,
        'secret-access-token': SECRET_TOKEN
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Erro ao parsear JSON: ${e.message}`));
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    req.end();
  });
}

/**
 * Buscar todas as situações de vendas
 */
async function buscarSituacoes() {
  console.log('📋 Buscando situações de vendas...');
  const response = await httpsRequest('/situacoes_vendas');
  
  if (response.data && Array.isArray(response.data)) {
    console.log(`✅ Encontradas ${response.data.length} situações`);
    
    // Procurar "Concretizada"
    const concretizada = response.data.find(s => 
      s.nome?.toLowerCase().includes('concret') || 
      s.descricao?.toLowerCase().includes('concret')
    );
    
    if (concretizada) {
      console.log(`   🎯 Situação "Concretizada": ID = ${concretizada.id} | Nome = "${concretizada.nome}"`);
      return concretizada.id;
    } else {
      console.log('   ⚠️  Situação "Concretizada" não encontrada!');
      console.log('   📋 Situações disponíveis:');
      response.data.forEach(s => {
        console.log(`      - ID ${s.id}: ${s.nome || s.descricao}`);
      });
      return null;
    }
  }
  
  throw new Error('Resposta inválida da API de situações');
}

/**
 * Buscar vendas com paginação
 */
async function buscarVendas(situacaoId) {
  console.log('');
  console.log('💰 Buscando vendas...');
  
  let allVendas = [];
  let pagina = 1;
  let hasMore = true;
  
  while (hasMore) {
    const path = `/vendas?data_inicio=${DATA_INICIO}&data_fim=${DATA_FIM}&situacao_id=${situacaoId}&pagina=${pagina}&limite=50`;
    console.log(`   📄 Página ${pagina}...`);
    
    const response = await httpsRequest(path);
    
    if (response.data && Array.isArray(response.data)) {
      allVendas = allVendas.concat(response.data);
      console.log(`      ✅ ${response.data.length} vendas encontradas`);
      
      // Verificar se há próxima página
      const total = response.meta?.total_registros || 0;
      const limite = response.meta?.limite_por_pagina || 50;
      const totalPaginas = Math.ceil(total / limite);
      
      if (pagina >= totalPaginas) {
        hasMore = false;
      } else {
        pagina++;
      }
    } else {
      hasMore = false;
    }
  }
  
  console.log(`   ✅ Total de vendas carregadas: ${allVendas.length}`);
  return allVendas;
}

/**
 * Calcular métricas
 */
function calcularMetricas(vendas) {
  console.log('');
  console.log('📊 Calculando métricas...');
  console.log('='.repeat(80));
  
  let totalVendas = vendas.length;
  let valorTotal = 0;
  let custoTotal = 0;
  let descontosTotal = 0;
  let fretesTotal = 0;
  
  // Formas de pagamento
  const formasPagamento = {};
  
  vendas.forEach(venda => {
    valorTotal += parseFloat(venda.valor_total || 0);
    custoTotal += parseFloat(venda.valor_custo || 0);
    descontosTotal += parseFloat(venda.desconto_valor || 0);
    fretesTotal += parseFloat(venda.valor_frete || 0);
    
    // Forma de pagamento
    const forma = venda.forma_pagamento || 'Não especificado';
    if (!formasPagamento[forma]) {
      formasPagamento[forma] = 0;
    }
    formasPagamento[forma] += parseFloat(venda.valor_total || 0);
  });
  
  const ticketMedio = totalVendas > 0 ? valorTotal / totalVendas : 0;
  const lucro = valorTotal - custoTotal;
  const margemLucro = valorTotal > 0 ? (lucro / valorTotal) * 100 : 0;
  
  // Exibir resultados
  console.log('');
  console.log('📈 FORMAS DE PAGAMENTO:');
  console.log('-'.repeat(80));
  Object.entries(formasPagamento)
    .sort((a, b) => b[1] - a[1])
    .forEach(([forma, valor]) => {
      console.log(`   ${forma.padEnd(30)} R$ ${valor.toFixed(2).padStart(12)}`);
    });
  
  console.log('');
  console.log('💎 TOTAIS:');
  console.log('-'.repeat(80));
  console.log(`   Ticket médio:     R$ ${ticketMedio.toFixed(2).padStart(12)}`);
  console.log(`   Qtd. vendas:      ${String(totalVendas).padStart(20)}`);
  console.log(`   Descontos:        R$ ${descontosTotal.toFixed(2).padStart(12)}`);
  console.log(`   Fretes:           R$ ${fretesTotal.toFixed(2).padStart(12)}`);
  console.log(`   Custos:           R$ ${custoTotal.toFixed(2).padStart(12)}`);
  console.log(`   Valor total:      R$ ${valorTotal.toFixed(2).padStart(12)}`);
  console.log(`   Lucro:            R$ ${lucro.toFixed(2).padStart(12)} (${margemLucro.toFixed(2)}%)`);
  
  console.log('');
  console.log('='.repeat(80));
  console.log('');
  
  // Comparar com valores esperados
  console.log('🔍 COMPARAÇÃO COM VALORES ESPERADOS:');
  console.log('-'.repeat(80));
  
  const esperado = {
    ticketMedio: 285.55,
    qtdVendas: 24,
    descontos: 300.00,
    fretes: 0.00,
    custos: 1198.78,
    valorTotal: 6853.30,
    lucro: 5654.52
  };
  
  const comparar = (nome, atual, esperado) => {
    const diff = atual - esperado;
    const diffPercent = esperado !== 0 ? (diff / esperado) * 100 : 0;
    const status = Math.abs(diffPercent) < 1 ? '✅' : '⚠️';
    console.log(`   ${status} ${nome.padEnd(20)} Atual: R$ ${atual.toFixed(2).padStart(10)} | Esperado: R$ ${esperado.toFixed(2).padStart(10)} | Diff: ${diff.toFixed(2).padStart(10)} (${diffPercent.toFixed(1)}%)`);
  };
  
  comparar('Ticket médio', ticketMedio, esperado.ticketMedio);
  console.log(`   ${totalVendas === esperado.qtdVendas ? '✅' : '⚠️'} ${'Qtd. vendas'.padEnd(20)} Atual: ${String(totalVendas).padStart(10)} | Esperado: ${String(esperado.qtdVendas).padStart(10)}`);
  comparar('Descontos', descontosTotal, esperado.descontos);
  comparar('Fretes', fretesTotal, esperado.fretes);
  comparar('Custos', custoTotal, esperado.custos);
  comparar('Valor total', valorTotal, esperado.valorTotal);
  comparar('Lucro', lucro, esperado.lucro);
  
  console.log('');
  console.log('='.repeat(80));
}

/**
 * Main
 */
async function main() {
  try {
    // Verificar tokens
    if (!ACCESS_TOKEN || !SECRET_TOKEN) {
      console.error('❌ ERRO: Tokens não configurados!');
      console.error('   Configure as variáveis de ambiente:');
      console.error('   - GESTAO_CLICK_ACCESS_TOKEN');
      console.error('   - GESTAO_CLICK_SECRET_ACCESS_TOKEN');
      process.exit(1);
    }
    
    // 1. Buscar ID da situação "Concretizada"
    const situacaoId = await buscarSituacoes();
    
    if (!situacaoId) {
      console.error('❌ Não foi possível encontrar a situação "Concretizada"');
      process.exit(1);
    }
    
    // 2. Buscar vendas
    const vendas = await buscarVendas(situacaoId);
    
    if (vendas.length === 0) {
      console.log('⚠️  Nenhuma venda encontrada no período!');
      process.exit(0);
    }
    
    // 3. Calcular e exibir métricas
    calcularMetricas(vendas);
    
    console.log('✅ Script executado com sucesso!');
    
  } catch (error) {
    console.error('');
    console.error('❌ ERRO:', error.message);
    console.error('');
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
    process.exit(1);
  }
}

// Executar
main();
