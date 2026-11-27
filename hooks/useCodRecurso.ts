'use client'
/**
 * Busca uma vez (sem polling) a lista de recursos disponíveis (CodRecurso)
 * para popular selects e filtros em toda a aplicação.
 */
import { useState, useEffect } from 'react'
import { CodRecurso } from '@/types/CodRecurso'
import { apiFetch } from '@/lib/mock'

export function useCodRecurso() {
  const [dados, setDados] = useState<CodRecurso[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    apiFetch(`/lista/codrecurso`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar dados de Codrecurso')
        return res.json()
      })
      .then((data: CodRecurso[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

  return { dados, loading, error }
}