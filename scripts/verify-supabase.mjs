#!/usr/bin/env node

/**
 * Script de Verificação da Configuração do Supabase
 * 
 * Este script verifica se todas as configurações necessárias
 * do Supabase estão corretas e funcionando.
 */

import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'

// Carregar variáveis de ambiente
config()

// Cores para terminal
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logSection(title) {
  console.log('\n' + '='.repeat(60))
  log(title, 'blue')
  console.log('='.repeat(60))
}

async function checkSupabaseConfig() {
  logSection('🔍 VERIFICAÇÃO DA CONFIGURAÇÃO DO SUPABASE')

  // 1. Verificar variáveis de ambiente
  logSection('1️⃣  Verificando Variáveis de Ambiente')
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const databaseUrl = process.env.DATABASE_URL
  const directUrl = process.env.DIRECT_URL

  const checks = [
    { name: 'NEXT_PUBLIC_SUPABASE_URL', value: supabaseUrl, required: true },
    { name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', value: supabaseAnonKey, required: true },
    { name: 'SUPABASE_SERVICE_ROLE_KEY', value: supabaseServiceKey, required: false },
    { name: 'DATABASE_URL', value: databaseUrl, required: true },
    { name: 'DIRECT_URL', value: directUrl, required: true },
  ]

  let hasErrors = false

  checks.forEach(check => {
    const exists = check.value && check.value.length > 0
    const isPlaceholder = check.value && (
      check.value.includes('[') || 
      check.value.includes('sua-senha') ||
      check.value.includes('SUA-SENHA')
    )
    
    if (!exists && check.required) {
      log(`❌ ${check.name}: NÃO CONFIGURADO`, 'red')
      hasErrors = true
    } else if (isPlaceholder) {
      log(`⚠️  ${check.name}: CONTÉM PLACEHOLDER (precisa substituir)`, 'yellow')
      hasErrors = true
    } else if (exists) {
      const preview = check.value.substring(0, 30) + '...'
      log(`✅ ${check.name}: ${preview}`, 'green')
    } else {
      log(`⚠️  ${check.name}: NÃO CONFIGURADO (opcional)`, 'yellow')
    }
  })

  if (hasErrors) {
    log('\n❌ Existem erros nas configurações!', 'red')
    log('Por favor, complete o arquivo .env antes de continuar.\n', 'yellow')
    process.exit(1)
  }

  // 2. Testar conexão com Supabase
  logSection('2️⃣  Testando Conexão com Supabase')

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    
    // Testar ping básico
    const { data, error } = await supabase
      .from('users')
      .select('count')
      .limit(1)

    if (error && error.code !== 'PGRST116') { // PGRST116 = tabela não existe (ok no primeiro setup)
      log(`⚠️  Aviso: ${error.message}`, 'yellow')
      
      if (error.message.includes('relation') && error.message.includes('does not exist')) {
        log('ℹ️  A tabela "users" ainda não existe. Execute as migrations do Prisma:', 'blue')
        log('   npx prisma migrate deploy', 'magenta')
      }
    } else {
      log('✅ Conexão com Supabase estabelecida com sucesso!', 'green')
    }
  } catch (error) {
    log(`❌ Erro ao conectar com Supabase: ${error.message}`, 'red')
    hasErrors = true
  }

  // 3. Testar autenticação
  logSection('3️⃣  Testando Autenticação')

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    
    const { data, error } = await supabase.auth.getSession()
    
    if (error) {
      log(`⚠️  Aviso na autenticação: ${error.message}`, 'yellow')
    } else {
      log('✅ Sistema de autenticação do Supabase funcionando!', 'green')
    }
  } catch (error) {
    log(`❌ Erro ao testar autenticação: ${error.message}`, 'red')
  }

  // 4. Verificar formato das chaves
  logSection('4️⃣  Verificando Formato das Chaves')

  if (supabaseAnonKey && supabaseAnonKey.startsWith('eyJ')) {
    log('✅ ANON KEY está no formato JWT correto', 'green')
  } else {
    log('⚠️  ANON KEY pode estar em formato incorreto', 'yellow')
    log('   Deve ser um JWT começando com "eyJ..."', 'yellow')
  }

  if (supabaseServiceKey) {
    if (supabaseServiceKey.startsWith('eyJ')) {
      log('✅ SERVICE ROLE KEY está no formato JWT correto', 'green')
    } else {
      log('⚠️  SERVICE ROLE KEY pode estar em formato incorreto', 'yellow')
      log('   Deve ser um JWT começando com "eyJ..."', 'yellow')
    }
  }

  // 5. Resumo final
  logSection('📊 RESUMO')

  if (!hasErrors) {
    log('\n✅ Todas as verificações passaram!', 'green')
    log('\nPróximos passos:', 'blue')
    log('1. Execute: npx prisma generate', 'magenta')
    log('2. Execute: npx prisma migrate deploy', 'magenta')
    log('3. Execute: npm run seed:system', 'magenta')
    log('4. Execute: npm run dev\n', 'magenta')
  } else {
    log('\n❌ Existem problemas que precisam ser resolvidos.', 'red')
    log('Revise as mensagens acima e corrija o arquivo .env\n', 'yellow')
  }
}

// Executar verificação
checkSupabaseConfig().catch(error => {
  log(`\n❌ Erro fatal: ${error.message}`, 'red')
  console.error(error)
  process.exit(1)
})
