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
  selectedPipelineId: number | null;
  onPipelineChange: (pipelineId: number, pipeline: Pipeline) => void;
}

export function PipelineSelector({ selectedPipelineId, onPipelineChange }: PipelineSelectorProps) {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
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

        // Se não houver pipeline selecionado, selecionar o principal
        if (!selectedPipelineId && pipelinesList.length > 0) {
          const mainPipeline = pipelinesList.find((p: Pipeline) => p.is_main) || pipelinesList[0];
          onPipelineChange(mainPipeline.id, mainPipeline);
        }
      } catch (error) {
        console.error('Erro ao carregar pipelines:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchPipelines();
  }, []);

  const selectedPipeline = pipelines.find(p => p.id === selectedPipelineId);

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
                    {selectedPipeline ? selectedPipeline.name : 'Selecione um funil'}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50 ml-2 flex-shrink-0" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-[#faba33]" />
                    Selecionar Funil de Vendas
                  </DialogTitle>
                </DialogHeader>
                <div className="mt-4 space-y-2">
                  {pipelines.map((pipeline) => (
                    <button
                      key={pipeline.id}
                      onClick={() => {
                        onPipelineChange(pipeline.id, pipeline);
                        setOpen(false);
                      }}
                      className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                        selectedPipelineId === pipeline.id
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
                        {selectedPipelineId === pipeline.id && (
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
        {selectedPipeline && (
          <div className="text-sm text-gray-600 dark:text-gray-400 flex-shrink-0">
            {selectedPipeline._embedded.statuses.length} etapas
          </div>
        )}
      </div>
    </Card>
  );
}
