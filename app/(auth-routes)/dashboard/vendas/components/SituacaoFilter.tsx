"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Label } from "@/app/_components/ui/label";
import { Badge } from "@/app/_components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/app/_components/ui/dialog";
import { CheckCircle, Clock, XCircle, AlertCircle, Filter, ChevronDown, Loader2, Package } from "lucide-react";
import { Button } from "@/app/_components/ui/button";

interface Situacao {
  id: string;
  nome: string;
  descricao?: string;
  tipo: 'venda' | 'os'; // Novo: identificar origem
}

interface SituacaoFilterProps {
  value: string[];
  onChange: (situacoes: string[]) => void;
  className?: string;
}

export const SituacaoFilter: React.FC<SituacaoFilterProps> = ({
  value,
  onChange,
  className = ""
}) => {
  const [situacoes, setSituacoes] = useState<Situacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchSituacoes = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('[SituacaoFilter] Buscando situações de Vendas + OS...');
      
      // Buscar situações de Vendas e OS em paralelo
      const [vendasResponse, osResponse] = await Promise.all([
        fetch('/api/gestao-click/sales/situacoes'),
        fetch('/api/gestao-click/sales/situacoes-ordens-servico')
      ]);
      
      if (!vendasResponse.ok) {
        const errorText = await vendasResponse.text();
        console.error('[SituacaoFilter] Erro ao buscar situações de vendas:', vendasResponse.status, errorText);
        throw new Error(`Erro ${vendasResponse.status}: ${vendasResponse.statusText}`);
      }
      
      if (!osResponse.ok) {
        const errorText = await osResponse.text();
        console.error('[SituacaoFilter] Erro ao buscar situações de OS:', osResponse.status, errorText);
        throw new Error(`Erro ${osResponse.status}: ${osResponse.statusText}`);
      }
      
      const vendasData = await vendasResponse.json();
      const osData = await osResponse.json();
      
      console.log('[SituacaoFilter] Vendas - Resposta completa:', vendasData);
      console.log('[SituacaoFilter] OS - Resposta completa:', osData);
      
      // Processar situações de vendas
      const situacoesVendas = (vendasData.data || []).map((sit: any) => ({
        id: `venda-${sit.id}`,
        nome: sit.nome || sit.descricao || 'Sem nome',
        descricao: sit.descricao || sit.nome,
        tipo: 'venda' as const
      }));
      
      // Processar situações de OS
      const situacoesOS = (osData.data || []).map((sit: any) => ({
        id: `os-${sit.id}`,
        nome: sit.nome || sit.descricao || 'Sem nome',
        descricao: sit.descricao || sit.nome,
        tipo: 'os' as const
      }));
      
      // Combinar todas
      const todasSituacoes = [...situacoesVendas, ...situacoesOS];
      
      setSituacoes(todasSituacoes);
      
      console.log('[SituacaoFilter] Total carregado:', {
        vendas: situacoesVendas.length,
        os: situacoesOS.length,
        total: todasSituacoes.length
      });
      console.log('[SituacaoFilter] Situações Vendas:', situacoesVendas.map((s: Situacao) => `${s.id}: ${s.nome}`));
      console.log('[SituacaoFilter] Situações OS:', situacoesOS.map((s: Situacao) => `${s.id}: ${s.nome}`));
      
    } catch (err) {
      console.error('[SituacaoFilter] Erro ao buscar situações:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar situações');
      setSituacoes([
        { id: "venda-1", nome: "Concretizada", tipo: 'venda' },
        { id: "venda-2", nome: "Em andamento", tipo: 'venda' },
        { id: "venda-3", nome: "Cancelada", tipo: 'venda' }
      ]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSituacoes();
  }, [fetchSituacoes]);

  const getSituacaoCor = (nome: string): string => {
    const n = nome.toLowerCase();
    if (n.includes('concretizada') || n.includes('confirmada')) return 'success';
    if (n.includes('andamento') || n.includes('pendente')) return 'warning';
    if (n.includes('cancelada') || n.includes('rejeitada')) return 'destructive';
    return 'default';
  };

  const getSituacaoIcon = (nome: string) => {
    const n = nome.toLowerCase();
    if (n.includes('concretizada')) return <CheckCircle className="h-3 w-3" />;
    if (n.includes('andamento')) return <Clock className="h-3 w-3" />;
    if (n.includes('cancelada')) return <XCircle className="h-3 w-3" />;
    if (n.includes('pendente')) return <AlertCircle className="h-3 w-3" />;
    return <Filter className="h-3 w-3" />;
  };

  const handleValueChange = (situacaoId: string) => {
    const novas = value.includes(situacaoId)
      ? value.filter(s => s !== situacaoId)
      : [...value, situacaoId];
    onChange(novas);
  };

  const handleClearAll = () => onChange([]);

  const getPlaceholderText = () => {
    if (value.length === 0) return "Todas as situações";
    if (value.length === 1) {
      const sit = situacoes.find(s => s.id === value[0]);
      return sit?.nome || "1 situação";
    }
    return `${value.length} situações`;
  };

  return (
    <div className={className}>
      <Label className="text-sm font-semibold mb-2 flex items-center gap-2">
        <div className="p-1.5 bg-gradient-to-br from-orange-100 to-yellow-100 rounded-lg">
          <Filter className="h-3 w-3 text-orange-600" />
        </div>
        Situação da Venda
      </Label>
      
      <div className="flex gap-3">
        <div className="flex-1 min-w-[240px] p-3 border rounded-lg bg-background">
          <div className="flex items-center gap-2">
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Carregando...</span>
              </>
            ) : (
              <>
                {value.length > 0 && (
                  <Badge variant="secondary">{value.length}</Badge>
                )}
                <span className="truncate font-medium">{getPlaceholderText()}</span>
              </>
            )}
          </div>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-2 px-4 py-2 text-sm font-semibold border rounded-lg" disabled={isLoading}>
              <Filter className="h-4 w-4" />
              <span>Filtrar</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filtrar por Situação
                {situacoes.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {situacoes.length} disponíveis
                  </Badge>
                )}
              </DialogTitle>
            </DialogHeader>
            
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 flex-shrink-0">
                {error}
              </div>
            )}
            
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <>
                <div className="space-y-4 mt-4 overflow-y-auto flex-1 pr-2" style={{ maxHeight: 'calc(90vh - 220px)' }}>
                  {situacoes.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Nenhuma situação encontrada
                    </div>
                  ) : (
                    <>
                      {/* Seção de Vendas */}
                      {situacoes.filter(s => s.tipo === 'venda').length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                            <CheckCircle className="h-4 w-4 text-blue-600" />
                            <h3 className="font-semibold text-sm text-blue-600">
                              Vendas ({situacoes.filter(s => s.tipo === 'venda').length})
                            </h3>
                          </div>
                          <div className="space-y-2">
                            {situacoes.filter(s => s.tipo === 'venda').map((situacao) => {
                              const isSelected = value.includes(situacao.id);
                              const cor = getSituacaoCor(situacao.nome);
                              const icon = getSituacaoIcon(situacao.nome);
                              
                              return (
                                <button
                                  key={situacao.id}
                                  onClick={() => handleValueChange(situacao.id)}
                                  className={`w-full p-3 rounded-lg border-2 transition-all text-left flex items-center gap-3 ${
                                    isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                  }`}
                                >
                                  <div className={`p-2 rounded-lg ${
                                    cor === 'success' ? 'bg-green-100' :
                                    cor === 'warning' ? 'bg-yellow-100' :
                                    cor === 'destructive' ? 'bg-red-100' :
                                    'bg-gray-100'
                                  }`}>
                                    {icon}
                                  </div>
                                  <div className="flex-1">
                                    <div className="font-medium">{situacao.nome}</div>
                                    {situacao.descricao && situacao.descricao !== situacao.nome && (
                                      <div className="text-xs text-muted-foreground">{situacao.descricao}</div>
                                    )}
                                  </div>
                                  {isSelected && <CheckCircle className="h-5 w-5 text-primary" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Seção de Ordens de Serviço */}
                      {situacoes.filter(s => s.tipo === 'os').length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 mb-2 pb-2 border-b">
                            <Package className="h-4 w-4 text-purple-600" />
                            <h3 className="font-semibold text-sm text-purple-600">
                              Ordens de Serviço ({situacoes.filter(s => s.tipo === 'os').length})
                            </h3>
                          </div>
                          <div className="space-y-2">
                            {situacoes.filter(s => s.tipo === 'os').map((situacao) => {
                              const isSelected = value.includes(situacao.id);
                              const cor = getSituacaoCor(situacao.nome);
                              const icon = getSituacaoIcon(situacao.nome);
                              
                              return (
                                <button
                                  key={situacao.id}
                                  onClick={() => handleValueChange(situacao.id)}
                                  className={`w-full p-3 rounded-lg border-2 transition-all text-left flex items-center gap-3 ${
                                    isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                  }`}
                                >
                                  <div className={`p-2 rounded-lg ${
                                    cor === 'success' ? 'bg-green-100' :
                                    cor === 'warning' ? 'bg-yellow-100' :
                                    cor === 'destructive' ? 'bg-red-100' :
                                    'bg-gray-100'
                                  }`}>
                                    {icon}
                                  </div>
                                  <div className="flex-1">
                                    <div className="font-medium">{situacao.nome}</div>
                                    {situacao.descricao && situacao.descricao !== situacao.nome && (
                                      <div className="text-xs text-muted-foreground">{situacao.descricao}</div>
                                    )}
                                  </div>
                                  {isSelected && <CheckCircle className="h-5 w-5 text-primary" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                
                <div className="flex gap-2 pt-4 border-t flex-shrink-0">
                  <Button variant="outline" size="sm" onClick={handleClearAll} disabled={value.length === 0} className="flex-1">
                    Limpar Filtros
                  </Button>
                  <Button size="sm" onClick={() => setIsDialogOpen(false)} className="flex-1">
                    Aplicar {value.length > 0 ? `(${value.length})` : '(Todos)'}
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};
