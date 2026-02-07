"use client";

import { useState, useEffect } from 'react';
import { Card } from '@/app/_components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/app/_components/ui/dialog';
import { Button } from '@/app/_components/ui/button';
import { Filter, ChevronDown, Check } from 'lucide-react';

interface Pipeline {
  id: number;
  name: string;
  sort: number;
  is_main: boolean;
  is_unsorted_on: boolean;
  is_archive: boolean;
  account_id: number;
  _embedded: {
    statuses: Array<{
      id: number;
      name: string;
      sort: number;
      is_editable: boolean;
      pipeline_id: number;
      color: string;
      type: number;
      account_id: number;
    }>;
  };
}

interface PipelineSelectorProps {
  selectedPipelineIds: number[];
  onPipelineChange: (pipelineIds: number[], pipelines: Pipeline[]) => void;
  pipelines?: Pipeline[]; // Opcional: se fornecido, não busca da API
}

export function PipelineSelector({ selectedPipelineIds, onPipelineChange, pipelines: externalPipelines }: PipelineSelectorProps) {
  const [pipelines, setPipelines] = useState<Pipeline[]>(externalPipelines || []);
  const [loading, setLoading] = useState(!externalPipelines);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Se pipelines externos foram fornecidos, usa eles
    if (externalPipelines) {
      setPipelines(externalPipelines);
      setLoading(false);
      return;
    }

    // Caso contrário, busca da API
    async function fetchPipelines() {
      try {
        setLoading(true);
        const response = await fetch('/api/kommo/pipelines');
        
        if (!response.ok) {
          throw new Error('Erro ao buscar pipelines');
        }

        const data = await response.json();
        const pipelinesList = data._embedded?.pipelines || [];
        setPipelines(pipelinesList);

        // Se não houver pipeline selecionado, selecionar todos
        if (selectedPipelineIds.length === 0 && pipelinesList.length > 0) {
          const allIds = pipelinesList.map((p: Pipeline) => p.id);
          onPipelineChange(allIds, pipelinesList);
        }
      } catch (error) {
        console.error('Erro ao carregar pipelines:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchPipelines();
  }, [externalPipelines]); // Reexecutar se pipelines externos mudarem

  const handleTogglePipeline = (pipelineId: number) => {
    let newSelectedIds: number[];
    
    if (selectedPipelineIds.includes(pipelineId)) {
      // Remove se já está selecionado
      newSelectedIds = selectedPipelineIds.filter(id => id !== pipelineId);
    } else {
      // Adiciona se não está selecionado
      newSelectedIds = [...selectedPipelineIds, pipelineId];
    }
    
    // Se ficou vazio, seleciona todos
    if (newSelectedIds.length === 0) {
      newSelectedIds = pipelines.map(p => p.id);
    }
    
    const selectedPipelines = pipelines.filter(p => newSelectedIds.includes(p.id));
    onPipelineChange(newSelectedIds, selectedPipelines);
  };

  const handleSelectAll = () => {
    const allIds = pipelines.map(p => p.id);
    onPipelineChange(allIds, pipelines);
  };

  const allSelected = selectedPipelineIds.length === pipelines.length;
  const getDisplayText = () => {
    if (allSelected || selectedPipelineIds.length === 0) {
      return 'Todos os funis';
    }
    if (selectedPipelineIds.length === 1) {
      const pipeline = pipelines.find(p => p.id === selectedPipelineIds[0]);
      return pipeline?.name || 'Selecione...';
    }
    return `${selectedPipelineIds.length} funis selecionados`;
  };

  if (loading) {
    return (
      <Card className="p-4 mb-6">
        <div className="flex items-center gap-3">
          <Filter className="h-5 w-5 text-gray-400" />
          <div className="flex-1">
            <p className="text-sm text-gray-500">Carregando funis...</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 mb-6 relative">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
        <div className="flex items-center gap-3 flex-1 w-full">
          <Filter className="h-5 w-5 text-[#faba33] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
              Filtrar por Funil de Vendas
            </label>
            
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between text-left font-normal"
                >
                  <span className="truncate">
                    {getDisplayText()}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50 ml-2 flex-shrink-0" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-[#faba33]" />
                    Selecionar Funis de Vendas
                  </DialogTitle>
                </DialogHeader>
                <div className="mt-4 space-y-2">
                  {/* Opção "Todos os funis" */}
                  <button
                    onClick={handleSelectAll}
                    className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                      allSelected
                        ? 'border-[#faba33] bg-[#faba33]/10'
                        : 'border-gray-200 dark:border-gray-700 hover:border-[#faba33]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          Todos os funis
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {pipelines.length} funis disponíveis
                        </p>
                      </div>
                      {allSelected && (
                        <Check className="h-5 w-5 text-[#faba33] flex-shrink-0" />
                      )}
                    </div>
                  </button>

                  <div className="border-t border-gray-200 dark:border-gray-700 my-2" />

                  {pipelines.map((pipeline) => (
                    <button
                      key={pipeline.id}
                      onClick={() => handleTogglePipeline(pipeline.id)}
                      className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                        selectedPipelineIds.includes(pipeline.id)
                          ? 'border-[#faba33] bg-[#faba33]/10'
                          : 'border-gray-200 dark:border-gray-700 hover:border-[#faba33]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 dark:text-white">
                              {pipeline.name}
                            </span>
                            {pipeline.is_main && (
                              <span className="text-xs bg-[#faba33] text-white px-2 py-0.5 rounded">
                                Principal
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {pipeline._embedded.statuses.length} etapas
                          </p>
                        </div>
                        {selectedPipelineIds.includes(pipeline.id) && (
                          <Check className="h-5 w-5 text-[#faba33] flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </Card>
  );
}
