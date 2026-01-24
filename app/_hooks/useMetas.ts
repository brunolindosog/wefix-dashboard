import { useState, useEffect, useCallback } from 'react';

export interface Meta {
  id: string;
  mesReferencia: Date;
  metaMensal: number;
  metaSalvio: number;
  metaCoordenador: number;
  metasVendedores?: Array<{
    vendedorId: string;
    nome: string;
    meta: number;
  }>;
  criadoPor: string;
  atualizadoPor?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MetaFormData {
  mesReferencia: Date;
  metaMensal: number;
  metaSalvio: number;
  metaCoordenador: number;
  metasVendedores?: Array<{
    vendedorId: string;
    nome: string;
    meta: number;
  }>;
}

export function useMetas() {
  const [metas, setMetas] = useState<Meta[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Carregar todas as metas
  const loadMetas = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/metas');
      
      if (!response.ok) {
        throw new Error('Erro ao buscar metas');
      }

      const data = await response.json();

      // Processar metas para converter datas
      const metasProcessadas = data.map((meta: any) => ({
        id: meta.id,
        mesReferencia: new Date(meta.mesReferencia),
        metaMensal: meta.metaMensal,
        metaSalvio: meta.metaSalvio,
        metaCoordenador: meta.metaCoordenador,
        metasVendedores: meta.metasVendedores || [],
        criadoPor: meta.criadoPor,
        atualizadoPor: meta.atualizadoPor,
        createdAt: new Date(meta.createdAt),
        updatedAt: new Date(meta.updatedAt)
      }));

      setMetas(metasProcessadas);
    } catch (err) {
      console.error('Erro ao carregar metas:', err);
      setError(err instanceof Error ? err.message : 'Erro ao carregar metas');
    } finally {
      setLoading(false);
    }
  }, []);

  // Criar nova meta
  const createMeta = useCallback(async (metaData: MetaFormData): Promise<Meta> => {
    try {
      const response = await fetch('/api/metas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metaData)
      });

      if (!response.ok) {
        throw new Error('Erro ao criar meta');
      }

      const data = await response.json();

      // Processar resposta
      const metaProcessada = {
        id: data.id,
        mesReferencia: new Date(data.mesReferencia),
        metaMensal: data.metaMensal,
        metaSalvio: data.metaSalvio,
        metaCoordenador: data.metaCoordenador,
        metasVendedores: data.metasVendedores || [],
        criadoPor: data.criadoPor,
        atualizadoPor: data.atualizadoPor,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      };

      // Atualizar lista local
      setMetas(prev => [metaProcessada, ...prev]);
      
      return metaProcessada;
    } catch (err) {
      console.error('Erro ao criar meta:', err);
      throw err;
    }
  }, []);

  // Atualizar meta existente
  const updateMeta = useCallback(async (id: string, metaData: MetaFormData): Promise<Meta> => {
    try {
      const response = await fetch(`/api/metas/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metaData)
      });

      if (!response.ok) {
        throw new Error('Erro ao atualizar meta');
      }

      const data = await response.json();

      // Processar resposta
      const metaProcessada = {
        id: data.id,
        mesReferencia: new Date(data.mesReferencia),
        metaMensal: data.metaMensal,
        metaSalvio: data.metaSalvio,
        metaCoordenador: data.metaCoordenador,
        metasVendedores: data.metasVendedores || [],
        criadoPor: data.criadoPor,
        atualizadoPor: data.atualizadoPor,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      };

      // Atualizar lista local
      setMetas(prev => prev.map(meta => meta.id === id ? metaProcessada : meta));
      
      return metaProcessada;
    } catch (err) {
      console.error('Erro ao atualizar meta:', err);
      throw err;
    }
  }, []);

  // Excluir meta
  const deleteMeta = useCallback(async (id: string): Promise<void> => {
    try {
      const response = await fetch(`/api/metas/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Erro ao excluir meta');
      }

      // Atualizar lista local
      setMetas(prev => prev.filter(meta => meta.id !== id));
    } catch (err) {
      console.error('Erro ao excluir meta:', err);
      throw err;
    }
  }, []);

  // Buscar meta por ID
  const getMetaById = useCallback(async (id: string): Promise<Meta | null> => {
    try {
      const response = await fetch(`/api/metas/${id}`);

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error('Erro ao buscar meta');
      }

      const data = await response.json();

      // Processar resposta
      return {
        id: data.id,
        mesReferencia: new Date(data.mesReferencia),
        metaMensal: data.metaMensal,
        metaSalvio: data.metaSalvio,
        metaCoordenador: data.metaCoordenador,
        metasVendedores: data.metasVendedores || [],
        criadoPor: data.criadoPor,
        atualizadoPor: data.atualizadoPor,
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt)
      };
    } catch (err) {
      console.error('Erro ao buscar meta:', err);
      throw err;
    }
  }, []);

  // Carregar metas na inicialização
  useEffect(() => {
    loadMetas();
  }, [loadMetas]);

  return {
    metas,
    loading,
    error,
    loadMetas,
    createMeta,
    updateMeta,
    deleteMeta,
    getMetaById
  };
}
