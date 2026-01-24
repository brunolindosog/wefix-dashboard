# Dashboard Kommo CRM

## 📋 Visão Geral

Dashboard integrado ao Kommo CRM (API v4) que exibe dados reais e consolidados do pipeline de vendas, sem previsões ou estimativas.

## 🚀 Tecnologias Utilizadas

- **Next.js 14** - Framework React
- **TypeScript** - Tipagem estática
- **Recharts** - Biblioteca de gráficos
- **Kommo API v4** - Integração com CRM
- **Tailwind CSS** - Estilização

## 📁 Estrutura de Arquivos

```
app/
├── _types/
│   └── kommo.ts                    # Tipos TypeScript do Kommo
├── _services/
│   └── kommo.ts                    # Serviço de integração com API
├── _hooks/
│   └── useKommoDashboard.ts        # Hook React para dados
├── _components/kommo/
│   ├── KPICards.tsx                # Cards de KPIs
│   ├── SalesFunnelChart.tsx        # Gráfico de funil
│   ├── ConversionRateCard.tsx      # Card de conversão
│   ├── StagnantLeadsTable.tsx      # Tabela de leads estagnados
│   └── LossReasonsChart.tsx        # Gráfico de motivos de perda
├── api/kommo/
│   └── dashboard/route.ts          # API Route
└── (auth-routes)/
    └── dashboard-crm/page.tsx      # Página principal
```

## 🔑 Configuração

### Variáveis de Ambiente (.env)

```env
# Kommo CRM
NEXT_PUBLIC_KOMMO_BASE_URL=https://wethreeslz.kommo.com
KOMMO_API_URL=https://api-c.kommo.com/api/v4
KOMMO_ACCESS_TOKEN=eyJ0eXAiOiJKV1QiLCJhbGc...
KOMMO_CLIENT_SECRET=nCYsTS3v7NYAWskcxs0zmiZdGoPmHUqPUe10jws50qKHJXgFXbpWoqsrvINtqqtK
KOMMO_INTEGRATION_ID=2bb5711c-9874-47f1-99b6-5b360705f5b1
```

## 📊 Funcionalidades

### 1. KPIs de Topo

- **Volume Total**: Quantidade de leads abertos
- **Valor em Pipeline**: Soma total do campo `price`
- **Ticket Médio**: Valor em Pipeline / Volume Total
- **Tempo Médio de Ciclo**: Média de dias do `created_at` ao `closed_at` (apenas leads ganhos)

### 2. Funil de Vendas Real

Gráfico de barras horizontal mostrando:
- Quantidade absoluta de leads por etapa (`status_id`)
- Cores customizadas por status
- Valor total por etapa

### 3. Taxa de Conversão

Gauge visual com:
- Percentual: `(Leads Ganhos) / (Ganhos + Perdidos) * 100`
- Contadores de leads ganhos e perdidos
- Cores dinâmicas baseadas no percentual

### 4. Leads Estagnados

Tabela mostrando leads sem atualização (`updated_at`) há mais de 10 dias:
- Nome do Lead
- Valor
- Responsável
- Status Atual
- Dias Parado
- Link direto para o Kommo

### 5. Motivos de Perda

Gráfico de pizza com:
- Distribuição dos motivos de leads perdidos (status 143)
- Percentual de cada motivo
- Lista detalhada dos top 5 motivos

### 6. Performance por Vendedor

Ranking mostrando:
- Top 5 vendedores por valor total
- Taxa de conversão individual
- Quantidade de leads ganhos

## 🔄 Paginação Automática

O serviço implementa busca recursiva para garantir que **todos** os leads sejam carregados, respeitando o limite de 250 itens por página da API do Kommo.

## ⚠️ Tratamento de Erros

- **401**: Token expirado ou inválido
- **429**: Rate limiting (implementa backoff exponencial automático)
- **404**: Recurso não encontrado

## 📝 Uso

### Hook React

```typescript
import { useKommoDashboard } from '@/app/_hooks/useKommoDashboard';

function MyComponent() {
  const { data, loading, error, refresh } = useKommoDashboard();
  
  // data contém todas as métricas calculadas
  // refresh() força atualização dos dados
}
```

### API Route

```bash
GET /api/kommo/dashboard

Response:
{
  "success": true,
  "data": {
    "total_leads": 150,
    "total_pipeline_value": 2500000,
    "average_ticket": 16666.67,
    "average_cycle_time": 15.5,
    ...
  },
  "timestamp": "2026-01-24T12:00:00.000Z"
}
```

## 🎨 Design System

O dashboard segue o design system existente do projeto:
- Cores principais: `#faba33` (amarelo/dourado)
- Modo escuro/claro suportado
- Componentes Tailwind CSS
- Espaçamentos e tipografia consistentes

## 🔐 Segurança

- Token de acesso armazenado em variáveis de ambiente (server-side)
- Validação de autenticação em todas as rotas
- Dados sempre atualizados (cache: 'no-store')

## 🚦 Acesso

Após configuração, acesse:

```
http://localhost:3000/dashboard-crm
```

## 🛠️ Manutenção

- **Auto-refresh**: Pode ser ativado no hook com `useKommoDashboard(true)` (atualiza a cada 5 minutos)
- **Logs**: Todos os métodos logam ações importantes no console
- **Threshold**: Leads estagnados = 10 dias (configurável em `kommo.ts`)

## 📞 Suporte

Para dúvidas sobre a API do Kommo:
- Documentação: https://www.amocrm.com/developers/content/crm_platform/api-reference
- Status Types:
  - 0 = Status regular
  - 1 = Ganho (Won) - ID 142
  - 2 = Perdido (Lost) - ID 143
