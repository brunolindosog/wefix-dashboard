"use client";

import { useEffect, useState, useCallback } from "react";
import { DateRange } from "react-day-picker";
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  subMonths,
  startOfYear,
  endOfYear,
  startOfWeek,
  endOfWeek
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { DateRangePicker } from "@/app/_components/ui/date-range-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/app/_components/ui/dialog";
import { Label } from "@/app/_components/ui/label";
import { Calendar, ChevronDown } from "lucide-react";

interface DateRangeSelectorProps {
  dateRange: { from: Date; to: Date } | null;
  onDateRangeChange: (range: { from: Date; to: Date }) => void;
}

export function DateRangeSelector({ dateRange: externalDateRange, onDateRangeChange }: DateRangeSelectorProps) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  // Converter o range externo para o formato DateRange
  const dateRange: DateRange | undefined = externalDateRange ? {
    from: externalDateRange.from,
    to: externalDateRange.to
  } : undefined;
  
  const [presetOpen, setPresetOpen] = useState(false);
  
  // Aplicar novo período e enviar para o componente pai - CORRIGIDO PARA EVITAR LOOPS
  const applyDateRange = useCallback((range: DateRange | undefined) => {
    if (!range?.from) {
      return;
    }
    
    // Verificar se o range realmente mudou para evitar re-renderizações
    const newFrom = range.from;
    const newTo = range.to || range.from;
    
    if (dateRange?.from?.getTime() === newFrom.getTime() && 
        dateRange?.to?.getTime() === newTo.getTime()) {
      return;
    }
    
    // Enviar para o componente pai o range selecionado
    onDateRangeChange({ 
      from: newFrom, 
      to: newTo
    });
  }, [dateRange, onDateRangeChange]);
  
  // REMOVIDO: useEffect que causava loop infinito
  // O período inicial será definido pelo componente pai, não pelo DateRangeSelector
  
  // Mostra o nome do período selecionado ou as datas
  const getDisplayText = () => {
    if (!dateRange?.from) return "Selecionar período";
    
    // Verificar se é o mês até hoje (do dia 1 até hoje)
    const isMonthUntilToday = 
      dateRange.from.getTime() === new Date(today.getFullYear(), today.getMonth(), 1).getTime() && 
      dateRange.to?.getTime() === today.getTime();
    if (isMonthUntilToday) return "Mês até Hoje";
    
    // Verificar se é o mês atual completo (do dia 1 até o último dia)
    const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
    const isCurrentMonthComplete = 
      dateRange.from.getTime() === new Date(today.getFullYear(), today.getMonth(), 1).getTime() && 
      dateRange.to?.getTime() === lastDayOfMonth.getTime();
    if (isCurrentMonthComplete) return "Mês Atual (completo)";
    
    // Verificar se é o mês anterior
    const lastMonth = subMonths(today, 1);
    const isLastMonth = 
      dateRange.from.getTime() === new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1).getTime() && 
      dateRange.to?.getTime() === endOfMonth(lastMonth).getTime();
    if (isLastMonth) return "Mês Anterior";
    
    // Verificar se é o ano atual
    const isCurrentYear = 
      dateRange.from.getTime() === new Date(today.getFullYear(), 0, 1).getTime() && 
      dateRange.to?.getTime() === endOfYear(today).getTime();
    if (isCurrentYear) return "Ano Atual";
    
    // Para outros períodos, exibir as datas formatadas
    return `${format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })} - ${format(dateRange.to || dateRange.from, "dd/MM/yyyy", { locale: ptBR })}`;
  };
  
  // Opções rápidas de período
  const periodPresets = [
    { 
      name: "Mês até Hoje", 
      handler: () => {
        const range = { 
          from: new Date(currentYear, currentMonth, 1),
          to: today // Dia atual em vez do último dia do mês
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    },
    { 
      name: "Mês Atual (completo)", 
      handler: () => {
        const range = { 
          from: new Date(currentYear, currentMonth, 1, 0, 0, 0, 0),
          to: new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999) // Último dia do mês
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    },
    { 
      name: "Mês Anterior", 
      handler: () => {
        const lastMonth = subMonths(today, 1);
        const range = { 
          from: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1, 0, 0, 0, 0),
          to: new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0, 23, 59, 59, 999)
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    },
    { 
      name: "Dois Meses Atrás", 
      handler: () => {
        const twoMonthsAgo = subMonths(today, 2);
        const range = { 
          from: new Date(twoMonthsAgo.getFullYear(), twoMonthsAgo.getMonth(), 1, 0, 0, 0, 0),
          to: new Date(twoMonthsAgo.getFullYear(), twoMonthsAgo.getMonth() + 1, 0, 23, 59, 59, 999)
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    },
    { 
      name: "Três Meses Atrás", 
      handler: () => {
        const threeMonthsAgo = subMonths(today, 3);
        const range = { 
          from: new Date(threeMonthsAgo.getFullYear(), threeMonthsAgo.getMonth(), 1, 0, 0, 0, 0),
          to: new Date(threeMonthsAgo.getFullYear(), threeMonthsAgo.getMonth() + 1, 0, 23, 59, 59, 999)
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    },
    { 
      name: "Ano Atual", 
      handler: () => {
        const range = { 
          from: new Date(today.getFullYear(), 0, 1, 0, 0, 0, 0),
          to: new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999) // 31 de dezembro
        };
        onDateRangeChange(range);
        setPresetOpen(false);
      }
    }
  ];

  return (
    <div className="ios26-animate-fade-in">
      <Label className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
        <div className="p-1.5 bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-orange-900/20 dark:to-yellow-900/20 rounded-lg">
          <Calendar className="h-3 w-3 text-orange-600 dark:text-orange-400" />
        </div>
        Período
      </Label>
      
      <div className="flex flex-wrap items-center gap-3">
        <DateRangePicker
          dateRange={dateRange}
          onDateRangeChange={applyDateRange}
          className="flex-1 min-w-[240px] ios26-card p-3 border-0 transition-all duration-300 hover:shadow-lg"
        />
        
        <Dialog>
          <DialogTrigger asChild>
            <button 
              className="ios26-button flex items-center gap-2 px-4 py-2 text-sm font-semibold"
            >
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline-block">Períodos</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <div className="p-2 bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-orange-900/20 dark:to-yellow-900/20 rounded-xl">
                  <Calendar className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                </div>
                Períodos Rápidos
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-2 mt-4">
              {periodPresets.map((preset) => (
                <button
                  key={preset.name}
                  onClick={preset.handler}
                  className="w-full text-left px-3 py-2.5 text-sm rounded-xl hover:bg-muted/50 text-foreground transition-all duration-200 flex items-center gap-3 group"
                >
                  <div className="p-1.5 bg-gradient-to-br from-orange-100 to-yellow-100 dark:from-orange-900/20 dark:to-yellow-900/20 rounded-lg group-hover:scale-110 transition-transform duration-200">
                    <Calendar className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                  </div>
                  <span className="font-medium">{preset.name}</span>
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
} 
