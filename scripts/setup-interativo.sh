#!/bin/bash

# ========================================
# Script Interativo de Setup
# ========================================

clear

cat << "EOF"
╔══════════════════════════════════════════════════════════════════╗
║                                                                  ║
║        🚀 SETUP INTERATIVO - DASHBOARD PERSONAL                 ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
EOF

echo ""
echo "Este script vai te guiar pelo processo de setup passo a passo."
echo ""

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Verificar se .env existe
if [ ! -f .env ]; then
    echo -e "${RED}❌ Arquivo .env não encontrado!${NC}"
    echo "Criando arquivo .env..."
    cp .env.example .env 2>/dev/null || touch .env
    echo -e "${GREEN}✅ Arquivo .env criado${NC}"
fi

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 1: Verificar Variáveis de Ambiente${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

# Carregar .env
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Verificar cada variável
echo "Verificando configurações..."
echo ""

# Função para verificar variável
check_var() {
    local var_name=$1
    local var_value=$2
    local is_required=$3
    
    if [ -z "$var_value" ] || [[ "$var_value" == *"["* ]] || [[ "$var_value" == *"SUA"* ]]; then
        if [ "$is_required" = "true" ]; then
            echo -e "${RED}❌ $var_name: NÃO CONFIGURADO${NC}"
            return 1
        else
            echo -e "${YELLOW}⚠️  $var_name: NÃO CONFIGURADO (opcional)${NC}"
            return 0
        fi
    else
        echo -e "${GREEN}✅ $var_name: Configurado${NC}"
        return 0
    fi
}

has_errors=0

check_var "NEXT_PUBLIC_SUPABASE_URL" "$NEXT_PUBLIC_SUPABASE_URL" "true" || has_errors=1
check_var "NEXT_PUBLIC_SUPABASE_ANON_KEY" "$NEXT_PUBLIC_SUPABASE_ANON_KEY" "true" || has_errors=1
check_var "DATABASE_URL" "$DATABASE_URL" "true" || has_errors=1
check_var "DIRECT_URL" "$DIRECT_URL" "true" || has_errors=1
check_var "NEXTAUTH_SECRET" "$NEXTAUTH_SECRET" "true" || has_errors=1

echo ""

if [ $has_errors -eq 1 ]; then
    echo -e "${RED}════════════════════════════════════════════════════════════${NC}"
    echo -e "${YELLOW}⚠️  Algumas configurações estão faltando!${NC}"
    echo -e "${RED}════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "${CYAN}📋 O que fazer:${NC}"
    echo ""
    echo "1. Abra o Dashboard do Supabase:"
    echo -e "   ${BLUE}https://supabase.com/dashboard/project/dhjqfyaonahrphlztlxd${NC}"
    echo ""
    echo "2. Copie as informações necessárias:"
    echo "   • Settings → API → anon public key"
    echo "   • Settings → Database → Connection string (senha)"
    echo ""
    echo "3. Gere o NEXTAUTH_SECRET:"
    echo -e "   ${BLUE}openssl rand -base64 32${NC}"
    echo ""
    echo "4. Edite o arquivo .env e cole as informações"
    echo ""
    echo "5. Execute este script novamente"
    echo ""
    echo -e "${YELLOW}📖 Para mais detalhes, leia: GUIA-SUPABASE-DASHBOARD.md${NC}"
    echo ""
    exit 1
fi

echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ Todas as variáveis de ambiente estão configuradas!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo ""

read -p "Deseja continuar com o setup? (s/n): " continue_setup

if [ "$continue_setup" != "s" ] && [ "$continue_setup" != "S" ]; then
    echo "Setup cancelado."
    exit 0
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 2: Instalar Dependências${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

if [ -d "node_modules" ]; then
    echo -e "${YELLOW}node_modules já existe. Deseja reinstalar? (s/n):${NC}"
    read reinstall
    if [ "$reinstall" = "s" ] || [ "$reinstall" = "S" ]; then
        echo "Instalando dependências..."
        npm install
    else
        echo "Pulando instalação de dependências."
    fi
else
    echo "Instalando dependências..."
    npm install
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 3: Verificar Conexão com Supabase${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

npm run verify:supabase

if [ $? -ne 0 ]; then
    echo ""
    echo -e "${RED}❌ Erro na verificação do Supabase${NC}"
    echo -e "${YELLOW}Revise as configurações no .env e tente novamente.${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 4: Configurar Banco de Dados (Prisma)${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

echo "Gerando Prisma Client..."
npx prisma generate

echo ""
echo "Aplicando migrations..."
npx prisma migrate deploy

if [ $? -ne 0 ]; then
    echo ""
    echo -e "${YELLOW}⚠️  Erro ao aplicar migrations.${NC}"
    echo "Tentando com migrate dev..."
    npx prisma migrate dev --name init
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 5: Popular Banco com Dados Iniciais${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

read -p "Deseja popular o banco com dados iniciais? (s/n): " seed_db

if [ "$seed_db" = "s" ] || [ "$seed_db" = "S" ]; then
    npm run seed:system
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Passo 6: Teste Final${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

npm run test:setup

echo ""
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 Setup Concluído com Sucesso!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${CYAN}Próximos passos:${NC}"
echo ""
echo -e "1. Rodar o projeto: ${BLUE}npm run dev${NC}"
echo -e "2. Acessar: ${BLUE}http://localhost:3000${NC}"
echo ""
echo -e "${YELLOW}📖 Documentação disponível em:${NC}"
echo "   • RESUMO.md"
echo "   • INICIO-RAPIDO.md"
echo "   • SETUP-NOVO-CLIENTE.md"
echo ""

read -p "Deseja iniciar o servidor agora? (s/n): " start_server

if [ "$start_server" = "s" ] || [ "$start_server" = "S" ]; then
    echo ""
    echo -e "${GREEN}Iniciando servidor...${NC}"
    echo ""
    npm run dev
fi
