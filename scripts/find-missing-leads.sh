#!/bin/bash

# Script para encontrar os 5 leads faltantes (2918 vs 2923)

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${YELLOW}🔍 Procurando os 5 leads faltantes...${NC}\n"

cd "$(dirname "$0")/.."
export $(grep -v '^#' .env | grep KOMMO | xargs)

# Buscar TODOS os leads (incluindo fechados)
echo -e "${BLUE}📊 Buscando TODOS os leads (incluindo fechados)...${NC}"
ALL_LEADS_FILE="/tmp/kommo_all_leads_detailed.json"
rm -f /tmp/kommo_page_*.json

PAGE=1
LIMIT=250
while [ "$PAGE" -le 20 ]; do
  URL="${KOMMO_API_URL}/leads?page=${PAGE}&limit=${LIMIT}&with=contacts,custom_fields_values"
  
  RESPONSE=$(curl -s -w "\n%{http_code}" \
    -H "Authorization: Bearer $KOMMO_ACCESS_TOKEN" \
    -H "Content-Type: application/json" \
    "$URL")
  
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
  BODY=$(echo "$RESPONSE" | sed '$d')
  
  if [ "$HTTP_CODE" != "200" ] || [ -z "$BODY" ]; then
    break
  fi
  
  echo "$BODY" > "/tmp/kommo_page_${PAGE}.json"
  LEAD_COUNT=$(echo "$BODY" | jq '._embedded.leads | length' 2>/dev/null || echo "0")
  
  if [ "$LEAD_COUNT" -eq "0" ]; then
    break
  fi
  
  echo "  Página $PAGE: $LEAD_COUNT leads"
  
  if [ "$LEAD_COUNT" -lt "$LIMIT" ]; then
    break
  fi
  
  PAGE=$((PAGE + 1))
  sleep 0.2
done

# Consolidar
jq -s '[.[]._embedded.leads[]]' /tmp/kommo_page_*.json > "$ALL_LEADS_FILE" 2>/dev/null

TOTAL=$(jq 'length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
echo -e "${GREEN}✅ Total de leads brutos: $TOTAL${NC}\n"

# Análise detalhada
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo -e "${YELLOW}Análise Detalhada${NC}"
echo -e "${YELLOW}════════════════════════════════════════${NC}\n"

CLOSED=$(jq '[.[] | select(.closed_at != null)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
DELETED=$(jq '[.[] | select(.is_deleted == true)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
ACTIVE=$(jq '[.[] | select(.closed_at == null and (.is_deleted != true))] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")

echo "📊 Estatísticas:"
echo "   Total bruto: $TOTAL"
echo "   Fechados (closed_at != null): $CLOSED"
echo "   Deletados (is_deleted == true): $DELETED"
echo "   Ativos (não fechados e não deletados): $ACTIVE"
echo "   Esperado no Kommo: 2923"
echo "   Diferença: $((2923 - ACTIVE))"

# Verificar leads com campos específicos
echo ""
echo -e "${BLUE}🔍 Verificando padrões nos leads...${NC}"

# Leads com closed_at null mas que podem ter status especial
LEADS_WITH_STATUS=$(jq '[.[] | select(.closed_at == null and .is_deleted != true) | .status_id] | unique | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
echo "   Status únicos em leads ativos: $LEADS_WITH_STATUS"

# Verificar se há leads com pipeline_id específico que podem estar faltando
echo ""
echo -e "${BLUE}🔍 Verificando se há leads que podem estar sendo filtrados...${NC}"

# Salvar IDs dos leads ativos
ACTIVE_IDS_FILE="/tmp/kommo_active_ids.txt"
jq -r '.[] | select(.closed_at == null and (.is_deleted != true)) | .id' "$ALL_LEADS_FILE" > "$ACTIVE_IDS_FILE" 2>/dev/null
ACTIVE_COUNT_FROM_FILE=$(wc -l < "$ACTIVE_IDS_FILE" | tr -d ' ')
echo "   IDs de leads ativos salvos: $ACTIVE_COUNT_FROM_FILE"

# Verificar se há algum padrão nos leads fechados que podem estar sendo contados como ativos no Kommo
echo ""
echo -e "${BLUE}🔍 Verificando leads fechados que podem estar sendo contados...${NC}"
CLOSED_LEADS_FILE="/tmp/kommo_closed_leads.json"
jq '[.[] | select(.closed_at != null)]' "$ALL_LEADS_FILE" > "$CLOSED_LEADS_FILE" 2>/dev/null

# Verificar se há leads fechados recentemente que podem estar sendo contados
RECENTLY_CLOSED=$(jq '[.[] | select(.closed_at != null)] | length' "$CLOSED_LEADS_FILE" 2>/dev/null || echo "0")
echo "   Leads fechados: $RECENTLY_CLOSED"

# Verificar se o problema pode ser na forma como o Kommo conta
echo ""
echo -e "${YELLOW}💡 Possíveis causas dos 5 leads faltantes:${NC}"
echo "   1. Leads que foram fechados muito recentemente e ainda aparecem como ativos no Kommo"
echo "   2. Leads com status específico que o Kommo conta como ativos mas que têm closed_at"
echo "   3. Leads que estão em um estado intermediário (não fechados mas com status de 'ganho' ou 'perdido')"
echo "   4. Diferença de timezone ou cache no Kommo"
echo "   5. Leads que foram movidos entre pipelines recentemente"

# Verificar leads com status type (ganho/perdido)
echo ""
echo -e "${BLUE}🔍 Verificando leads por tipo de status...${NC}"
echo "   (Isso requer buscar informações dos pipelines/status)"

# Limpar
rm -f /tmp/kommo_page_*.json

echo ""
echo -e "${GREEN}✅ Análise completa!${NC}"
echo "   Arquivos salvos:"
echo "   - Todos os leads: $ALL_LEADS_FILE"
echo "   - IDs ativos: $ACTIVE_IDS_FILE"
echo "   - Leads fechados: $CLOSED_LEADS_FILE"

