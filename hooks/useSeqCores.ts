'use client'
/**
 * Carrega todos os sequenciamentos de cores e expõe recarregar() para invalidar o cache.
 */
import { useEffect, useState } from 'react'
import { SeqCores } from '@/types/SeqCores'
import { apiFetch } from '@/lib/mock'

export function useSeqCores() {
  const [dados, setDados] = useState<SeqCores[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    apiFetch(`/seq/all`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Falha ao buscar sequenciamentos'))))
      .then((data: SeqCores[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [versao])

  return { dados, loading, error, recarregar: () => setVersao((v) => v + 1) }
}
