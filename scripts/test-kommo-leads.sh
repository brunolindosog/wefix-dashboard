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
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo -e "${YELLOW}Análise Detalhada dos Leads${NC}"
echo -e "${YELLOW}════════════════════════════════════════${NC}\n"

CLOSED_COUNT=0
DELETED_COUNT=0
ACTIVE_COUNT=0
CLOSED_AND_DELETED=0
WITHOUT_PIPELINE=0
NULL_PIPELINE=0

# Consolidar todos os leads em um arquivo único para análise
ALL_LEADS_FILE="/tmp/kommo_all_leads.json"
jq -s '[.[]._embedded.leads[]]' /tmp/kommo_page_*.json > "$ALL_LEADS_FILE" 2>/dev/null || echo "[]" > "$ALL_LEADS_FILE"

# Análise detalhada
echo -e "${BLUE}📊 Contando por status...${NC}"
CLOSED_COUNT=$(jq '[.[] | select(.closed_at != null)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
DELETED_COUNT=$(jq '[.[] | select(.is_deleted == true)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
CLOSED_AND_DELETED=$(jq '[.[] | select(.closed_at != null and .is_deleted == true)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
ACTIVE_COUNT=$(jq '[.[] | select(.closed_at == null and (.is_deleted != true)))] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")

echo "   ✅ Leads fechados (closed_at != null): $CLOSED_COUNT"
echo "   🗑️  Leads deletados (is_deleted == true): $DELETED_COUNT"
echo "   ⚠️  Leads fechados E deletados: $CLOSED_AND_DELETED"
echo "   ✅ Leads ativos (não fechados e não deletados): $ACTIVE_COUNT"
echo "   📊 Total bruto: $UNIQUE_IDS"
echo "   📊 Total esperado no Kommo: 2923"
echo "   📊 Diferença: $((2923 - UNIQUE_IDS))"

# Verificar leads sem pipeline_id
echo ""
echo -e "${BLUE}📊 Verificando pipeline_id...${NC}"
NULL_PIPELINE=$(jq '[.[] | select(.pipeline_id == null)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
echo "   Leads com pipeline_id null: $NULL_PIPELINE"

# Verificar se há leads com status específicos
echo ""
echo -e "${BLUE}📊 Verificando status_id...${NC}"
STATUS_COUNT=$(jq '[.[] | .status_id] | unique | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
echo "   Total de status_id únicos: $STATUS_COUNT"

# Verificar leads que podem estar sendo filtrados incorretamente
echo ""
echo -e "${BLUE}📊 Verificando leads que podem estar sendo filtrados incorretamente...${NC}"
LEADS_WITH_CLOSED_AT_NULL=$(jq '[.[] | select(.closed_at == null)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
LEADS_WITH_IS_DELETED_FALSE=$(jq '[.[] | select(.is_deleted == false)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")
LEADS_WITH_IS_DELETED_NULL=$(jq '[.[] | select(.is_deleted == null)] | length' "$ALL_LEADS_FILE" 2>/dev/null || echo "0")

echo "   Leads com closed_at == null: $LEADS_WITH_CLOSED_AT_NULL"
echo "   Leads com is_deleted == false: $LEADS_WITH_IS_DELETED_FALSE"
echo "   Leads com is_deleted == null: $LEADS_WITH_IS_DELETED_NULL"

# Verificar se há leads que não estão sendo retornados pela API
echo ""
echo -e "${BLUE}📊 Comparando com total esperado...${NC}"
if [ "$UNIQUE_IDS" -lt 2923 ]; then
  MISSING=$((2923 - UNIQUE_IDS))
  echo -e "${YELLOW}⚠️  Faltam $MISSING leads para chegar aos 2923 esperados${NC}"
  echo "   Possíveis causas:"
  echo "   1. Leads que não estão sendo retornados pela API (filtros implícitos)"
  echo "   2. Leads com status específico que não aparecem na listagem padrão"
  echo "   3. Leads arquivados ou com configurações especiais"
fi

# Salvar leads ativos para análise
ACTIVE_LEADS_FILE="/tmp/kommo_active_leads.json"
jq '[.[] | select(.closed_at == null and (.is_deleted != true))]' "$ALL_LEADS_FILE" > "$ACTIVE_LEADS_FILE" 2>/dev/null
ACTIVE_COUNT_FROM_FILE=$(jq 'length' "$ACTIVE_LEADS_FILE" 2>/dev/null || echo "0")
echo ""
echo -e "${GREEN}✅ Leads ativos salvos em: $ACTIVE_LEADS_FILE (${ACTIVE_COUNT_FROM_FILE} leads)${NC}"

echo ""
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo -e "${GREEN}📊 RESUMO FINAL${NC}"
echo -e "${YELLOW}════════════════════════════════════════${NC}"
echo "   Total de leads brutos: $UNIQUE_IDS"
echo "   Leads fechados: $CLOSED_COUNT"
echo "   Leads deletados: $DELETED_COUNT"
echo "   Leads ativos: $ACTIVE_COUNT"
echo "   Total esperado no Kommo: 2923"
echo "   Diferença: $((2923 - UNIQUE_IDS))"

# Limpar arquivos temporários (mas manter o arquivo consolidado para análise)
# rm -f /tmp/kommo_page_*.json
rm -f "$ALL_LEAD_IDS_FILE"

echo ""
if [ "$UNIQUE_IDS" -eq 2923 ]; then
  echo -e "${GREEN}✅ SUCESSO! Conseguimos exatamente os 2923 leads!${NC}"
elif [ "$UNIQUE_IDS" -ge 2923 ]; then
  echo -e "${GREEN}✅ Conseguimos ${UNIQUE_IDS} leads (mais que os 2923 esperados)${NC}"
else
  echo -e "${YELLOW}⚠️  Conseguimos ${UNIQUE_IDS} leads (esperado: 2923, faltam $((2923 - UNIQUE_IDS)))${NC}"
  echo -e "${BLUE}💡 Arquivos salvos para análise:${NC}"
  echo "   - Todos os leads: $ALL_LEADS_FILE"
  echo "   - Leads ativos: $ACTIVE_LEADS_FILE"
fi
