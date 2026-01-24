#!/usr/bin/env node

/**
 * Script de Teste Completo do Setup
 * 
 * Este script testa todas as partes do projeto após o setup
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { config } from 'dotenv';

const execAsync = promisify(exec);
config();

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(`  ${title}`, 'cyan');
  console.log('='.repeat(60));
}

async function runTest(name, testFn) {
  try {
    const result = await testFn();
    if (result) {
      log(`✅ ${name}`, 'green');
      return true;
    } else {
      log(`❌ ${name}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ ${name}: ${error.message}`, 'red');
    return false;
  }
}

async function testAll() {
  logSection('🧪 INICIANDO TESTES COMPLETOS');
  
  const results = {
    passed: 0,
    failed: 0,
    warnings: 0,
  };

  // Teste 1: Variáveis de ambiente
  logSection('1️⃣  Variáveis de Ambiente');
  
  const envTests = [
    {
      name: 'NEXT_PUBLIC_SUPABASE_URL',
      test: () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('['),
    },
    {
      name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      test: () => !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.startsWith('eyJ'),
    },
    {
      name: 'DATABASE_URL',
      test: () => !!process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('[') && !process.env.DATABASE_URL.includes('SUA'),
    },
    {
      name: 'DIRECT_URL',
      test: () => !!process.env.DIRECT_URL && !process.env.DIRECT_URL.includes('[') && !process.env.DIRECT_URL.includes('SUA'),
    },
    {
      name: 'NEXTAUTH_SECRET',
      test: () => !!process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_SECRET.length > 10,
    },
  ];

  for (const test of envTests) {
    const passed = await runTest(test.name, test.test);
    passed ? results.passed++ : results.failed++;
  }

  // Teste 2: Node Modules
  logSection('2️⃣  Dependências');
  
  const modulesTests = [
    {
      name: 'node_modules existe',
      test: async () => {
        try {
          await execAsync('test -d node_modules');
          return true;
        } catch {
          return false;
        }
      },
    },
    {
      name: '@prisma/client instalado',
      test: async () => {
        try {
          await execAsync('test -d node_modules/@prisma/client');
          return true;
        } catch {
          return false;
        }
      },
    },
    {
      name: 'next instalado',
      test: async () => {
        try {
          await execAsync('test -d node_modules/next');
          return true;
        } catch {
          return false;
        }
      },
    },
  ];

  for (const test of modulesTests) {
    const passed = await runTest(test.name, test.test);
    passed ? results.passed++ : results.failed++;
  }

  // Teste 3: Prisma
  logSection('3️⃣  Prisma');
  
  const prismaTests = [
    {
      name: 'Prisma Client gerado',
      test: async () => {
        try {
          await execAsync('test -d node_modules/.prisma/client');
          return true;
        } catch {
          return false;
        }
      },
    },
    {
      name: 'Schema do Prisma válido',
      test: async () => {
        try {
          const { stdout } = await execAsync('npx prisma validate');
          return stdout.includes('valid') || stdout.includes('validated');
        } catch {
          return false;
        }
      },
    },
  ];

  for (const test of prismaTests) {
    const passed = await runTest(test.name, test.test);
    passed ? results.passed++ : results.failed++;
  }

  // Teste 4: Conexão com banco
  logSection('4️⃣  Conexão com Banco de Dados');
  
  const dbTests = [
    {
      name: 'Conexão com PostgreSQL',
      test: async () => {
        try {
          const { PrismaClient } = await import('@prisma/client');
          const prisma = new PrismaClient();
          await prisma.$connect();
          await prisma.$disconnect();
          return true;
        } catch (error) {
          log(`   Erro: ${error.message}`, 'yellow');
          return false;
        }
      },
    },
  ];

  for (const test of dbTests) {
    const passed = await runTest(test.name, test.test);
    passed ? results.passed++ : results.failed++;
  }

  // Teste 5: Supabase
  logSection('5️⃣  Supabase');
  
  const supabaseTests = [
    {
      name: 'Cliente Supabase criado',
      test: async () => {
        try {
          const { createClient } = await import('@supabase/supabase-js');
          const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
          );
          return !!supabase;
        } catch (error) {
          log(`   Erro: ${error.message}`, 'yellow');
          return false;
        }
      },
    },
  ];

  for (const test of supabaseTests) {
    const passed = await runTest(test.name, test.test);
    passed ? results.passed++ : results.failed++;
  }

  // Resumo final
  logSection('📊 RESUMO DOS TESTES');
  
  const total = results.passed + results.failed;
  const percentage = ((results.passed / total) * 100).toFixed(1);
  
  log(`\nTotal de testes: ${total}`, 'blue');
  log(`✅ Passou: ${results.passed}`, 'green');
  log(`❌ Falhou: ${results.failed}`, 'red');
  log(`📈 Taxa de sucesso: ${percentage}%\n`, 'cyan');

  if (results.failed === 0) {
    log('🎉 PARABÉNS! Todos os testes passaram!', 'green');
    log('O projeto está pronto para uso.', 'green');
    log('\nPróximos passos:', 'blue');
    log('1. Execute: npm run dev', 'magenta');
    log('2. Acesse: http://localhost:3000\n', 'magenta');
    return true;
  } else {
    log('⚠️  Alguns testes falharam.', 'yellow');
    log('Revise as mensagens acima e corrija os problemas.\n', 'yellow');
    
    if (results.failed <= 2) {
      log('💡 Dica: Os problemas parecem menores. Tente resolver e teste novamente.', 'blue');
    } else {
      log('💡 Dica: Execute o setup novamente: ./scripts/setup-novo-cliente.sh', 'blue');
    }
    
    return false;
  }
}

// Executar testes
testAll()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    log(`\n❌ Erro fatal: ${error.message}`, 'red');
    console.error(error);
    process.exit(1);
  });
