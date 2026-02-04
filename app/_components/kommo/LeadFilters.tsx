"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/_components/ui/card";
import { Button } from "@/app/_components/ui/button";
import { Label } from "@/app/_components/ui/label";
import { Calendar } from "@/app/_components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/app/_components/ui/popover";
import { CalendarIcon, Filter, X } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { KommoLeadFilters } from "@/app/_types/kommo";
import { cn } from "@/app/lib/utils";

interface LeadFiltersProps {
  onFiltersChange: (filters: KommoLeadFilters) => void;
  users?: Array<{ id: number; name: string }>;
}

interface CustomFieldOption {
  id: number;
  value: string;
  sort: number;
}

export function LeadFilters({ onFiltersChange, users = [] }: LeadFiltersProps) {
  const [responsibleUserId, setResponsibleUserId] = useState<string>("");
  const [dispositivo, setDispositivo] = useState("");
  const [servico, setServico] = useState("");
  const [dateFrom, setDateFrom] = useState<Date>();
  const [dateTo, setDateTo] = useState<Date>();
  
  // Opções de dispositivos e serviços
  const [dispositivos, setDispositivos] = useState<CustomFieldOption[]>([]);
  const [servicos, setServicos] = useState<CustomFieldOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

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

  // Contador de filtros ativos
  const activeFiltersCount = [
    responsibleUserId && responsibleUserId !== "",
    dispositivo && dispositivo !== "",
    servico && servico !== "",
    dateFrom,
    dateTo,
  ].filter(Boolean).length;

  const handleApplyFilters = () => {
    const filters: KommoLeadFilters = {};

    if (responsibleUserId && responsibleUserId !== "") {
      filters.responsible_user_id = parseInt(responsibleUserId);
    }

    if ((dispositivo && dispositivo !== "") || (servico && servico !== "")) {
      filters.custom_fields = {};
      if (dispositivo && dispositivo !== "") filters.custom_fields.dispositivo = dispositivo;
      if (servico && servico !== "") filters.custom_fields.servico = servico;
    }

    if (dateFrom || dateTo) {
      filters.created_at = {};
      if (dateFrom) {
        filters.created_at.from = Math.floor(dateFrom.getTime() / 1000);
      }
      if (dateTo) {
        const endOfDay = new Date(dateTo);
        endOfDay.setHours(23, 59, 59, 999);
        filters.created_at.to = Math.floor(endOfDay.getTime() / 1000);
      }
    }

    onFiltersChange(filters);
  };

  const handleClearFilters = () => {
    setResponsibleUserId("");
    setDispositivo("");
    setServico("");
    setDateFrom(undefined);
    setDateTo(undefined);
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
          {users.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="consultor">Consultor ({users.length} opções)</Label>
              <select
                id="consultor"
                value={responsibleUserId}
                onChange={(e) => setResponsibleUserId(e.target.value)}
                className="w-full h-10 px-3 py-2 text-sm rounded-md border border-input bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <option value="">Todos os consultores</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id.toString()}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>
          )}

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

          {/* Data de Criação - De */}
          <div className="space-y-2">
            <Label>Data de Criação - De</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !dateFrom && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateFrom ? (
                    format(dateFrom, "PPP", { locale: ptBR })
                  ) : (
                    <span>Selecione uma data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dateFrom}
                  onSelect={setDateFrom}
                  initialFocus
                  locale={ptBR}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Data de Criação - Até */}
          <div className="space-y-2">
            <Label>Data de Criação - Até</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !dateTo && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateTo ? (
                    format(dateTo, "PPP", { locale: ptBR })
                  ) : (
                    <span>Selecione uma data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={dateTo}
                  onSelect={setDateTo}
                  initialFocus
                  locale={ptBR}
                  disabled={(date) =>
                    dateFrom ? date < dateFrom : false
                  }
                />
              </PopoverContent>
            </Popover>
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
