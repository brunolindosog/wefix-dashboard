'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/_components/ui/card';
import { Button } from '@/app/_components/ui/button';
import { Input } from '@/app/_components/ui/input';
import { Label } from '@/app/_components/ui/label';
import { Save, TrendingUp, Users, Target } from 'lucide-react';

interface Meta {
  metaGeral: number;
  metaPorFuncionario: number;
}

interface MetaFuncionario {
  funcionarioId: string;
  nome: string;
  metaPersonalizada?: number;
}

export default function MetasPage() {
  const [metas, setMetas] = useState<Meta>({
    metaGeral: 100000,
    metaPorFuncionario: 10000,
  });
  
  const [funcionarios, setFuncionarios] = useState<MetaFuncionario[]>([]);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  // Buscar funcionários
  useEffect(() => {
    buscarFuncionarios();
  }, []);

  const buscarFuncionarios = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/gestao-click/funcionarios');
      if (!response.ok) throw new Error('Erro ao buscar funcionários');
      
      const data = await response.json();
      const funcs = data.data || [];
      
      setFuncionarios(
        funcs.map((f: any) => ({
          funcionarioId: String(f.id),
          nome: f.nome,
          metaPersonalizada: undefined,
        }))
      );
    } catch (error) {
      console.error('Erro ao buscar funcionários:', error);
    } finally {
      setLoading(false);
    }
  };

  const salvarMetas = async () => {
    setSalvando(true);
    setMensagem('');
    
    try {
      // Aqui você salvaria no backend/localStorage
      // Por enquanto, vou salvar no localStorage
      localStorage.setItem('metas', JSON.stringify({
        ...metas,
        funcionarios: funcionarios.filter(f => f.metaPersonalizada !== undefined)
      }));
      
      setMensagem('✅ Metas salvas com sucesso!');
      setTimeout(() => setMensagem(''), 3000);
    } catch (error) {
      console.error('Erro ao salvar metas:', error);
      setMensagem('❌ Erro ao salvar metas');
    } finally {
      setSalvando(false);
    }
  };

  // Carregar metas salvas
  useEffect(() => {
    const metasSalvas = localStorage.getItem('metas');
    if (metasSalvas) {
      const parsed = JSON.parse(metasSalvas);
      setMetas({
        metaGeral: parsed.metaGeral || 100000,
        metaPorFuncionario: parsed.metaPorFuncionario || 10000,
      });
      
      if (parsed.funcionarios && Array.isArray(parsed.funcionarios)) {
        setFuncionarios(prev => 
          prev.map(f => {
            const metaSalva = parsed.funcionarios.find((m: any) => m.funcionarioId === f.funcionarioId);
            return metaSalva ? { ...f, metaPersonalizada: metaSalva.metaPersonalizada } : f;
          })
        );
      }
    }
  }, []);

  const atualizarMetaFuncionario = (funcionarioId: string, valor: number | undefined) => {
    setFuncionarios(prev =>
      prev.map(f =>
        f.funcionarioId === funcionarioId ? { ...f, metaPersonalizada: valor } : f
      )
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Target className="h-8 w-8" />
            Configuração de Metas
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Defina as metas de faturamento da empresa e dos funcionários
          </p>
        </div>

        {mensagem && (
          <div className={`mb-6 p-4 rounded-lg ${
            mensagem.includes('✅') 
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          }`}>
            {mensagem}
          </div>
        )}

        <div className="grid gap-6 mb-6">
          {/* Meta Geral */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Meta Geral da Empresa
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="metaGeral">Meta Mensal (R$)</Label>
                  <Input
                    id="metaGeral"
                    type="number"
                    value={metas.metaGeral}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMetas({ ...metas, metaGeral: parseFloat(e.target.value) || 0 })}
                    className="mt-2"
                    step="1000"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Meta Padrão por Funcionário */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Meta Padrão por Funcionário
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="metaPorFuncionario">Meta Mensal (R$)</Label>
                <Input
                  id="metaPorFuncionario"
                  type="number"
                  value={metas.metaPorFuncionario}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMetas({ ...metas, metaPorFuncionario: parseFloat(e.target.value) || 0 })}
                  className="mt-2"
                  step="1000"
                />
                <p className="text-sm text-gray-500 mt-2">
                  Esta meta será aplicada aos funcionários que não tiverem meta personalizada
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Metas Personalizadas por Funcionário */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Metas Personalizadas por Funcionário
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-4">Carregando funcionários...</p>
              ) : (
                <div className="space-y-4">
                  {funcionarios.map((func) => (
                    <div key={func.funcionarioId} className="flex items-center gap-4">
                      <div className="flex-1">
                        <Label>{func.nome}</Label>
                      </div>
                      <div className="w-48">
                        <Input
                          type="number"
                          placeholder={`Padrão: R$ ${metas.metaPorFuncionario.toLocaleString('pt-BR')}`}
                          value={func.metaPersonalizada || ''}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                            atualizarMetaFuncionario(
                              func.funcionarioId,
                              e.target.value ? parseFloat(e.target.value) : undefined
                            )
                          }
                          step="1000"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Botão Salvar */}
        <div className="flex justify-end">
          <Button
            onClick={salvarMetas}
            disabled={salvando}
            className="flex items-center gap-2"
            size="lg"
          >
            <Save className="h-5 w-5" />
            {salvando ? 'Salvando...' : 'Salvar Metas'}
          </Button>
        </div>
      </div>
    </div>
  );
}
