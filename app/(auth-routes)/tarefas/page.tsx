'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Plus, CheckCircle2, Circle, Clock, AlertCircle, Trash2, Pencil, ChevronDown, X } from 'lucide-react';
import { Button } from '@/app/_components/ui/button';
import { Input } from '@/app/_components/ui/input';
import { Textarea } from '@/app/_components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/_components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/_components/ui/dialog';
import { useToast } from '@/app/_components/ui/use-toast';

// ─── tipos ───────────────────────────────────────────────────────────────────
type TaskStatus = 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA';
type TaskPriority = 'BAIXA' | 'MEDIA' | 'ALTA' | 'URGENTE';

interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  completedAt?: string | null;
  osCodigo?: string | null;
  osCliente?: string | null;
  createdAt: string;
}

// ─── helpers ─────────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; icon: React.ElementType }> = {
  PENDENTE:     { label: 'Pendente',     color: 'text-[#94a3b8]',  icon: Circle },
  EM_ANDAMENTO: { label: 'Em andamento', color: 'text-[#f59e0b]',  icon: Clock },
  CONCLUIDA:    { label: 'Concluída',    color: 'text-[#22c55e]',  icon: CheckCircle2 },
  CANCELADA:    { label: 'Cancelada',    color: 'text-[#ef4444]',  icon: X },
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; dot: string }> = {
  BAIXA:   { label: 'Baixa',   dot: 'bg-[#64748b]' },
  MEDIA:   { label: 'Média',   dot: 'bg-[#5b8af5]' },
  ALTA:    { label: 'Alta',    dot: 'bg-[#f59e0b]' },
  URGENTE: { label: 'Urgente', dot: 'bg-[#ef4444]' },
};

const EMPTY_FORM = { title: '', description: '', status: 'PENDENTE' as TaskStatus, priority: 'MEDIA' as TaskPriority, dueDate: '', osCodigo: '', osCliente: '' };

// ─── componente ───────────────────────────────────────────────────────────────
export default function TarefasPage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('TODAS');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = filterStatus !== 'TODAS' ? `?status=${filterStatus}` : '';
      const res = await fetch(`/api/tarefas${params}`);
      const json = await res.json();
      setTasks(json.data || []);
    } catch {
      toast({ title: 'Erro ao carregar tarefas', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [filterStatus, toast]);

  useEffect(() => { load(); }, [load]);

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(t: Task) {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description || '',
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '',
      osCodigo: t.osCodigo || '',
      osCliente: t.osCliente || '',
    });
    setModalOpen(true);
  }

  async function save() {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        dueDate: form.dueDate || null,
        osCodigo: form.osCodigo || null,
        osCliente: form.osCliente || null,
        description: form.description || null,
      };

      const res = editing
        ? await fetch(`/api/tarefas/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        : await fetch('/api/tarefas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });

      if (!res.ok) throw new Error();
      toast({ title: editing ? 'Tarefa atualizada' : 'Tarefa criada' });
      setModalOpen(false);
      load();
    } catch {
      toast({ title: 'Erro ao salvar tarefa', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(t: Task) {
    const next: TaskStatus = t.status === 'CONCLUIDA' ? 'PENDENTE' : t.status === 'PENDENTE' ? 'EM_ANDAMENTO' : 'CONCLUIDA';
    try {
      await fetch(`/api/tarefas/${t.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
      setTasks((prev) => prev.map((x) => x.id === t.id ? { ...x, status: next } : x));
    } catch {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' });
    }
  }

  async function remove(id: string) {
    try {
      await fetch(`/api/tarefas/${id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch {
      toast({ title: 'Erro ao excluir', variant: 'destructive' });
    }
  }

  // ─── KPIs ────────────────────────────────────────────────────────────────
  const kpis = {
    total: tasks.length,
    pendentes: tasks.filter((t) => t.status === 'PENDENTE').length,
    andamento: tasks.filter((t) => t.status === 'EM_ANDAMENTO').length,
    concluidas: tasks.filter((t) => t.status === 'CONCLUIDA').length,
  };

  // ─── render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0b0d14] text-[#e2e8f0]">
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white">Tarefas</h1>
            <p className="text-sm text-[#64748b] mt-0.5">{kpis.total} tarefas</p>
          </div>
          <Button size="sm" onClick={openNew} className="bg-[#5b8af5] hover:bg-[#4a79e4] text-white gap-2">
            <Plus className="h-4 w-4" />
            Nova tarefa
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: kpis.total, color: 'text-white' },
            { label: 'Pendentes', value: kpis.pendentes, color: 'text-[#94a3b8]' },
            { label: 'Em andamento', value: kpis.andamento, color: 'text-[#f59e0b]' },
            { label: 'Concluídas', value: kpis.concluidas, color: 'text-[#22c55e]' },
          ].map((k) => (
            <div key={k.label} className="rounded-xl bg-[#111318] border border-[#1e2433] px-4 py-3">
              <p className="text-xs text-[#64748b] mb-1">{k.label}</p>
              <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        {/* Filtro por status */}
        <div className="flex gap-2 flex-wrap">
          {['TODAS', 'PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA'].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterStatus === s
                  ? 'bg-[#5b8af5] text-white'
                  : 'bg-[#111318] border border-[#1e2433] text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {s === 'TODAS' ? 'Todas' : s === 'EM_ANDAMENTO' ? 'Em andamento' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Lista */}
        <div className="space-y-2">
          {loading ? (
            <div className="py-16 text-center text-[#64748b]">Carregando...</div>
          ) : tasks.length === 0 ? (
            <div className="py-16 text-center text-[#64748b]">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p>Nenhuma tarefa</p>
            </div>
          ) : (
            tasks.map((t) => {
              const st = STATUS_CONFIG[t.status];
              const pr = PRIORITY_CONFIG[t.priority];
              const Icon = st.icon;
              const overdue = t.dueDate && t.status !== 'CONCLUIDA' && new Date(t.dueDate) < new Date();
              return (
                <div
                  key={t.id}
                  className={`flex items-start gap-3 rounded-xl bg-[#111318] border px-4 py-3 group transition-all ${
                    t.status === 'CONCLUIDA' ? 'border-[#1e2433] opacity-60' : 'border-[#1e2433] hover:border-[#252b3b]'
                  }`}
                >
                  {/* Toggle status */}
                  <button onClick={() => toggleStatus(t)} className="mt-0.5 flex-shrink-0">
                    <Icon className={`h-5 w-5 ${st.color} hover:scale-110 transition-transform`} />
                  </button>

                  {/* Conteúdo */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-medium ${t.status === 'CONCLUIDA' ? 'line-through text-[#475569]' : 'text-[#e2e8f0]'}`}>
                        {t.title}
                      </span>
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${pr.dot}`} title={pr.label} />
                      {t.osCodigo && (
                        <span className="text-xs text-[#5b8af5] bg-[#5b8af5]/10 px-1.5 py-0.5 rounded font-mono">
                          OS #{t.osCodigo}
                        </span>
                      )}
                    </div>
                    {t.description && <p className="text-xs text-[#64748b] mt-0.5 line-clamp-1">{t.description}</p>}
                    {t.dueDate && (
                      <p className={`text-xs mt-1 ${overdue ? 'text-[#ef4444]' : 'text-[#64748b]'}`}>
                        {overdue ? '⚠ Venceu: ' : 'Prazo: '}
                        {format(new Date(t.dueDate), 'dd/MM/yyyy', { locale: ptBR })}
                      </p>
                    )}
                  </div>

                  {/* Ações */}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button onClick={() => openEdit(t)} className="p-1.5 rounded hover:bg-[#1e2230] text-[#64748b] hover:text-[#e2e8f0]">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => remove(t.id)} className="p-1.5 rounded hover:bg-[#ef4444]/10 text-[#64748b] hover:text-[#ef4444]">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal criar/editar */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-[#111318] border-[#1e2433] text-[#e2e8f0] max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">{editing ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Título da tarefa *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] placeholder:text-[#475569]"
            />
            <Textarea
              placeholder="Descrição (opcional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] placeholder:text-[#475569] resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-[#64748b] mb-1">Status</p>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as TaskStatus })}>
                  <SelectTrigger className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111318] border-[#1e2433]">
                    <SelectItem value="PENDENTE">Pendente</SelectItem>
                    <SelectItem value="EM_ANDAMENTO">Em andamento</SelectItem>
                    <SelectItem value="CONCLUIDA">Concluída</SelectItem>
                    <SelectItem value="CANCELADA">Cancelada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-[#64748b] mb-1">Prioridade</p>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as TaskPriority })}>
                  <SelectTrigger className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111318] border-[#1e2433]">
                    <SelectItem value="BAIXA">Baixa</SelectItem>
                    <SelectItem value="MEDIA">Média</SelectItem>
                    <SelectItem value="ALTA">Alta</SelectItem>
                    <SelectItem value="URGENTE">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <p className="text-xs text-[#64748b] mb-1">Prazo</p>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] h-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-[#64748b] mb-1">OS relacionada</p>
                <Input
                  placeholder="Código da O.S."
                  value={form.osCodigo}
                  onChange={(e) => setForm({ ...form, osCodigo: e.target.value })}
                  className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] placeholder:text-[#475569] h-9"
                />
              </div>
              <div>
                <p className="text-xs text-[#64748b] mb-1">Cliente</p>
                <Input
                  placeholder="Nome do cliente"
                  value={form.osCliente}
                  onChange={(e) => setForm({ ...form, osCliente: e.target.value })}
                  className="bg-[#181c25] border-[#1e2433] text-[#e2e8f0] placeholder:text-[#475569] h-9"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)} className="text-[#64748b] hover:text-[#e2e8f0]">
              Cancelar
            </Button>
            <Button onClick={save} disabled={saving || !form.title.trim()} className="bg-[#5b8af5] hover:bg-[#4a79e4] text-white">
              {saving ? 'Salvando...' : editing ? 'Salvar' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
