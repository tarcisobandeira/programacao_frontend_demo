'use client'
/**
 * Busca a lista de protocolos ativos sob demanda (sem polling).
 * recarregar() re-dispara o fetch após salvar/excluir um protocolo.
 */
import { useEffect, useState } from 'react'
import { Protocolo } from '@/types/Protocolo'
import { apiFetch } from '@/lib/mock'

export function useProtocolos() {
  const [dados, setDados] = useState<Protocolo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    apiFetch(`/protocolo/lista/all`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar protocolos')
        return res.json()
      })
      .then((data: Protocolo[]) => setDados(data))
      .catch((err: Error) => { if (err.name !== 'AbortError') setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [versao])

  return { dados, loading, error, recarregar: () => setVersao((v) => v + 1) }
}
