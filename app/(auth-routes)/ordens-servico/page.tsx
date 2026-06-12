'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, RefreshCw, Eye, Wrench, Clock, CheckCircle2, XCircle, PauseCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/app/_components/ui/button';
import { Input } from '@/app/_components/ui/input';
import { Badge } from '@/app/_components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/_components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/_components/ui/dialog';
import { useToast } from '@/app/_components/ui/use-toast';

// ─── tipos ───────────────────────────────────────────────────────────────────
interface OS {
  id: string | number;
  codigo: string | number;
  cliente: string;
  cliente_id?: number;
  equipamento?: string;
  problema?: string;
  solucao?: string;
  observacoes?: string;
  nome_situacao?: string;
  id_situacao?: number;
  valor_total?: string;
  valor_servicos?: string;
  data_inclusao?: string;
  data_saida?: string;
  nome_vendedor?: string;
  garantia?: string;
  numero_serie?: string;
}

// ─── helpers ─────────────────────────────────────────────────────────────────
function formatBRL(v?: string | number) {
  const n = parseFloat(String(v || '0'));
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(isNaN(n) ? 0 : n);
}

function formatDate(v?: string) {
  if (!v) return '—';
  try { return format(new Date(v), 'dd/MM/yyyy HH:mm', { locale: ptBR }); } catch { return v; }
}

const STATUS_MAP: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  'em aberto':           { label: 'Em aberto',        color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',   icon: Clock },
  'em análise':          { label: 'Em análise',        color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', icon: Search },
  'em reparo':           { label: 'Em reparo',         color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: Wrench },
  'pausado':             { label: 'Pausado',           color: 'bg-slate-500/10 text-slate-400 border-slate-500/20', icon: PauseCircle },
  'aguardando peça':     { label: 'Aguardando peça',   color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: AlertCircle },
  'reparado':            { label: 'Reparado',          color: 'bg-teal-500/10 text-teal-400 border-teal-500/20',   icon: CheckCircle2 },
  'entregue':            { label: 'Entregue',          color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle2 },
  'concluído':           { label: 'Concluído',         color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle2 },
  'cancelado':           { label: 'Cancelado',         color: 'bg-red-500/10 text-red-400 border-red-500/20',     icon: XCircle },
  'sem sucesso':         { label: 'Sem sucesso',       color: 'bg-red-500/10 text-red-400 border-red-500/20',     icon: XCircle },
};

function getStatus(nome?: string) {
  if (!nome) return { label: nome || '—', color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20', icon: Clock };
  const key = Object.keys(STATUS_MAP).find((k) => nome.toLowerCase().includes(k));
  return key ? STATUS_MAP[key] : { label: nome, color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20', icon: Clock };
}

// ─── componente principal ────────────────────────────────────────────────────
export default function OrdensServicoPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<OS[]>([]);
  const [loading, setLoading] = useState(false);
  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState('todas');
  const [pagina, setPagina] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selected, setSelected] = useState<OS | null>(null);

  const brt = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());

  const load = useCallback(async (pg = 1, append = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        pagina: String(pg),
        limite: '50',
        data_inicio: '2025-01-01',
        data_fim: brt(),
      });
      if (busca) params.set('busca', busca);
      if (situacao !== 'todas') params.set('situacao', situacao);

      const res = await fetch(`/api/ordens-servico?${params}`);
      const json = await res.json();
      const rows: OS[] = json.data || [];

      setItems((prev) => (append ? [...prev, ...rows] : rows));
      setHasMore(rows.length === 50);
      setPagina(pg);
    } catch {
      toast({ title: 'Erro ao carregar O.S.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [busca, situacao, toast]);

  useEffect(() => { load(1); }, []);

  // ─── render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0b0d14] text-[#e2e8f0]">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white">Ordens de Serviço</h1>
            <p className="text-sm text-[#64748b] mt-0.5">{items.length} ordens carregadas</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => load(1)}
            disabled={loading}
            className="border-[#1e2433] bg-[#111318] hover:bg-[#1e2230] text-[#e2e8f0] gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748b]" />
            <Input
              placeholder="Buscar cliente, código, equipamento..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load(1)}
              className="pl-9 h-9 bg-[#111318] border-[#1e2433] text-[#e2e8f0] placeholder:text-[#475569]"
            />
          </div>
          <Select value={situacao} onValueChange={(v) => { setSituacao(v); setTimeout(() => load(1), 0); }}>
            <SelectTrigger className="w-52 h-9 bg-[#111318] border-[#1e2433] text-[#e2e8f0]">
              <SelectValue placeholder="Situação" />
            </SelectTrigger>
            <SelectContent className="bg-[#111318] border-[#1e2433]">
              <SelectItem value="todas">Todas as situações</SelectItem>
              <SelectItem value="em aberto">Em aberto</SelectItem>
              <SelectItem value="em análise">Em análise</SelectItem>
              <SelectItem value="em reparo">Em reparo</SelectItem>
              <SelectItem value="pausado">Pausado</SelectItem>
              <SelectItem value="aguardando">Aguardando peça</SelectItem>
              <SelectItem value="reparado">Reparado</SelectItem>
              <SelectItem value="entregue">Entregue / Concluído</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={() => load(1)} className="h-9 bg-[#5b8af5] hover:bg-[#4a79e4] text-white">
            Buscar
          </Button>
        </div>

        {/* Tabela */}
        <div className="rounded-xl border border-[#1e2433] bg-[#111318] overflow-hidden">
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-[#64748b]">
              <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              Carregando...
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748b]">
              <Wrench className="h-10 w-10 mb-3 opacity-30" />
              <p>Nenhuma O.S. encontrada</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#1e2433] text-[#64748b] text-xs uppercase">
                    <th className="px-4 py-3 text-left font-medium">Código</th>
                    <th className="px-4 py-3 text-left font-medium">Cliente</th>
                    <th className="px-4 py-3 text-left font-medium">Equipamento</th>
                    <th className="px-4 py-3 text-left font-medium">Situação</th>
                    <th className="px-4 py-3 text-left font-medium">Técnico</th>
                    <th className="px-4 py-3 text-right font-medium">Valor</th>
                    <th className="px-4 py-3 text-left font-medium">Entrada</th>
                    <th className="px-4 py-3 text-center font-medium w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((os, i) => {
                    const st = getStatus(os.nome_situacao);
                    const Icon = st.icon;
                    return (
                      <tr
                        key={`${os.codigo}-${i}`}
                        className="border-b border-[#1e2433] hover:bg-[#181c25] transition-colors cursor-pointer"
                        onClick={() => setSelected(os)}
                      >
                        <td className="px-4 py-3 font-mono text-[#5b8af5] font-medium">#{os.codigo}</td>
                        <td className="px-4 py-3 font-medium max-w-[180px] truncate">{os.cliente || '—'}</td>
                        <td className="px-4 py-3 text-[#94a3b8] max-w-[160px] truncate">{os.equipamento || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs border ${st.color}`}>
                            <Icon className="h-3 w-3" />
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#94a3b8] text-xs">{os.nome_vendedor || '—'}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatBRL(os.valor_total)}</td>
                        <td className="px-4 py-3 text-[#94a3b8] text-xs whitespace-nowrap">{formatDate(os.data_inclusao)}</td>
                        <td className="px-4 py-3 text-center">
                          <Eye className="h-4 w-4 text-[#475569] mx-auto" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginação */}
          {!loading && items.length > 0 && (
            <div className="px-4 py-3 border-t border-[#1e2433] flex items-center justify-between text-sm text-[#64748b]">
              <span>{items.length} registros</span>
              {hasMore && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => load(pagina + 1, true)}
                  className="text-[#5b8af5] hover:text-[#4a79e4] hover:bg-transparent"
                >
                  Carregar mais
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de detalhes */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="bg-[#111318] border-[#1e2433] text-[#e2e8f0] max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Wrench className="h-5 w-5 text-[#5b8af5]" />
              O.S. #{selected?.codigo}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              {/* Status */}
              <div className="flex items-center gap-2">
                {(() => { const st = getStatus(selected.nome_situacao); const Icon = st.icon; return (
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${st.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {st.label}
                  </span>
                ); })()}
              </div>

              {/* Grid de info */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Cliente" value={selected.cliente} />
                <Field label="Técnico" value={selected.nome_vendedor} />
                <Field label="Equipamento" value={selected.equipamento} />
                <Field label="Nº Série" value={selected.numero_serie} />
                <Field label="Entrada" value={formatDate(selected.data_inclusao)} />
                <Field label="Saída" value={formatDate(selected.data_saida)} />
                <Field label="Valor Total" value={formatBRL(selected.valor_total)} />
                <Field label="Garantia" value={selected.garantia} />
              </div>

              {/* Problema / Solução */}
              {selected.problema && (
                <div className="rounded-lg bg-[#181c25] border border-[#1e2433] p-3 space-y-1">
                  <p className="text-xs text-[#64748b] uppercase font-medium">Problema</p>
                  <p className="text-[#e2e8f0]">{selected.problema}</p>
                </div>
              )}
              {selected.solucao && (
                <div className="rounded-lg bg-[#181c25] border border-[#1e2433] p-3 space-y-1">
                  <p className="text-xs text-[#64748b] uppercase font-medium">Solução</p>
                  <p className="text-[#e2e8f0]">{selected.solucao}</p>
                </div>
              )}
              {selected.observacoes && (
                <div className="rounded-lg bg-[#181c25] border border-[#1e2433] p-3 space-y-1">
                  <p className="text-xs text-[#64748b] uppercase font-medium">Observações</p>
                  <p className="text-[#94a3b8]">{selected.observacoes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <p className="text-xs text-[#64748b] mb-0.5">{label}</p>
      <p className="text-[#e2e8f0] font-medium">{value || '—'}</p>
    </div>
  );
}
