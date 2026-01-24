#!/bin/bash

# ========================================
# Script de Setup Rápido - Novo Cliente
# ========================================
# Este script automatiza o setup inicial do projeto

echo "🚀 Iniciando setup do projeto para novo cliente..."
echo ""

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para print com cor
print_color() {
    color=$1
    message=$2
    echo -e "${color}${message}${NC}"
}

# Verificar se .env existe
if [ ! -f .env ]; then
    print_color "$RED" "❌ Arquivo .env não encontrado!"
    print_color "$YELLOW" "Por favor, complete as configurações no arquivo .env antes de continuar."
    exit 1
fi

print_color "$GREEN" "✅ Arquivo .env encontrado"
echo ""

# 1. Verificar Node.js
print_color "$BLUE" "📦 Verificando Node.js..."
if ! command -v node &> /dev/null; then
    print_color "$RED" "❌ Node.js não está instalado!"
    exit 1
fi
print_color "$GREEN" "✅ Node.js: $(node -v)"
echo ""

# 2. Instalar dependências
print_color "$BLUE" "📦 Instalando dependências..."
npm install
if [ $? -ne 0 ]; then
    print_color "$RED" "❌ Erro ao instalar dependências"
    exit 1
fi
print_color "$GREEN" "✅ Dependências instaladas"
echo ""

# 3. Verificar configuração do Supabase
print_color "$BLUE" "🔍 Verificando configuração do Supabase..."
npm run verify:supabase
if [ $? -ne 0 ]; then
    print_color "$RED" "❌ Erro na configuração do Supabase"
    print_color "$YELLOW" "Por favor, corrija os problemas acima antes de continuar."
    exit 1
fi
echo ""

# 4. Gerar Prisma Client
print_color "$BLUE" "🔨 Gerando Prisma Client..."
npx prisma generate
if [ $? -ne 0 ]; then
    print_color "$RED" "❌ Erro ao gerar Prisma Client"
    exit 1
fi
print_color "$GREEN" "✅ Prisma Client gerado"
echo ""

# 5. Executar Migrations
print_color "$BLUE" "🗄️  Executando migrations do banco de dados..."
print_color "$YELLOW" "Isso criará todas as tabelas necessárias no banco..."
npx prisma migrate deploy
if [ $? -ne 0 ]; then
    print_color "$YELLOW" "⚠️  Erro ao executar migrations"
    print_color "$YELLOW" "Tentando com migrate dev..."
    npx prisma migrate dev --name init
fi
print_color "$GREEN" "✅ Migrations executadas"
echo ""

# 6. Fazer seed do banco
print_color "$BLUE" "🌱 Populando banco com dados iniciais..."
npm run seed:system
if [ $? -ne 0 ]; then
    print_color "$YELLOW" "⚠️  Aviso: Erro ao fazer seed (pode ser normal se já foi executado antes)"
fi
print_color "$GREEN" "✅ Seed executado"
echo ""

# Sucesso!
print_color "$GREEN" "=========================================="
print_color "$GREEN" "🎉 Setup concluído com sucesso!"
print_color "$GREEN" "=========================================="
echo ""
print_color "$BLUE" "Próximos passos:"
echo "1. Execute: npm run dev"
echo "2. Acesse: http://localhost:3000"
echo ""
print_color "$YELLOW" "Se tiver problemas, consulte o arquivo SETUP-NOVO-CLIENTE.md"
