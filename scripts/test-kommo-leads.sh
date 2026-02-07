#!/bin/bash

# Script para testar requisições de leads do Kommo e conseguir os 2920 leads
# Carrega as variáveis do .env

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🔍 Testando Requisições de Leads Kommo...${NC}\n"

# Carrega variáveis do .env
cd "$(dirname "$0")/.."
export $(grep -v '^#' .env | grep KOMMO | xargs)

echo "📌 Configuração:"
echo "   API URL: $KOMMO_API_URL"
echo "   Token (primeiros 30 chars): ${KOMMO_ACCESS_TOKEN:0:30}..."
echo ""

# Limpar arquivos temporários anteriores
rm -f /tmp/kommo_page_*.json

# Teste: Buscar TODOS os leads sem filtros
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo -e "${YELLOW}Buscar TODOS os leads (sem filtros)${NC}"
echo -e "${YELLOW}════════════════════════════════════════${NC}\n"

TOTAL_LEADS=0
PAGE=1
LIMIT=250
MAX_PAGES=50
ALL_LEAD_IDS_FILE="/tmp/kommo_all_ids.txt"
> "$ALL_LEAD_IDS_FILE"  # Limpar arquivo

while [ "$PAGE" -le "$MAX_PAGES" ]; do
  URL="${KOMMO_API_URL}/leads?page=${PAGE}&limit=${LIMIT}&with=contacts,custom_fields_values"
  
  echo -e "${BLUE}📄 Buscando página ${PAGE}...${NC}"
  
  RESPONSE=$(curl -s -w "\n%{http_code}" \
    -H "Authorization: Bearer $KOMMO_ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    "$URL")
  
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
  BODY=$(echo "$RESPONSE" | sed '$d')
  
  if [ "$HTTP_CODE" != "200" ]; then
    echo -e "${RED}❌ Erro na página ${PAGE}: HTTP $HTTP_CODE${NC}"
    echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    break
  fi
  
  # Salvar resposta
  echo "$BODY" > "/tmp/kommo_page_${PAGE}.json"
  
  # Contar leads
  LEAD_COUNT=$(echo "$BODY" | jq '._embedded.leads | length' 2>/dev/null || echo "0")
  
  if [ "$LEAD_COUNT" -eq "0" ]; then
    echo -e "${YELLOW}⚠️  Nenhum lead na página ${PAGE}${NC}"
    break
  fi
  
  # Extrair IDs
  echo "$BODY" | jq -r '._embedded.leads[].id' 2>/dev/null >> "$ALL_LEAD_IDS_FILE"
  
  TOTAL_LEADS=$((TOTAL_LEADS + LEAD_COUNT))
  echo -e "${GREEN}✅ Página ${PAGE}: ${LEAD_COUNT} leads (Total acumulado: ${TOTAL_LEADS})${NC}"
  
  # Verificar se há mais páginas
  HAS_NEXT=$(echo "$BODY" | jq 'if has("_links") and (._links.next != null) then true else false end' 2>/dev/null || echo "false")
  
  if [ "$LEAD_COUNT" -lt "$LIMIT" ]; then
    echo -e "${GREEN}🏁 Última página (recebeu ${LEAD_COUNT} < ${LIMIT})${NC}"
    break
  fi
  
  if [ "$HAS_NEXT" = "false" ]; then
    echo -e "${GREEN}🏁 Sem link 'next' na resposta${NC}"
    break
  fi
  
  PAGE=$((PAGE + 1))
  sleep 0.3  # Pequeno delay para evitar rate limiting
done

# Contar IDs únicos
UNIQUE_IDS=$(sort -u "$ALL_LEAD_IDS_FILE" | grep -v '^$' | wc -l)

echo ""
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo -e "${GREEN}📊 RESULTADO FINAL:${NC}"
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo "   Total de páginas buscadas: $((PAGE - 1))"
echo "   Total de leads (soma): $TOTAL_LEADS"
echo "   IDs únicos: $UNIQUE_IDS"

# Verificar leads fechados e deletados
echo ""
echo -e "${YELLOW}Verificando leads fechados e deletados...${NC}"
CLOSED_COUNT=0
DELETED_COUNT=0
ACTIVE_COUNT=0

for page_file in /tmp/kommo_page_*.json; do
  if [ -f "$page_file" ]; then
    CLOSED=$(jq '[._embedded.leads[] | select(.closed_at != null)] | length' "$page_file" 2>/dev/null || echo "0")
    DELETED=$(jq '[._embedded.leads[] | select(.is_deleted == true)] | length' "$page_file" 2>/dev/null || echo "0")
    ACTIVE=$(jq '[._embedded.leads[] | select(.closed_at == null and (.is_deleted != true))] | length' "$page_file" 2>/dev/null || echo "0")
    
    CLOSED_COUNT=$((CLOSED_COUNT + CLOSED))
    DELETED_COUNT=$((DELETED_COUNT + DELETED))
    ACTIVE_COUNT=$((ACTIVE_COUNT + ACTIVE))
  fi
done

echo "   Leads fechados: $CLOSED_COUNT"
echo "   Leads deletados: $DELETED_COUNT"
echo "   Leads ativos: $ACTIVE_COUNT"
echo "   Total (fechados + deletados + ativos): $((CLOSED_COUNT + DELETED_COUNT + ACTIVE_COUNT))"

# Limpar arquivos temporários
rm -f /tmp/kommo_page_*.json
rm -f "$ALL_LEAD_IDS_FILE"

echo ""
if [ "$UNIQUE_IDS" -eq 2920 ]; then
  echo -e "${GREEN}✅ SUCESSO! Conseguimos exatamente os 2920 leads!${NC}"
elif [ "$UNIQUE_IDS" -ge 2920 ]; then
  echo -e "${GREEN}✅ Conseguimos ${UNIQUE_IDS} leads (mais que os 2920 esperados)${NC}"
else
  echo -e "${YELLOW}⚠️  Conseguimos ${UNIQUE_IDS} leads (esperado: 2920, faltam $((2920 - UNIQUE_IDS)))${NC}"
fi
