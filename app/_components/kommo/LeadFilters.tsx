"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/_components/ui/card";
import { Button } from "@/app/_components/ui/button";
import { Label } from "@/app/_components/ui/label";
import { Filter, X } from "lucide-react";
import { KommoLeadFilters } from "@/app/_types/kommo";

interface LeadFiltersProps {
  onFiltersChange: (filters: KommoLeadFilters) => void;
}

interface CustomFieldOption {
  id: number;
  value: string;
  sort: number;
}

interface KommoUser {
  id: number;
  name: string;
  email: string;
}

interface KommoTag {
  id: number;
  name: string;
  color: string | null;
}

export function LeadFilters({ onFiltersChange }: LeadFiltersProps) {
  const [responsibleUserId, setResponsibleUserId] = useState<string>("");
  const [dispositivo, setDispositivo] = useState("");
  const [servico, setServico] = useState("");
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  
  // Opções de dispositivos e serviços
  const [dispositivos, setDispositivos] = useState<CustomFieldOption[]>([]);
  const [servicos, setServicos] = useState<CustomFieldOption[]>([]);
  const [users, setUsers] = useState<KommoUser[]>([]);
  const [tags, setTags] = useState<KommoTag[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingTags, setLoadingTags] = useState(true);

  // Buscar consultores (custom field) do Kommo
  useEffect(() => {
    async function fetchUsers() {
      try {
        console.log('🔍 [LeadFilters] Buscando consultores...');
        const response = await fetch('/api/kommo/consultores');
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ [LeadFilters] ${data.consultores?.length || 0} consultores carregados:`, data.consultores);
          setUsers(data.consultores || []);
        } else {
          console.error('❌ [LeadFilters] Erro ao buscar consultores:', response.status);
        }
      } catch (error) {
        console.error('❌ [LeadFilters] Erro ao buscar consultores:', error);
      } finally {
        setLoadingUsers(false);
      }
    }

    fetchUsers();
  }, []);

  // Buscar opções de campos customizados
  useEffect(() => {
    async function fetchCustomFieldOptions() {
      try {
        const response = await fetch('/api/kommo/custom-fields');
        if (response.ok) {
          const data = await response.json();
          setDispositivos(data.dispositivos || []);
          setServicos(data.servicos || []);
        }
      } catch (error) {
        console.error('[LeadFilters] Erro ao buscar custom fields:', error);
      } finally {
        setLoadingOptions(false);
      }
    }

    fetchCustomFieldOptions();
  }, []);

  // Buscar tags do Kommo
  useEffect(() => {
    async function fetchTags() {
      try {
        console.log('🏷️ [LeadFilters] Buscando tags...');
        const response = await fetch('/api/kommo/tags');
        if (response.ok) {
          const data = await response.json();
          console.log(`✅ [LeadFilters] ${data.tags?.length || 0} tags carregadas:`, data.tags);
          setTags(data.tags || []);
        } else {
          console.error('❌ [LeadFilters] Erro ao buscar tags:', response.status);
        }
      } catch (error) {
        console.error('❌ [LeadFilters] Erro ao buscar tags:', error);
      } finally {
        setLoadingTags(false);
      }
    }

    fetchTags();
  }, []);

  const handleToggleTag = (tagId: number) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  // Contador de filtros ativos
  const activeFiltersCount = [
    responsibleUserId && responsibleUserId !== "",
    dispositivo && dispositivo !== "",
    servico && servico !== "",
    selectedTags.length > 0,
    dateFrom,
    dateTo,
  ].filter(Boolean).length;

  const handleApplyFilters = () => {
    const filters: KommoLeadFilters = {};

    if (responsibleUserId && responsibleUserId !== "") {
      filters.responsible_user_id = parseInt(responsibleUserId);
    }

    if (selectedTags.length > 0) {
      filters.tags = selectedTags;
    }

    if ((dispositivo && dispositivo !== "") || (servico && servico !== "")) {
      filters.custom_fields = {};
      if (dispositivo && dispositivo !== "") filters.custom_fields.dispositivo = dispositivo;
      if (servico && servico !== "") filters.custom_fields.servico = servico;
    }

    if (dateFrom || dateTo) {
      filters.created_at = {};
      if (dateFrom) {
        const fromDate = new Date(dateFrom + 'T00:00:00');
        filters.created_at.from = Math.floor(fromDate.getTime() / 1000);
      }
      if (dateTo) {
        const toDate = new Date(dateTo + 'T23:59:59');
        filters.created_at.to = Math.floor(toDate.getTime() / 1000);
      }
    }

    console.log('🎯 [LeadFilters] Filtros aplicados:', filters);
    onFiltersChange(filters);
  };

  const handleClearFilters = () => {
    setResponsibleUserId("");
    setDispositivo("");
    setServico("");
    setSelectedTags([]);
    setDateFrom("");
    setDateTo("");
    onFiltersChange({});
  };

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-[#faba33]" />
            <CardTitle className="text-lg">Filtros Avançados</CardTitle>
            {activeFiltersCount > 0 && (
              <span className="bg-[#faba33] text-white px-2 py-0.5 rounded-full text-xs font-semibold">
                {activeFiltersCount}
              </span>
            )}
          </div>
          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="text-xs h-8"
            >
              <X className="h-3 w-3 mr-1" />
              Limpar Todos
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Consultor - Select Nativo */}
          <div className="space-y-2">
            <Label htmlFor="consultor">
              Consultor {!loadingUsers && `(${users.length} opções)`}
            </Label>
            <select
              id="consultor"
              value={responsibleUserId}
              onChange={(e) => setResponsibleUserId(e.target.value)}
              disabled={loadingUsers}
              className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{loadingUsers ? "Carregando..." : "Todos os consultores"}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id.toString()}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          {/* Dispositivo - Select Nativo */}
          <div className="space-y-2">
            <Label htmlFor="dispositivo">
              Dispositivo {!loadingOptions && `(${dispositivos.length} opções)`}
            </Label>
            <select
              id="dispositivo"
              value={dispositivo}
              onChange={(e) => setDispositivo(e.target.value)}
              disabled={loadingOptions}
              className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{loadingOptions ? "Carregando..." : "Todos os dispositivos"}</option>
              {dispositivos.map((disp) => (
                <option key={disp.id} value={disp.value}>
                  {disp.value}
                </option>
              ))}
            </select>
          </div>

          {/* Serviço - Select Nativo */}
          <div className="space-y-2">
            <Label htmlFor="servico">
              Serviço {!loadingOptions && `(${servicos.length} opções)`}
            </Label>
            <select
              id="servico"
              value={servico}
              onChange={(e) => setServico(e.target.value)}
              disabled={loadingOptions}
              className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{loadingOptions ? "Carregando..." : "Todos os serviços"}</option>
              {servicos.map((serv) => (
                <option key={serv.id} value={serv.value}>
                  {serv.value}
                </option>
              ))}
            </select>
          </div>

          {/* Tags - Múltipla Seleção */}
          <div className="space-y-2 col-span-full">
            <Label>
              Tags {!loadingTags && `(${tags.length} disponíveis)`}
              {selectedTags.length > 0 && (
                <span className="ml-2 text-xs text-[#faba33] font-semibold">
                  {selectedTags.length} selecionada{selectedTags.length > 1 ? 's' : ''}
                </span>
              )}
            </Label>
            <div className="flex flex-wrap gap-2 p-3 border border-input rounded-md bg-background min-h-[42px]">
              {loadingTags ? (
                <span className="text-sm text-muted-foreground">Carregando tags...</span>
              ) : tags.length === 0 ? (
                <span className="text-sm text-muted-foreground">Nenhuma tag disponível</span>
              ) : (
                tags.map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  const bgColor = tag.color ? `#${tag.color}` : '#999999';
                  
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleToggleTag(tag.id)}
                      className={`
                        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium 
                        transition-all duration-200 border-2
                        ${isSelected 
                          ? 'border-[#faba33] ring-2 ring-[#faba33]/30' 
                          : 'border-transparent hover:border-gray-300'
                        }
                      `}
                      style={{
                        backgroundColor: isSelected ? bgColor : `${bgColor}40`,
                        color: isSelected ? '#ffffff' : '#000000',
                      }}
                    >
                      {isSelected && <span>✓</span>}
                      <span>{tag.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Data de Criação - De */}
          <div className="space-y-2">
            <Label htmlFor="dateFrom">Data de Criação - De</Label>
            <input
              id="dateFrom"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </div>

          {/* Data de Criação - Até */}
          <div className="space-y-2">
            <Label htmlFor="dateTo">Data de Criação - Até</Label>
            <input
              id="dateTo"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              min={dateFrom}
              className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </div>

          {/* Botão Aplicar */}
          <div className="space-y-2 flex items-end">
            <Button
              className="w-full bg-[#faba33] hover:bg-[#e5a821] text-white"
              onClick={handleApplyFilters}
            >
              <Filter className="h-4 w-4 mr-2" />
              Aplicar Filtros
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
