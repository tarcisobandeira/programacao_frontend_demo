'use client'
/**
 * Busca a lista de modelos ativos sob demanda (sem polling).
 * recarregar() re-dispara o fetch após salvar/excluir um modelo.
 */
import { useEffect, useState } from 'react'
import { Modelo } from '@/types/Modelo'
import { apiFetch } from '@/lib/mock'

export function useModelos() {
  const [dados, setDados] = useState<Modelo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    apiFetch(`/modelo/all/ativo`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar modelos')
        return res.json()
      })
      .then((data: Modelo[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [versao])

  return { dados, loading, error, recarregar: () => setVersao((v) => v + 1) }
}
