#!/bin/bash

# Script para testar autenticação Kommo
# Carrega as variáveis do .env

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🔍 Testando Autenticação Kommo...${NC}\n"

# Carrega variáveis do .env
export $(grep -v '^#' .env | grep KOMMO | xargs)

echo "📌 Configuração:"
echo "   Base URL: $KOMMO_BASE_URL"
echo "   API URL: $KOMMO_API_URL"
echo "   Token (primeiros 30 chars): ${KOMMO_ACCESS_TOKEN:0:30}..."
echo ""

# Teste 1: Buscar informações da conta
echo -e "${YELLOW}Teste 1: GET /api/v4/account${NC}"
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "Authorization: Bearer $KOMMO_ACCESS_TOKEN" \
  "$KOMMO_API_URL/account")

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
  echo -e "${GREEN}✅ Status: $HTTP_CODE${NC}"
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
else
  echo -e "${RED}❌ Status: $HTTP_CODE${NC}"
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
fi

echo ""

# Teste 2: Buscar pipelines
echo -e "${YELLOW}Teste 2: GET /api/v4/leads/pipelines${NC}"
RESPONSE=$(curl -s -w "\n%{http_code}" \
  -H "Authorization: Bearer $KOMMO_ACCESS_TOKEN" \
  "$KOMMO_API_URL/leads/pipelines")

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
  echo -e "${GREEN}✅ Status: $HTTP_CODE${NC}"
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
else
  echo -e "${RED}❌ Status: $HTTP_CODE${NC}"
  echo "Resposta:"
  echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
fi

echo ""
echo -e "${YELLOW}🔍 Diagnóstico:${NC}"

if [ "$HTTP_CODE" = "401" ]; then
  echo -e "${RED}❌ Autenticação falhou (401 Unauthorized)${NC}"
  echo ""
  echo "Possíveis causas:"
  echo "1. Token expirado ou inválido"
  echo "2. Token não tem permissões necessárias"
  echo "3. API URL incorreta para esta conta"
  echo ""
  echo "Soluções:"
  echo "1. Gerar novo token em: $KOMMO_BASE_URL/settings/integrations/"
  echo "2. Verificar se a integração está ativa"
  echo "3. Confirmar que o api_domain no token é: api-c.kommo.com"
elif [ "$HTTP_CODE" = "200" ]; then
  echo -e "${GREEN}✅ Autenticação funcionando corretamente!${NC}"
else
  echo -e "${YELLOW}⚠️  Status inesperado: $HTTP_CODE${NC}"
fi
