#!/usr/bin/env node

/**
 * Script para testar a API de campos de OS
 * 
 * Uso:
 *   node scripts/testar-campos-os.mjs [os_id]
 * 
 * Exemplo:
 *   node scripts/testar-campos-os.mjs 12345
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Carregar variáveis de ambiente
config({ path: join(__dirname, '..', '.env.local') });
config({ path: join(__dirname, '..', '.env') });

const GESTAO_CLICK_API_URL = process.env.GESTAO_CLICK_API_URL || 'https://api.gestaoclick.com';
const GESTAO_CLICK_ACCESS_TOKEN = process.env.GESTAO_CLICK_ACCESS_TOKEN || '';
const GESTAO_CLICK_SECRET_ACCESS_TOKEN = process.env.GESTAO_CLICK_SECRET_ACCESS_TOKEN || '';

const osId = process.argv[2] || null;

async function buscarCamposOS() {
  console.log('\n========================================');
  console.log('🔍 BUSCANDO CAMPOS DE ORDEM DE SERVIÇO');
  console.log('========================================\n');

  if (!GESTAO_CLICK_ACCESS_TOKEN || !GESTAO_CLICK_SECRET_ACCESS_TOKEN) {
    console.error('❌ Erro: Tokens de autenticação não configurados!');
    console.error('   Configure GESTAO_CLICK_ACCESS_TOKEN e GESTAO_CLICK_SECRET_ACCESS_TOKEN no .env');
    process.exit(1);
  }

  const headers = {
    'Content-Type': 'application/json',
    'access-token': GESTAO_CLICK_ACCESS_TOKEN,
    'secret-access-token': GESTAO_CLICK_SECRET_ACCESS_TOKEN,
  };

  try {
    // 1. Buscar atributos disponíveis
    console.log('📋 1. Buscando atributos de OS...');
    const atributosResponse = await fetch(`${GESTAO_CLICK_API_URL}/atributos_ordens_servicos`, {
      method: 'GET',
      headers,
    });

    if (!atributosResponse.ok) {
      const errorText = await atributosResponse.text();
      throw new Error(`Erro ao buscar atributos: ${atributosResponse.status} - ${errorText}`);
    }

    const atributosData = await atributosResponse.json();
    console.log('✅ Atributos recebidos!\n');

    // 2. Buscar OS de exemplo
    console.log('📋 2. Buscando OS de exemplo...');
    let osExemplo = null;
    let camposNormais = [];

    if (osId) {
      console.log(`   Buscando OS específica: ${osId}`);
      const osResponse = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos/${osId}`, {
        method: 'GET',
        headers,
      });

      if (osResponse.ok) {
        const osData = await osResponse.json();
        osExemplo = osData.data || osData;
        camposNormais = Object.keys(osExemplo).filter(key => 
          !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
        );
        console.log('✅ OS encontrada!\n');
      } else {
        console.log(`⚠️  OS ${osId} não encontrada, buscando primeira da lista...\n`);
      }
    }

    if (!osExemplo) {
      const osListResponse = await fetch(`${GESTAO_CLICK_API_URL}/ordens_servicos?limite=1`, {
        method: 'GET',
        headers,
      });

      if (osListResponse.ok) {
        const osListData = await osListResponse.json();
        console.log('🔍 Estrutura da resposta da lista de OS:', JSON.stringify(osListData, null, 2).substring(0, 500));
        
        const osList = osListData.data || osListData;
        
        if (Array.isArray(osList) && osList.length > 0) {
          osExemplo = osList[0];
          camposNormais = Object.keys(osExemplo).filter(key => 
            !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
          );
          console.log('✅ Primeira OS da lista encontrada!\n');
          console.log('🔍 Estrutura da OS:', JSON.stringify(osExemplo, null, 2).substring(0, 1000));
        } else if (osList && typeof osList === 'object' && !Array.isArray(osList)) {
          osExemplo = osList;
          camposNormais = Object.keys(osExemplo).filter(key => 
            !['servicos', 'produtos', 'pagamentos', 'equipamentos'].includes(key)
          );
          console.log('✅ OS encontrada!\n');
          console.log('🔍 Estrutura da OS:', JSON.stringify(osExemplo, null, 2).substring(0, 1000));
        } else {
          console.log('⚠️  Nenhuma OS encontrada na lista');
          console.log('🔍 Dados recebidos:', JSON.stringify(osListData, null, 2));
        }
      } else {
        const errorText = await osListResponse.text();
        console.log('⚠️  Erro ao buscar lista de OS:', osListResponse.status, errorText);
      }
    } else {
      console.log('🔍 Estrutura da OS específica:', JSON.stringify(osExemplo, null, 2).substring(0, 1000));
    }

    // 3. Processar dados
    const atributosExtras = Array.isArray(atributosData.data) 
      ? atributosData.data 
      : Array.isArray(atributosData) 
        ? atributosData 
        : [];

    // 4. Campos normais baseados na interface TypeScript (caso não tenha OS de exemplo)
    const camposNormaisInterface = [
      'id', 'codigo', 'data', 'data_entrada', 'data_saida', 'data_previsao',
      'cliente_id', 'nome_cliente', 'valor_total', 'situacao_id', 'nome_situacao',
      'vendedor_id', 'nome_vendedor', 'tecnico_id', 'nome_tecnico',
      'centro_custo_id', 'nome_centro_custo', 'loja_id', 'nome_loja',
      'canal_venda', 'canal_venda_id', 'nome_canal_venda',
      'equipamento', 'marca', 'modelo', 'numero_serie',
      'defeito_reclamado', 'defeito_constatado', 'solucao',
      'valor_mao_obra', 'valor_pecas', 'valor_desconto', 'valor_frete',
      'tipo_desconto', 'desconto_valor', 'desconto_porcentagem',
      'condicao_pagamento', 'forma_pagamento_id', 'nome_forma_pagamento',
      'observacoes', 'observacoes_internas', 'aos_cuidados_de', 'introducao'
    ];

    // Se não tiver OS de exemplo, usar campos da interface
    if (camposNormais.length === 0) {
      camposNormais = camposNormaisInterface;
    }

    // 4. Exibir resultados
    console.log('\n========================================');
    console.log('📊 RESULTADOS');
    console.log('========================================\n');

    console.log('📌 CAMPOS NORMAIS:');
    console.log(`   Total: ${camposNormais.length} campos\n`);
    if (osExemplo && Object.keys(osExemplo).length > 0) {
      camposNormais.forEach((campo, index) => {
        const valor = osExemplo?.[campo];
        const tipo = typeof valor;
        const exemplo = valor !== undefined && valor !== null 
          ? String(valor).substring(0, 50) + (String(valor).length > 50 ? '...' : '')
          : 'null';
        console.log(`   ${index + 1}. ${campo.padEnd(30)} [${tipo.padEnd(8)}] ${exemplo}`);
      });
    } else {
      console.log('   ⚠️  Nenhuma OS encontrada no sistema para exemplo');
      console.log('   📋 Listando campos baseados na interface TypeScript:\n');
      camposNormais.forEach((campo, index) => {
        console.log(`   ${index + 1}. ${campo}`);
      });
    }

    console.log('\n📌 ATRIBUTOS EXTRAS:');
    console.log(`   Total: ${atributosExtras.length} atributos\n`);
    if (atributosExtras.length === 0) {
      console.log('   ⚠️  Nenhum atributo extra encontrado');
    } else {
      atributosExtras.forEach((attr, index) => {
        const descricao = attr.descricao || attr.nome || attr.atributo?.descricao || 'Sem descrição';
        const tipo = attr.tipo || attr.tipo_dado || attr.atributo?.tipo || 'Não especificado';
        const obrigatorio = attr.obrigatorio === true ? 'Sim' : 'Não';
        console.log(`   ${index + 1}. ${descricao}`);
        console.log(`      Tipo: ${tipo}`);
        console.log(`      Obrigatório: ${obrigatorio}`);
        if (attr.valores || attr.opcoes || attr.valores_possiveis) {
          const valores = attr.valores || attr.opcoes || attr.valores_possiveis;
          console.log(`      Valores possíveis: ${Array.isArray(valores) ? valores.join(', ') : valores}`);
        }
        console.log('');
      });
    }

    if (osExemplo) {
      console.log('\n📌 OS DE EXEMPLO:');
      console.log(`   ID: ${osExemplo.id}`);
      console.log(`   Código: ${osExemplo.codigo || 'N/A'}`);
      console.log(`   Cliente: ${osExemplo.nome_cliente || osExemplo.cliente || 'N/A'}`);
      console.log(`   Valor Total: ${osExemplo.valor_total || 'N/A'}`);
      console.log(`   Situação: ${osExemplo.nome_situacao || osExemplo.situacao || 'N/A'}`);
    }

    console.log('\n========================================');
    console.log('✅ CONCLUÍDO');
    console.log('========================================\n');

    // Retornar JSON estruturado
    return {
      sucesso: true,
      campos_normais: camposNormais.map(campo => ({
        nome: campo,
        tipo: typeof osExemplo?.[campo],
        exemplo: osExemplo?.[campo] !== undefined ? String(osExemplo[campo]).substring(0, 100) : null
      })),
      atributos_extras: atributosExtras.map(attr => ({
        id: attr.id,
        descricao: attr.descricao || attr.nome || attr.atributo?.descricao,
        tipo: attr.tipo || attr.tipo_dado || attr.atributo?.tipo,
        obrigatorio: attr.obrigatorio === true,
        valores_possiveis: attr.valores || attr.opcoes || attr.valores_possiveis,
        estrutura_completa: attr
      })),
      os_exemplo: osExemplo ? {
        id: osExemplo.id,
        codigo: osExemplo.codigo,
        campos_disponiveis: Object.keys(osExemplo)
      } : null,
      resumo: {
        total_campos_normais: camposNormais.length,
        total_atributos_extras: atributosExtras.length,
        tem_os_exemplo: !!osExemplo
      }
    };

  } catch (error) {
    console.error('\n❌ ERRO:', error.message);
    if (error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Executar
buscarCamposOS()
  .then(resultado => {
    console.log('\n📄 JSON COMPLETO:');
    console.log(JSON.stringify(resultado, null, 2));
  })
  .catch(error => {
    console.error('Erro fatal:', error);
    process.exit(1);
  });

