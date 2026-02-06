"use client";

/**
 * Gráficos - Página para integração com Gestão Click
 * 
 * Filtros conforme gestao.md:
 * - data_inicio: AAAA-MM-DD (ex: ?data_inicio=2020-01-01)
 * - data_fim: AAAA-MM-DD (ex: ?data_fim=2020-01-31)
 * - situacao_id: Para vendas e OS (múltiplas seleções)
 */

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/_components/ui/card";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { Label } from "@/app/_components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/app/_components/ui/dialog";
import { Calendar } from "@/app/_components/ui/calendar";
import { Loader2, Filter, Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/app/_lib/utils";

// Importar componentes de gráficos
import VendasPorDiaChart from "@/app/_components/graficos/VendasPorDiaChart";
import FormasPagamentoChart from "@/app/_components/graficos/FormasPagamentoChart";
import CanalVendaChart from "@/app/_components/graficos/CanalVendaChart";
import ProdutosVendasChart from "@/app/_components/graficos/ProdutosVendasChart";
import ProdutosOSChart from "@/app/_components/graficos/ProdutosOSChart";
import ServicosOSChart from "@/app/_components/graficos/ServicosOSChart";
import RankingClientesChart from "@/app/_components/graficos/RankingClientesChart";
import UltimosClientesChart from "@/app/_components/graficos/UltimosClientesChart";
import PodiumVendedoresChart from "@/app/_components/graficos/PodiumVendedoresChart";
import PodiumTecnicosChart from "@/app/_components/graficos/PodiumTecnicosChart";

interface SituacaoVenda {
  id: string;
  nome: string;
  padrao?: string;
}

interface SituacaoOS {
  id: string;
  nome: string;
  padrao?: string;
}

interface SituacoesResponse {
  code: number;
  status: string;
  data: SituacaoVenda[] | SituacaoOS[];
  meta?: any;
}

export default function GraficosPage() {
  const [dataInicio, setDataInicio] = useState<Date | undefined>(undefined);
  const [dataFim, setDataFim] = useState<Date | undefined>(undefined);
  const [modalAberto, setModalAberto] = useState(false);
  const [dialogDataAberto, setDialogDataAberto] = useState(false);
  const [situacoesVendas, setSituacoesVendas] = useState<SituacaoVenda[]>([]);
  const [situacoesOS, setSituacoesOS] = useState<SituacaoOS[]>([]);
  const [situacoesVendasSelecionadas, setSituacoesVendasSelecionadas] = useState<string[]>([]);
  const [situacoesOSSelecionadas, setSituacoesOSSelecionadas] = useState<string[]>([]);
  const [loadingSituacoes, setLoadingSituacoes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMetricas, setLoadingMetricas] = useState(false);
  const [metricas, setMetricas] = useState<{
    faturamento: number;
    lucro: number;
    quantidade: number;
    ticketMedio: number;
  } | null>(null);
  const [funcionarios, setFuncionarios] = useState<{
    vendedores: any[];
    tecnicos: any[];
  } | null>(null);
  const [loadingFuncionarios, setLoadingFuncionarios] = useState(false);
  
  // Estados para armazenar vendas e OS completas (para os gráficos)
  const [vendasFiltradas, setVendasFiltradas] = useState<any[]>([]);
  const [osFiltradas, setOSFiltradas] = useState<any[]>([]);

  // Buscar situações apenas quando o modal abrir
  const carregarSituacoes = async () => {
    if (situacoesVendas.length > 0 && situacoesOS.length > 0) {
      // Já foram carregadas, não precisa carregar novamente
      return;
    }

    setLoadingSituacoes(true);
    setError(null);

    try {
      // Buscar situações de vendas e OS em paralelo
      const [vendasResponse, osResponse] = await Promise.all([
        fetch('/api/gestao-click/sales/situacoes'),
        fetch('/api/gestao-click/situacoes-ordens-servico')
      ]);

      if (!vendasResponse.ok) {
        throw new Error('Erro ao buscar situações de vendas');
      }

      if (!osResponse.ok) {
        throw new Error('Erro ao buscar situações de ordens de serviço');
      }

      const vendasData: SituacoesResponse = await vendasResponse.json();
      const osData: SituacoesResponse = await osResponse.json();

      setSituacoesVendas(vendasData.data as SituacaoVenda[]);
      setSituacoesOS(osData.data as SituacaoOS[]);

      // Selecionar todas por padrão
      setSituacoesVendasSelecionadas((vendasData.data as SituacaoVenda[]).map(s => s.id));
      setSituacoesOSSelecionadas((osData.data as SituacaoOS[]).map(s => s.id));

    } catch (err) {
      console.error('Erro ao buscar situações:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoadingSituacoes(false);
    }
  };

  const toggleSituacaoVenda = (id: string) => {
    setSituacoesVendasSelecionadas(prev => 
      prev.includes(id) 
        ? prev.filter(s => s !== id)
        : [...prev, id]
    );
  };

  const toggleSituacaoOS = (id: string) => {
    setSituacoesOSSelecionadas(prev => 
      prev.includes(id) 
        ? prev.filter(s => s !== id)
        : [...prev, id]
    );
  };

  const selecionarTodasVendas = () => {
    if (situacoesVendasSelecionadas.length === situacoesVendas.length) {
      setSituacoesVendasSelecionadas([]);
    } else {
      setSituacoesVendasSelecionadas(situacoesVendas.map(s => s.id));
    }
  };

  const selecionarTodasOS = () => {
    if (situacoesOSSelecionadas.length === situacoesOS.length) {
      setSituacoesOSSelecionadas([]);
    } else {
      setSituacoesOSSelecionadas(situacoesOS.map(s => s.id));
    }
  };

  const aplicarFiltros = async () => {
    if (!dataInicio || !dataFim) {
      setError('Por favor, selecione as datas de início e fim');
      return;
    }

    setLoadingMetricas(true);
    setLoadingFuncionarios(true);
    setError(null);

    try {
      const dataInicioStr = format(dataInicio, 'yyyy-MM-dd');
      const dataFimStr = format(dataFim, 'yyyy-MM-dd');

      console.log('🔍 Buscando dados diretamente da API...', {
        dataInicio: dataInicioStr,
        dataFim: dataFimStr,
        situacoesVendas: situacoesVendasSelecionadas,
        situacoesOS: situacoesOSSelecionadas
      });

      // Função para buscar TODAS as páginas de um endpoint (COM LIMITE DE SEGURANÇA)
      const buscarTodasPaginas = async (url: string, maxPaginas: number = 50, idsGlobais?: Set<string>): Promise<any[]> => {
        const todosItens: any[] = [];
        let pagina = 1;

        console.log(`🔄 Iniciando busca paginada (até retornar < 100 itens ou ${maxPaginas} páginas)`);

        while (pagina <= maxPaginas) {
          // IMPORTANTE: Remover parâmetro pagina existente antes de adicionar o novo
          const urlBase = url.split('?')[0];
          const paramsExistentes = new URLSearchParams(url.split('?')[1] || '');
          paramsExistentes.delete('pagina'); // Remove pagina antiga se existir
          paramsExistentes.set('pagina', String(pagina)); // Adiciona nova página
          paramsExistentes.set('limite', '100');
          
          const urlComPagina = `${urlBase}?${paramsExistentes.toString()}`;
          
          if (pagina === 1) {
            console.log(`   🌐 REQUEST (PÁGINA 1): ${urlComPagina}`);
          } else if (pagina === 2) {
            console.log(`   🌐 REQUEST (PÁGINA 2): ${urlComPagina}`);
          }
          
          // Respeitar limite de 3 req/segundo (esperar 350ms entre requisições)
          if (pagina > 1) {
            await new Promise(resolve => setTimeout(resolve, 350));
          }
          
          const response = await fetch(urlComPagina);
          if (!response.ok) {
            console.error(`❌ Erro ao buscar página ${pagina}: ${response.status}`);
            break;
          }

          const data = await response.json();
          
          // Se não tem data ou está vazio, acabou
          if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
            console.log(`🛑 Página ${pagina} vazia. Fim da busca.`);
            break;
          }
          
          // Adicionar TODOS os itens SEM filtrar duplicatas aqui
          todosItens.push(...data.data);
          console.log(`   📄 Página ${pagina}: ${data.data.length} itens | Total: ${todosItens.length}`);
          
          // Se retornou menos que 100, é a última página - buscar +1 página de segurança
          if (data.data.length < 100) {
            console.log(`🏁 Última página retornou ${data.data.length} itens - buscando +1 página de segurança...`);
            pagina++; // Buscar mais uma página
            continue; // Continuar o loop ao invés de break
          }
          
          pagina++;
        }

        if (pagina > maxPaginas) {
          console.warn(`⚠️ Atingiu limite de ${maxPaginas} páginas! Pode haver mais dados.`);
        }

        console.log(`✅ Total: ${todosItens.length} itens em ${pagina - 1} páginas`);
        return todosItens;
      };

      // 1. BUSCAR VENDAS com filtro de data_inicio e data_fim
      const vendasParams = new URLSearchParams({
        loja_id: '204472',
        data_inicio: dataInicioStr,
        data_fim: dataFimStr,
      });
      
      if (process.env.NODE_ENV === 'development') {
        vendasParams.append('bypass', 'true');
      }

      console.log('📦 Buscando vendas...');
      const todasVendasArray = await buscarTodasPaginas(`/api/gestao-click/sales?${vendasParams.toString()}`, 2);
      console.log(`✅ ${todasVendasArray.length} vendas encontradas (antes do filtro)`);
      
      // Log das primeiras vendas para debug
      if (todasVendasArray.length > 0) {
        console.log('🔍 Primeiras 3 vendas (campos de data):', todasVendasArray.slice(0, 3).map(v => ({
          id: v.id,
          data: v.data,
          data_venda: v.data_venda,
          prazo_entrega: v.prazo_entrega,
          situacao_id: v.situacao_id
        })));
      }

      // 2. BUSCAR OS - IMPORTANTE: Usar data_inicio E data_fim para paginação funcionar corretamente
      console.log('📦 Buscando OS...');
      
      // Calcular data_inicio estendido: 12 meses ANTES da data_inicio selecionada (para pegar OS antigas)
      const dataInicioEstendidoDate = new Date(dataInicio);
      dataInicioEstendidoDate.setMonth(dataInicioEstendidoDate.getMonth() - 12); // -12 meses (1 ano)
      const dataInicioEstendidoStr = dataInicioEstendidoDate.toISOString().split('T')[0];
      
      console.log(`🗓️ Buscando OS de ${dataInicioEstendidoStr} (12 meses antes) até ${dataFimStr}`);
      console.log(`   Isso vai pegar OS que começaram até 1 ano antes mas foram concluídas no período`);
      
      let todasOSArray: any[] = [];
      
      if (situacoesOSSelecionadas.length > 0) {
        // Se tem situação selecionada, buscar por situação COM data_inicio estendido
        console.log(`🔍 Buscando OS com ${situacoesOSSelecionadas.length} situações selecionadas...`);
        
        const osPromises = situacoesOSSelecionadas.map(async (situacaoId) => {
          const osParams = new URLSearchParams({
            loja_id: '204472',
            situacao_id: situacaoId,
            data_inicio: dataInicioEstendidoStr,  // 6 meses antes
            data_fim: dataFimStr,  // data_fim que o usuário selecionou
          });
          
          if (process.env.NODE_ENV === 'development') {
            osParams.append('bypass', 'true');
          }
          
          const fullUrl = `/api/gestao-click/ordens-servico?${osParams.toString()}`;
          console.log(`   📋 Buscando situação ${situacaoId}`);
          console.log(`   🌐 URL COMPLETA: ${fullUrl}`);
          const osData = await buscarTodasPaginas(fullUrl, 50);
          console.log(`   ✅ Situação ${situacaoId}: ${osData.length} OS`);
          
          return osData;
        });
        
        const osArrays = await Promise.all(osPromises);
        todasOSArray = osArrays.flat();
      } else {
        // Sem filtro de situação - buscar todas COM data_inicio estendido
        const osParams = new URLSearchParams({
          loja_id: '204472',
          data_inicio: dataInicioEstendidoStr,  // 6 meses antes
          data_fim: dataFimStr,
        });
        
        if (process.env.NODE_ENV === 'development') {
          osParams.append('bypass', 'true');
        }
        
        todasOSArray = await buscarTodasPaginas(`/api/gestao-click/ordens-servico?${osParams.toString()}`, 50);
      }
      
      console.log(`✅ ${todasOSArray.length} OS encontradas ANTES de remover duplicatas`);
      
      // REMOVER DUPLICATAS por ID (agora que juntou todas as situações)
      const osUnicas = Array.from(
        new Map(todasOSArray.map(os => [os.id, os])).values()
      );
      
      console.log(`✅ ${osUnicas.length} OS ÚNICAS após remover ${todasOSArray.length - osUnicas.length} duplicatas`);
      
      todasOSArray = osUnicas;

      // 3. BUSCAR FUNCIONÁRIOS
      console.log('👥 Buscando funcionários...');
      const funcResponse = await fetch('/api/gestao-click/funcionarios');
      if (!funcResponse.ok) {
        throw new Error('Erro ao buscar funcionários');
      }
      const funcData = await funcResponse.json();
      const funcionarios = funcData.data || [];

      // 4. FILTRAR VENDAS por data E por situação no frontend
      // Normalizar datas para garantir comparação correta (criar a partir das strings)
      const [anoInicio, mesInicio, diaInicio] = dataInicioStr.split('-');
      const dataInicioObj = new Date(parseInt(anoInicio), parseInt(mesInicio) - 1, parseInt(diaInicio), 0, 0, 0, 0);
      
      const [anoFim, mesFim, diaFim] = dataFimStr.split('-');
      const dataFimObj = new Date(parseInt(anoFim), parseInt(mesFim) - 1, parseInt(diaFim), 23, 59, 59, 999);
      
      console.log(`🔍 Filtrando vendas por data:`);
      console.log(`   Início: ${dataInicioObj.toISOString()} (${dataInicioStr})`);
      console.log(`   Fim: ${dataFimObj.toISOString()} (${dataFimStr})`);

      // Pegar timestamps uma vez só para comparação de vendas
      const timestampInicioVendas = dataInicioObj.getTime();
      const timestampFimVendas = dataFimObj.getTime();

      let vendasForaDoPeriodo = 0;
      let vendasSemData = 0;

      let vendasFiltradas = todasVendasArray.filter(venda => {
        // Filtrar por data (campo "data" da venda)
        const dataVenda = venda.data || venda.data_venda || venda.prazo_entrega;
        if (!dataVenda) {
          vendasSemData++;
          return false;
        }
        
        // Criar data da mesma forma que fizemos para OS - parsear string
        const dataVendaStr = String(dataVenda).split('T')[0].split(' ')[0];
        const [anoV, mesV, diaV] = dataVendaStr.split('-');
        const dataVendaObj = new Date(parseInt(anoV), parseInt(mesV) - 1, parseInt(diaV), 12, 0, 0, 0);
        
        // Usar timestamps numéricos para comparação
        const timestampVenda = dataVendaObj.getTime();
        const dentroData = timestampVenda >= timestampInicioVendas && timestampVenda <= timestampFimVendas;
        
        if (!dentroData) {
          vendasForaDoPeriodo++;
        }
        
        // Filtrar por situação se selecionada
        const dentroDaSituacao = situacoesVendasSelecionadas.length === 0 || 
                                 situacoesVendasSelecionadas.includes(String(venda.situacao_id));
        
        return dentroData && dentroDaSituacao;
      });

      console.log(`✅ Vendas após filtro de data: ${vendasFiltradas.length}`);
      console.log(`   📊 Vendas fora do período: ${vendasForaDoPeriodo}`);
      console.log(`   ⚠️  Vendas sem data: ${vendasSemData}`);

      // 5. FILTRAR OS por data_saida no frontend E por situação

      console.log(`🔍 Filtrando ${todasOSArray.length} OS por data (${dataInicioStr} a ${dataFimStr})...`);
      
      // Log das primeiras OS para debug
      if (todasOSArray.length > 0) {
        console.log('🔍 Primeiras 5 OS (datas):', todasOSArray.slice(0, 5).map(os => ({
          id: os.id,
          data_saida: os.data_saida,
          data_entrada: os.data_entrada,
          situacao_id: os.situacao_id
        })));
      }
      
      let osForaDoPeriodo = 0;
      let osSemData = 0;
      
      console.log(`🔍 Filtrando ${todasOSArray.length} OS por data (${dataInicioStr} a ${dataFimStr})...`);
      console.log(`📅 Referências de comparação:`);
      console.log(`   dataInicioObj: ${dataInicioObj.toISOString()} | getTime: ${dataInicioObj.getTime()}`);
      console.log(`   dataFimObj: ${dataFimObj.toISOString()} | getTime: ${dataFimObj.getTime()}`);
      
      // Pegar timestamps uma vez só para comparação
      const timestampInicio = dataInicioObj.getTime();
      const timestampFim = dataFimObj.getTime();
      
      let osFiltradas = todasOSArray.filter(os => {
        // Filtrar por data_saida
        const dataParaFiltrar = os.data_saida || os.data_entrada || os.data;
        if (!dataParaFiltrar) {
          osSemData++;
          return false;
        }
        
        // Criar data SEM timezone para comparação correta
        // Remover parte de hora se existir (ex: "2025-12-01T00:00:00" -> "2025-12-01")
        const dataStr = String(dataParaFiltrar).split('T')[0].split(' ')[0];
        const [ano, mes, dia] = dataStr.split('-');
        const dataOS = new Date(parseInt(ano), parseInt(mes) - 1, parseInt(dia), 12, 0, 0, 0); // Meio-dia para evitar edge cases de timezone
        
        // Usar timestamps numéricos para comparação mais precisa
        const timestampOS = dataOS.getTime();
        const dentroData = timestampOS >= timestampInicio && timestampOS <= timestampFim;
        
        // Debug detalhado para OS específicas que deveriam passar mas não passam
        if (os.codigo && ['5595', '5281', '5508'].includes(String(os.codigo))) {
          console.log(`🔍 DEBUG OS ${os.codigo}:`, {
            data_saida_raw: dataParaFiltrar,
            dataStr,
            parsed_date: `${ano}-${mes}-${dia}`,
            dataOS_iso: dataOS.toISOString(),
            timestampOS,
            timestampInicio,
            timestampFim,
            comparison: `${timestampOS} >= ${timestampInicio} && ${timestampOS} <= ${timestampFim}`,
            result_dentroData: dentroData,
            passou_filtro: dentroData && (situacoesOSSelecionadas.length === 0 || situacoesOSSelecionadas.includes(String(os.situacao_id)))
          });
        }
        
        if (!dentroData) {
          osForaDoPeriodo++;
        }
        
        // Se já buscamos por situação, não precisamos filtrar novamente
        // Se não buscamos por situação (todas), filtrar se houver seleção
        const dentroDaSituacao = situacoesOSSelecionadas.length === 0 || 
                                 situacoesOSSelecionadas.includes(String(os.situacao_id));
        
        return dentroData && dentroDaSituacao;
      });
      
      console.log(`✅ OS filtradas: ${osFiltradas.length} | Fora do período: ${osForaDoPeriodo} | Sem data: ${osSemData}`);
      
      // Log adicional: mostrar algumas OS que ficaram de fora
      if (osForaDoPeriodo > 0 && todasOSArray.length > 0) {
        const osForaExemplos = todasOSArray
          .filter(os => {
            const data = os.data_saida || os.data_entrada || os.data;
            if (!data) return false;
            const dataOS = new Date(data);
            return dataOS < dataInicioObj || dataOS > dataFimObj;
          })
          .slice(0, 3);
        
        console.log('📊 Exemplos de OS fora do período:', osForaExemplos.map(os => ({
          id: os.id,
          codigo: os.codigo,
          data_saida: os.data_saida,
          data_entrada: os.data_entrada
        })));
      }
      
      console.log(`🎯 Período selecionado: ${dataInicioStr} a ${dataFimStr}`);
      console.log(`📊 Resumo: ${todasOSArray.length} total → ${osFiltradas.length} no período (${((osFiltradas.length / todasOSArray.length) * 100).toFixed(1)}%)`);

      console.log('📊 Dados após filtros:', {
        vendas: vendasFiltradas.length,
        os: osFiltradas.length,
        osPorSituacao: osFiltradas.reduce((acc: any, os: any) => {
          const sit = os.situacao_id;
          acc[sit] = (acc[sit] || 0) + 1;
          return acc;
        }, {}),
        funcionarios: funcionarios.length
      });

      // Calcular métricas
      const todasTransacoes = [...vendasFiltradas, ...osFiltradas];
      
      const faturamento = todasTransacoes.reduce((sum, item) => {
        return sum + parseFloat(item.valor_total || '0');
      }, 0);

      const lucro = todasTransacoes.reduce((sum, item) => {
        const valorTotal = parseFloat(item.valor_total || '0');
        const valorCusto = parseFloat(item.valor_custo || '0');
        return sum + (valorTotal - valorCusto);
      }, 0);

      const quantidade = todasTransacoes.length;
      const ticketMedio = quantidade > 0 ? faturamento / quantidade : 0;

      setMetricas({
        faturamento,
        lucro,
        quantidade,
        ticketMedio
      });

      // Calcular faturamento por funcionário
      const funcionariosComFaturamento = funcionarios.map((func: any) => {
        const funcionarioId = String(func.id);
        
        // 1. VENDAS NORMAIS: onde este funcionário é o VENDEDOR em VENDAS
        const vendasNormais = vendasFiltradas.filter((v: any) => 
          String(v.vendedor_id) === funcionarioId
        );
        const faturamentoVendasNormais = vendasNormais.reduce((sum: number, v: any) => {
          return sum + parseFloat(v.valor_total || '0');
        }, 0);

        // 2. VENDAS DE OS: onde este funcionário é o VENDEDOR em OS
        const vendasOS = osFiltradas.filter((os: any) => 
          String(os.vendedor_id) === funcionarioId
        );
        const faturamentoVendasOS = vendasOS.reduce((sum: number, os: any) => {
          return sum + parseFloat(os.valor_total || '0');
        }, 0);

        // 3. OS EXECUTADAS: onde este funcionário é o TÉCNICO em OS
        const osExecutadas = osFiltradas.filter((os: any) => 
          String(os.tecnico_id) === funcionarioId
        );
        const faturamentoOSExecutadas = osExecutadas.reduce((sum: number, os: any) => {
          return sum + parseFloat(os.valor_total || '0');
        }, 0);

        return {
          id: funcionarioId,
          nome: func.nome,
          faturamentoVendasNormais,     // Faturamento em vendas normais
          faturamentoVendasOS,          // Faturamento em vendas de OS
          faturamentoOSExecutadas,      // Faturamento em OS executadas
          faturamentoOS: faturamentoOSExecutadas,  // Alias para compatibilidade com gráfico de técnicos
          faturamentoTotal: (faturamentoVendasNormais || 0) + (faturamentoVendasOS || 0) + (faturamentoOSExecutadas || 0),
          totalVendasNormais: vendasNormais.length,
          totalVendasOS: vendasOS.length,
          totalOSExecutadas: osExecutadas.length,
          totalOS: osExecutadas.length,  // Alias para compatibilidade
        };
      });

      // Separar vendedores e técnicos - MOSTRAR TODOS, mesmo sem faturamento
      // Gráfico de VENDEDORES: incluir quem contém os nomes permitidos (substring, case-insensitive, sem acentos)
      const nomesPermitidos = ['jhenifer', 'ana', 'bruno'];
      const normalize = (s: any) =>
        (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

      const vendedores = funcionariosComFaturamento
        .filter((func: any) => {
          const nomeNorm = normalize(func.nome);
          return nomesPermitidos.some((n) => nomeNorm.includes(n));
        })
        .sort((a: any, b: any) => b.faturamentoTotal - a.faturamentoTotal); // Ordena por faturamento TOTAL (vendas + OS)

      // Debug: Mostrar detalhes dos vendedores
      console.log('📊 [Vendedores] Detalhes:', vendedores.map((v: any) => ({
        nome: v.nome,
        vendasNormais: `${v.totalVendasNormais} (R$ ${v.faturamentoVendasNormais.toFixed(2)})`,
        vendasOS: `${v.totalVendasOS} (R$ ${v.faturamentoVendasOS.toFixed(2)})`,
        osExecutadas: `${v.totalOSExecutadas} (R$ ${v.faturamentoOSExecutadas.toFixed(2)})`,
        total: `R$ ${v.faturamentoTotal.toFixed(2)}`
      })));

      // Gráfico de TÉCNICOS: ordena por faturamento de OS (mantém todos)
      const tecnicos = funcionariosComFaturamento
        .sort((a: any, b: any) => b.faturamentoOS - a.faturamentoOS);

      // Debug: Mostrar detalhes dos técnicos
      console.log('🔧 [Técnicos] Detalhes:', tecnicos.slice(0, 5).map((t: any) => ({
        nome: t.nome,
        osExecutadas: `${t.totalOS} OS (R$ ${(t.faturamentoOS || 0).toFixed(2)})`
      })));

      setFuncionarios({ vendedores, tecnicos });
      
      // Armazenar vendas e OS filtradas para os gráficos
      setVendasFiltradas(vendasFiltradas);
      setOSFiltradas(osFiltradas);

      console.log('✅ Métricas calculadas:', { faturamento, lucro, quantidade, ticketMedio });
      console.log('✅ Vendedores:', vendedores.length, 'Técnicos:', tecnicos.length);

    } catch (err) {
      console.error('❌ Erro ao aplicar filtros:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setLoadingMetricas(false);
      setLoadingFuncionarios(false);
    }
  };

  const totalSituacoesSelecionadas = situacoesVendasSelecionadas.length + situacoesOSSelecionadas.length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Gráficos
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Filtre os dados de vendas e ordens de serviço do Gestão Click
            </p>
          </div>

          {/* Filtros */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Filtros</CardTitle>
              <CardDescription>
                Configure os filtros para visualizar os dados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filtros lado a lado */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Filtro de Data - Campo único com dois cliques */}
                <div className="space-y-2">
                  <Label>Data de Entrega</Label>
                  <Dialog open={dialogDataAberto} onOpenChange={setDialogDataAberto}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !dataInicio && !dataFim && "text-muted-foreground"
                        )}
                        type="button"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dataInicio && dataFim
                          ? `${format(dataInicio, "dd/MM/yyyy", { locale: ptBR })} a ${format(dataFim, "dd/MM/yyyy", { locale: ptBR })}`
                          : dataInicio
                          ? `${format(dataInicio, "dd/MM/yyyy", { locale: ptBR })} - Clique para definir fim`
                          : <span>Selecione o período</span>}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-sm">
                      <DialogHeader>
                        <DialogTitle>
                          {dataInicio && !dataFim 
                            ? "Selecione a data fim" 
                            : "Selecione a data início"}
                        </DialogTitle>
                        <DialogDescription>
                          {dataInicio && !dataFim
                            ? "Clique em uma data para definir o fim do período"
                            : "Clique em uma data para definir o início do período"}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="py-4">
                        <Calendar
                          mode="single"
                          selected={undefined}
                          onSelect={(date) => {
                            if (!date) return;
                            
                            if (!dataInicio) {
                              // Primeiro clique: define início
                              setDataInicio(date);
                            } else if (!dataFim) {
                              // Segundo clique: define fim
                              if (date >= dataInicio) {
                                setDataFim(date);
                                setDialogDataAberto(false);
                              } else {
                                // Se clicar em data anterior, redefine início
                                setDataInicio(date);
                                setDataFim(undefined);
                              }
                            } else {
                              // Se já tem ambas, redefine início
                              setDataInicio(date);
                              setDataFim(undefined);
                            }
                          }}
                          disabled={(date) => {
                            // Se já tem início, desabilitar datas antes do início
                            if (dataInicio && !dataFim) {
                              return date < dataInicio;
                            }
                            return false;
                          }}
                          modifiers={{
                            inicio: dataInicio ? [dataInicio] : undefined,
                            fim: dataFim ? [dataFim] : undefined,
                          }}
                          modifiersClassNames={{
                            inicio: "rdp-day-inicio",
                            fim: "rdp-day-fim",
                          }}
                          classNames={{
                            day: "hover:bg-accent",
                            day_today: "bg-transparent font-normal text-foreground border-none",
                            day_inicio: "!bg-blue-500 !text-white rounded-full font-semibold",
                            day_fim: "!bg-green-500 !text-white rounded-full font-semibold",
                          }}
                          initialFocus
                          locale={ptBR}
                        />
                        {(dataInicio || dataFim) && (
                          <div className="flex gap-2 mt-4 justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDataInicio(undefined);
                                setDataFim(undefined);
                              }}
                            >
                              Limpar
                            </Button>
                            {dataInicio && dataFim && (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => setDialogDataAberto(false)}
                              >
                                Confirmar
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                  <p className="text-xs text-muted-foreground">
                    Primeiro clique: início | Segundo clique: fim
                  </p>
                </div>

                {/* Botão para abrir modal de situações */}
                <div className="space-y-2">
                  <Label>Situações</Label>
                  <Dialog 
                    open={modalAberto} 
                    onOpenChange={(open) => {
                      setModalAberto(open);
                      if (open) {
                        carregarSituacoes();
                      }
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button variant="outline" className="w-full justify-start" type="button">
                        <Filter className="mr-2 h-4 w-4" />
                        {totalSituacoesSelecionadas > 0 
                          ? `${totalSituacoesSelecionadas} situação(ões) selecionada(s)`
                          : 'Selecionar situações'}
                      </Button>
                    </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
                    <DialogHeader>
                      <DialogTitle>Selecionar Situações</DialogTitle>
                      <DialogDescription>
                        Selecione as situações de vendas e ordens de serviço para filtrar os dados
                      </DialogDescription>
                    </DialogHeader>
                    
                    {loadingSituacoes ? (
                      <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="ml-2 text-sm text-muted-foreground">
                          Carregando situações...
                        </span>
                      </div>
                    ) : error ? (
                      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md">
                        <p className="text-sm text-destructive">{error}</p>
                      </div>
                    ) : (
                      <div className="flex-1 overflow-hidden flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 overflow-hidden">
                          {/* Situações de Vendas */}
                          <div className="flex flex-col space-y-3 overflow-hidden">
                            <div className="flex items-center justify-between">
                              <Label className="text-base font-semibold">
                                Situações de Vendas
                              </Label>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={selecionarTodasVendas}
                                className="h-8"
                              >
                                {situacoesVendasSelecionadas.length === situacoesVendas.length
                                  ? 'Desmarcar todas'
                                  : 'Selecionar todas'}
                              </Button>
                            </div>
                            <div className="flex-1 overflow-y-auto border rounded-md p-3 space-y-2">
                              {situacoesVendas.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                  Nenhuma situação encontrada
                                </p>
                              ) : (
                                situacoesVendas.map((situacao) => (
                                  <div
                                    key={situacao.id}
                                    className="flex items-center space-x-2 py-1"
                                  >
                                    <Checkbox
                                      id={`venda-${situacao.id}`}
                                      checked={situacoesVendasSelecionadas.includes(situacao.id)}
                                      onCheckedChange={() => toggleSituacaoVenda(situacao.id)}
                                    />
                                    <Label
                                      htmlFor={`venda-${situacao.id}`}
                                      className="text-sm font-normal cursor-pointer flex-1"
                                    >
                                      {situacao.nome}
                                    </Label>
                                  </div>
                                ))
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {situacoesVendasSelecionadas.length} de {situacoesVendas.length} selecionadas
                            </p>
                          </div>

                          {/* Situações de OS */}
                          <div className="flex flex-col space-y-3 overflow-hidden">
                            <div className="flex items-center justify-between">
                              <Label className="text-base font-semibold">
                                Situações de Ordens de Serviço
                              </Label>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={selecionarTodasOS}
                                className="h-8"
                              >
                                {situacoesOSSelecionadas.length === situacoesOS.length
                                  ? 'Desmarcar todas'
                                  : 'Selecionar todas'}
                              </Button>
                            </div>
                            <div className="flex-1 overflow-y-auto border rounded-md p-3 space-y-2">
                              {situacoesOS.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                  Nenhuma situação encontrada
                                </p>
                              ) : (
                                situacoesOS.map((situacao) => (
                                  <div
                                    key={situacao.id}
                                    className="flex items-center space-x-2 py-1"
                                  >
                                    <Checkbox
                                      id={`os-${situacao.id}`}
                                      checked={situacoesOSSelecionadas.includes(situacao.id)}
                                      onCheckedChange={() => toggleSituacaoOS(situacao.id)}
                                    />
                                    <Label
                                      htmlFor={`os-${situacao.id}`}
                                      className="text-sm font-normal cursor-pointer flex-1"
                                    >
                                      {situacao.nome}
                                    </Label>
                                  </div>
                                ))
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {situacoesOSSelecionadas.length} de {situacoesOS.length} selecionadas
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
                </div>
              </div>

              {/* Botão de Aplicar Filtros */}
              <div className="flex justify-end pt-4">
                <Button 
                  onClick={aplicarFiltros} 
                  className="min-w-[200px] bg-orange-500 hover:bg-orange-600"
                  disabled={loadingMetricas || !dataInicio || !dataFim}
                >
                  {loadingMetricas ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Carregando...
                    </>
                  ) : (
                    'Aplicar Filtros'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Cards de Métricas */}
          {metricas && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {/* Card Faturamento */}
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Faturamento</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(metricas.faturamento)}
                  </div>
                </CardContent>
              </Card>

              {/* Card Lucro */}
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Lucro</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(metricas.lucro)}
                  </div>
                </CardContent>
              </Card>

              {/* Card Quantidade de Vendas */}
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Quantidade de Vendas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {metricas.quantidade.toLocaleString('pt-BR')}
                  </div>
                </CardContent>
              </Card>

              {/* Card Ticket Médio */}
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Ticket Médio</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(metricas.ticketMedio)}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Loading State */}
          {loadingMetricas && (
            <Card className="mb-6">
              <CardContent className="py-12">
                <div className="flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Carregando métricas...
                  </span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error State */}
          {error && !loadingMetricas && (
            <Card className="mb-6 border-destructive">
              <CardContent className="py-4">
                <p className="text-sm text-destructive">{error}</p>
              </CardContent>
            </Card>
          )}

          {/* No Data State */}
          {!loadingMetricas && metricas && metricas.faturamento === 0 && metricas.quantidade === 0 && (
            <Card className="mb-6 border-amber-500">
              <CardContent className="py-4">
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  ⚠️ Nenhum dado encontrado para o período selecionado. Verifique se há vendas/OS cadastradas para as datas escolhidas.
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Dica: Selecione um período com dados reais (ex: 2024 ou 2025).
                </p>
              </CardContent>
            </Card>
          )}

          {/* Debug Table - OS Filtradas */}
          {!loadingMetricas && osFiltradas.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>🔍 Debug: OS Filtradas ({osFiltradas.length})</CardTitle>
                <CardDescription>
                  Mostrando as primeiras 20 OS que passaram no filtro de data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Código</th>
                        <th className="text-left p-2">Cliente</th>
                        <th className="text-left p-2">Data Saída</th>
                        <th className="text-left p-2">Situação</th>
                        <th className="text-right p-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {osFiltradas.slice(0, 20).map((os: any, idx: number) => (
                        <tr key={idx} className="border-b hover:bg-muted/50">
                          <td className="p-2 font-mono">{os.codigo}</td>
                          <td className="p-2">{os.cliente?.nome || 'N/A'}</td>
                          <td className="p-2 font-mono">{os.data_saida || os.data_entrada || 'N/A'}</td>
                          <td className="p-2">{os.situacao?.nome || `ID:${os.situacao_id}`}</td>
                          <td className="p-2 text-right font-mono">
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(parseFloat(os.total_os || '0'))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {osFiltradas.length > 20 && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      ... e mais {osFiltradas.length - 20} OS
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Debug Table - Vendas Filtradas */}
          {!loadingMetricas && vendasFiltradas.length > 0 && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>🔍 Debug: Vendas Filtradas ({vendasFiltradas.length})</CardTitle>
                <CardDescription>
                  Mostrando as primeiras 20 vendas que passaram no filtro de data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">ID</th>
                        <th className="text-left p-2">Cliente</th>
                        <th className="text-left p-2">Data</th>
                        <th className="text-left p-2">Situação</th>
                        <th className="text-right p-2">Total</th>
                        <th className="text-left p-2">Vendedor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendasFiltradas.slice(0, 20).map((venda: any, idx: number) => (
                        <tr key={idx} className="border-b hover:bg-muted/50">
                          <td className="p-2 font-mono">{venda.id}</td>
                          <td className="p-2">{venda.cliente?.nome || 'N/A'}</td>
                          <td className="p-2 font-mono">{venda.data || venda.data_venda || 'N/A'}</td>
                          <td className="p-2">{venda.situacao?.nome || `ID:${venda.situacao_id}`}</td>
                          <td className="p-2 text-right font-mono">
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(parseFloat(venda.total || '0'))}
                          </td>
                          <td className="p-2">{venda.funcionario?.nome || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {vendasFiltradas.length > 20 && (
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                      ... e mais {vendasFiltradas.length - 20} vendas
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Gráficos */}
          {metricas && (
            <div className="space-y-6">
              {/* Gráfico de Meta Geral */}
              <Card>
                <CardHeader>
                  <CardTitle>Meta Geral</CardTitle>
                  <CardDescription>
                    Progresso em relação à meta de R$ 100.000,00
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Faturamento</span>
                      <span className="text-2xl font-bold">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(metricas.faturamento)}
                      </span>
                    </div>
                    <div className="relative h-8 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                        style={{
                          width: `${Math.min((metricas.faturamento / 100000) * 100, 100)}%`
                        }}
                      >
                        {metricas.faturamento / 100000 >= 0.1 && (
                          <span className="text-xs font-semibold text-white">
                            {((metricas.faturamento / 100000) * 100).toFixed(1)}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Meta: R$ 100.000,00</span>
                      <span className={cn(
                        "font-semibold",
                        metricas.faturamento >= 100000 ? "text-green-600" : "text-orange-600"
                      )}>
                        {metricas.faturamento >= 100000 
                          ? `+${new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(metricas.faturamento - 100000)}`
                          : `Faltam ${new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(100000 - metricas.faturamento)}`
                        }
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Gráfico de Vendedores */}
              {funcionarios && funcionarios.vendedores.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Vendedores</CardTitle>
                    <CardDescription>
                      Faturamento total por vendedor - Vendas Normais + Vendas de OS + OS Executadas (Meta: R$ 10.000,00 por vendedor)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {funcionarios.vendedores.map((vendedor: any) => {
                        const metaVendedor = 10000;
                        const percentual = Math.min((vendedor.faturamentoTotal / metaVendedor) * 100, 100);
                        const falta = Math.max(0, metaVendedor - vendedor.faturamentoTotal);
                        
                        return (
                          <div key={vendedor.id} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <p className="font-semibold text-sm">{vendedor.nome}</p>
                                <p className="text-xs text-muted-foreground">
                                  {vendedor.totalVendasNormais} venda(s) + {vendedor.totalVendasOS} venda(s) de OS + {vendedor.totalOSExecutadas} OS executada(s)
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold">
                                  {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL'
                                  }).format(vendedor.faturamentoTotal)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Vendas: {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 0,
                                  }).format(vendedor.faturamentoVendasNormais)} | 
                                  Vendas OS: {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 0,
                                  }).format(vendedor.faturamentoVendasOS)} | 
                                  OS Exec: {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                    minimumFractionDigits: 0,
                                    maximumFractionDigits: 0,
                                  }).format(vendedor.faturamentoOSExecutadas)}
                                </p>
                                <p className={cn(
                                  "text-xs font-medium",
                                  vendedor.faturamentoTotal >= metaVendedor ? "text-green-600" : "text-orange-600"
                                )}>
                                  {vendedor.faturamentoTotal >= metaVendedor 
                                    ? `+${new Intl.NumberFormat('pt-BR', {
                                        style: 'currency',
                                        currency: 'BRL'
                                      }).format(vendedor.faturamentoTotal - metaVendedor)}`
                                    : `Faltam ${new Intl.NumberFormat('pt-BR', {
                                        style: 'currency',
                                        currency: 'BRL'
                                      }).format(falta)}`
                                  }
                                </p>
                              </div>
                            </div>
                            <div className="relative h-6 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "absolute inset-y-0 left-0 rounded-full transition-all duration-500 flex items-center justify-end pr-2",
                                  vendedor.faturamentoTotal >= metaVendedor 
                                    ? "bg-gradient-to-r from-green-500 to-green-600" 
                                    : "bg-gradient-to-r from-blue-500 to-blue-600"
                                )}
                                style={{ width: `${percentual}%` }}
                              >
                                {percentual >= 10 && (
                                  <span className="text-xs font-semibold text-white">
                                    {percentual.toFixed(1)}%
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Gráfico de Técnicos */}
              {funcionarios && funcionarios.tecnicos.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Técnicos</CardTitle>
                    <CardDescription>
                      Faturamento por técnico (Meta: R$ 10.000,00 por técnico)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {funcionarios.tecnicos.map((tecnico: any) => {
                        const metaTecnico = 10000;
                        const percentual = Math.min((tecnico.faturamentoOS / metaTecnico) * 100, 100);
                        const falta = Math.max(0, metaTecnico - tecnico.faturamentoOS);
                        
                        return (
                          <div key={tecnico.id} className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <p className="font-semibold text-sm">{tecnico.nome}</p>
                                <p className="text-xs text-muted-foreground">
                                  {tecnico.totalOS} OS(s)
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold">
                                  {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL'
                                  }).format(tecnico.faturamentoOS)}
                                </p>
                                <p className={cn(
                                  "text-xs font-medium",
                                  tecnico.faturamentoOS >= metaTecnico ? "text-green-600" : "text-orange-600"
                                )}>
                                  {tecnico.faturamentoOS >= metaTecnico 
                                    ? `+${new Intl.NumberFormat('pt-BR', {
                                        style: 'currency',
                                        currency: 'BRL'
                                      }).format(tecnico.faturamentoOS - metaTecnico)}`
                                    : `Faltam ${new Intl.NumberFormat('pt-BR', {
                                        style: 'currency',
                                        currency: 'BRL'
                                      }).format(falta)}`
                                  }
                                </p>
                              </div>
                            </div>
                            <div className="relative h-6 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  "absolute inset-y-0 left-0 rounded-full transition-all duration-500 flex items-center justify-end pr-2",
                                  tecnico.faturamentoOS >= metaTecnico 
                                    ? "bg-gradient-to-r from-green-500 to-green-600" 
                                    : "bg-gradient-to-r from-purple-500 to-purple-600"
                                )}
                                style={{ width: `${percentual}%` }}
                              >
                                {percentual >= 10 && (
                                  <span className="text-xs font-semibold text-white">
                                    {percentual.toFixed(1)}%
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Novos Gráficos */}
              {!loadingMetricas && vendasFiltradas.length > 0 && (
                <>
                  {/* Gráfico de Vendas por Dia */}
                  <VendasPorDiaChart vendas={vendasFiltradas} os={osFiltradas} />
                  
                  {/* Gráfico de Formas de Pagamento */}
                  <FormasPagamentoChart vendas={vendasFiltradas} os={osFiltradas} />
                  
                  {/* Gráfico de Canal de Venda */}
                  <CanalVendaChart vendas={vendasFiltradas} os={osFiltradas} />

                  {/* Gráfico de Produtos (Vendas) */}
                  <ProdutosVendasChart vendas={vendasFiltradas} />

                  {/* Gráfico de Produtos/Peças (OS) */}
                  <ProdutosOSChart os={osFiltradas} />

                  {/* Gráfico de Serviços/Mão de Obra (OS) */}
                  <ServicosOSChart os={osFiltradas} />

                  {/* Gráfico de Ranking de Clientes */}
                  <RankingClientesChart vendas={vendasFiltradas} os={osFiltradas} />

                  {/* Gráfico de Últimos Clientes */}
                  <UltimosClientesChart vendas={vendasFiltradas} os={osFiltradas} />

                  {/* Pódio de Vendedores */}
                  {funcionarios && funcionarios.vendedores.length > 0 && (
                    <PodiumVendedoresChart funcionarios={funcionarios.vendedores} />
                  )}

                  {/* Pódio de Técnicos */}
                  {funcionarios && funcionarios.tecnicos.length > 0 && (
                    <PodiumTecnicosChart funcionarios={funcionarios.tecnicos} />
                  )}
                </>
              )}

              {/* Loading Funcionários */}
              {loadingFuncionarios && (
                <Card>
                  <CardContent className="py-12">
                    <div className="flex items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="ml-2 text-sm text-muted-foreground">
                        Carregando funcionários...
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
