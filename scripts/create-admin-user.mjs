#!/usr/bin/env node

/**
 * Script para criar primeiro usuário ADMIN no sistema
 * 
 * Este script cria um usuário no Supabase Auth e na tabela users com role 'admin'
 */

import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import * as readline from 'readline';

// Carregar variáveis de ambiente
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Erro: Variáveis de ambiente não configuradas!');
  console.error('Certifique-se de que NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estão no .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);
const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createAdminUser() {
  console.log('\n🔐 Criação de Usuário Administrador\n');
  console.log('Este script criará um usuário com permissões de administrador no sistema.\n');

  try {
    // Coletar informações
    const email = await question('Email do administrador: ');
    const password = await question('Senha (mínimo 6 caracteres): ');
    const name = await question('Nome completo: ');

    if (!email || !password || password.length < 6) {
      console.error('\n❌ Email e senha (mínimo 6 caracteres) são obrigatórios!');
      process.exit(1);
    }

    console.log('\n🔄 Criando usuário no Supabase Auth...');

    // Criar usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Confirmar email automaticamente
      user_metadata: {
        full_name: name || email.split('@')[0],
      }
    });

    if (authError) {
      if (authError.message.includes('already registered')) {
        console.log('⚠️  Usuário já existe no Supabase Auth. Tentando atualizar...');
        
        // Buscar usuário existente
        const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
        
        if (listError) {
          throw listError;
        }

        const existingUser = users.find(u => u.email === email);
        
        if (!existingUser) {
          throw new Error('Usuário não encontrado');
        }

        console.log(`✅ Usuário encontrado: ${existingUser.id}`);

        // Verificar se usuário já existe na tabela users
        const dbUser = await prisma.user.findUnique({
          where: { id: existingUser.id }
        });

        if (dbUser) {
          // Atualizar role para admin
          await prisma.user.update({
            where: { id: existingUser.id },
            data: { role: 'admin' }
          });
          console.log('✅ Usuário atualizado para admin!');
        } else {
          // Criar na tabela users
          await prisma.user.create({
            data: {
              id: existingUser.id,
              email: existingUser.email,
              name: name || existingUser.email.split('@')[0],
              role: 'admin',
            }
          });
          console.log('✅ Usuário criado na tabela users com role admin!');
        }

        console.log('\n✅ Processo concluído!');
        console.log(`\n📧 Email: ${email}`);
        console.log(`👑 Role: admin`);
        console.log('\nVocê já pode fazer login no sistema!');
        
        rl.close();
        await prisma.$disconnect();
        return;
      }
      
      throw authError;
    }

    if (!authData.user) {
      throw new Error('Usuário não foi criado no Supabase Auth');
    }

    console.log('✅ Usuário criado no Supabase Auth!');
    console.log(`   ID: ${authData.user.id}`);

    console.log('\n🔄 Criando usuário na tabela users...');

    // Verificar se já existe (pode acontecer por triggers do Supabase)
    const existingUser = await prisma.user.findUnique({
      where: { id: authData.user.id }
    });

    if (existingUser) {
      // Atualizar role
      await prisma.user.update({
        where: { id: authData.user.id },
        data: { role: 'admin' }
      });
      console.log('✅ Usuário encontrado e atualizado para admin!');
    } else {
      // Criar usuário na tabela users com role admin
      await prisma.user.create({
        data: {
          id: authData.user.id,
          email: authData.user.email,
          name: name || authData.user.email.split('@')[0],
          role: 'admin',
        }
      });
      console.log('✅ Usuário criado na tabela users!');
    }

    console.log('\n✅ Usuário administrador criado com sucesso!');
    console.log('\n📋 Informações:');
    console.log(`   Email: ${email}`);
    console.log(`   Nome: ${name || email.split('@')[0]}`);
    console.log(`   Role: admin`);
    console.log(`   ID: ${authData.user.id}`);
    console.log('\n🎉 Você já pode fazer login no sistema com essas credenciais!');
    console.log('   Acesse: http://localhost:3001\n');

  } catch (error) {
    console.error('\n❌ Erro ao criar usuário:', error.message || error);
    console.error('\nDetalhes do erro:', error);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

// Executar
createAdminUser();
